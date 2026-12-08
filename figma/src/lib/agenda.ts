import { and, asc, count, eq, gt, inArray, lt, ne, sql } from 'drizzle-orm'
import { z } from 'zod'
import { getDb } from '../db/client'
import { appointments, blockedIntervals, openingHours, pets, services, shopSettings, users } from '../db/schema'
import { agendaWindow, canClientCancel, classifySlot, saoPauloParts, timeToMinutes } from './agenda-time'
import { isPelagem, isPorte, quoteSelection } from './catalogo'
import { ensureCatalogServices } from './services'

const bookingSchema = z.object({
  petId: z.string().uuid('informe o pet'),
  serviceKeys: z.array(z.string().min(1)).min(1, 'escolha ao menos um serviço').max(12, 'muitos serviços de uma vez'),
  coat: z.enum(['curta', 'media', 'longa']).optional(),
  startsAt: z.string().min(1, 'informe o horário'),
})

export class AgendaError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

export type PublicAppointment = {
  id: string
  startsAt: Date
  endsAt: Date
  status: 'marcado' | 'confirmado' | 'cancelado'
  canCancel: boolean
  pet: { id: string; name: string }
  service: { id: string; name: string; durationMinutes: number }
  priceCents: number | null
  priceDetail: string | null
}

function overlapWhere(startsAt: Date, endsAt: Date, ignoreId?: string) {
  const filters = [
    inArray(appointments.status, ['marcado', 'confirmado']),
    lt(appointments.startsAt, endsAt),
    gt(appointments.endsAt, startsAt),
  ]
  if (ignoreId) filters.push(ne(appointments.id, ignoreId))
  return and(...filters)
}

function firstIssue(error: z.ZodError) {
  return error.issues[0]?.message ?? 'dados inválidos'
}

const weekdayName = ['', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado', 'domingo']

function shopClock(date: Date) {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date)
}

function shiftText(shift: { startsAt: string; endsAt: string }) {
  return `${shift.startsAt.slice(0, 5)} às ${shift.endsAt.slice(0, 5)}`
}

function parseStart(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) throw new AgendaError('O horário informado não é válido.', 400)
  if (date.getMilliseconds() !== 0) throw new AgendaError('Escolha um minuto fechado, sem segundos.', 400)
  const parts = saoPauloParts(date)
  if (!parts.weekday) throw new AgendaError('O horário informado não é válido.', 400)
  if (parts.second !== 0) throw new AgendaError('Escolha um minuto fechado, sem segundos.', 400)
  if (date.getTime() <= Date.now()) throw new AgendaError('Esse horário já passou. Escolha um minuto à frente.', 400)
  return { date, weekday: parts.weekday, minutes: parts.minutes }
}

async function assertSlotFree(
  tx: Pick<ReturnType<typeof getDb>, 'select'>,
  start: { date: Date; weekday: number; minutes: number },
  occupied: number,
  ignoreId?: string,
) {
  const shifts = await tx.select().from(openingHours).where(eq(openingHours.weekday, start.weekday))
  const fit = classifySlot(start.minutes, occupied, shifts)
  const end = new Date(start.date.getTime() + occupied * 60_000)
  const day = weekdayName[start.weekday] ?? 'esse dia'
  const from = shopClock(start.date)
  const until = shopClock(end)
  if (fit === 'closed') {
    if (shifts.length === 0) {
      throw new AgendaError(`A loja não abre na ${day}. Escolha outro dia.`, 400)
    }
    throw new AgendaError(
      `A loja está fechada nesse horário. ${day.charAt(0).toUpperCase()}${day.slice(1)} atende das ${shifts.map(shiftText).join(' e das ')}. O início escolhido, ${from}, fica fora desses turnos.`,
      400,
    )
  }
  if (fit === 'overflow') {
    const holding = shifts.find((shift) => {
      const open = timeToMinutes(shift.startsAt)
      const close = timeToMinutes(shift.endsAt)
      return start.minutes >= open && start.minutes < close
    })
    const close = holding ? holding.endsAt.slice(0, 5) : ''
    throw new AgendaError(
      `O serviço dura ${occupied} min e precisa terminar dentro do mesmo turno. Começando às ${from}, ele iria até ${until}${close ? `, e esse turno acaba às ${close}` : ''}.`,
      400,
    )
  }

  const blocked = await tx
    .select({ value: count() })
    .from(blockedIntervals)
    .where(and(lt(blockedIntervals.startsAt, end), gt(blockedIntervals.endsAt, start.date)))
  if (Number(blocked[0]?.value ?? 0) > 0) {
    throw new AgendaError(
      `A loja bloqueou esse intervalo. O serviço ocuparia de ${from} até ${until}. Escolha outro início.`,
      409,
    )
  }

  const hits = await tx
    .select({ startsAt: appointments.startsAt, endsAt: appointments.endsAt, petName: pets.name })
    .from(appointments)
    .innerJoin(pets, eq(pets.id, appointments.petId))
    .where(overlapWhere(start.date, end, ignoreId))
    .limit(1)
  const hit = hits[0]
  if (hit) {
    throw new AgendaError(
      `Esse horário cruza outro atendimento. ${hit.petName} já está marcado de ${shopClock(hit.startsAt)} até ${shopClock(hit.endsAt)}. O serviço escolhido ocuparia de ${from} até ${until}.`,
      409,
    )
  }
  return end
}

async function loadAppointment(clientId: string, appointmentId: string) {
  if (!z.string().uuid().safeParse(appointmentId).success) {
    throw new AgendaError('agendamento não encontrado', 404)
  }
  const rows = await getDb()
    .select({
      id: appointments.id,
      startsAt: appointments.startsAt,
      endsAt: appointments.endsAt,
      status: appointments.status,
      petId: pets.id,
      petName: pets.name,
      serviceId: services.id,
      serviceName: services.name,
      durationMinutes: services.durationMinutes,
      priceCents: appointments.priceCents,
      priceDetail: appointments.priceDetail,
    })
    .from(appointments)
    .innerJoin(pets, eq(pets.id, appointments.petId))
    .innerJoin(services, eq(services.id, appointments.serviceId))
    .where(and(eq(appointments.id, appointmentId), eq(appointments.clientId, clientId)))
    .limit(1)
  const row = rows[0]
  if (!row) throw new AgendaError('agendamento não encontrado', 404)
  return toPublicAppointment(row)
}

function toPublicAppointment(row: {
  id: string
  startsAt: Date
  endsAt: Date
  status: 'marcado' | 'confirmado' | 'cancelado'
  petId: string
  petName: string
  serviceId: string
  serviceName: string
  durationMinutes: number
  priceCents?: number | null
  priceDetail?: string | null
}): PublicAppointment {
  return {
    id: row.id,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    status: row.status,
    canCancel: canClientCancel(row.startsAt, row.status),
    pet: { id: row.petId, name: row.petName },
    service: { id: row.serviceId, name: row.serviceName, durationMinutes: row.durationMinutes },
    priceCents: row.priceCents ?? null,
    priceDetail: row.priceDetail ?? null,
  }
}

export async function listAppointments(clientId: string) {
  const rows = await getDb()
    .select({
      id: appointments.id,
      startsAt: appointments.startsAt,
      endsAt: appointments.endsAt,
      status: appointments.status,
      petId: pets.id,
      petName: pets.name,
      serviceId: services.id,
      serviceName: services.name,
      durationMinutes: services.durationMinutes,
      priceCents: appointments.priceCents,
      priceDetail: appointments.priceDetail,
    })
    .from(appointments)
    .innerJoin(pets, eq(pets.id, appointments.petId))
    .innerJoin(services, eq(services.id, appointments.serviceId))
    .where(eq(appointments.clientId, clientId))
    .orderBy(asc(appointments.startsAt))
  return rows.map(toPublicAppointment)
}

export async function getAppointment(clientId: string, appointmentId: string) {
  return loadAppointment(clientId, appointmentId)
}

export async function createAppointment(clientId: string, input: unknown) {
  const parsed = bookingSchema.safeParse(input)
  if (!parsed.success) throw new AgendaError(firstIssue(parsed.error), 400)
  const start = parseStart(parsed.data.startsAt)

  const appointmentId = await getDb().transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(pg_catalog.hashtext('bicho_chique_agenda')::bigint)`)

    const petRows = await tx
      .select({ id: pets.id, size: pets.size, coat: pets.coat })
      .from(pets)
      .where(and(eq(pets.id, parsed.data.petId), eq(pets.clientId, clientId)))
      .limit(1)
    const pet = petRows[0]
    if (!pet) throw new AgendaError('pet não encontrado', 404)
    if (!isPorte(pet.size)) throw new AgendaError('porte do pet inválido', 400)
    const coat = parsed.data.coat ?? (pet.coat && isPelagem(pet.coat) ? pet.coat : null)
    if (parsed.data.coat && parsed.data.coat !== pet.coat) {
      await tx.update(pets).set({ coat: parsed.data.coat }).where(eq(pets.id, pet.id))
    }
    const quote = quoteSelection(parsed.data.serviceKeys, pet.size, coat)
    if (!quote.ok) {
      const text =
        quote.message === 'escolha ao menos um serviço'
          ? 'Nenhum serviço foi escolhido. Marque ao menos um banho, tosa ou pacote.'
          : quote.message === 'informe a pelagem para calcular o valor'
            ? 'Falta a pelagem. Sem ela o valor e a duração do serviço não fecham.'
            : 'Não foi possível calcular o serviço escolhido.'
      throw new AgendaError(text, 400)
    }
    const primary = [...quote.lines].sort((left, right) => right.durationMinutes - left.durationMinutes)[0]

    await ensureCatalogServices()
    const serviceRows = await tx
      .select()
      .from(services)
      .where(and(eq(services.catalogKey, primary.key), eq(services.active, true)))
      .limit(1)
    const service = serviceRows[0]
    if (!service) throw new AgendaError('serviço não encontrado', 404)

    const settingsRows = await tx.select().from(shopSettings).where(eq(shopSettings.id, 1)).limit(1)
    const settings = settingsRows[0]
    if (!settings) throw new AgendaError('não foi possível concluir. tente de novo.', 500)

    const occupied = quote.durationMinutes + settings.bufferMinutes
    const endsAt = await assertSlotFree(tx, start, occupied)

    const inserted = await tx
      .insert(appointments)
      .values({
        clientId,
        petId: parsed.data.petId,
        serviceId: service.id,
        startsAt: start.date,
        endsAt,
        status: 'marcado',
        priceCents: quote.totalCents,
        priceDetail: quote.lines.map((line) => line.name).join(' + '),
      })
      .returning({ id: appointments.id })
    const id = inserted[0]?.id
    if (!id) throw new AgendaError('não foi possível concluir. tente de novo.', 500)
    return id
  })

  return loadAppointment(clientId, appointmentId)
}

export async function cancelAppointment(clientId: string, appointmentId: string) {
  const current = await loadAppointment(clientId, appointmentId)
  if (current.status === 'cancelado') throw new AgendaError('este agendamento já está cancelado', 409)
  if (!current.canCancel) throw new AgendaError('só é possível cancelar até 24 horas antes', 403)

  const updated = await getDb()
    .update(appointments)
    .set({ status: 'cancelado' })
    .where(
      and(
        eq(appointments.id, appointmentId),
        eq(appointments.clientId, clientId),
        inArray(appointments.status, ['marcado', 'confirmado']),
      ),
    )
    .returning({ id: appointments.id })
  if (!updated[0]) throw new AgendaError('este agendamento já está cancelado', 409)
  return loadAppointment(clientId, appointmentId)
}

export type AdminAppointment = PublicAppointment & {
  client: { id: string; name: string; email: string }
  pet: PublicAppointment['pet'] & { size: 'micro' | 'pequeno' | 'medio' | 'grande' | 'xg' }
}

function toAdminAppointment(row: {
  id: string
  startsAt: Date
  endsAt: Date
  status: 'marcado' | 'confirmado' | 'cancelado'
  clientId: string
  clientName: string
  clientEmail: string
  petId: string
  petName: string
  petSize: 'micro' | 'pequeno' | 'medio' | 'grande' | 'xg'
  serviceId: string
  serviceName: string
  durationMinutes: number
}): AdminAppointment {
  return {
    ...toPublicAppointment({
      id: row.id,
      startsAt: row.startsAt,
      endsAt: row.endsAt,
      status: row.status,
      petId: row.petId,
      petName: row.petName,
      serviceId: row.serviceId,
      serviceName: row.serviceName,
      durationMinutes: row.durationMinutes,
    }),
    client: { id: row.clientId, name: row.clientName, email: row.clientEmail },
    pet: { id: row.petId, name: row.petName, size: row.petSize },
  }
}

const adminAppointmentSelect = {
  id: appointments.id,
  startsAt: appointments.startsAt,
  endsAt: appointments.endsAt,
  status: appointments.status,
  clientId: users.id,
  clientName: users.name,
  clientEmail: users.email,
  petId: pets.id,
  petName: pets.name,
  petSize: pets.size,
  serviceId: services.id,
  serviceName: services.name,
  durationMinutes: services.durationMinutes,
}

function adminAppointmentQuery() {
  return getDb()
    .select(adminAppointmentSelect)
    .from(appointments)
    .innerJoin(users, eq(users.id, appointments.clientId))
    .innerJoin(pets, eq(pets.id, appointments.petId))
    .innerJoin(services, eq(services.id, appointments.serviceId))
}

async function loadAdminAppointment(appointmentId: string) {
  if (!z.string().uuid().safeParse(appointmentId).success) {
    throw new AgendaError('agendamento não encontrado', 404)
  }
  const rows = await adminAppointmentQuery().where(eq(appointments.id, appointmentId)).limit(1)
  const row = rows[0]
  if (!row) throw new AgendaError('agendamento não encontrado', 404)
  return toAdminAppointment(row)
}

export async function listAgenda(view: string, date: string) {
  if (view !== 'dia' && view !== 'semana' && view !== 'mes') {
    throw new AgendaError('informe o dia, a semana ou o mês', 400)
  }
  const window = agendaWindow(view, date)
  if (!window) throw new AgendaError('data inválida', 400)
  const rows = await adminAppointmentQuery()
    .where(and(lt(appointments.startsAt, window.end), gt(appointments.endsAt, window.start)))
    .orderBy(
      sql`case ${appointments.status} when 'marcado' then 0 when 'confirmado' then 1 else 2 end`,
      asc(appointments.startsAt),
    )
  return {
    from: window.start,
    until: window.end,
    appointments: rows.map(toAdminAppointment),
  }
}

export async function listPublicDay(date: string) {
  const window = agendaWindow('dia', date)
  if (!window) throw new AgendaError('data inválida', 400)
  const weekday = saoPauloParts(new Date(`${date}T12:00:00-03:00`)).weekday
  if (!weekday) throw new AgendaError('data inválida', 400)
  const [rows, shifts] = await Promise.all([
    getDb()
      .select({
        startsAt: appointments.startsAt,
        endsAt: appointments.endsAt,
        status: appointments.status,
        petName: pets.name,
        serviceName: services.name,
      })
      .from(appointments)
      .innerJoin(pets, eq(pets.id, appointments.petId))
      .innerJoin(services, eq(services.id, appointments.serviceId))
      .where(
        and(
          inArray(appointments.status, ['marcado', 'confirmado']),
          lt(appointments.startsAt, window.end),
          gt(appointments.endsAt, window.start),
        ),
      )
      .orderBy(asc(appointments.startsAt)),
    getDb()
      .select({ startsAt: openingHours.startsAt, endsAt: openingHours.endsAt })
      .from(openingHours)
      .where(eq(openingHours.weekday, weekday))
      .orderBy(asc(openingHours.startsAt)),
  ])
  return {
    shifts: shifts.map((shift) => ({ startsAt: shift.startsAt.slice(0, 5), endsAt: shift.endsAt.slice(0, 5) })),
    slots: rows.map((row) => ({
      startsAt: row.startsAt,
      endsAt: row.endsAt,
      status: row.status,
      petName: row.petName,
      serviceName: row.serviceName,
    })),
  }
}

export async function listPublicMonth(date: string, clientId?: string | null) {
  const window = agendaWindow('mes', date)
  if (!window) throw new AgendaError('data inválida', 400)
  const rows = await getDb()
    .select({
      startsAt: appointments.startsAt,
      endsAt: appointments.endsAt,
      petName: pets.name,
      clientId: appointments.clientId,
    })
    .from(appointments)
    .innerJoin(pets, eq(pets.id, appointments.petId))
    .where(
      and(
        inArray(appointments.status, ['marcado', 'confirmado']),
        lt(appointments.startsAt, window.end),
        gt(appointments.endsAt, window.start),
      ),
    )
    .orderBy(asc(appointments.startsAt))
  return rows.map((row) => ({
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    petName: row.petName,
    mine: Boolean(clientId) && row.clientId === clientId,
  }))
}

export async function confirmAppointment(appointmentId: string) {
  const current = await loadAdminAppointment(appointmentId)
  if (current.status === 'confirmado') throw new AgendaError('este agendamento já está confirmado', 409)
  if (current.status === 'cancelado') throw new AgendaError('agendamento cancelado não pode ser confirmado', 409)
  const updated = await getDb()
    .update(appointments)
    .set({ status: 'confirmado' })
    .where(and(eq(appointments.id, appointmentId), eq(appointments.status, 'marcado')))
    .returning({ id: appointments.id })
  if (!updated[0]) throw new AgendaError('este agendamento já está confirmado', 409)
  return loadAdminAppointment(appointmentId)
}

export async function confirmAppointments(ids: string[]) {
  const unique = [...new Set(ids)]
  if (unique.length < 2) throw new AgendaError('escolha pelo menos dois horários', 400)
  if (unique.length > 100) throw new AgendaError('confirme no máximo 100 horários de cada vez', 400)
  if (unique.some((id) => !z.string().uuid().safeParse(id).success)) {
    throw new AgendaError('agendamento não encontrado', 404)
  }
  const updated = await getDb()
    .update(appointments)
    .set({ status: 'confirmado' })
    .where(and(inArray(appointments.id, unique), eq(appointments.status, 'marcado')))
    .returning({ id: appointments.id })
  if (updated.length === 0) throw new AgendaError('nenhum desses horários está pendente', 409)
  return { confirmed: updated.length }
}

export async function adminCancelAppointment(appointmentId: string) {
  const current = await loadAdminAppointment(appointmentId)
  if (current.status === 'cancelado') throw new AgendaError('este agendamento já está cancelado', 409)
  const updated = await getDb()
    .update(appointments)
    .set({ status: 'cancelado' })
    .where(
      and(eq(appointments.id, appointmentId), inArray(appointments.status, ['marcado', 'confirmado'])),
    )
    .returning({ id: appointments.id })
  if (!updated[0]) throw new AgendaError('este agendamento já está cancelado', 409)
  return loadAdminAppointment(appointmentId)
}

export async function rescheduleAppointment(appointmentId: string, startsAt: string) {
  if (!z.string().uuid().safeParse(appointmentId).success) {
    throw new AgendaError('agendamento não encontrado', 404)
  }
  const start = parseStart(startsAt)
  await getDb().transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(pg_catalog.hashtext('bicho_chique_agenda')::bigint)`)
    const currentRows = await tx.select().from(appointments).where(eq(appointments.id, appointmentId)).limit(1)
    const current = currentRows[0]
    if (!current) throw new AgendaError('agendamento não encontrado', 404)
    if (current.status === 'cancelado') throw new AgendaError('agendamento cancelado não pode ser remarcado', 409)

    const occupied = Math.max(1, Math.round((current.endsAt.getTime() - current.startsAt.getTime()) / 60_000))
    const endsAt = await assertSlotFree(tx, start, occupied, appointmentId)

    await tx
      .update(appointments)
      .set({ startsAt: start.date, endsAt })
      .where(eq(appointments.id, appointmentId))
  })
  return loadAdminAppointment(appointmentId)
}

'use client'

import { useEffect, useState } from 'react'
import { lojaApi, todayInShop } from './loja-api'

type Shift = { startsAt: string; endsAt: string }
type Slot = {
  startsAt: string
  endsAt: string
  status: 'marcado' | 'confirmado'
  petName: string
  serviceName: string
}

function shopClock(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value))
}

function shopMinutes(value: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(value))
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? '0')
  const hour = read('hour') === 24 ? 0 : read('hour')
  return hour * 60 + read('minute')
}

function shiftLabel(shifts: Shift[]) {
  if (shifts.length === 0) return 'Sem expediente'
  return shifts.map((shift) => `${shift.startsAt}–${shift.endsAt}`).join(' e ')
}

export function DayAgenda({ revision = 0 }: { revision?: number }) {
  const [shifts, setShifts] = useState<Shift[]>([])
  const [slots, setSlots] = useState<Slot[]>([])
  const [note, setNote] = useState('Carregando a agenda de hoje…')
  const today = todayInShop()

  useEffect(() => {
    const controller = new AbortController()
    setNote('Carregando a agenda de hoje…')
    void lojaApi<{ shifts: Shift[]; slots: Slot[] }>(`/api/vitrine/agenda?vista=dia&data=${today}`, {
      signal: controller.signal,
    })
      .then((body) => {
        setShifts(body.shifts)
        setSlots(body.slots)
        setNote('')
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return
        setShifts([])
        setSlots([])
        setNote(reason instanceof Error ? reason.message : 'não foi possível carregar a agenda de hoje')
      })
    return () => controller.abort()
  }, [today, revision])

  const morningShifts = shifts.filter((shift) => shift.startsAt < '12:00')
  const afternoonShifts = shifts.filter((shift) => shift.startsAt >= '12:00')
  const morning = slots.filter((slot) => shopMinutes(slot.startsAt) < 12 * 60)
  const afternoon = slots.filter((slot) => shopMinutes(slot.startsAt) >= 12 * 60)
  const title = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(`${today}T12:00:00-03:00`))

  return (
    <section className="section-card day-agenda">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Agenda de hoje</p>
          <h2>{title.charAt(0).toUpperCase() + title.slice(1)}</h2>
        </div>
      </div>
      {note ? <p className="day-empty">{note}</p> : null}
      {note ? null : (
        <div className="day-columns">
          <Column title="Manhã" range={shiftLabel(morningShifts)} slots={morning} closed={morningShifts.length === 0} />
          <Column title="Tarde" range={shiftLabel(afternoonShifts)} slots={afternoon} closed={afternoonShifts.length === 0} />
        </div>
      )}
    </section>
  )
}

function Column({
  title,
  range,
  slots,
  closed,
}: {
  title: string
  range: string
  slots: Slot[]
  closed: boolean
}) {
  return (
    <div className="day-column">
      <h3>{title}</h3>
      <p className="day-shift">{range}</p>
      {closed ? <p className="day-empty">A loja não abre neste turno.</p> : null}
      {!closed && slots.length === 0 ? <p className="day-empty">Nenhum horário marcado.</p> : null}
      {slots.length > 0 ? (
        <ul className="day-slots">
          {slots.map((slot) => (
            <li key={`${slot.startsAt}-${slot.petName}`}>
              <strong>
                {shopClock(slot.startsAt)}–{shopClock(slot.endsAt)}
              </strong>
              <span>
                {slot.serviceName} de {slot.petName}
              </span>
              <em>{slot.status}</em>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

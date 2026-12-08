'use client'

import { FormEvent, useEffect, useState, type ReactNode } from 'react'
import { CatalogView, ServiceQuote } from './CatalogView'
import { ShopCalendar } from './ShopCalendar'
import { NoticeDialog } from './NoticeDialog'
import { ShopWhen } from './ShopWhen'
import { formatBrl, isPelagem, isPorte, type Pelagem } from '@/lib/catalogo'
import { formatShop, lojaApi, shopInstant } from './loja-api'
import { DayAgenda } from './DayAgenda'
import { SiteHeader } from './SiteHeader'

type IconName =
  | 'calendar'
  | 'clock'
  | 'home'
  | 'paw'
  | 'message'
  | 'user'
  | 'bell'
  | 'sparkle'
  | 'shield'
  | 'leaf'
  | 'check'
  | 'plus'
  | 'arrow'
  | 'close'
  | 'send'
  | 'heart'

function Icon({
  name,
  size = 20,
  stroke = 1.8,
}: {
  name: IconName
  size?: number
  stroke?: number
}) {
  const paths: Record<IconName, ReactNode> = {
    calendar: (
      <>
        <path d="M6 2v4M18 2v4M3 9h18" />
        <rect x="3" y="4" width="18" height="18" rx="3" />
        <path d="m8 15 2.2 2.2L16 12" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3.5 2" />
      </>
    ),
    home: (
      <>
        <path d="m3 11 9-8 9 8" />
        <path d="M5.5 9.5V21h13V9.5M9 21v-7h6v7" />
      </>
    ),
    paw: (
      <>
        <ellipse cx="12" cy="16.5" rx="5.5" ry="4" />
        <ellipse cx="6" cy="10" rx="2" ry="2.7" />
        <ellipse cx="18" cy="10" rx="2" ry="2.7" />
        <ellipse cx="10" cy="6" rx="2" ry="2.7" />
        <ellipse cx="14.5" cy="6" rx="2" ry="2.7" />
      </>
    ),
    message: (
      <>
        <path d="M20 15a4 4 0 0 1-4 4H8l-5 3 1.3-5A7 7 0 0 1 3 13V8a4 4 0 0 1 4-4h9a4 4 0 0 1 4 4Z" />
        <path d="M8 11h.01M12 11h.01M16 11h.01" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
      </>
    ),
    bell: (
      <>
        <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 8h18c0-1-3-1-3-8Z" />
        <path d="M10 21h4" />
      </>
    ),
    sparkle: (
      <>
        <path d="m12 2 1.3 4.2L17 8l-3.7 1.8L12 14l-1.3-4.2L7 8l3.7-1.8Z" />
        <path d="m5 14 .8 2.2L8 17l-2.2.8L5 20l-.8-2.2L2 17l2.2-.8Z" />
      </>
    ),
    shield: (
      <>
        <path d="M12 22s8-3.7 8-10V5l-8-3-8 3v7c0 6.3 8 10 8 10Z" />
        <path d="m8.5 12 2.2 2.2 4.8-5" />
      </>
    ),
    leaf: (
      <>
        <path d="M20 3C11 3 5 7 5 14c0 3 2 6 5 7 1-7 4-11 10-15" />
        <path d="M4 22c1-5 5-9 11-12" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    plus: <path d="M12 5v14M5 12h14" />,
    arrow: (
      <>
        <path d="M5 12h14" />
        <path d="m14 7 5 5-5 5" />
      </>
    ),
    close: <path d="m6 6 12 12M18 6 6 18" />,
    send: (
      <>
        <path d="m22 2-7 20-4-9-9-4Z" />
        <path d="M22 2 11 13" />
      </>
    ),
    heart: (
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
    ),
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

type Tab = 'inicio' | 'valores' | 'agenda' | 'pets' | 'conta'

type User = {
  id: string
  role: 'client' | 'admin'
  name: string
  email: string
  phone: string | null
  cpfMasked: string | null
}

type Pet = {
  id: string
  name: string
  species: string
  breed: string
  size: 'micro' | 'pequeno' | 'medio' | 'grande' | 'xg'
  coat: 'curta' | 'media' | 'longa' | null
  hasPhoto: boolean
}

type Service = { id: string; name: string; durationMinutes: number }

type Appointment = {
  id: string
  startsAt: string
  endsAt: string
  status: 'marcado' | 'confirmado' | 'cancelado'
  canCancel: boolean
  pet: { id: string; name: string }
  service: { name: string; durationMinutes: number }
  priceCents: number | null
  priceDetail: string | null
}

function shopDayLabel(value: Date = new Date()) {
  const label = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(value)
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('inicio')
  const [bookingOpen, setBookingOpen] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const [dayLabel, setDayLabel] = useState('Cachoeirinha, RS')
  const [user, setUser] = useState<User | null>(null)
  const [pets, setPets] = useState<Pet[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [shopRevision, setShopRevision] = useState(0)

  const notify = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2600)
  }

  async function loadShop(current: User) {
    if (current.role !== 'client') {
      setPets([])
      setServices([])
      setAppointments([])
      return
    }
    const [petBody, serviceBody, agendaBody] = await Promise.all([
      lojaApi<{ pets: Pet[] }>('/api/pets'),
      lojaApi<{ services: Service[] }>('/api/servicos'),
      lojaApi<{ appointments: Appointment[] }>('/api/agendamentos'),
    ])
    setPets(petBody.pets)
    setServices(serviceBody.services)
    setAppointments(agendaBody.appointments)
  }

  useEffect(() => {
    setDayLabel(shopDayLabel())
    const params = new URLSearchParams(window.location.search)
    const aba = params.get('aba')
    if (aba === 'inicio' || aba === 'valores' || aba === 'agenda' || aba === 'pets' || aba === 'conta') {
      setActiveTab(aba)
    }
    if (params.get('marcar') === '1') setBookingOpen(true)
    void lojaApi<{ user: User }>('/api/conta/eu')
      .then(async (body) => {
        setUser(body.user)
        await loadShop(body.user)
      })
      .catch(() => setUser(null))
      .finally(() => setReady(true))
  }, [])

  function openBooking() {
    setError('')
    setBookingOpen(true)
  }

  async function refresh() {
    setShopRevision((value) => value + 1)
    if (!user || user.role !== 'client') return
    await loadShop(user)
  }

  return (
    <div className="min-h-screen bg-[#f7f5ef] text-[#24362f]">
      {toast && (
        <div className="toast">
          <Icon name="check" size={18} />
          {toast}
        </div>
      )}

      <SiteHeader
        current={activeTab}
        onNavigate={setActiveTab}
        onAccount={() => setActiveTab('conta')}
        onReserve={() => setActiveTab(user?.role === 'client' ? 'agenda' : 'conta')}
        onBook={openBooking}
        onLogout={() => {
          void lojaApi('/api/conta/sair', { method: 'POST' }).then(() => {
            setUser(null)
            setPets([])
            setAppointments([])
            setServices([])
            setActiveTab('inicio')
            setChatOpen(false)
          })
        }}
        user={user}
        ready={ready}
      />

      <main>
        {activeTab === 'inicio' && (
          <>
            <section className="welcome">
              <div>
                <p className="eyebrow">{dayLabel}</p>
                <h1>Cuidado no tempo do seu pet.</h1>
                <p>
                  {!ready
                    ? 'Carregando a conta…'
                    : user?.role === 'admin'
                      ? 'Olá. A operação dos horários fica na Agenda da loja.'
                      : user
                        ? `Olá, ${user.name.split(' ')[0]}. Seus horários ficam nesta conta.`
                        : 'Entre na sua conta para marcar o horário.'}
                </p>
              </div>
              <button className="primary-button desktop-only" onClick={openBooking}>
                <Icon name="plus" size={18} /> Novo agendamento
              </button>
            </section>

            <section className="section-card care-card">
              <p className="eyebrow">Antes de marcar</p>
              <h2>Serviços e valores</h2>
              <p>A agenda fica na aba Agenda. Aqui você consulta o catálogo 2026 e o valor de cada porte.</p>
              <div className="loja-acoes">
                <button className="primary-button" type="button" onClick={() => setActiveTab('valores')}>
                  Consultar a tabela
                </button>
                <a className="secondary-button" href="/loja">
                  Ver a loja
                </a>
              </div>
            </section>

            <DayAgenda revision={shopRevision} />

            <section className="reassurance">
              <div className="reassurance-icon">
                <Icon name="message" size={25} />
              </div>
              <div>
                <p className="eyebrow">Dúvida</p>
                <h2>Falar com a loja</h2>
                <p>
                  {!ready
                    ? 'Carregando a conta…'
                    : user?.role === 'client'
                      ? 'A resposta fica nesta conta.'
                      : user?.role === 'admin'
                        ? 'As conversas abrem na administração.'
                        : 'Sem conta, informe nome e telefone. A loja responde no WhatsApp.'}
                </p>
              </div>
              {!ready ? (
                <span className="account-muted">Carregando a conta…</span>
              ) : user?.role === 'admin' ? (
                <a href="/painel/conversas">
                  Ver as conversas <Icon name="arrow" size={17} />
                </a>
              ) : (
                <button onClick={() => setChatOpen(true)}>
                  {user ? 'Falar com a loja' : 'Deixar nome e telefone'} <Icon name="arrow" size={17} />
                </button>
              )}
            </section>
          </>
        )}

        {activeTab === 'valores' && <CatalogView onBook={openBooking} />}
        {activeTab === 'agenda' && (
          <AgendaView
            ready={ready}
            user={user}
            shopRevision={shopRevision}
            appointments={appointments}
            onNeedAccount={() => setActiveTab('conta')}
            onBook={openBooking}
            onCancel={async (id) => {
              setError('')
              try {
                await lojaApi(`/api/agendamentos/${id}/cancelar`, { method: 'POST' })
                await refresh()
                notify('Agendamento cancelado')
              } catch (reason) {
                setError(reason instanceof Error ? reason.message : 'não foi possível cancelar')
              }
            }}
            error={error}
          />
        )}
        {activeTab === 'pets' && (
          <PetView
            user={user}
            pets={pets}
            appointments={appointments}
            onNeedAccount={() => setActiveTab('conta')}
            onChanged={refresh}
            onCreate={async (event) => {
              event.preventDefault()
              setError('')
              const form = event.currentTarget
              const data = new FormData(form)
              try {
                await lojaApi('/api/pets', {
                  method: 'POST',
                  body: JSON.stringify({
                    name: String(data.get('name') ?? ''),
                    species: String(data.get('species') ?? ''),
                    breed: String(data.get('breed') ?? ''),
                    size: String(data.get('size') ?? ''),
                    coat: String(data.get('coat') ?? ''),
                  }),
                })
                form.reset()
                await refresh()
                notify('Pet cadastrado')
              } catch (reason) {
                setError(reason instanceof Error ? reason.message : 'não foi possível salvar o pet')
              }
            }}
            error={error}
          />
        )}
        {activeTab === 'conta' && (
          <AccountView
            user={user}
            onPets={() => setActiveTab('pets')}
            onUser={async (next) => {
              setUser(next)
              await loadShop(next)
              setActiveTab(next.role === 'admin' ? 'inicio' : 'agenda')
              notify(next.role === 'admin' ? 'Conta da loja aberta' : 'Conta aberta')
            }}
          />
        )}
      </main>

      {ready && user?.role === 'client' ? (
        <button className="chat-fab" onClick={() => setChatOpen(true)} aria-label="Falar com a loja">
          <Icon name="message" size={23} />
          <span>Falar com a loja</span>
        </button>
      ) : null}
      {ready && !user ? (
        <button className="chat-fab" onClick={() => setChatOpen(true)} aria-label="Deixar nome e telefone">
          <Icon name="message" size={23} />
          <span>Falar com a loja</span>
        </button>
      ) : null}

      {bookingOpen && (
        <BookingModal
          user={user}
          pets={pets}
          services={services}
          onClose={() => setBookingOpen(false)}
          onNeedAccount={() => {
            setBookingOpen(false)
            setActiveTab('conta')
          }}
          onNeedPet={() => {
            setBookingOpen(false)
            setActiveTab('pets')
          }}
          onBooked={async () => {
            setBookingOpen(false)
            await refresh()
            setActiveTab('agenda')
            notify('Horário marcado')
          }}
        />
      )}

      {chatOpen && user?.role !== 'admin' ? (
        <ChatPanel user={user} onClose={() => setChatOpen(false)} />
      ) : null}
    </div>
  )
}

function AgendaView({
  ready,
  user,
  shopRevision,
  appointments,
  onNeedAccount,
  onBook,
  onCancel,
  error,
}: {
  ready: boolean
  user: User | null
  shopRevision: number
  appointments: Appointment[]
  onNeedAccount: () => void
  onBook: () => void
  onCancel: (id: string) => Promise<void>
  error: string
}) {
  return (
    <div className="inner-page">
      <div className="page-title">
        <div>
          <p className="eyebrow">Sua conta</p>
          <h1>Agenda</h1>
          <p>Os horários marcados e confirmados ocupam a loja. Cancelar até 24 horas antes libera o intervalo.</p>
        </div>
        {user?.role === 'admin' ? (
          <a className="primary-button" href="/painel/agenda">
            Agenda da loja
          </a>
        ) : (
          <button className="primary-button" onClick={user?.role === 'client' ? onBook : onNeedAccount}>
            Novo agendamento
          </button>
        )}
      </div>
      <ShopCalendar revision={shopRevision} />
      {error && <p className="account-error">{error}</p>}
      {!ready && <p>Carregando a conta…</p>}
      {ready && !user && <p>Entre na conta para marcar ou cancelar um horário seu.</p>}
      {user?.role === 'admin' && (
        <p>
          Esta conta é da loja. Os horários da operação ficam na <a href="/painel/agenda">Agenda da loja</a>.
        </p>
      )}
      {user?.role === 'client' && appointments.length === 0 && <p>Nenhum agendamento.</p>}
      <div className="account-card">
        {appointments.map((item) => (
          <div className="account-row" key={item.id}>
            <p>
              {formatShop(item.startsAt)} · {item.pet.name} · {item.priceDetail || item.service.name}
              {item.priceCents != null ? ` · ${formatBrl(item.priceCents)}` : ''} · {item.status}
            </p>
            {item.canCancel && (
              <button className="secondary-button" onClick={() => void onCancel(item.id)}>
                Cancelar
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function PetView({
  user,
  pets,
  appointments,
  onNeedAccount,
  onChanged,
  onCreate,
  error,
}: {
  user: User | null
  pets: Pet[]
  appointments: Appointment[]
  onNeedAccount: () => void
  onChanged: () => Promise<void>
  onCreate: (event: FormEvent<HTMLFormElement>) => Promise<void>
  error: string
}) {
  const [openId, setOpenId] = useState<string | null>(null)
  const [photoVersion, setPhotoVersion] = useState<Record<string, number>>({})
  const [photoError, setPhotoError] = useState('')
  const openPet = pets.find((pet) => pet.id === openId) ?? null

  async function uploadPhoto(petId: string, file: File | undefined) {
    if (!file) return
    setPhotoError('')
    const body = new FormData()
    body.set('foto', file)
    try {
      const response = await fetch(`/api/pets/${petId}/foto`, { method: 'POST', body, credentials: 'same-origin' })
      const payload = (await response.json().catch(() => ({}))) as { error?: string }
      if (!response.ok) throw new Error(payload.error ?? 'não foi possível enviar a foto')
      setPhotoVersion((current) => ({ ...current, [petId]: Date.now() }))
      await onChanged()
    } catch (reason) {
      setPhotoError(reason instanceof Error ? reason.message : 'não foi possível enviar a foto')
    }
  }

  if (!user) {
    return (
      <div className="inner-page">
        <div className="page-title">
          <div>
            <p className="eyebrow">Ficha</p>
            <h1>Meus pets</h1>
            <p>A ficha fica na conta.</p>
          </div>
          <button className="primary-button" onClick={onNeedAccount}>
            Entrar
          </button>
        </div>
      </div>
    )
  }
  if (user.role === 'admin') {
    return (
      <div className="inner-page">
        <div className="page-title">
          <div>
            <h1>Meus pets</h1>
            <p>A ficha do cliente abre na administração.</p>
          </div>
        </div>
      </div>
    )
  }
  if (openPet) {
    const history = appointments
      .filter((item) => item.pet.id === openPet.id)
      .sort((left, right) => new Date(right.startsAt).getTime() - new Date(left.startsAt).getTime())
    return (
      <div className="inner-page">
        <div className="page-title">
          <div>
            <p className="eyebrow">Ficha do pet</p>
            <h1>{openPet.name}</h1>
            <p>
              {openPet.species} · {openPet.breed} · {openPet.size}
              {openPet.coat ? ` · pelagem ${openPet.coat}` : ''}
            </p>
          </div>
          <button className="secondary-button" type="button" onClick={() => setOpenId(null)}>
            Voltar
          </button>
        </div>
        {photoError ? <p className="account-error">{photoError}</p> : null}
        <article className="section-card pet-card">
          <div className="pet-photo">
            <PetPortrait pet={openPet} version={photoVersion[openPet.id] ?? 0} />
            <span>Ficha da conta</span>
          </div>
          <div className="pet-info">
            <div className="pet-title">
              <div>
                <p className="eyebrow">Meu pet</p>
                <h2>{openPet.name}</h2>
              </div>
              <span>
                {openPet.species} • {openPet.breed} • {openPet.size}
              </span>
            </div>
            <label className="secondary-button pet-photo-action">
              {openPet.hasPhoto ? 'Trocar foto' : 'Colocar foto'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0]
                  event.currentTarget.value = ''
                  void uploadPhoto(openPet.id, file)
                }}
              />
            </label>
          </div>
        </article>
        <section className="section-card">
          <h2>Histórico</h2>
          {history.length === 0 ? <p>Nenhum agendamento deste pet.</p> : null}
          {history.map((item) => (
            <p key={item.id}>
              {formatShop(item.startsAt)} · {item.service.name} · {item.service.durationMinutes} min
              {item.priceDetail ? ` · ${item.priceDetail}` : ''}
              {item.priceCents != null ? ` · ${formatBrl(item.priceCents)}` : ''} · {item.status}
            </p>
          ))}
        </section>
      </div>
    )
  }
  return (
    <div className="inner-page">
      <div className="page-title">
        <div>
          <p className="eyebrow">Ficha</p>
          <h1>Meus pets</h1>
          <p>Cada card abre a ficha, com a foto e o histórico de horários e serviços.</p>
        </div>
      </div>
      {error && <p className="account-error">{error}</p>}
      {photoError ? <p className="account-error">{photoError}</p> : null}
      {pets.length === 0 ? <p>Nenhum pet ainda.</p> : null}
      <div className="pet-list">
        {pets.map((pet) => (
          <article className="section-card pet-card" key={pet.id}>
            <button className="pet-photo pet-open" type="button" onClick={() => setOpenId(pet.id)}>
              <PetPortrait pet={pet} version={photoVersion[pet.id] ?? 0} />
              <span>Ficha da conta</span>
            </button>
            <div className="pet-info">
              <button className="pet-title pet-open" type="button" onClick={() => setOpenId(pet.id)}>
                <div>
                  <p className="eyebrow">Meu pet</p>
                  <h2>{pet.name}</h2>
                </div>
                <span>
                  {pet.species} • {pet.breed} • {pet.size}
                  {pet.coat ? ` • ${pet.coat}` : ''}
                </span>
              </button>
              <div className="pet-card-actions">
                <label className="secondary-button pet-photo-action">
                  {pet.hasPhoto ? 'Trocar foto' : 'Colocar foto'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => {
                      const file = event.currentTarget.files?.[0]
                      event.currentTarget.value = ''
                      void uploadPhoto(pet.id, file)
                    }}
                  />
                </label>
                <button type="button" onClick={() => setOpenId(pet.id)}>
                  Abrir ficha <Icon name="arrow" size={17} />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      <form className="account-card" onSubmit={(event) => void onCreate(event)}>
        <h2>Novo pet</h2>
        <div className="account-grid">
          <label>
            Nome
            <input name="name" required />
          </label>
          <label>
            Espécie
            <input name="species" required />
          </label>
          <label>
            Raça
            <input name="breed" required />
          </label>
          <label>
            Porte
            <select name="size" defaultValue="pequeno">
              <option value="micro">micro</option>
              <option value="pequeno">pequeno</option>
              <option value="medio">médio</option>
              <option value="grande">grande</option>
              <option value="xg">XG</option>
            </select>
          </label>
          <label>
            Pelagem
            <select name="coat" defaultValue="curta">
              <option value="curta">curta</option>
              <option value="media">média</option>
              <option value="longa">longa</option>
            </select>
          </label>
        </div>
        <button className="primary-button" type="submit">
          Salvar pet
        </button>
      </form>
    </div>
  )
}

function PetPortrait({ pet, version }: { pet: Pet; version: number }) {
  if (!pet.hasPhoto) {
    return <strong className="pet-photo-empty">{pet.name.slice(0, 1).toUpperCase()}</strong>
  }
  return <img src={`/api/pets/${pet.id}/foto?v=${version}`} alt="" />
}

function AccountView({
  user,
  onUser,
  onPets,
}: {
  user: User | null
  onUser: (user: User) => Promise<void>
  onPets: () => void
}) {
  const [mode, setMode] = useState<'entrar' | 'cadastrar'>('entrar')
  const [error, setError] = useState('')

  async function onAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const form = new FormData(event.currentTarget)
    const path = mode === 'entrar' ? '/api/conta/entrar' : '/api/conta/cadastro'
    const payload =
      mode === 'entrar'
        ? { email: String(form.get('email') ?? ''), password: String(form.get('password') ?? '') }
        : {
            name: String(form.get('name') ?? ''),
            email: String(form.get('email') ?? ''),
            phone: String(form.get('phone') ?? ''),
            cpf: String(form.get('cpf') ?? ''),
            address: String(form.get('address') ?? ''),
            password: String(form.get('password') ?? ''),
          }
    try {
      const body = await lojaApi<{ user: User }>(path, { method: 'POST', body: JSON.stringify(payload) })
      await onUser(body.user)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'não foi possível entrar')
    }
  }

  if (user) {
    return (
      <div className="inner-page">
        <div className="page-title">
          <div>
            <p className="eyebrow">Conta</p>
            <h1>{user.name}</h1>
            <p>
              {user.email}
              {user.cpfMasked ? ` · CPF ${user.cpfMasked}` : ''}
            </p>
          </div>
        </div>
        {user.role === 'admin' && (
          <a className="primary-button" href="/painel">
            Abrir a administração
          </a>
        )}
        {user.role === 'client' ? (
          <button className="primary-button phone-only" type="button" onClick={onPets}>
            Meus pets
          </button>
        ) : null}
      </div>
    )
  }

  return (
    <div className="inner-page">
      <div className="page-title">
        <div>
          <p className="eyebrow">{mode === 'entrar' ? 'Entrar' : 'Cadastro'}</p>
          <h1>{mode === 'entrar' ? 'Acesse sua conta' : 'Crie sua conta'}</h1>
          <p>O agendamento fica ligado ao e-mail e à senha.</p>
        </div>
      </div>
      <form className="account-card" onSubmit={(event) => void onAuth(event)}>
        {error && <p className="account-error">{error}</p>}
        {mode === 'cadastrar' && (
          <div className="account-grid">
            <label>
              Nome
              <input name="name" autoComplete="name" required />
            </label>
            <label>
              Telefone
              <input name="phone" autoComplete="tel" required />
            </label>
            <label>
              CPF
              <input name="cpf" inputMode="numeric" autoComplete="off" required />
            </label>
            <label>
              Endereço
              <input name="address" autoComplete="street-address" required />
            </label>
          </div>
        )}
        <div className="account-grid">
          <label>
            E-mail
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>
            Senha
            <input name="password" type="password" autoComplete={mode === 'entrar' ? 'current-password' : 'new-password'} required />
          </label>
        </div>
        <div className="account-actions">
          <button className="primary-button" type="submit">
            {mode === 'entrar' ? 'Entrar' : 'Cadastrar'}
          </button>
          <button
            className="secondary-button"
            type="button"
            onClick={() => {
              setError('')
              setMode(mode === 'entrar' ? 'cadastrar' : 'entrar')
            }}
          >
            {mode === 'entrar' ? 'Criar conta' : 'Já tenho conta'}
          </button>
        </div>
      </form>
    </div>
  )
}

function BookingModal({
  user,
  pets,
  services,
  onClose,
  onNeedAccount,
  onNeedPet,
  onBooked,
}: {
  user: User | null
  pets: Pet[]
  services: Service[]
  onClose: () => void
  onNeedAccount: () => void
  onNeedPet: () => void
  onBooked: () => Promise<void>
}) {
  const [error, setError] = useState('')
  const [petId, setPetId] = useState('')
  const [coat, setCoat] = useState<Pelagem | null>(null)
  const [selected, setSelected] = useState<string[]>([])
  const pet = pets.find((item) => item.id === petId) ?? null
  const porte = pet && isPorte(pet.size) ? pet.size : null
  function choosePet(id: string) {
    setPetId(id)
    const next = pets.find((item) => item.id === id)
    setCoat(next?.coat && isPelagem(next.coat) ? next.coat : null)
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const data = new FormData(event.currentTarget)
    try {
      await lojaApi('/api/agendamentos', {
        method: 'POST',
        body: JSON.stringify({
          petId,
          serviceKeys: selected,
          coat: coat ?? undefined,
          startsAt: shopInstant(String(data.get('startsAt') ?? '')),
        }),
      })
      await onBooked()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'não foi possível agendar')
    }
  }

  return (
    <>
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="modal">
        <button className="modal-close" onClick={onClose} aria-label="Fechar">
          <Icon name="close" />
        </button>
        <p className="eyebrow">Agendamento</p>
        {!user && (
          <div className="step-content">
            <h2>Entre para marcar o horário</h2>
            <p>O horário fica na conta, com o pet já cadastrado.</p>
            <button className="primary-button" onClick={onNeedAccount}>
              Entrar
            </button>
          </div>
        )}
        {user?.role === 'admin' && (
          <div className="step-content">
            <h2>A marcação é da conta do cliente</h2>
            <p>A loja confirma, remarca e cancela na administração.</p>
            <a className="primary-button" href="/painel/agenda">
              Agenda da loja
            </a>
          </div>
        )}
        {user?.role === 'client' && pets.length === 0 && (
          <div className="step-content">
            <h2>Cadastre um pet antes</h2>
            <button className="primary-button" onClick={onNeedPet}>
              Ir para os pets
            </button>
          </div>
        )}
        {user?.role === 'client' && pets.length > 0 && (
          <form className="step-content booking-form" onSubmit={(event) => void onSubmit(event)}>
            <h2>Escolha pet, serviço e minuto</h2>
            <p>O relógio é o da loja, em São Paulo. O serviço precisa terminar dentro de um turno.</p>
            <label>
              Pet
              <select name="petId" required value={petId} onChange={(event) => choosePet(event.target.value)}>
                <option value="" disabled>
                  escolha
                </option>
                {pets.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            {porte ? (
              <ServiceQuote
                porte={porte}
                coat={coat}
                selected={selected}
                onCoat={setCoat}
                onToggle={(key) =>
                  setSelected((current) =>
                    current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
                  )
                }
              />
            ) : null}
            <ShopWhen />
            <button className="primary-button" type="submit">
              Confirmar agendamento
            </button>
          </form>
        )}
      </div>
    </div>
    {error ? (
      <NoticeDialog title="Não foi possível marcar" message={error} onClose={() => setError('')} />
    ) : null}
    </>
  )
}

function ChatPanel({ user, onClose }: { user: User | null; onClose: () => void }) {
  const [messages, setMessages] = useState<{ id: string; sender: 'cliente' | 'loja'; body: string }[]>([])
  const [known, setKnown] = useState(Boolean(user))
  const [input, setInput] = useState('')
  const [error, setError] = useState('')

  async function load() {
    const body = await lojaApi<{
      conversation: { messages: { id: string; sender: 'cliente' | 'loja'; body: string }[] } | null
    }>('/api/conversas')
    if (body.conversation) {
      setMessages(body.conversation.messages)
      setKnown(true)
    }
  }

  useEffect(() => {
    void load().catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : 'não foi possível abrir a conversa')
    })
    if (!user) return
    const timer = window.setInterval(() => {
      void load().catch(() => undefined)
    }, 15000)
    return () => window.clearInterval(timer)
  }, [user])

  async function send(payload: { body: string; name?: string; phone?: string }) {
    if (!payload.body.trim()) return
    setError('')
    const result = await lojaApi<{
      conversation: { messages: { id: string; sender: 'cliente' | 'loja'; body: string }[] }
    }>('/api/conversas', { method: 'POST', body: JSON.stringify(payload) })
    setMessages(result.conversation.messages)
    setKnown(true)
    setInput('')
  }

  return (
    <div className="chat-panel">
      <div className="chat-header">
        <div className="online-avatar">
          <img src="/assets/bicho-chique-symbol.jpg" alt="" />
          <span></span>
        </div>
        <div>
          <strong>Equipe Bicho Chique</strong>
          <small>{user ? 'A resposta fica nesta conta.' : 'A loja responde no WhatsApp.'}</small>
        </div>
        <button onClick={onClose} aria-label="Fechar conversa">
          <Icon name="close" />
        </button>
      </div>
      <div className="chat-body">
        {error ? <p className="account-error">{error}</p> : null}
        {!user && !known ? (
          <form
            className="chat-form"
            onSubmit={(event) => {
              event.preventDefault()
              const data = new FormData(event.currentTarget)
              void send({
                name: String(data.get('name') ?? ''),
                phone: String(data.get('phone') ?? ''),
                body: String(data.get('body') ?? ''),
              }).catch((reason: unknown) => {
                setError(reason instanceof Error ? reason.message : 'não foi possível enviar')
              })
            }}
          >
            <p className="bot-message">Informe seu nome e telefone. A resposta chega no WhatsApp.</p>
            <label>
              Nome
              <input name="name" autoComplete="name" required />
            </label>
            <label>
              Telefone
              <input name="phone" autoComplete="tel" inputMode="tel" required />
            </label>
            <label>
              Mensagem
              <textarea name="body" required rows={3} />
            </label>
            <button className="primary-button" type="submit">
              Enviar
            </button>
          </form>
        ) : (
          <>
            <div className="bot-message">
              {user ? 'Escreva sua dúvida. A loja responde nesta conversa.' : 'Mensagem recebida. A loja responde no WhatsApp.'}
            </div>
            {messages.map((message) => (
              <div className={message.sender === 'cliente' ? 'user-message' : 'bot-message'} key={message.id}>
                {message.body}
              </div>
            ))}
          </>
        )}
      </div>
      {user || known ? (
        <form
          className="chat-input"
          onSubmit={(event) => {
            event.preventDefault()
            void send({ body: input }).catch((reason: unknown) => {
              setError(reason instanceof Error ? reason.message : 'não foi possível enviar')
            })
          }}
        >
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Escreva sua mensagem"
            aria-label="Mensagem"
          />
          <button aria-label="Enviar" type="submit">
            <Icon name="send" size={19} />
          </button>
        </form>
      ) : null}
    </div>
  )
}


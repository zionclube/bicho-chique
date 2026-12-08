'use client'

import { FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { SiteHeader } from '../../SiteHeader'
import { CalendarBoard, DayBoard, shiftDays, shiftMonth, shopDayKey } from '../../CalendarBoard'
import { incomingChats, unseenChats, type IncomingChat } from '../../chat-seen'
import { formatShop, lojaApi, shopInstant, todayInShop } from '../../loja-api'
import { NoticeDialog } from '../../NoticeDialog'
import { ShopStamp } from '../../ShopWhen'

type User = { id: string; role: 'client' | 'admin'; name: string }
type AgendaItem = {
  id: string
  startsAt: string
  endsAt: string
  status: string
  client: { name: string; email: string }
  pet: { name: string }
  service: { name: string }
}

function clockOf(value: string) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(value))
  let hour = Number(parts.find((part) => part.type === 'hour')?.value ?? '8')
  const minute = parts.find((part) => part.type === 'minute')?.value ?? '00'
  if (hour === 24) hour = 0
  return `${String(hour).padStart(2, '0')}:${minute.padStart(2, '0')}`
}

function dayLabel(iso: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return iso
  const local = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  const label = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }).format(local)
  return label.charAt(0).toUpperCase() + label.slice(1)
}

function agendaCaption(view: 'dia' | 'semana' | 'mes', date: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!match) return 'período inválido'
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const local = new Date(year, month - 1, day)
  if (view === 'mes') {
    const label = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(local)
    return label.charAt(0).toUpperCase() + label.slice(1)
  }
  if (view === 'dia') {
    const label = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full' }).format(local)
    return label.charAt(0).toUpperCase() + label.slice(1)
  }
  const sunday = new Date(year, month - 1, day - local.getDay())
  const saturday = new Date(year, month - 1, day - local.getDay() + 6)
  const format = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
  return `${format.format(sunday)} – ${format.format(saturday)}`
}

export default function AgendaPage() {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState<{ title: string; message: string } | null>(null)
  const [move, setMove] = useState<{ id: string; name: string; day: string; time: string } | null>(null)
  const [view, setView] = useState<'dia' | 'semana' | 'mes'>('mes')
  const [date, setDate] = useState(todayInShop)
  const [focusNow, setFocusNow] = useState(0)
  const [appointments, setAppointments] = useState<AgendaItem[]>([])
  const [picked, setPicked] = useState<string[]>([])
  const [agendaStatus, setAgendaStatus] = useState('')
  const [chatNotices, setChatNotices] = useState<IncomingChat[]>([])
  const agendaRequest = useRef(0)

  const loadAgenda = useCallback(async (nextView: 'dia' | 'semana' | 'mes', nextDate: string) => {
    const request = ++agendaRequest.current
    const caption = agendaCaption(nextView, nextDate)
    setError('')
    setAppointments([])
    setAgendaStatus(`Carregando ${caption}…`)
    try {
      const body = await lojaApi<{ appointments: AgendaItem[] }>(
        `/api/admin/agenda?visao=${nextView}&data=${nextDate}`,
      )
      if (request !== agendaRequest.current) return
      setAppointments(body.appointments)
      const count = body.appointments.length
      setAgendaStatus(
        count === 0 ? `Nenhum horário em ${caption}.` : `${count} ${count === 1 ? 'horário' : 'horários'} em ${caption}.`,
      )
    } catch (reason) {
      if (request !== agendaRequest.current) return
      setAgendaStatus('')
      setError(reason instanceof Error ? reason.message : 'não foi possível carregar a agenda')
    }
  }, [])

  useEffect(() => {
    void lojaApi<{ user: User }>('/api/conta/eu')
      .then((body) => setUser(body.user))
      .catch(() => setUser(null))
      .finally(() => setReady(true))
  }, [])

  useEffect(() => {
    if (user?.role !== 'admin') return
    void loadAgenda(view, date)
  }, [user, view, date, loadAgenda])

  useEffect(() => {
    if (user?.role !== 'admin') return
    let active = true
    async function watchChat() {
      const body = await lojaApi<{
        conversations: { name: string; messages: { id: string; sender: string; body: string }[] }[]
      }>('/api/admin/conversas')
      if (!active) return
      setChatNotices(unseenChats(incomingChats(body.conversations)))
    }
    void watchChat().catch(() => undefined)
    const timer = window.setInterval(() => {
      void watchChat().catch(() => undefined)
    }, 15000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [user])

  async function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      const body = await lojaApi<{ user: User }>('/api/conta/entrar', {
        method: 'POST',
        body: JSON.stringify({
          email: String(form.get('email') ?? ''),
          password: String(form.get('password') ?? ''),
        }),
      })
      setUser(body.user)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'não foi possível entrar')
    }
  }

  async function act(path: string, body?: unknown) {
    setNotice(null)
    try {
      await lojaApi(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined })
      await loadAgenda(view, date)
      return true
    } catch (reason) {
      setNotice({
        title: path.includes('/remarcar') ? 'Não foi possível remarcar' : 'Não foi possível concluir',
        message: reason instanceof Error ? reason.message : 'Não foi possível concluir.',
      })
      return false
    }
  }

  function onMoveDay(id: string, day: string) {
    const item = appointments.find((entry) => entry.id === id)
    if (!item || item.status === 'cancelado') return
    if (shopDayKey(item.startsAt) === day) return
    setMove({ id, name: item.pet.name, day, time: clockOf(item.startsAt) })
  }

  async function confirmMove() {
    if (!move) return
    const ok = await act(`/api/admin/agendamentos/${move.id}/remarcar`, {
      startsAt: shopInstant(`${move.day}T${move.time}`),
    })
    if (ok) setMove(null)
  }

  function step(direction: -1 | 1) {
    if (view === 'mes') setDate(shiftMonth(date, direction))
    else if (view === 'semana') setDate(shiftDays(date, direction * 7))
    else setDate(shiftDays(date, direction))
  }

  const pending = appointments.filter((item) => item.status === 'marcado')
  const pickedPending = picked.filter((id) => pending.some((item) => item.id === id))

  function togglePicked(id: string) {
    setPicked((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]))
  }

  function toggleAllPending() {
    setPicked(pickedPending.length === pending.length ? [] : pending.map((item) => item.id))
  }

  async function confirmPicked() {
    if (pickedPending.length < 2) return
    setNotice(null)
    try {
      const body = await lojaApi<{ confirmed: number }>('/api/admin/agendamentos/confirmar', {
        method: 'POST',
        body: JSON.stringify({ ids: pickedPending }),
      })
      setPicked([])
      await loadAgenda(view, date)
      setNotice({
        title: 'Horários confirmados',
        message: body.confirmed === 1 ? '1 horário foi confirmado.' : `${body.confirmed} horários foram confirmados.`,
      })
    } catch (reason) {
      setNotice({
        title: 'Não foi possível confirmar',
        message: reason instanceof Error ? reason.message : 'Não foi possível confirmar.',
      })
    }
  }

  function goToday() {
    setView('dia')
    setDate(todayInShop())
    setFocusNow((value) => value + 1)
  }

  async function onMoveHour(id: string, hour: number) {
    const item = appointments.find((entry) => entry.id === id)
    if (!item || item.status === 'cancelado') return
    const minute = clockOf(item.startsAt).slice(3, 5)
    const time = `${String(hour).padStart(2, '0')}:${minute}`
    if (shopDayKey(item.startsAt) === date && clockOf(item.startsAt) === time) return
    await act(`/api/admin/agendamentos/${id}/remarcar`, {
      startsAt: shopInstant(`${date}T${time}`),
    })
  }

  return (
    <div className="agenda-screen">
      <SiteHeader adminCurrent="agenda" chatCount={chatNotices.length} />
      <div className="agenda-screen-top">
        <div>
          <p className="eyebrow">Agenda da loja</p>
          <h1>{agendaCaption(view, date)}</h1>
        </div>
      </div>
      {user?.role === 'admin' && chatNotices.length > 0 ? (
        <aside className="chat-notice" aria-live="polite">
          <div>
            <strong>
              {chatNotices.length === 1 ? 'Nova mensagem no chat' : `${chatNotices.length} mensagens novas no chat`}
            </strong>
            <ul>
              {chatNotices.slice(0, 3).map((notice) => (
                <li key={notice.id}>
                  {notice.name}: {notice.body}
                </li>
              ))}
            </ul>
          </div>
          <a href="/painel/conversas">Abrir as conversas</a>
        </aside>
      ) : null}
      {!ready ? <p className="account-muted">Carregando…</p> : null}
      {error ? <p className="account-error">{error}</p> : null}
      {notice ? <NoticeDialog title={notice.title} message={notice.message} onClose={() => setNotice(null)} /> : null}
      {ready && !user ? (
        <section className="account-card agenda-login">
          <h2>Entrar na agenda</h2>
          <form className="account-grid" onSubmit={enter}>
            <label>
              E-mail
              <input name="email" type="email" required autoComplete="username" />
            </label>
            <label>
              Senha
              <input name="password" type="password" required autoComplete="current-password" />
            </label>
            <div className="account-actions">
              <button className="primary-button" type="submit">
                Entrar
              </button>
            </div>
          </form>
        </section>
      ) : null}
      {user && user.role !== 'admin' ? (
        <section className="account-card agenda-login">
          <h2>Agenda da loja</h2>
          <p>Esta página é da conta da administração.</p>
        </section>
      ) : null}
      {user?.role === 'admin' ? (
        <>
          <div className="agenda-toolbar">
            <div className="account-actions">
              <button className="secondary-button" type="button" onClick={() => step(-1)}>
                Anterior
              </button>
              <button className="secondary-button" type="button" onClick={goToday}>
                Hoje
              </button>
              <button className="secondary-button" type="button" onClick={() => step(1)}>
                Próximo
              </button>
            </div>
            <label>
              Visão
              <select value={view} onChange={(event) => setView(event.target.value as 'dia' | 'semana' | 'mes')}>
                <option value="dia">dia</option>
                <option value="semana">semana</option>
                <option value="mes">mês</option>
              </select>
            </label>
            <label>
              Data
              <ShopStamp date time={false} value={date} onChange={setDate} />
            </label>
            {agendaStatus ? <p>{agendaStatus}</p> : null}
          </div>
          <div className="agenda-screen-body">
            <div className={`agenda-board${view === 'mes' ? ' is-month' : ''}`}>
              {view === 'dia' ? (
                <>
                  <p className="account-muted">
                    Arraste um horário para outra hora. A hora acompanha o ponto onde soltar, mesmo sem marcação nessa linha.
                  </p>
                  <DayBoard
                    anchor={date}
                    focusNow={focusNow}
                    onMoveHour={(id, hour) => void onMoveHour(id, hour)}
                    events={appointments.map((item) => ({
                      id: item.id,
                      startsAt: item.startsAt,
                      endsAt: item.endsAt,
                      title: item.pet.name,
                      lines: [item.client.name, item.service.name, item.status],
                      draggable: item.status !== 'cancelado',
                    }))}
                  />
                </>
              ) : (
                <>
                  <p className="account-muted">Arraste um horário para outro dia. A tela seguinte pede o minuto.</p>
                  <CalendarBoard
                    mode={view === 'semana' ? 'semana' : 'mes'}
                    anchor={date}
                    onMove={onMoveDay}
                    events={appointments.map((item) => ({
                      id: item.id,
                      startsAt: item.startsAt,
                      endsAt: item.endsAt,
                      title: item.pet.name,
                      lines: [item.client.name, item.client.email, item.service.name, item.status],
                      draggable: item.status !== 'cancelado',
                    }))}
                  />
                </>
              )}
            </div>
            <aside className="agenda-details">
              <h2>Horários</h2>
              {pending.length > 1 ? (
                <div className="agenda-confirm-bar">
                  <label className="agenda-pick">
                    <input
                      type="checkbox"
                      checked={pickedPending.length === pending.length}
                      onChange={toggleAllPending}
                    />
                    Pendentes deste período
                  </label>
                  <button
                    className="primary-button"
                    type="button"
                    disabled={pickedPending.length < 2}
                    onClick={() => void confirmPicked()}
                  >
                    {pickedPending.length < 2 ? 'Confirmar selecionados' : `Confirmar ${pickedPending.length} horários`}
                  </button>
                </div>
              ) : null}
              {appointments.length === 0 ? <p>Nenhum horário neste período.</p> : null}
              {appointments.map((item) => (
                <div className={`account-row${item.status === 'marcado' ? ' agenda-row' : ''}`} key={item.id}>
                  {item.status === 'marcado' ? (
                    <label className="agenda-pick">
                      <input
                        type="checkbox"
                        checked={picked.includes(item.id)}
                        aria-label={`Selecionar ${item.pet.name}`}
                        onChange={() => togglePicked(item.id)}
                      />
                    </label>
                  ) : null}
                  <div>
                  <p>
                    {formatShop(item.startsAt)} – {formatShop(item.endsAt)}
                    <br />
                    {item.pet.name} · {item.client.name}
                    <br />
                    {item.client.email}
                    <br />
                    {item.service.name} · {item.status}
                  </p>
                  <div className="account-actions">
                    {item.status === 'marcado' ? (
                      <button className="secondary-button" type="button" onClick={() => void act(`/api/admin/agendamentos/${item.id}/confirmar`)}>
                        Confirmar
                      </button>
                    ) : null}
                    {item.status !== 'cancelado' ? (
                      <button className="secondary-button" type="button" onClick={() => void act(`/api/admin/agendamentos/${item.id}/cancelar`)}>
                        Cancelar
                      </button>
                    ) : null}
                  </div>
                  </div>
                </div>
              ))}
              <h2>Remarcar</h2>
              <form
                className="account-grid"
                onSubmit={(event) => {
                  event.preventDefault()
                  const form = new FormData(event.currentTarget)
                  void act(`/api/admin/agendamentos/${String(form.get('id') ?? '')}/remarcar`, {
                    startsAt: shopInstant(String(form.get('startsAt') ?? '')),
                  })
                }}
              >
                <label>
                  Agendamento
                  <select name="id" required defaultValue="">
                    <option value="" disabled>
                      escolha
                    </option>
                    {appointments
                      .filter((item) => item.status !== 'cancelado')
                      .map((item) => (
                        <option value={item.id} key={item.id}>
                          {formatShop(item.startsAt)} · {item.pet.name}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  Novo horário da loja
                  <ShopStamp name="startsAt" required />
                </label>
                <button className="primary-button" type="submit">
                  Remarcar
                </button>
              </form>
            </aside>
          </div>
        </>
      ) : null}
      {move ? (
        <div className="modal-backdrop">
          <div className="modal move-modal" role="dialog" aria-labelledby="move-title">
            <h2 id="move-title">Escolha o horário</h2>
            <p className="notice-copy">
              {move.name} passa para {dayLabel(move.day)}. O dia já está escolhido. Ajuste o minuto e confirme.
            </p>
            <label>
              Horário
              <ShopStamp date={false} startOpen="hora" value={move.time} onChange={(time) => setMove({ ...move, time })} />
            </label>
            <div className="account-actions">
              <button className="primary-button" type="button" onClick={() => void confirmMove()}>
                Remarcar
              </button>
              <button className="secondary-button" type="button" onClick={() => setMove(null)}>
                Voltar
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

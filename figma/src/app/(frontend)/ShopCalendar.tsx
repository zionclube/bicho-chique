'use client'

import { useEffect, useRef, useState } from 'react'
import { CalendarBoard, shiftDays, shiftMonth, shopClock, shopDayKey, weekCells } from './CalendarBoard'
import { lojaApi, todayInShop } from './loja-api'

type Slot = { startsAt: string; endsAt: string; petName: string; mine?: boolean }

const weekdayShort = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

function dayHeading(iso: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return iso
  const local = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  const label = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(local)
  return label.charAt(0).toUpperCase() + label.slice(1)
}

function weekdayOf(iso: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return 0
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])).getDay()
}

export function ShopCalendar({ revision = 0 }: { revision?: number }) {
  const [anchor, setAnchor] = useState(todayInShop)
  const [phoneDay, setPhoneDay] = useState(todayInShop)
  const [phoneView, setPhoneView] = useState<'semana' | 'mes'>('semana')
  const [slots, setSlots] = useState<Slot[]>([])
  const [note, setNote] = useState('Carregando a agenda da loja…')
  const [edge, setEdge] = useState<{ month: string; slots: Slot[]; note: string }>({ month: '', slots: [], note: '' })
  const requestRef = useRef(0)
  const phoneMonth = phoneDay.slice(0, 7)
  const anchorMonth = anchor.slice(0, 7)

  useEffect(() => {
    const request = ++requestRef.current
    const controller = new AbortController()
    setNote('Carregando a agenda da loja…')
    void lojaApi<{ slots: Slot[] }>(`/api/vitrine/agenda?data=${anchor}`, { signal: controller.signal })
      .then((body) => {
        if (request !== requestRef.current) return
        setSlots(body.slots)
        setNote(body.slots.length === 0 ? 'Nenhum horário marcado neste mês.' : '')
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted || request !== requestRef.current) return
        setSlots([])
        setNote(reason instanceof Error ? reason.message : 'não foi possível carregar a agenda da loja')
      })
    return () => controller.abort()
  }, [anchor, revision])

  useEffect(() => {
    if (phoneMonth === anchorMonth) return
    const controller = new AbortController()
    const month = phoneMonth
    setEdge({ month, slots: [], note: 'Carregando a agenda da loja…' })
    void lojaApi<{ slots: Slot[] }>(`/api/vitrine/agenda?data=${month}-01`, { signal: controller.signal })
      .then((body) => {
        setEdge({ month, slots: body.slots, note: '' })
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return
        setEdge({
          month,
          slots: [],
          note: reason instanceof Error ? reason.message : 'não foi possível carregar a agenda da loja',
        })
      })
    return () => controller.abort()
  }, [phoneMonth, anchorMonth, revision])

  const title = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(
    new Date(Number(anchor.slice(0, 4)), Number(anchor.slice(5, 7)) - 1, 1),
  )

  return (
    <section className={`section-card shop-calendar${phoneView === 'mes' ? ' phone-month' : ''}`}>
      <div className="section-heading">
        <div>
          <p className="eyebrow">Agenda da loja</p>
          <h2>{title.charAt(0).toUpperCase() + title.slice(1)}</h2>
        </div>
        <div className="account-actions month-nav">
          <button className="secondary-button" type="button" onClick={() => setAnchor(shiftMonth(anchor, -1))}>
            Mês anterior
          </button>
          <button className="secondary-button" type="button" onClick={() => setAnchor(shiftMonth(anchor, 1))}>
            Próximo mês
          </button>
        </div>
        <div className="phone-view-toggle" role="group" aria-label="Visualização">
          <button
            type="button"
            className={phoneView === 'semana' ? 'is-selected' : ''}
            aria-pressed={phoneView === 'semana'}
            onClick={() => {
              setPhoneDay(anchor)
              setPhoneView('semana')
            }}
          >
            Semana
          </button>
          <button
            type="button"
            className={phoneView === 'mes' ? 'is-selected' : ''}
            aria-pressed={phoneView === 'mes'}
            onClick={() => {
              setAnchor(phoneDay)
              setPhoneView('mes')
            }}
          >
            Mês
          </button>
        </div>
        <div className="phone-week-nav">
          <button className="secondary-button" type="button" onClick={() => setPhoneDay(shiftDays(phoneDay, -7))}>
            Semana anterior
          </button>
          <button className="secondary-button" type="button" onClick={() => setPhoneDay(shiftDays(phoneDay, 7))}>
            Próxima semana
          </button>
        </div>
      </div>
      <p>Os horários ocupados mostram o pet e a hora. Os seus ficam em destaque. Nome, contato e serviço ficam só na administração.</p>
      {note ? <p className="shop-month-note">{note}</p> : null}
      <PhoneWeek
        day={phoneDay}
        today={todayInShop()}
        slots={phoneMonth === anchorMonth ? slots : edge.month === phoneMonth ? edge.slots : []}
        note={phoneMonth === anchorMonth ? note : edge.month === phoneMonth ? edge.note : 'Carregando a agenda da loja…'}
        onPick={setPhoneDay}
      />
      <CalendarBoard
        mode="mes"
        anchor={anchor}
        events={slots.map((slot, index) => ({
          id: `${slot.startsAt}-${index}`,
          startsAt: slot.startsAt,
          endsAt: slot.endsAt,
          title: slot.petName,
          lines: [],
          mine: slot.mine,
        }))}
      />
    </section>
  )
}

function PhoneWeek({
  day,
  today,
  slots,
  note,
  onPick,
}: {
  day: string
  today: string
  slots: Slot[]
  note: string
  onPick: (day: string) => void
}) {
  const loading = note.startsWith('Carregando')
  const failed = Boolean(note) && !loading && !note.startsWith('Nenhum')
  const daySlots = slots.filter((slot) => shopDayKey(slot.startsAt) === day)
  return (
    <div className="phone-agenda">
      <div className="phone-week">
        {weekCells(day).map((cell) => (
          <button
            key={cell.iso}
            type="button"
            className={cell.iso === day ? 'is-selected' : cell.iso === today ? 'is-today' : ''}
            aria-pressed={cell.iso === day}
            onClick={() => onPick(cell.iso)}
          >
            <small>{weekdayShort[weekdayOf(cell.iso)]}</small>
            <strong>{cell.label}</strong>
          </button>
        ))}
      </div>
      <h3>{dayHeading(day)}</h3>
      {loading ? <p>Carregando a agenda da loja…</p> : null}
      {failed ? <p>{note}</p> : null}
      {!loading && !failed && daySlots.length === 0 ? <p>Nenhum horário neste dia.</p> : null}
      {daySlots.length > 0 ? (
        <ul className="phone-day-list">
          {daySlots.map((slot) => (
            <li className={slot.mine ? 'is-mine' : undefined} key={`${slot.startsAt}-${slot.petName}`}>
              <strong>
                {shopClock(slot.startsAt)}–{shopClock(slot.endsAt)}
              </strong>
              <span>{slot.petName}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

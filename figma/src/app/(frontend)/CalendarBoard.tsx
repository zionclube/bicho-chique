'use client'

import { useEffect, useRef, useState } from 'react'
import { todayInShop } from './loja-api'

export type CalendarEvent = {
  id: string
  startsAt: string
  endsAt: string
  title: string
  lines: string[]
  draggable?: boolean
  mine?: boolean
}

const weekdayLabels = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

export function shopDayKey(value: string) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value))
}

export function shopClock(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value))
}

export function shopMinutes(value: string) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(value))
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? '0')
  const hour = read('hour') === 24 ? 0 : read('hour')
  return hour * 60 + read('minute')
}

function parseDate(anchor: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(anchor)
  if (!match) return null
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) }
}

function isoFrom(date: Date) {
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function monthCells(anchor: string) {
  const parsed = parseDate(anchor)
  if (!parsed) return []
  const first = new Date(parsed.year, parsed.month - 1, 1)
  const offset = first.getDay()
  const start = new Date(parsed.year, parsed.month - 1, 1 - offset)
  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(start)
    day.setDate(start.getDate() + index)
    return {
      iso: isoFrom(day),
      label: day.getDate(),
      inMonth: day.getMonth() === parsed.month - 1,
    }
  })
}

export function weekCells(anchor: string) {
  const parsed = parseDate(anchor)
  if (!parsed) return []
  const local = new Date(parsed.year, parsed.month - 1, parsed.day)
  const sunday = new Date(parsed.year, parsed.month - 1, parsed.day - local.getDay())
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(sunday)
    day.setDate(sunday.getDate() + index)
    return { iso: isoFrom(day), label: day.getDate(), inMonth: true }
  })
}

export function shiftDays(anchor: string, days: number) {
  const parsed = parseDate(anchor)
  if (!parsed) return anchor
  const next = new Date(parsed.year, parsed.month - 1, parsed.day + days)
  return isoFrom(next)
}

export function shiftMonth(anchor: string, delta: number) {
  const parsed = parseDate(anchor)
  if (!parsed) return anchor
  const next = new Date(parsed.year, parsed.month - 1 + delta, 1)
  return isoFrom(next)
}

export function CalendarBoard({
  mode,
  anchor,
  events,
  onMove,
}: {
  mode: 'mes' | 'semana'
  anchor: string
  events: CalendarEvent[]
  onMove?: (id: string, day: string) => void
}) {
  const [over, setOver] = useState<string | null>(null)
  const today = todayInShop()
  const cells = mode === 'mes' ? monthCells(anchor) : weekCells(anchor)
  const byDay = new Map<string, CalendarEvent[]>()
  for (const event of events) {
    const key = shopDayKey(event.startsAt)
    const list = byDay.get(key) ?? []
    list.push(event)
    byDay.set(key, list)
  }

  return (
    <div className={`calendar-board ${mode === 'semana' ? 'calendar-week' : ''}`}>
      {weekdayLabels.map((label) => (
        <div className="calendar-weekday" key={label}>
          {label}
        </div>
      ))}
      {cells.map((cell) => (
        <div
          className={`${cell.inMonth ? 'calendar-day' : 'calendar-day outside'}${cell.iso === anchor ? ' is-selected' : ''}${cell.iso === today ? ' is-today' : ''}${over === cell.iso ? ' drop' : ''}`}
          key={cell.iso}
          onDragOver={(event) => {
            if (!onMove) return
            event.preventDefault()
            setOver(cell.iso)
          }}
          onDrop={(event) => {
            if (!onMove) return
            event.preventDefault()
            const id = event.dataTransfer.getData('text/plain')
            setOver(null)
            if (id) onMove(id, cell.iso)
          }}
        >
          <strong>{cell.label}</strong>
          {(byDay.get(cell.iso) ?? []).map((event) => (
            <article
              className={`calendar-event${event.mine ? ' is-mine' : ''}`}
              key={event.id}
              draggable={Boolean(onMove && event.draggable)}
              onDragStart={(drag) => {
                drag.dataTransfer.setData('text/plain', event.id)
                drag.dataTransfer.effectAllowed = 'move'
              }}
              onDragEnd={() => setOver(null)}
            >
              <span>
                {shopClock(event.startsAt)}–{shopClock(event.endsAt)}
              </span>
              <b>{event.title}</b>
              {event.lines.map((line, index) => (
                <small key={`${event.id}-${index}`}>{line}</small>
              ))}
            </article>
          ))}
        </div>
      ))}
    </div>
  )
}

const hourHeight = 56
const dayStart = 8 * 60
const dayEnd = 18 * 60

function padHour(value: number) {
  return String(value).padStart(2, '0')
}

function dayRange(events: CalendarEvent[]) {
  let start = dayStart
  let end = dayEnd
  for (const event of events) {
    const from = shopMinutes(event.startsAt)
    const until = shopMinutes(event.endsAt)
    start = Math.min(start, Math.floor(from / 60) * 60)
    end = Math.max(end, Math.ceil(until / 60) * 60)
  }
  start = Math.max(0, start)
  end = Math.min(24 * 60, Math.max(end, start + 60))
  return { start, end }
}

export function DayBoard({
  anchor,
  events,
  onMoveHour,
  focusNow = 0,
}: {
  anchor: string
  events: CalendarEvent[]
  onMoveHour?: (id: string, hour: number) => void
  focusNow?: number
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const [over, setOver] = useState<number | null>(null)
  const visible = events.filter((event) => shopDayKey(event.startsAt) === anchor)
  const range = dayRange(visible)
  const startHour = range.start / 60
  const endHour = range.end / 60
  const hours = Array.from({ length: endHour - startHour + 1 }, (_, index) => startHour + index)
  const today = todayInShop()
  const now = anchor === today ? shopMinutes(new Date().toISOString()) : null

  useEffect(() => {
    const node = scroller.current
    if (!node || anchor !== todayInShop()) return
    const current = shopMinutes(new Date().toISOString())
    node.scrollTop = Math.max(0, ((current - range.start) / 60) * hourHeight - 80)
  }, [anchor, focusNow, range.start])

  function hourAt(clientY: number) {
    const node = scroller.current
    if (!node) return null
    const y = clientY - node.getBoundingClientRect().top + node.scrollTop
    const hour = startHour + Math.floor(y / hourHeight)
    return Math.min(endHour, Math.max(startHour, hour))
  }

  const placed = visible
    .map((event) => ({
      event,
      start: shopMinutes(event.startsAt),
      end: shopMinutes(event.endsAt),
    }))
    .sort((left, right) => left.start - right.start || left.end - right.end)
  const columnEnds: number[] = []
  const laid = placed.map((item) => {
    let column = columnEnds.findIndex((end) => end <= item.start)
    if (column < 0) {
      column = columnEnds.length
      columnEnds.push(item.end)
    } else columnEnds[column] = item.end
    return { ...item, column }
  })
  const columns = Math.max(1, columnEnds.length)

  return (
    <div
      className="day-board"
      ref={scroller}
      onDragOver={(event) => {
        if (!onMoveHour) return
        event.preventDefault()
        setOver(hourAt(event.clientY))
      }}
      onDrop={(event) => {
        if (!onMoveHour) return
        event.preventDefault()
        const id = event.dataTransfer.getData('text/plain')
        const hour = hourAt(event.clientY)
        setOver(null)
        if (id && hour != null) onMoveHour(id, hour)
      }}
    >
      {hours.map((hour) => (
        <div className={`day-row${over === hour ? ' drop' : ''}`} key={hour}>
          <time>{padHour(hour)}:00</time>
          <div className="day-lane" />
        </div>
      ))}
      {now != null && now >= range.start && now <= range.end ? (
        <div className="day-now" style={{ top: ((now - range.start) / 60) * hourHeight }} />
      ) : null}
      <div className="day-overlay" style={{ height: hours.length * hourHeight }}>
        {laid.map(({ event, start, end, column }) => (
          <article
            className={`day-block${event.draggable ? '' : ' is-still'}`}
            key={event.id}
            style={{
              top: ((start - range.start) / 60) * hourHeight + 2,
              height: Math.max(28, ((end - start) / 60) * hourHeight - 4),
              left: `calc(${(column / columns) * 100}% + 6px)`,
              width: `calc(${100 / columns}% - 12px)`,
            }}
            draggable={Boolean(onMoveHour && event.draggable)}
            onDragStart={(drag) => {
              drag.dataTransfer.setData('text/plain', event.id)
              drag.dataTransfer.effectAllowed = 'move'
            }}
            onDragEnd={() => setOver(null)}
          >
            <span>
              {shopClock(event.startsAt)}–{shopClock(event.endsAt)}
            </span>
            <b>{event.title}</b>
            {event.lines.slice(0, 2).map((line, index) => (
              <small key={`${event.id}-${index}`}>{line}</small>
            ))}
          </article>
        ))}
      </div>
    </div>
  )
}

'use client'

import { useEffect, useRef, useState } from 'react'

const rowHeight = 36
const weekdays = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

function shopNow() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date())
  const read = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  let hour = Number(read('hour'))
  if (hour === 24) hour = 0
  let minute = Math.ceil(Number(read('minute')) / 5) * 5
  let date = `${read('year')}-${read('month')}-${read('day')}`
  if (minute === 60) {
    minute = 0
    hour += 1
  }
  if (hour === 24) {
    hour = 0
    const [year, month, day] = date.split('-').map(Number)
    const next = new Date(year, month - 1, day + 1)
    date = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`
  }
  return {
    date,
    time: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
  }
}

function pad(value: number) {
  return String(value).padStart(2, '0')
}

function daysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate()
}

function showDate(iso: string) {
  const [year, month, day] = iso.split('-')
  return `${day}/${month}/${year.slice(2)}`
}

function monthTitle(year: number, month: number) {
  const title = new Date(year, month - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  return title.charAt(0).toUpperCase() + title.slice(1)
}

function Wheel({
  values,
  value,
  onChange,
}: {
  values: string[]
  value: string
  onChange: (value: string) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const skip = useRef(false)
  const timer = useRef(0)

  const signature = values.join('|')
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const index = Math.max(0, values.indexOf(value))
    skip.current = true
    node.scrollTop = index * rowHeight
  }, [value, signature])

  function settle() {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      const node = ref.current
      if (!node) return
      if (skip.current) {
        skip.current = false
        return
      }
      const index = Math.min(values.length - 1, Math.max(0, Math.round(node.scrollTop / rowHeight)))
      const next = values[index]
      if (next && next !== value) onChange(next)
    }, 80)
  }

  return (
    <div className="time-wheel" ref={ref} onScroll={settle}>
      <div className="time-wheel-pad" />
      {values.map((item) => (
        <button
          key={item}
          type="button"
          className={item === value ? 'is-current' : ''}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ))}
      <div className="time-wheel-pad" />
    </div>
  )
}

function MonthCalendar({ value, onChange }: { value: string; onChange: (iso: string) => void }) {
  const [year, month, day] = value.split('-').map(Number)
  const [cursor, setCursor] = useState({ year, month })

  useEffect(() => {
    setCursor({ year, month })
  }, [year, month])

  const first = new Date(cursor.year, cursor.month - 1, 1).getDay()
  const count = daysInMonth(cursor.year, cursor.month)
  const cells = [...Array.from({ length: first }, () => null), ...Array.from({ length: count }, (_, index) => index + 1)]

  function move(delta: number) {
    const next = new Date(cursor.year, cursor.month - 1 + delta, 1)
    setCursor({ year: next.getFullYear(), month: next.getMonth() + 1 })
  }

  return (
    <div className="shop-calendar" aria-label="Escolher a data">
      <div className="shop-calendar-head">
        <button type="button" aria-label="Mês anterior" onClick={() => move(-1)}>
          ‹
        </button>
        <strong>{monthTitle(cursor.year, cursor.month)}</strong>
        <button type="button" aria-label="Próximo mês" onClick={() => move(1)}>
          ›
        </button>
      </div>
      <div className="shop-calendar-grid">
        {weekdays.map((item) => (
          <span key={item}>{item}</span>
        ))}
        {cells.map((item, index) =>
          item == null ? (
            <span key={`vazio-${index}`} />
          ) : (
            <button
              key={item}
              type="button"
              className={cursor.year === year && cursor.month === month && item === day ? 'is-current' : ''}
              onClick={() => onChange(`${cursor.year}-${pad(cursor.month)}-${pad(item)}`)}
            >
              {item}
            </button>
          ),
        )}
      </div>
    </div>
  )
}

function TimeWheels({
  time,
  onChange,
}: {
  time: string
  onChange: (time: string) => void
}) {
  const [hour = '08', minute = '00'] = time.split(':')
  const hours = Array.from({ length: 24 }, (_, index) => pad(index))
  const baseMinutes = Array.from({ length: 12 }, (_, index) => pad(index * 5))
  const minutes = minute && !baseMinutes.includes(minute) ? [...baseMinutes, minute].sort() : baseMinutes
  return (
    <div className="time-wheels" aria-label="Escolher a hora">
      <Wheel values={hours} value={hour} onChange={(next) => onChange(`${next}:${minute || '00'}`)} />
      <Wheel values={minutes} value={minute || '00'} onChange={(next) => onChange(`${hour || '08'}:${next}`)} />
    </div>
  )
}

export function ShopStamp({
  name,
  value,
  onChange,
  date = true,
  time = true,
  required = false,
  allowEmpty = false,
  startOpen = null,
}: {
  name?: string
  value?: string
  onChange?: (value: string) => void
  date?: boolean
  time?: boolean
  required?: boolean
  allowEmpty?: boolean
  startOpen?: 'data' | 'hora' | null
}) {
  const initial = shopNow()
  const controlled = value !== undefined
  const [innerDate, setInnerDate] = useState(initial.date)
  const [innerTime, setInnerTime] = useState(time && !allowEmpty ? initial.time : '')
  const [open, setOpen] = useState<'data' | 'hora' | null>(startOpen)

  const parsedDate = controlled
    ? value.includes('T')
      ? value.slice(0, 10)
      : value.includes('-')
        ? value
        : innerDate
    : innerDate
  const parsedTime = controlled
    ? value.includes('T')
      ? value.slice(11, 16)
      : value.includes(':')
        ? value.slice(0, 5)
        : ''
    : innerTime

  function emit(nextDate: string, nextTime: string) {
    if (!controlled) {
      setInnerDate(nextDate)
      setInnerTime(nextTime)
    }
    if (!onChange) return
    if (date && time) onChange(nextTime ? `${nextDate}T${nextTime}` : '')
    else if (date) onChange(nextDate)
    else onChange(nextTime)
  }

  const hidden = date && time ? (parsedTime ? `${parsedDate}T${parsedTime}` : '') : date ? parsedDate : parsedTime

  return (
    <div className={`shop-when shop-stamp${date && time ? '' : ' shop-stamp-single'}`}>
      {name ? <input name={name} type="hidden" value={hidden} required={required} /> : null}
      <div className={`shop-when-row${allowEmpty && parsedTime ? ' has-clear' : ''}`}>
        {date ? (
          <button type="button" className={open === 'data' ? 'is-current' : ''} onClick={() => setOpen(open === 'data' ? null : 'data')}>
            {showDate(parsedDate)}
          </button>
        ) : null}
        {time ? (
          <button type="button" className={open === 'hora' ? 'is-current' : ''} onClick={() => setOpen(open === 'hora' ? null : 'hora')}>
            {parsedTime || '--:--'}
          </button>
        ) : null}
        {allowEmpty && parsedTime ? (
          <button type="button" onClick={() => emit(parsedDate, '')}>
            Limpar
          </button>
        ) : null}
      </div>
      {open === 'data' ? (
        <MonthCalendar
          value={parsedDate}
          onChange={(next) => {
            emit(next, parsedTime)
            setOpen(null)
          }}
        />
      ) : null}
      {open === 'hora' ? <TimeWheels time={parsedTime || '08:00'} onChange={(next) => emit(parsedDate, next)} /> : null}
    </div>
  )
}

export function ShopWhen() {
  const initial = shopNow()
  const [date, setDate] = useState(initial.date)
  const [time, setTime] = useState(initial.time)
  const [open, setOpen] = useState<'data' | 'hora' | null>('hora')

  return (
    <div className="shop-when">
      <input name="startsAt" type="hidden" value={`${date}T${time}`} />
      <div className="shop-when-row">
        <span>Início</span>
        <button type="button" className={open === 'data' ? 'is-current' : ''} onClick={() => setOpen(open === 'data' ? null : 'data')}>
          {showDate(date)}
        </button>
        <button type="button" className={open === 'hora' ? 'is-current' : ''} onClick={() => setOpen(open === 'hora' ? null : 'hora')}>
          {time}
        </button>
      </div>
      {open === 'data' ? <MonthCalendar value={date} onChange={(next) => { setDate(next); setOpen(null) }} /> : null}
      {open === 'hora' ? <TimeWheels time={time} onChange={setTime} /> : null}
    </div>
  )
}

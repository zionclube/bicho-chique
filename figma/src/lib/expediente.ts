export type ShiftRow = { weekday: number; startsAt: string; endsAt: string }

export type ExpedienteInput = {
  firstStarts: string
  firstEnds: string
  secondStarts: string
  secondEnds: string
  weekdays: number[]
}

export type ExpedienteIssue =
  | { kind: 'time' }
  | { kind: 'order'; message: string }
  | { kind: 'days' }
  | { kind: 'second' }
  | { kind: 'overlap'; lines: string[] }

const weekdayName = ['', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo']
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/

export function clock(value: string) {
  return value.slice(0, 5)
}

export function toMinutes(value: string) {
  const [hour, minute] = clock(value).split(':').map(Number)
  return hour * 60 + minute
}

function rangesOverlap(leftStart: string, leftEnd: string, rightStart: string, rightEnd: string) {
  return toMinutes(leftStart) < toMinutes(rightEnd) && toMinutes(rightStart) < toMinutes(leftEnd)
}

function turnsOf(item: ExpedienteInput) {
  const turns = [{ startsAt: item.firstStarts, endsAt: item.firstEnds }]
  if (item.secondStarts || item.secondEnds) turns.push({ startsAt: item.secondStarts, endsAt: item.secondEnds })
  return turns
}

export function groupShifts(shifts: ShiftRow[]): ExpedienteInput[] {
  const byDay = new Map<number, string[]>()
  for (const shift of shifts) {
    const list = byDay.get(shift.weekday) ?? []
    list.push(`${clock(shift.startsAt)}-${clock(shift.endsAt)}`)
    byDay.set(shift.weekday, list)
  }
  const groups = new Map<string, number[]>()
  for (const [weekday, pairs] of byDay) {
    const key = [...pairs].sort().join('|')
    const days = groups.get(key) ?? []
    days.push(weekday)
    groups.set(key, days)
  }
  const result: ExpedienteInput[] = []
  for (const [key, weekdays] of groups) {
    const pairs = key.split('|').filter(Boolean).map((item) => {
      const [startsAt, endsAt] = item.split('-')
      return { startsAt, endsAt }
    })
    weekdays.sort((left, right) => left - right)
    for (let index = 0; index < pairs.length; index += 2) {
      const first = pairs[index]
      const second = pairs[index + 1]
      result.push({
        firstStarts: first.startsAt,
        firstEnds: first.endsAt,
        secondStarts: second?.startsAt ?? '',
        secondEnds: second?.endsAt ?? '',
        weekdays: [...weekdays],
      })
    }
  }
  result.sort((left, right) => left.weekdays[0] - right.weekdays[0] || left.firstStarts.localeCompare(right.firstStarts))
  return result
}

export function expandExpedientes(items: ExpedienteInput[]): ShiftRow[] {
  const rows: ShiftRow[] = []
  for (const item of items) {
    const days = [...new Set(item.weekdays)].sort((left, right) => left - right)
    for (const weekday of days) {
      for (const turn of turnsOf(item)) {
        if (!turn.startsAt || !turn.endsAt) continue
        rows.push({ weekday, startsAt: clock(turn.startsAt), endsAt: clock(turn.endsAt) })
      }
    }
  }
  return rows
}

export function checkExpedientes(items: ExpedienteInput[]): ExpedienteIssue | null {
  for (const item of items) {
    if (!timePattern.test(item.firstStarts) || !timePattern.test(item.firstEnds)) return { kind: 'time' }
    const secondTouched = Boolean(item.secondStarts || item.secondEnds)
    if (secondTouched && (!timePattern.test(item.secondStarts) || !timePattern.test(item.secondEnds))) return { kind: 'second' }
    if (item.weekdays.length === 0) return { kind: 'days' }
    if (item.weekdays.some((day) => !Number.isInteger(day) || day < 1 || day > 7)) return { kind: 'days' }
    if (toMinutes(item.firstStarts) >= toMinutes(item.firstEnds)) {
      return { kind: 'order', message: 'O primeiro turno precisa terminar depois de começar.' }
    }
    if (secondTouched && toMinutes(item.secondStarts) >= toMinutes(item.secondEnds)) {
      return { kind: 'order', message: 'O segundo turno precisa terminar depois de começar.' }
    }
  }

  const shifts = expandExpedientes(items)
  const lines: string[] = []
  for (let index = 0; index < shifts.length; index += 1) {
    for (let other = index + 1; other < shifts.length; other += 1) {
      const left = shifts[index]
      const right = shifts[other]
      if (left.weekday !== right.weekday) continue
      if (!rangesOverlap(left.startsAt, left.endsAt, right.startsAt, right.endsAt)) continue
      lines.push(
        `${weekdayName[left.weekday]}: ${left.startsAt}–${left.endsAt} cruza ${right.startsAt}–${right.endsAt}.`,
      )
    }
  }
  if (lines.length === 0) return null
  return { kind: 'overlap', lines: lines.slice(0, 8) }
}

export function issueMessage(issue: ExpedienteIssue) {
  if (issue.kind === 'time') return 'Informe o começo e o fim do primeiro turno.'
  if (issue.kind === 'second') return 'Preencha o começo e o fim do segundo turno, ou deixe os dois em branco.'
  if (issue.kind === 'days') return 'Marque ao menos um dia da semana.'
  if (issue.kind === 'order') return issue.message
  return issue.lines.join(' ')
}

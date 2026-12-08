import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkExpedientes, expandExpedientes, groupShifts } from './expediente.ts'

const week = [1, 2, 3, 4, 5].flatMap((weekday) => [
  { weekday, startsAt: '08:00:00', endsAt: '12:00:00' },
  { weekday, startsAt: '13:30:00', endsAt: '18:00:00' },
])

test('a semana atual vira um expediente de dois turnos', () => {
  const grouped = groupShifts(week)
  assert.equal(grouped.length, 1)
  assert.deepEqual(grouped[0], {
    firstStarts: '08:00',
    firstEnds: '12:00',
    secondStarts: '13:30',
    secondEnds: '18:00',
    weekdays: [1, 2, 3, 4, 5],
  })
})

test('turnos que só se encostam não se sobrepõem', () => {
  const issue = checkExpedientes([
    {
      firstStarts: '08:00',
      firstEnds: '12:00',
      secondStarts: '12:00',
      secondEnds: '18:00',
      weekdays: [1],
    },
  ])
  assert.equal(issue, null)
})

test('o mesmo dia em dois expedientes abre a sobreposição', () => {
  const issue = checkExpedientes([
    {
      firstStarts: '08:00',
      firstEnds: '12:00',
      secondStarts: '13:30',
      secondEnds: '18:00',
      weekdays: [1, 2, 3, 4, 5],
    },
    {
      firstStarts: '10:00',
      firstEnds: '14:00',
      secondStarts: '15:00',
      secondEnds: '19:00',
      weekdays: [5, 6],
    },
  ])
  assert.equal(issue?.kind, 'overlap')
  if (issue?.kind === 'overlap') {
    assert.ok(issue.lines.some((line) => line.startsWith('sexta:')))
    assert.equal(issue.lines.some((line) => line.startsWith('sábado:')), false)
  }
})

test('dias diferentes com o mesmo horário convivem', () => {
  const items = [
    {
      firstStarts: '08:00',
      firstEnds: '12:00',
      secondStarts: '13:30',
      secondEnds: '18:00',
      weekdays: [1, 2, 3, 4, 5],
    },
    {
      firstStarts: '09:00',
      firstEnds: '13:00',
      secondStarts: '',
      secondEnds: '',
      weekdays: [6],
    },
  ]
  assert.equal(checkExpedientes(items), null)
  assert.equal(expandExpedientes(items).length, 11)
})

test('dois turnos do mesmo expediente não podem cruzar', () => {
  const issue = checkExpedientes([
    {
      firstStarts: '08:00',
      firstEnds: '13:00',
      secondStarts: '12:00',
      secondEnds: '18:00',
      weekdays: [3],
    },
  ])
  assert.equal(issue?.kind, 'overlap')
})

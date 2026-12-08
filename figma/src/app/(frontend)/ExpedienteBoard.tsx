'use client'

import { useEffect, useState } from 'react'
import {
  checkExpedientes,
  type ExpedienteInput,
  issueMessage,
} from '@/lib/expediente'
import { lojaApi } from './loja-api'
import { ShopStamp } from './ShopWhen'

type Draft = ExpedienteInput & { id: string }

const dayChoices = [
  { value: 7, label: 'dom' },
  { value: 1, label: 'seg' },
  { value: 2, label: 'ter' },
  { value: 3, label: 'qua' },
  { value: 4, label: 'qui' },
  { value: 5, label: 'sex' },
  { value: 6, label: 'sáb' },
]

let nextDraftId = 0

function localId() {
  nextDraftId += 1
  return `expediente-${nextDraftId}`
}

function blankDraft(): Draft {
  return {
    id: localId(),
    firstStarts: '08:00',
    firstEnds: '12:00',
    secondStarts: '13:30',
    secondEnds: '18:00',
    weekdays: [],
  }
}

function withId(item: ExpedienteInput): Draft {
  return { ...item, id: localId() }
}

export function ExpedienteBoard({
  initial,
  onSaved,
}: {
  initial: ExpedienteInput[]
  onSaved: (expedientes: ExpedienteInput[]) => void
}) {
  const [drafts, setDrafts] = useState<Draft[]>(() => initial.map(withId))
  const [notice, setNotice] = useState<{ text: string; tone: 'ok' | 'bad' } | null>(null)
  const [overlap, setOverlap] = useState<string[] | null>(null)
  const [saving, setSaving] = useState(false)
  const incoming = JSON.stringify(initial)

  useEffect(() => {
    setDrafts((JSON.parse(incoming) as ExpedienteInput[]).map(withId))
  }, [incoming])

  function update(id: string, patch: Partial<ExpedienteInput>) {
    setNotice(null)
    setDrafts((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }

  function toggleDay(id: string, day: number) {
    setNotice(null)
    setDrafts((current) =>
      current.map((item) => {
        if (item.id !== id) return item
        const weekdays = item.weekdays.includes(day)
          ? item.weekdays.filter((value) => value !== day)
          : [...item.weekdays, day].sort((left, right) => left - right)
        return { ...item, weekdays }
      }),
    )
  }

  async function save(next = drafts) {
    setNotice(null)
    const payload = next.map(({ firstStarts, firstEnds, secondStarts, secondEnds, weekdays }) => ({
      firstStarts,
      firstEnds,
      secondStarts,
      secondEnds,
      weekdays,
    }))
    const issue = checkExpedientes(payload)
    if (issue?.kind === 'overlap') {
      setOverlap(issue.lines)
      return
    }
    if (issue) {
      setNotice({ text: issueMessage(issue), tone: 'bad' })
      return
    }
    setSaving(true)
    try {
      const saved = await lojaApi<{ expedientes: ExpedienteInput[] }>('/api/admin/expediente', {
        method: 'PUT',
        body: JSON.stringify({ expedientes: payload }),
      })
      onSaved(saved.expedientes)
      setNotice({
        text: saved.expedientes.length === 0 ? 'A loja ficou sem expediente.' : 'Expediente salvo.',
        tone: 'ok',
      })
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : 'não foi possível salvar o expediente'
      if (message.includes('cruza')) setOverlap(message.split(/(?<=\.)\s+/).filter(Boolean))
      else setNotice({ text: message, tone: 'bad' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="account-card">
      <h2>Expediente</h2>
      <p>Adicione um horário, com o primeiro turno, o segundo turno e os dias em que ele vale. Os horários não podem se cruzar.</p>
      {notice ? <p className={notice.tone === 'ok' ? 'account-note' : 'account-error'}>{notice.text}</p> : null}
      <div className="expediente-list">
        {drafts.length === 0 ? <p>Nenhum expediente. A loja fica fechada até você salvar um horário.</p> : null}
        {drafts.map((item, index) => (
          <article className="expediente-card" key={item.id}>
            <div className="expediente-head">
              <h3>Expediente {index + 1}</h3>
              <button className="secondary-button" type="button" onClick={() => setDrafts(drafts.filter((entry) => entry.id !== item.id))}>
                Remover
              </button>
            </div>
            <div>
              <p className="expediente-label">Primeiro turno</p>
              <div className="turno-pair">
                <label>
                  Começa
                  <ShopStamp date={false} value={item.firstStarts} onChange={(firstStarts) => update(item.id, { firstStarts })} />
                </label>
                <label>
                  Termina
                  <ShopStamp date={false} value={item.firstEnds} onChange={(firstEnds) => update(item.id, { firstEnds })} />
                </label>
              </div>
            </div>
            <div>
              <p className="expediente-label">Segundo turno</p>
              <div className="turno-pair">
                <label>
                  Começa
                  <ShopStamp
                    date={false}
                    allowEmpty
                    value={item.secondStarts}
                    onChange={(secondStarts) => update(item.id, { secondStarts })}
                  />
                </label>
                <label>
                  Termina
                  <ShopStamp date={false} allowEmpty value={item.secondEnds} onChange={(secondEnds) => update(item.id, { secondEnds })} />
                </label>
              </div>
            </div>
            <div>
              <p className="expediente-label">Dias</p>
              <div className="day-pills" role="group" aria-label={`Dias do expediente ${index + 1}`}>
                {dayChoices.map((day) => {
                  const selected = item.weekdays.includes(day.value)
                  return (
                    <button
                      key={day.value}
                      type="button"
                      className={selected ? 'day-pill is-current' : 'day-pill'}
                      aria-pressed={selected}
                      onClick={() => toggleDay(item.id, day.value)}
                    >
                      {day.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="account-actions">
        <button className="secondary-button" type="button" onClick={() => setDrafts([...drafts, blankDraft()])}>
          Adicionar expediente
        </button>
        <button className="primary-button" type="button" disabled={saving} onClick={() => void save()}>
          {saving ? 'Salvando…' : 'Salvar'}
        </button>
      </div>
      {overlap ? (
        <div className="modal-backdrop" role="presentation" onClick={() => setOverlap(null)}>
          <div
            className="modal expediente-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="expediente-overlap-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="expediente-overlap-title">Horários sobrepostos</h2>
            <p>Esse expediente cruza outro horário. Ajuste o turno ou os dias e salve de novo.</p>
            <ul>
              {overlap.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <div className="account-actions">
              <button className="primary-button" type="button" onClick={() => setOverlap(null)}>
                Ajustar
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}

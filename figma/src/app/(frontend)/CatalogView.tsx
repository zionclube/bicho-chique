'use client'

import {
  catalogGroups,
  catalogItems,
  formatBrl,
  noteOf,
  pelagemLabel,
  pelagens,
  porteLabel,
  portes,
  priceOf,
  quoteSelection,
  type Pelagem,
  type Porte,
} from '@/lib/catalogo'

export function CatalogView({ onBook }: { onBook?: () => void }) {
  return (
    <div className="inner-page price-page">
      <div className="page-title">
        <div>
          <p className="eyebrow">Catálogo 2026</p>
          <h1>Serviços e valores</h1>
          <p>
            Cada atendimento segue o porte e a pelagem do pet. Pelagem curta vai até 2 dedos, média de 2 a 4, longa
            acima de 4. Micro até 4 kg, pequeno até 12 kg, médio até 19 kg, grande até 30 kg e XG acima de 30 kg.
          </p>
        </div>
        {onBook ? (
          <button className="primary-button" type="button" onClick={onBook}>
            Marcar horário
          </button>
        ) : null}
      </div>
      {catalogGroups.map((group) => (
        <section className="section-card price-group" key={group.id}>
          <div className="section-heading">
            <h2>{group.title}</h2>
          </div>
          <div className="price-board">
          {catalogItems
            .filter((item) => item.group === group.id)
            .map((item) => (
              <article className={item.needsCoat ? 'price-item price-item-wide' : 'price-item'} key={item.key}>
                <header>
                  <h3>{item.name}</h3>
                  <p>{item.detail}</p>
                </header>
                {item.needsCoat ? (
                  <div className="price-coats">
                    {pelagens.map((coat) => (
                      <table key={coat}>
                        <caption>{pelagemLabel[coat]}</caption>
                        <tbody>
                          {portes.map((porte) => (
                            <tr key={porte}>
                              <th>{porteLabel[porte]}</th>
                              <td>{formatBrl(priceOf(item, porte, coat) ?? 0)}</td>
                              {item.note ? <td>{formatBrl(noteOf(item, porte, coat) ?? 0)}</td> : null}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ))}
                  </div>
                ) : (
                  <table>
                    <tbody>
                      {portes.map((porte) => (
                        <tr key={porte}>
                          <th>{porteLabel[porte]}</th>
                          <td>{formatBrl(priceOf(item, porte, null) ?? 0)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

export function ServiceQuote({
  porte,
  coat,
  selected,
  onCoat,
  onToggle,
}: {
  porte: Porte
  coat: Pelagem | null
  selected: string[]
  onCoat: (coat: Pelagem) => void
  onToggle: (key: string) => void
}) {
  const quote = quoteSelection(selected, porte, coat)
  return (
    <div className="service-quote">
      <section className="quote-card">
        <p>Porte {porteLabel[porte]}. O valor usa a pelagem escolhida.</p>
        <label>
          Pelagem
          <select value={coat ?? ''} onChange={(event) => onCoat(event.target.value as Pelagem)} required>
            <option value="" disabled>
              escolha
            </option>
            {pelagens.map((item) => (
              <option key={item} value={item}>
                {pelagemLabel[item]}
              </option>
            ))}
          </select>
        </label>
      </section>
      {catalogGroups.map((group) => (
        <section className="quote-card" key={group.id}>
          <h3>{group.title}</h3>
          <div className="quote-list">
            {catalogItems
              .filter((item) => item.group === group.id)
              .map((item) => {
                const cents = priceOf(item, porte, item.needsCoat ? coat : null)
                const active = selected.includes(item.key)
                return (
                  <label className={active ? 'quote-option is-current' : 'quote-option'} key={item.key}>
                    <input type="checkbox" checked={active} onChange={() => onToggle(item.key)} />
                    <span>
                      <strong>{item.name}</strong>
                      <em>{item.detail}</em>
                    </span>
                    <b>{cents != null ? formatBrl(cents) : 'Pelagem'}</b>
                  </label>
                )
              })}
          </div>
        </section>
      ))}
      <p className={quote.ok ? 'quote-total quote-card' : 'quote-total quote-card quote-total-wait'}>
        {quote.ok
          ? `Total ${formatBrl(quote.totalCents)} · ${quote.lines.map((line) => line.name).join(' + ')} · ${quote.durationMinutes} min`
          : quote.message}
      </p>
    </div>
  )
}

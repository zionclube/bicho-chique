import { LojaArte } from '../../LojaArte'
import { LojaTopo } from '../../LojaTopo'
import { carregarVitrine } from '@/lib/loja-produtos'
import { formatPreco } from '@/lib/produtos'

export const dynamic = 'force-dynamic'

export default async function NaPetPage() {
  const usados = (await carregarVitrine()).filter((item) => item.usadoNaLoja)
  return (
    <div className="min-h-screen bg-[#f7f5ef] text-[#24362f]">
      <LojaTopo atual="produto" />
      <main className="loja-main loja-ficha">
        <p className="loja-voltar">
          <a href="/loja">← Loja</a>
        </p>
        <div className="loja-intro">
          <p className="eyebrow">No banho da casa</p>
          <h1>O que a Bicho Chique usa no pet.</h1>
          <p>
            Estes itens estão no balcão e também no banho. O shampoo muda quando a pele é sensível. Colônia só entra se
            o tutor pedir. O resto do catálogo, brinquedo e comida, não faz parte do atendimento.
          </p>
        </div>
        <ul className="loja-usados">
          {usados.map((item) => (
            <li key={item.slug}>
              <a href={`/loja/${item.slug}`}>
                {item.imagemCard ? (
                  <img className="loja-foto" src={item.imagemCard} alt="" />
                ) : (
                  <LojaArte slug={item.slug} categoria={item.categoria} nome="" />
                )}
                <span>
                  <strong>{item.nome}</strong>
                  <em>{item.usoNaLoja}</em>
                  <span>
                    {item.medida} · {formatPreco(item.precoCentavos)}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </main>
    </div>
  )
}

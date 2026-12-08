import { notFound } from 'next/navigation'
import { LojaArte } from '../../LojaArte'
import { LojaTopo } from '../../LojaTopo'
import { carregarVitrine, vitrinePorSlug, type ProdutoVitrine } from '@/lib/loja-produtos'
import { categoriaLabel, formatPreco, produtoPorSlug, produtos } from '@/lib/produtos'

export const dynamic = 'force-dynamic'

function estatico(slug: string): ProdutoVitrine | null {
  const item = produtoPorSlug(slug)
  if (!item) return null
  return { ...item, id: item.slug, ativo: true, imagemCard: null, imagens: [] }
}

export default async function ProdutoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  let item: ProdutoVitrine | null = null
  let vitrine: ProdutoVitrine[] = []
  try {
    item = await vitrinePorSlug(slug)
    vitrine = await carregarVitrine()
  } catch {
    item = estatico(slug)
    vitrine = produtos.map((produto) => ({ ...produto, id: produto.slug, ativo: true, imagemCard: null, imagens: [] }))
  }
  if (!item) notFound()
  const fotos = [...item.imagens].sort((a, b) => Number(b.card) - Number(a.card))
  const relacionados = vitrine.filter((outro) => outro.categoria === item.categoria && outro.slug !== item.slug).slice(0, 4)
  return (
    <div className="min-h-screen bg-[#f7f5ef] text-[#24362f]">
      <LojaTopo atual="produto" />
      <main className="loja-main loja-ficha">
        <p className="loja-voltar">
          <a href="/loja">← Loja</a>
        </p>
        <article className="loja-produto">
          <div className="loja-produto-fotos">
            {fotos.length > 0 ? (
              fotos.map((foto) => <img key={foto.id} src={foto.url} alt={foto.card ? item.nome : ''} />)
            ) : (
              <LojaArte slug={item.slug} categoria={item.categoria} nome={item.nome} />
            )}
          </div>
          <div>
            <p className="eyebrow">{categoriaLabel[item.categoria]}</p>
            <h1>{item.nome}</h1>
            <p className="loja-medida">{item.medida}</p>
            <p className="loja-preco">{formatPreco(item.precoCentavos)}</p>
            {item.descricao.map((paragrafo) => (
              <p key={paragrafo}>{paragrafo}</p>
            ))}
            {item.usadoNaLoja ? (
              <p className="loja-nota">
                A Bicho Chique usa este produto no banho. {item.usoNaLoja}{' '}
                <a href="/loja/na-pet">Ver os outros do atendimento.</a>
              </p>
            ) : null}
          </div>
        </article>
        {relacionados.length > 0 ? (
          <section className="loja-relacionados">
            <h2>Na mesma prateleira</h2>
            <ul>
              {relacionados.map((outro) => (
                <li key={outro.slug}>
                  <a href={`/loja/${outro.slug}`}>
                    {outro.imagemCard ? (
                      <img className="loja-foto" src={outro.imagemCard} alt="" />
                    ) : (
                      <LojaArte slug={outro.slug} categoria={outro.categoria} nome="" />
                    )}
                    <strong>{outro.nome}</strong>
                    <span>{formatPreco(outro.precoCentavos)}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </main>
    </div>
  )
}

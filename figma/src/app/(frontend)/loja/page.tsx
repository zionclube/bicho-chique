import { LojaGaleria } from '../LojaGaleria'
import { LojaTopo } from '../LojaTopo'
import { carregarVitrine } from '@/lib/loja-produtos'
import { destaques } from '@/lib/produtos'

export const dynamic = 'force-dynamic'

export default async function LojaPage() {
  const itens = await carregarVitrine()
  const porSlug = new Map(itens.map((item) => [item.slug, item]))
  const emDestaque = destaques.flatMap((slug) => {
    const item = porSlug.get(slug)
    return item ? [item] : []
  })
  const usados = itens.filter((item) => item.usadoNaLoja)
  const grandes = [
    ...emDestaque,
    ...usados.filter((item) => !emDestaque.some((destaque) => destaque.slug === item.slug)),
    ...itens.filter((item) => !emDestaque.some((destaque) => destaque.slug === item.slug) && !item.usadoNaLoja),
  ].slice(0, 5)
  return (
    <div className="min-h-screen bg-[#f7f5ef] text-[#24362f]">
      <LojaTopo atual="loja" />
      <main className="loja-main">
        <div className="loja-intro">
          <p className="eyebrow">Loja</p>
          <h1>O que tem no balcão.</h1>
          <p>
            Banho, brinquedo, comida, coleira e higiene. O preço é referência de pet shop de bairro no Brasil. A
            tabela de banho e tosa continua em Valores.
          </p>
        </div>
        <LojaGaleria destaques={grandes} prateleira={itens} usados={usados} />
      </main>
    </div>
  )
}

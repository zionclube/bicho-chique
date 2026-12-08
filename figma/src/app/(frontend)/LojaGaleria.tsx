'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { LojaArte } from './LojaArte'
import { categoriaLabel, formatPreco, type Categoria } from '@/lib/produtos'

export type ItemVitrine = {
  slug: string
  nome: string
  categoria: Categoria
  precoCentavos: number
  imagemCard: string | null
}

export function LojaGaleria({
  destaques,
  prateleira,
  usados,
}: {
  destaques: ItemVitrine[]
  prateleira: ItemVitrine[]
  usados: ItemVitrine[]
}) {
  return (
    <div className="loja-vitrine">
      <Faixa
        titulo="Para levar hoje"
        legenda="A esteira passa sozinha. Arraste para o lado ou toque um ponto. A foto abre o produto."
        grande
      >
        <CardCasa usados={usados} />
        {destaques.map((item) => (
          <CardProduto key={item.slug} item={item} grande />
        ))}
      </Faixa>
      <Faixa
        titulo="Banho, brinquedo, comida e o resto"
        legenda={`${prateleira.length} itens de balcão. O preço é o de pet shop de bairro.`}
      >
        {prateleira.map((item) => (
          <CardProduto key={item.slug} item={item} />
        ))}
      </Faixa>
    </div>
  )
}

function Faixa({
  titulo,
  legenda,
  grande = false,
  children,
}: {
  titulo: string
  legenda: string
  grande?: boolean
  children: ReactNode
}) {
  const trilho = useRef<HTMLUListElement>(null)
  const irPara = useRef<(index: number) => void>(() => {})
  const [indice, setIndice] = useState(0)
  const [total, setTotal] = useState(0)

  useEffect(() => {
    const el = trilho.current
    if (!el) return
    const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const secao = el.closest('section')
    const itens = () => [...el.children] as HTMLElement[]
    const espera = grande ? 6400 : 4600
    let atual = 0
    let programatico = false
    let sobre = false
    let focado = false
    let visivel = false
    let manualAte = 0
    let timer = 0
    let solta = 0

    const marcar = () => {
      const lista = itens()
      const centro = el.scrollLeft + el.clientWidth / 2
      let melhor = 0
      let distancia = Number.POSITIVE_INFINITY
      lista.forEach((item, index) => {
        const meio = item.offsetLeft + item.offsetWidth / 2
        const delta = Math.abs(meio - centro)
        if (delta < distancia) {
          distancia = delta
          melhor = index
        }
      })
      atual = melhor
      setIndice(melhor)
      setTotal(lista.length)
    }

    const andar = (index: number) => {
      const lista = itens()
      const card = lista[index]
      if (!card) return
      const left = card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2
      programatico = true
      window.clearTimeout(solta)
      el.scrollTo({ left, behavior: reduzir ? 'auto' : 'smooth' })
      solta = window.setTimeout(() => {
        programatico = false
      }, 1600)
    }

    const pode = () => !sobre && !focado && visivel && !document.hidden && Date.now() >= manualAte && itens().length > 1

    const agendar = (ms = espera) => {
      window.clearTimeout(timer)
      if (reduzir) return
      timer = window.setTimeout(() => {
        if (!pode()) {
          agendar(1400)
          return
        }
        andar((atual + 1) % itens().length)
        agendar(espera)
      }, ms)
    }

    irPara.current = (index) => {
      manualAte = 0
      andar(index)
      if (!sobre && !focado) agendar(espera)
    }

    const noScroll = () => {
      marcar()
      if (programatico || reduzir) return
      manualAte = Date.now() + 8000
      agendar(8000)
    }
    const noFim = () => {
      programatico = false
    }
    const entrar = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      sobre = true
      window.clearTimeout(timer)
    }
    const sair = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      sobre = false
      agendar()
    }
    const foco = () => {
      focado = true
      window.clearTimeout(timer)
    }
    const desfoco = (event: FocusEvent) => {
      if (secao?.contains(event.relatedTarget as Node)) return
      focado = false
      agendar()
    }
    const escondido = () => {
      if (document.hidden) window.clearTimeout(timer)
      else agendar()
    }

    marcar()
    el.addEventListener('scroll', noScroll, { passive: true })
    el.addEventListener('scrollend', noFim)
    secao?.addEventListener('pointerenter', entrar)
    secao?.addEventListener('pointerleave', sair)
    secao?.addEventListener('focusin', foco)
    secao?.addEventListener('focusout', desfoco)
    document.addEventListener('visibilitychange', escondido)
    const observer = new IntersectionObserver(
      ([entry]) => {
        visivel = Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.45)
        if (visivel) agendar(grande ? espera : 2200)
        else window.clearTimeout(timer)
      },
      { threshold: [0, 0.45, 0.8] },
    )
    observer.observe(el)

    return () => {
      window.clearTimeout(timer)
      window.clearTimeout(solta)
      el.removeEventListener('scroll', noScroll)
      el.removeEventListener('scrollend', noFim)
      secao?.removeEventListener('pointerenter', entrar)
      secao?.removeEventListener('pointerleave', sair)
      secao?.removeEventListener('focusin', foco)
      secao?.removeEventListener('focusout', desfoco)
      document.removeEventListener('visibilitychange', escondido)
      observer.disconnect()
      irPara.current = () => {}
    }
  }, [grande])

  function ir(index: number) {
    irPara.current(index)
  }

  return (
    <section className={grande ? 'loja-faixa loja-faixa-grande' : 'loja-faixa'}>
      <div className="loja-faixa-titulo">
        <h2>{titulo}</h2>
        <p>{legenda}</p>
      </div>
      <ul ref={trilho} className="loja-trilho">
        {children}
      </ul>
      <div className="loja-pontos" role="tablist" aria-label={titulo}>
        {Array.from({ length: total }, (_, index) => (
          <button
            key={index}
            type="button"
            role="tab"
            aria-selected={index === indice}
            aria-label={`Item ${index + 1} de ${total}`}
            className={index === indice ? 'ativo' : ''}
            onClick={() => ir(index)}
          />
        ))}
      </div>
    </section>
  )
}

function Midia({ item, grande = false }: { item: ItemVitrine; grande?: boolean }) {
  if (!item.imagemCard) return <LojaArte slug={item.slug} categoria={item.categoria} nome="" />
  return <img className={grande ? 'loja-foto loja-foto-grande' : 'loja-foto'} src={item.imagemCard} alt="" />
}

function CardProduto({ item, grande = false }: { item: ItemVitrine; grande?: boolean }) {
  return (
    <li className={grande ? 'loja-slide loja-slide-grande' : 'loja-slide'}>
      <a href={`/loja/${item.slug}`} aria-label={`${item.nome}, ${formatPreco(item.precoCentavos)}`}>
        <Midia item={item} grande={grande} />
        <span className="loja-card-copy">
          <span className="loja-card-categoria">{categoriaLabel[item.categoria]}</span>
          <strong>{item.nome}</strong>
          <span>{formatPreco(item.precoCentavos)}</span>
        </span>
      </a>
    </li>
  )
}

function CardCasa({ usados }: { usados: ItemVitrine[] }) {
  return (
    <li className="loja-slide loja-slide-grande">
      <a href="/loja/na-pet" className="loja-card-casa" aria-label="Produtos que a Bicho Chique usa no banho">
        <span className="loja-card-copy">
          <span className="loja-card-categoria">No banho da casa</span>
          <strong>O que a Bicho Chique usa no pet</strong>
          <span>Os produtos do balcão que entram no atendimento.</span>
        </span>
        <span className="loja-casa-grade">
          {usados.map((item) => (
            <span key={item.slug}>
              {item.imagemCard ? <img className="loja-foto" src={item.imagemCard} alt="" /> : <LojaArte slug={item.slug} categoria={item.categoria} nome="" />}
              <em>{item.nome.replace(' para cães e gatos', '')}</em>
            </span>
          ))}
        </span>
      </a>
    </li>
  )
}

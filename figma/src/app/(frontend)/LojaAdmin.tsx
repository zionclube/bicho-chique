'use client'

import { FormEvent, useEffect, useState } from 'react'
import { LojaShell } from './LojaShell'
import { lojaApi } from './loja-api'
import { categoriaLabel, categorias, formatPreco, type Categoria } from '@/lib/produtos'
import { formatPrecoCampo } from '@/lib/loja-produtos-texto'

type User = { id: string; role: 'client' | 'admin'; name: string }
type Foto = { id: string; url: string; card: boolean }
type Produto = {
  id: string
  slug: string
  nome: string
  categoria: Categoria
  precoCentavos: number
  medida: string
  resumo: string
  descricao: string[]
  usadoNaLoja: boolean
  usoNaLoja?: string
  ativo: boolean
  imagens: Foto[]
}

type Formulario = {
  nome: string
  categoria: Categoria
  preco: string
  medida: string
  resumo: string
  descricao: string
  usadoNaLoja: boolean
  usoNaLoja: string
  ativo: boolean
}

const vazio = (): Formulario => ({
  nome: '',
  categoria: 'banho',
  preco: '',
  medida: '',
  resumo: '',
  descricao: '',
  usadoNaLoja: false,
  usoNaLoja: '',
  ativo: true,
})

function doProduto(item: Produto): Formulario {
  return {
    nome: item.nome,
    categoria: item.categoria,
    preco: formatPrecoCampo(item.precoCentavos),
    medida: item.medida,
    resumo: item.resumo,
    descricao: item.descricao.join('\n\n'),
    usadoNaLoja: item.usadoNaLoja,
    usoNaLoja: item.usoNaLoja ?? '',
    ativo: item.ativo,
  }
}

function payload(form: Formulario) {
  return {
    nome: form.nome,
    categoria: form.categoria,
    preco: form.preco,
    medida: form.medida,
    resumo: form.resumo,
    descricao: form.descricao,
    usadoNaLoja: form.usadoNaLoja,
    usoNaLoja: form.usoNaLoja,
    ativo: form.ativo,
  }
}

export function LojaAdmin() {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [nota, setNota] = useState('')
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [atualId, setAtualId] = useState<string | null>(null)
  const [form, setForm] = useState<Formulario>(vazio)
  const [novo, setNovo] = useState(false)

  const atual = produtos.find((item) => item.id === atualId) ?? null

  async function load() {
    const session = await lojaApi<{ user: User }>('/api/conta/eu')
    setUser(session.user)
    if (session.user.role !== 'admin') return
    const body = await lojaApi<{ produtos: Produto[] }>('/api/admin/produtos')
    setProdutos(body.produtos)
  }

  useEffect(() => {
    void load()
      .catch((reason: unknown) => {
        const message = reason instanceof Error ? reason.message : ''
        if (message && message !== 'faça login para continuar') setError(message)
      })
      .finally(() => setReady(true))
  }, [])

  function abrir(item: Produto) {
    setAtualId(item.id)
    setForm(doProduto(item))
    setNovo(false)
    setError('')
    setNota('')
  }

  function aplicar(item: Produto) {
    setProdutos((lista) => lista.map((atualItem) => (atualItem.id === item.id ? item : atualItem)))
    setAtualId(item.id)
    setForm(doProduto(item))
    setNovo(false)
  }

  async function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const data = new FormData(event.currentTarget)
    try {
      await lojaApi('/api/conta/entrar', {
        method: 'POST',
        body: JSON.stringify({
          email: String(data.get('email') ?? ''),
          password: String(data.get('password') ?? ''),
        }),
      })
      await load()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'não foi possível entrar')
    }
  }

  async function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNota('')
    try {
      if (novo || !atualId) {
        const body = await lojaApi<{ produto: Produto }>('/api/admin/produtos', {
          method: 'POST',
          body: JSON.stringify(payload(form)),
        })
        setProdutos((lista) => [...lista, body.produto].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')))
        aplicar(body.produto)
        setNota('Produto criado. Agora envie as fotos.')
        return
      }
      const body = await lojaApi<{ produto: Produto }>(`/api/admin/produtos/${atualId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload(form)),
      })
      aplicar(body.produto)
      setNota('Produto atualizado.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'não foi possível salvar')
    }
  }

  async function enviarFotos(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!atualId) return
    setError('')
    setNota('')
    const data = new FormData(event.currentTarget)
    try {
      const body = await lojaApi<{ produto: Produto }>(`/api/admin/produtos/${atualId}/imagens`, {
        method: 'POST',
        body: data,
      })
      aplicar(body.produto)
      event.currentTarget.reset()
      setNota('Fotos enviadas.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'não foi possível enviar as fotos')
    }
  }

  async function marcarCard(imageId: string) {
    if (!atualId) return
    setError('')
    try {
      const body = await lojaApi<{ produto: Produto }>(`/api/admin/produtos/${atualId}/imagens/${imageId}`, {
        method: 'POST',
      })
      aplicar(body.produto)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'não foi possível escolher a foto do card')
    }
  }

  async function remover(imageId: string) {
    if (!atualId) return
    setError('')
    try {
      const body = await lojaApi<{ produto: Produto }>(`/api/admin/produtos/${atualId}/imagens/${imageId}`, {
        method: 'DELETE',
      })
      aplicar(body.produto)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'não foi possível remover a foto')
    }
  }

  return (
    <LojaShell current="loja">
      {!ready ? <p className="account-muted">Carregando a conta…</p> : null}
      {ready && !user ? (
        <section className="account-card">
          <h1>Loja</h1>
          <p>Entre com a conta da loja para cadastrar produtos.</p>
          <form onSubmit={(event) => void enter(event)}>
            <label>
              E-mail
              <input name="email" type="email" required autoComplete="username" />
            </label>
            <label>
              Senha
              <input name="password" type="password" required autoComplete="current-password" />
            </label>
            {error ? <p className="account-error">{error}</p> : null}
            <div className="account-actions">
              <button className="primary-button" type="submit">
                Entrar
              </button>
            </div>
          </form>
        </section>
      ) : null}
      {user && user.role !== 'admin' ? (
        <section className="account-card">
          <h1>Loja</h1>
          <p>Esta área é da conta da loja.</p>
        </section>
      ) : null}
      {user?.role === 'admin' ? (
        <div className="loja-admin">
          <section className="account-card loja-admin-lista">
            <div className="account-row">
              <h1>Produtos</h1>
              <button
                className="primary-button"
                type="button"
                onClick={() => {
                  setNovo(true)
                  setAtualId(null)
                  setForm(vazio())
                  setError('')
                  setNota('')
                }}
              >
                Novo produto
              </button>
            </div>
            <ul>
              {produtos.map((item) => (
                <li key={item.id}>
                  <button type="button" className={item.id === atualId && !novo ? 'ativo' : ''} onClick={() => abrir(item)}>
                    <strong>{item.nome}</strong>
                    <span>
                      {categoriaLabel[item.categoria]} · {formatPreco(item.precoCentavos)}
                      {item.ativo ? '' : ' · fora da vitrine'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <section className="account-card">
            <h2>{novo || !atual ? 'Novo produto' : 'Editar produto'}</h2>
            <p>Os mesmos dados da vitrine. A descrição aceita parágrafos separados por uma linha em branco.</p>
            <form className="account-grid" onSubmit={(event) => void salvar(event)}>
              <label>
                Nome
                <input value={form.nome} onChange={(event) => setForm({ ...form, nome: event.target.value })} required />
              </label>
              <label>
                Categoria
                <select
                  value={form.categoria}
                  onChange={(event) => setForm({ ...form, categoria: event.target.value as Categoria })}
                >
                  {categorias.map((item) => (
                    <option key={item} value={item}>
                      {categoriaLabel[item]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Preço
                <input
                  value={form.preco}
                  inputMode="decimal"
                  placeholder="46,90"
                  onChange={(event) => setForm({ ...form, preco: event.target.value })}
                  required
                />
              </label>
              <label>
                Medida
                <input
                  value={form.medida}
                  placeholder="500 ml"
                  onChange={(event) => setForm({ ...form, medida: event.target.value })}
                  required
                />
              </label>
              <label className="full-width">
                Resumo
                <input
                  value={form.resumo}
                  onChange={(event) => setForm({ ...form, resumo: event.target.value })}
                  required
                />
              </label>
              <label className="full-width">
                Descrição
                <textarea
                  value={form.descricao}
                  onChange={(event) => setForm({ ...form, descricao: event.target.value })}
                  required
                />
              </label>
              <label className="loja-check">
                <input
                  type="checkbox"
                  checked={form.usadoNaLoja}
                  onChange={(event) => setForm({ ...form, usadoNaLoja: event.target.checked })}
                />
                Entra no banho da casa
              </label>
              <label className="loja-check">
                <input
                  type="checkbox"
                  checked={form.ativo}
                  onChange={(event) => setForm({ ...form, ativo: event.target.checked })}
                />
                À venda na vitrine
              </label>
              {form.usadoNaLoja ? (
                <label className="full-width">
                  Como a loja usa
                  <input
                    value={form.usoNaLoja}
                    onChange={(event) => setForm({ ...form, usoNaLoja: event.target.value })}
                    required
                  />
                </label>
              ) : null}
              {error ? <p className="account-error full-width">{error}</p> : null}
              {nota ? <p className="account-note full-width">{nota}</p> : null}
              <div className="account-actions full-width">
                <button className="primary-button" type="submit">
                  Salvar
                </button>
                {atual && !novo ? (
                  <a className="secondary-button" href={`/loja/${atual.slug}`}>
                    Ver na loja
                  </a>
                ) : null}
              </div>
            </form>
            {atual && !novo ? (
              <form className="loja-fotos-form" onSubmit={(event) => void enviarFotos(event)}>
                <h2>Fotos</h2>
                <p>Envie mais de uma. A marcada fica no card. As outras aparecem na página do produto.</p>
                <div className="loja-foto-grade">
                  {atual.imagens.map((imagem) => (
                    <figure key={imagem.id}>
                      <img src={imagem.url} alt="" />
                      <label>
                        <input
                          type="radio"
                          name="card"
                          checked={imagem.card}
                          onChange={() => void marcarCard(imagem.id)}
                        />
                        No card
                      </label>
                      <button type="button" onClick={() => void remover(imagem.id)}>
                        Remover
                      </button>
                    </figure>
                  ))}
                </div>
                <label>
                  Novas fotos
                  <input name="fotos" type="file" accept="image/jpeg,image/png,image/webp" multiple required />
                </label>
                <div className="account-actions">
                  <button className="primary-button" type="submit">
                    Enviar fotos
                  </button>
                </div>
              </form>
            ) : (
              <p>Salve o produto para enviar as fotos.</p>
            )}
          </section>
        </div>
      ) : null}
    </LojaShell>
  )
}

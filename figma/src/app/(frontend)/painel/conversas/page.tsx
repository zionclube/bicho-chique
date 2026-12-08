'use client'

import { FormEvent, useEffect, useRef, useState } from 'react'
import { SiteHeader } from '../../SiteHeader'
import { incomingChats, markChatsSeen } from '../../chat-seen'
import { formatShop, lojaApi } from '../../loja-api'

type User = { id: string; role: 'client' | 'admin'; name: string }
type ChatMessage = { id: string; sender: 'cliente' | 'loja'; body: string; createdAt: string }
type Conversation = {
  id: string
  channel: 'conta' | 'whatsapp'
  name: string
  email: string | null
  phone: string | null
  whatsappUrl: string | null
  messages: ChatMessage[]
}

export default function ConversasPage() {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const threadRef = useRef<HTMLDivElement>(null)

  async function loadConversations() {
    const body = await lojaApi<{ conversations: Conversation[] }>('/api/admin/conversas')
    setConversations(body.conversations)
    markChatsSeen(incomingChats(body.conversations).map((message) => message.id))
    setSelectedId((current) => {
      if (current && body.conversations.some((item) => item.id === current)) return current
      if (window.matchMedia('(max-width: 800px)').matches) return null
      return body.conversations[0]?.id ?? null
    })
  }

  useEffect(() => {
    void lojaApi<{ user: User }>('/api/conta/eu')
      .then((body) => setUser(body.user))
      .catch(() => setUser(null))
      .finally(() => setReady(true))
  }, [])

  useEffect(() => {
    if (user?.role !== 'admin') return
    void loadConversations().catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : 'não foi possível carregar as conversas')
    })
    const timer = window.setInterval(() => {
      void loadConversations().catch(() => undefined)
    }, 15000)
    return () => window.clearInterval(timer)
  }, [user])

  async function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      const body = await lojaApi<{ user: User }>('/api/conta/entrar', {
        method: 'POST',
        body: JSON.stringify({
          email: String(form.get('email') ?? ''),
          password: String(form.get('password') ?? ''),
        }),
      })
      setUser(body.user)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'não foi possível entrar')
    }
  }

  async function reply(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault()
    setError('')
    const form = event.currentTarget
    const data = new FormData(form)
    try {
      const saved = await lojaApi<{ conversation: Conversation }>(`/api/admin/conversas/${id}/responder`, {
        method: 'POST',
        body: JSON.stringify({ body: String(data.get('body') ?? '') }),
      })
      form.reset()
      setConversations((current) => current.map((item) => (item.id === id ? saved.conversation : item)))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'não foi possível responder')
    }
  }

  const selected = conversations.find((item) => item.id === selectedId) ?? null

  useEffect(() => {
    const node = threadRef.current
    if (!node) return
    node.scrollTop = node.scrollHeight
  }, [selectedId, selected?.messages.length])

  return (
    <div className="inbox-screen">
      <SiteHeader adminCurrent="conversas" />
      <div className="agenda-screen-top">
        <div>
          <p className="eyebrow">Administração</p>
          <h1>Conversas</h1>
        </div>
      </div>
      {!ready ? <p className="account-muted inbox-note">Carregando…</p> : null}
      {error ? <p className="account-error inbox-note">{error}</p> : null}
      {ready && !user ? (
        <section className="account-card agenda-login">
          <h2>Entrar</h2>
          <form className="account-grid" onSubmit={enter}>
            <label>
              E-mail
              <input name="email" type="email" required autoComplete="username" />
            </label>
            <label>
              Senha
              <input name="password" type="password" required autoComplete="current-password" />
            </label>
            <button className="primary-button" type="submit">
              Entrar
            </button>
          </form>
        </section>
      ) : null}
      {user && user.role !== 'admin' ? (
        <section className="account-card agenda-login">
          <h2>Conversas</h2>
          <p>Esta página é da conta da administração.</p>
        </section>
      ) : null}
      {user?.role === 'admin' ? (
        <div className={selected ? 'inbox has-selection' : 'inbox'}>
          <aside className="inbox-list">
            {conversations.length === 0 ? <p className="inbox-empty">Nenhuma conversa.</p> : null}
            {conversations.map((conversation) => {
              const last = conversation.messages.at(-1)
              return (
                <button
                  className={conversation.id === selectedId ? 'inbox-item active' : 'inbox-item'}
                  type="button"
                  key={conversation.id}
                  onClick={() => setSelectedId(conversation.id)}
                >
                  <strong>{conversation.name}</strong>
                  <small>{conversation.channel === 'whatsapp' ? 'WhatsApp' : 'Conta'}{conversation.phone ? ` · ${conversation.phone}` : ''}</small>
                  <small>{last ? last.body : 'Sem mensagens'}</small>
                </button>
              )
            })}
          </aside>
          <section className="inbox-chat">
            {selected ? (
              <>
                <header className="inbox-chat-top">
                  <button className="inbox-back secondary-button" type="button" onClick={() => setSelectedId(null)}>
                    Conversas
                  </button>
                  <div>
                    <strong>{selected.name}</strong>
                    <small>
                      {selected.channel === 'whatsapp'
                        ? `WhatsApp · ${selected.phone ?? ''}`
                        : `Conta · ${selected.email ?? ''}`}
                    </small>
                  </div>
                </header>
                <div className="inbox-messages" ref={threadRef}>
                  {selected.messages.map((message) => (
                    <article className={`inbox-bubble ${message.sender}`} key={message.id}>
                      <p>{message.body}</p>
                      <time>{formatShop(message.createdAt)}</time>
                    </article>
                  ))}
                </div>
                {selected.channel === 'conta' ? (
                  <form className="inbox-compose" onSubmit={(event) => void reply(event, selected.id)}>
                    <input name="body" placeholder="Escreva a resposta" aria-label="Resposta" required />
                    <button className="primary-button" type="submit">
                      Enviar
                    </button>
                  </form>
                ) : (
                  <div className="inbox-compose">
                    <p>A resposta deste contato é no WhatsApp.</p>
                    {selected.whatsappUrl ? (
                      <a className="primary-button" href={selected.whatsappUrl} target="_blank" rel="noreferrer">
                        Abrir no WhatsApp
                      </a>
                    ) : null}
                  </div>
                )}
              </>
            ) : (
              <p className="inbox-empty">Escolha uma conversa.</p>
            )}
          </section>
        </div>
      ) : null}
    </div>
  )
}

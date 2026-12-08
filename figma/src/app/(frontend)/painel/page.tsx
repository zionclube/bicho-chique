'use client'

import { FormEvent, useEffect, useState } from 'react'
import { AdminCanvas } from '../AdminCanvas'
import { ExpedienteBoard } from '../ExpedienteBoard'
import { LojaShell } from '../LojaShell'
import { ShopStamp } from '../ShopWhen'
import { formatShop, lojaApi, shopInstant } from '../loja-api'

type User = { id: string; role: 'client' | 'admin'; name: string }
type Block = { id: string; startsAt: string; endsAt: string; note: string | null }
type Service = { id: string; name: string; durationMinutes: number; active: boolean }
type Expediente = {
  firstStarts: string
  firstEnds: string
  secondStarts: string
  secondEnds: string
  weekdays: number[]
}
type ClientRow = { id: string; name: string; email: string }
type ClientPet = { id: string; name: string; species: string; breed: string; size: string }
type ClientAppointment = {
  id: string
  startsAt: string
  endsAt: string
  status: string
  pet: { name: string }
  service: { name: string }
}
type ClientDetail = {
  id: string
  name: string
  email: string
  phone: string | null
  address: string | null
  cpf: string | null
  pets: ClientPet[]
  appointments: ClientAppointment[]
}

function foldText(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

export default function PainelPage() {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [blocks, setBlocks] = useState<Block[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [expedientes, setExpedientes] = useState<Expediente[]>([])
  const [capacity, setCapacity] = useState(1)
  const [bufferMinutes, setBufferMinutes] = useState(0)
  const [clients, setClients] = useState<ClientRow[]>([])
  const [clientQuery, setClientQuery] = useState('')
  const [clientDetail, setClientDetail] = useState<ClientDetail | null>(null)

  async function loadAdmin() {
    const session = await lojaApi<{ user: User }>('/api/conta/eu')
    setUser(session.user)
    if (session.user.role !== 'admin') return
    const [blockBody, serviceBody, settings, hours, clientBody] = await Promise.all([
      lojaApi<{ blocks: Block[] }>('/api/admin/bloqueios'),
      lojaApi<{ services: Service[] }>('/api/admin/servicos'),
      lojaApi<{ capacity: number; bufferMinutes: number }>('/api/admin/configuracao'),
      lojaApi<{ expedientes: Expediente[] }>('/api/admin/expediente'),
      lojaApi<{ clients: ClientRow[] }>('/api/admin/clientes'),
    ])
    setBlocks(blockBody.blocks)
    setServices(serviceBody.services)
    setClients(clientBody.clients)
    setCapacity(settings.capacity)
    setBufferMinutes(settings.bufferMinutes)
    setExpedientes(hours.expedientes)
  }

  useEffect(() => {
    void loadAdmin()
      .catch((reason: unknown) => {
        const message = reason instanceof Error ? reason.message : ''
        if (message && message !== 'faça login para continuar') setError(message)
      })
      .finally(() => setReady(true))
  }, [])

  async function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      await lojaApi('/api/conta/entrar', {
        method: 'POST',
        body: JSON.stringify({
          email: String(form.get('email') ?? ''),
          password: String(form.get('password') ?? ''),
        }),
      })
      await loadAdmin()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'não foi possível entrar')
    }
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    try {
      const saved = await lojaApi<{ capacity: number; bufferMinutes: number }>('/api/admin/configuracao', {
        method: 'PUT',
        body: JSON.stringify({ capacity, bufferMinutes }),
      })
      setCapacity(saved.capacity)
      setBufferMinutes(saved.bufferMinutes)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'não foi possível salvar')
    }
  }

  async function openClient(id: string) {
    setError('')
    try {
      const body = await lojaApi<{ client: ClientDetail }>(`/api/admin/clientes/${id}`)
      setClientDetail(body.client)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'não foi possível abrir a ficha')
    }
  }

  async function saveService(id: string, name: string, durationMinutes: number) {
    setError('')
    try {
      await lojaApi(`/api/admin/servicos/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name, durationMinutes }),
      })
      const body = await lojaApi<{ services: Service[] }>('/api/admin/servicos')
      setServices(body.services)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'não foi possível salvar o serviço')
    }
  }

  async function addService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const form = event.currentTarget
    const data = new FormData(form)
    try {
      await lojaApi('/api/admin/servicos', {
        method: 'POST',
        body: JSON.stringify({
          name: String(data.get('name') ?? ''),
          durationMinutes: Number(data.get('durationMinutes') ?? 0),
        }),
      })
      form.reset()
      const body = await lojaApi<{ services: Service[] }>('/api/admin/servicos')
      setServices(body.services)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'não foi possível criar o serviço')
    }
  }

  async function addBlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const form = event.currentTarget
    const data = new FormData(form)
    try {
      await lojaApi('/api/admin/bloqueios', {
        method: 'POST',
        body: JSON.stringify({
          startsAt: shopInstant(String(data.get('startsAt') ?? '')),
          endsAt: shopInstant(String(data.get('endsAt') ?? '')),
          note: String(data.get('note') ?? ''),
        }),
      })
      form.reset()
      const body = await lojaApi<{ blocks: Block[] }>('/api/admin/bloqueios')
      setBlocks(body.blocks)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'não foi possível bloquear')
    }
  }

  const query = foldText(clientQuery.trim())
  const visibleClients = clients.filter(
    (client) => !query || foldText(client.name).includes(query) || foldText(client.email).includes(query),
  )

  return (
    <LojaShell current="administracao">
      {!ready ? <p className="account-muted">Carregando…</p> : null}
      {error ? <p className="account-error">{error}</p> : null}
      {ready && !user ? (
        <section className="account-card">
          <h1>Administração</h1>
          <form className="account-grid" onSubmit={enter}>
            <label>
              E-mail
              <input name="email" type="email" required autoComplete="username" />
            </label>
            <label>
              Senha
              <input name="password" type="password" required autoComplete="current-password" />
            </label>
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
          <h1>Administração</h1>
          <p>Esta área é da conta da loja.</p>
        </section>
      ) : null}
      {user?.role === 'admin' ? (
        <AdminCanvas>
          <section className="account-card" data-block="conversas">
            <h1>Conversas</h1>
            <p>A lista fica à esquerda e as mensagens à direita.</p>
            <a className="primary-button" href="/painel/conversas">
              Abrir as conversas
            </a>
          </section>
          <section className="account-card" data-block="loja">
            <h1>Loja</h1>
            <p>Cadastre produtos, altere preço e descrição, e escolha a foto do card.</p>
            <a className="primary-button" href="/painel/loja">
              Abrir a loja
            </a>
          </section>
          <section className="account-card" data-block="agenda">
            <h1>Agenda</h1>
            <p>O calendário abre em uma página só, ocupando a tela.</p>
            <a className="primary-button" href="/painel/agenda">
              Abrir a agenda
            </a>
          </section>
          <section className="account-card" data-block="capacidade">
            <h2>Capacidade e folga</h2>
            <form className="account-grid" onSubmit={(event) => void saveSettings(event)}>
              <label>
                Atendimentos ao mesmo tempo
                <input type="number" min={1} value={capacity} onChange={(event) => setCapacity(Number(event.target.value))} />
              </label>
              <label>
                Folga em minutos
                <input type="number" min={0} value={bufferMinutes} onChange={(event) => setBufferMinutes(Number(event.target.value))} />
              </label>
              <div className="account-actions">
                <button className="primary-button" type="submit">
                  Salvar
                </button>
              </div>
            </form>
          </section>
          <div data-block="expediente" className="admin-slot">
            <ExpedienteBoard initial={expedientes} onSaved={setExpedientes} />
          </div>
          <section className="account-card" data-block="clientes">
            <h2>Clientes</h2>
            <p>Nome, telefone, endereço e CPF ficam nesta ficha. A vitrine mostra só o pet e o horário.</p>
            <label className="client-search">
              Buscar cliente
              <input
                type="search"
                value={clientQuery}
                placeholder="nome ou e-mail"
                onChange={(event) => setClientQuery(event.target.value)}
              />
            </label>
            {clients.length === 0 ? <p>Nenhum cliente.</p> : null}
            {clients.length > 0 ? (
              <div className="client-scroll">
                <div className="expediente-list">
                  {visibleClients.map((client) => (
                    <article className="expediente-card" key={client.id}>
                      <div className="expediente-head">
                        <h3>{client.name}</h3>
                        <button className="secondary-button" type="button" onClick={() => void openClient(client.id)}>
                          Abrir ficha
                        </button>
                      </div>
                      <p>{client.email}</p>
                    </article>
                  ))}
                </div>
                {visibleClients.length === 0 ? <p>Nenhum cliente encontrado.</p> : null}
              </div>
            ) : null}
              {clientDetail ? (
                <article className="expediente-card">
                  <h2>{clientDetail.name}</h2>
                  <p>{clientDetail.email}</p>
                  <p>Telefone: {clientDetail.phone ?? 'não informado'}</p>
                  <p>Endereço: {clientDetail.address ?? 'não informado'}</p>
                  <p>CPF: {clientDetail.cpf ?? 'não informado'}</p>
                  <h2>Pets</h2>
                  {clientDetail.pets.length === 0 ? <p>Nenhum pet.</p> : null}
                  {clientDetail.pets.map((pet) => (
                    <p key={pet.id}>
                      {pet.name} · {pet.species} · {pet.breed} · {pet.size}
                    </p>
                  ))}
                  <h2>Horários</h2>
                  {clientDetail.appointments.length === 0 ? <p>Nenhum horário.</p> : null}
                  {clientDetail.appointments.map((item) => (
                    <p key={item.id}>
                      {formatShop(item.startsAt)} – {formatShop(item.endsAt)} · {item.pet.name} · {item.service.name} · {item.status}
                    </p>
                  ))}
                </article>
              ) : null}
          </section>
          <section className="account-card" data-block="servicos">
            <h2>Serviços</h2>
            <div className="expediente-list">
              {services.map((service) => (
                <form
                  className="expediente-card"
                  key={`${service.id}-${service.name}-${service.durationMinutes}-${service.active}`}
                  onSubmit={(event) => {
                    event.preventDefault()
                    const data = new FormData(event.currentTarget)
                    void saveService(service.id, String(data.get('name') ?? ''), Number(data.get('durationMinutes') ?? 0))
                  }}
                >
                  <div className="account-grid">
                    <label>
                      Nome
                      <input name="name" defaultValue={service.name} required />
                    </label>
                    <label>
                      Minutos
                      <input name="durationMinutes" type="number" min={1} defaultValue={service.durationMinutes} required />
                    </label>
                  </div>
                  <p>{service.active ? 'ativo' : 'inativo'}</p>
                  <div className="account-actions">
                    <button className="primary-button" type="submit">
                      Salvar serviço
                    </button>
                    <button
                      className="secondary-button"
                      type="button"
                      onClick={() =>
                        void lojaApi(`/api/admin/servicos/${service.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ active: !service.active }),
                        })
                          .then(() => lojaApi<{ services: Service[] }>('/api/admin/servicos'))
                          .then((body) => setServices(body.services))
                          .catch((reason: unknown) =>
                            setError(reason instanceof Error ? reason.message : 'não foi possível alterar o serviço'),
                          )
                      }
                    >
                      {service.active ? 'Desativar' : 'Ativar'}
                    </button>
                  </div>
                </form>
              ))}
              <form className="expediente-card" onSubmit={(event) => void addService(event)}>
                <div className="account-grid">
                  <label>
                    Nome
                    <input name="name" required />
                  </label>
                  <label>
                    Minutos
                    <input name="durationMinutes" type="number" min={1} required />
                  </label>
                </div>
                <div className="account-actions">
                  <button className="primary-button" type="submit">
                    Criar serviço
                  </button>
                </div>
              </form>
            </div>
          </section>
          <section className="account-card" data-block="bloqueios">
            <h2>Bloqueios</h2>
            {blocks.map((block) => (
              <div className="account-row" key={block.id}>
                <p>
                  {formatShop(block.startsAt)} – {formatShop(block.endsAt)}
                  {block.note ? ` · ${block.note}` : ''}
                </p>
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() =>
                    void lojaApi(`/api/admin/bloqueios/${block.id}`, { method: 'DELETE' })
                      .then(() => lojaApi<{ blocks: Block[] }>('/api/admin/bloqueios'))
                      .then((body) => setBlocks(body.blocks))
                      .catch((reason: unknown) =>
                        setError(reason instanceof Error ? reason.message : 'não foi possível remover'),
                      )
                  }
                >
                  Remover
                </button>
              </div>
            ))}
            <form className="account-grid" onSubmit={(event) => void addBlock(event)}>
              <label>
                Começa
                <ShopStamp name="startsAt" required />
              </label>
              <label>
                Termina
                <ShopStamp name="endsAt" required />
              </label>
              <label>
                Nota
                <input name="note" />
              </label>
              <div className="account-actions">
                <button className="primary-button" type="submit">
                  Bloquear
                </button>
              </div>
            </form>
          </section>
        </AdminCanvas>
      ) : null}
    </LojaShell>
  )
}

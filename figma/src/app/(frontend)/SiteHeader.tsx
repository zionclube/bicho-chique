'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { AdminNav, adminMenu, type AdminPage } from './AdminNav'
import { lojaApi } from './loja-api'

export type SiteTab = 'inicio' | 'valores' | 'agenda' | 'pets' | 'loja' | 'conta'

const links: { id: Exclude<SiteTab, 'loja' | 'conta'>; label: string; href: string }[] = [
  { id: 'inicio', label: 'Início', href: '/' },
  { id: 'valores', label: 'Valores', href: '/?aba=valores' },
  { id: 'agenda', label: 'Agenda', href: '/?aba=agenda' },
  { id: 'pets', label: 'Meus pets', href: '/?aba=pets' },
]

type SessionUser = { role: 'client' | 'admin' }

function Mark({ children }: { children: ReactNode }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

export function SiteHeader({
  current,
  adminCurrent,
  chatCount = 0,
  onNavigate,
  onAccount,
  onReserve,
  onBook,
  onLogout,
  user: userProp,
  ready: readyProp,
}: {
  current?: SiteTab
  adminCurrent?: AdminPage
  chatCount?: number
  onNavigate?: (tab: 'inicio' | 'valores' | 'agenda' | 'pets' | 'conta') => void
  onAccount?: () => void
  onReserve?: () => void
  onBook?: () => void
  onLogout?: () => void
  user?: SessionUser | null
  ready?: boolean
}) {
  const controlled = readyProp !== undefined
  const [user, setUser] = useState<SessionUser | null>(userProp ?? null)
  const [ready, setReady] = useState(controlled ? readyProp : false)
  const [adminOpen, setAdminOpen] = useState(false)

  useEffect(() => {
    if (controlled) {
      setUser(userProp ?? null)
      setReady(Boolean(readyProp))
      return
    }
    let active = true
    void lojaApi<{ user: SessionUser }>('/api/conta/eu')
      .then((body) => {
        if (active) setUser(body.user)
      })
      .catch(() => {
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setReady(true)
      })
    return () => {
      active = false
    }
  }, [controlled, readyProp, userProp])

  function logout() {
    if (onLogout) {
      onLogout()
      return
    }
    void lojaApi('/api/conta/sair', { method: 'POST' }).then(() => {
      window.location.href = '/'
    })
  }

  function account() {
    if (onAccount) onAccount()
    else window.location.href = '/?aba=conta'
  }

  function reserve() {
    if (onReserve) onReserve()
    else window.location.href = user?.role === 'client' ? '/?aba=agenda' : '/?aba=conta'
  }

  return (
    <>
      <header className="topbar">
        {onNavigate ? (
          <button className="brand" type="button" onClick={() => onNavigate('inicio')} aria-label="Ir para o início">
            <img className="brand-logo" src="/assets/bicho-chique-logo.png?v=2" alt="Bicho Chique Estética Animal" />
          </button>
        ) : (
          <a className="brand" href="/" aria-label="Ir para o início">
            <img className="brand-logo" src="/assets/bicho-chique-logo.png?v=2" alt="Bicho Chique Estética Animal" />
          </a>
        )}
        <nav className="desktop-nav" aria-label="Navegação principal">
          {links.map((item) =>
            onNavigate ? (
              <button key={item.id} type="button" className={current === item.id ? 'active' : ''} onClick={() => onNavigate(item.id)}>
                {item.label}
              </button>
            ) : (
              <a key={item.id} href={item.href} className={current === item.id ? 'active' : ''} aria-current={current === item.id ? 'page' : undefined}>
                {item.label}
              </a>
            ),
          )}
          <a href="/loja" className={current === 'loja' ? 'active' : ''} aria-current={current === 'loja' ? 'page' : undefined}>
            Loja
          </a>
          {ready && user?.role === 'admin' ? <AdminNav current={adminCurrent} chatCount={chatCount} /> : null}
        </nav>
        <div className="header-actions">
          {!ready ? (
            <span className="account-muted">Carregando a conta…</span>
          ) : user?.role === 'admin' ? (
            <button className="reservation-access" type="button" onClick={logout}>
              Sair
            </button>
          ) : user ? (
            <button className="reservation-access" type="button" onClick={logout}>
              Sair
            </button>
          ) : (
            <button className="reservation-access" type="button" onClick={account}>
              Entrar
            </button>
          )}
          {!ready ? null : user?.role === 'admin' ? null : (
            <button className="reservation-access reserve-access" type="button" onClick={reserve}>
              <Mark>
                <path d="M12 22s8-3.7 8-10V5l-8-3-8 3v7c0 6.3 8 10 8 10Z" />
                <path d="m8.5 12 2.2 2.2 4.8-5" />
              </Mark>
              <span>Consultar reserva</span>
            </button>
          )}
        </div>
      </header>
      <nav className="mobile-nav" aria-label="Navegação mobile">
        <NavButton
          label="Início"
          active={current === 'inicio'}
          href="/"
          onClick={onNavigate ? () => onNavigate('inicio') : undefined}
          icon={
            <Mark>
              <path d="m3 11 9-8 9 8" />
              <path d="M5.5 9.5V21h13V9.5M9 21v-7h6v7" />
            </Mark>
          }
        />
        <NavButton
          label="Agenda"
          active={current === 'agenda'}
          href="/?aba=agenda"
          onClick={onNavigate ? () => onNavigate('agenda') : undefined}
          icon={
            <Mark>
              <path d="M6 2v4M18 2v4M3 9h18" />
              <rect x="3" y="4" width="18" height="18" rx="3" />
              <path d="m8 15 2.2 2.2L16 12" />
            </Mark>
          }
        />
        {onBook ? (
          <button className="book-mobile" type="button" onClick={onBook} aria-label="Novo agendamento">
            <Mark>
              <path d="M12 5v14M5 12h14" />
            </Mark>
          </button>
        ) : (
          <a className="book-mobile" href="/?marcar=1" aria-label="Novo agendamento">
            <Mark>
              <path d="M12 5v14M5 12h14" />
            </Mark>
          </a>
        )}
        {ready && user?.role === 'admin' ? (
          <button type="button" className={adminOpen ? 'active' : ''} onClick={() => setAdminOpen((open) => !open)}>
            <Mark>
              <path d="M4 7h16M4 12h16M4 17h10" />
            </Mark>
            <span>Painel</span>
          </button>
        ) : (
          <NavButton
            label="Loja"
            active={current === 'loja'}
            href="/loja"
            icon={
              <Mark>
                <path d="M4 9h16l-1.2 11H5.2L4 9Z" />
                <path d="M8 9V7a4 4 0 0 1 8 0v2" />
              </Mark>
            }
          />
        )}
        <NavButton
          label="Conta"
          active={current === 'conta'}
          href="/?aba=conta"
          onClick={onNavigate ? () => onNavigate('conta') : undefined}
          icon={
            <Mark>
              <circle cx="12" cy="8" r="4" />
              <path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
            </Mark>
          }
        />
      </nav>
      {adminOpen && user?.role === 'admin' ? (
        <div className="mobile-admin-sheet" role="menu" aria-label="Menu da administração">
          {adminMenu.map((item) => (
            <a key={item.id} href={item.href} role="menuitem">
              {item.label}
              {item.id === 'conversas' && chatCount > 0 ? <span className="chat-badge">{chatCount}</span> : null}
            </a>
          ))}
          <a href="/loja" role="menuitem">
            Vitrine
          </a>
        </div>
      ) : null}
    </>
  )
}

function NavButton({
  label,
  active,
  href,
  onClick,
  icon,
}: {
  label: string
  active: boolean
  href: string
  onClick?: () => void
  icon: ReactNode
}) {
  if (onClick) {
    return (
      <button type="button" className={active ? 'active' : ''} onClick={onClick}>
        {icon}
        <span>{label}</span>
      </button>
    )
  }
  return (
    <a className={active ? 'active' : ''} href={href} aria-current={active ? 'page' : undefined}>
      {icon}
      <span>{label}</span>
    </a>
  )
}

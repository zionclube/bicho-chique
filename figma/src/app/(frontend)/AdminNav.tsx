export type AdminPage = 'conta' | 'conversas' | 'agenda' | 'loja' | 'administracao'

export const adminMenu: { id: AdminPage; href: string; label: string }[] = [
  { id: 'conta', href: '/conta', label: 'Minha conta' },
  { id: 'conversas', href: '/painel/conversas', label: 'Conversas' },
  { id: 'agenda', href: '/painel/agenda', label: 'Agenda da loja' },
  { id: 'loja', href: '/painel/loja', label: 'Loja' },
  { id: 'administracao', href: '/painel', label: 'Administração' },
]

export function AdminNav({ current, chatCount = 0 }: { current?: AdminPage; chatCount?: number }) {
  return (
    <nav className="admin-links" aria-label="Menu da administração">
      {adminMenu.map((item) => {
        const active = item.id === current
        return (
          <a
            key={item.id}
            className={active ? 'active' : undefined}
            href={item.href}
            aria-current={active ? 'page' : undefined}
          >
            {item.label}
            {item.id === 'conversas' && chatCount > 0 ? <span className="chat-badge">{chatCount}</span> : null}
          </a>
        )
      })}
    </nav>
  )
}

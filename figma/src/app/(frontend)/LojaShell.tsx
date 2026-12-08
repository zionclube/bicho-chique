import type { ReactNode } from 'react'
import type { AdminPage } from './AdminNav'
import { SiteHeader } from './SiteHeader'

export function LojaShell({ children, current }: { children: ReactNode; current: AdminPage }) {
  return (
    <div className="min-h-screen bg-[#f7f5ef] text-[#24362f]">
      <SiteHeader adminCurrent={current} />
      <main className="account-page">{children}</main>
    </div>
  )
}

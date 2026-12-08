import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteHeader } from './(frontend)/SiteHeader'
import './(frontend)/styles.css'

export const metadata: Metadata = {
  title: 'Página não encontrada',
}

export default function GlobalNotFound() {
  return (
    <html lang="pt-BR">
      <body>
        <SiteHeader />
        <main className="account-page">
          <section className="account-card">
            <p className="eyebrow">Bicho Chique</p>
            <h1>Página não encontrada</h1>
            <p>Este endereço não existe.</p>
            <Link className="primary-button" href="/">
              Voltar ao início
            </Link>
          </section>
        </main>
      </body>
    </html>
  )
}

import Link from 'next/link'
import { SiteHeader } from './SiteHeader'

/**
 * Custom not-found page for the frontend.
 * This renders when `notFound()` is called from any page in the (frontend) route group.
 *
 * Customize this component to match your app's design and provide helpful navigation.
 */
export default function NotFound() {
  return (
    <>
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
    </>
  )
}

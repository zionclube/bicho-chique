import { AgendaError, listPublicDay, listPublicMonth } from '@/lib/agenda'
import { jsonError, readCookie } from '@/lib/http'
import { sessionCookieName, userFromToken } from '@/lib/session'

async function clientViewer(request: Request) {
  const token = readCookie(request, sessionCookieName)
  if (!token) return null
  try {
    const user = await userFromToken(token)
    return user?.role === 'client' ? user.id : null
  } catch {
    return null
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const date = url.searchParams.get('data') ?? ''
  try {
    if (url.searchParams.get('vista') === 'dia') {
      const day = await listPublicDay(date)
      return Response.json(day, { headers: { 'Cache-Control': 'no-store' } })
    }
    const slots = await listPublicMonth(date, await clientViewer(request))
    return Response.json({ slots }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof AgendaError) return jsonError(error.status, error.message)
    console.error('agenda pública falhou')
    return jsonError(500, 'não foi possível concluir. tente de novo.')
  }
}

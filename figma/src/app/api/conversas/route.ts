import { requireUser } from '@/lib/auth'
import { ConversaError, guestChatCookieName, readConversation, sendMessage } from '@/lib/conversas'
import { isHttps, jsonError, originAllowed, readCookie } from '@/lib/http'

function guestCookie(token: string, expiresAt: Date, request: Request) {
  const maxAge = Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000))
  const parts = [
    `${guestChatCookieName}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
  ]
  if (isHttps(request)) parts.push('Secure')
  return parts.join('; ')
}

async function viewer(request: Request) {
  const auth = await requireUser(request)
  if (!auth.ok) return null
  return auth.user
}

export async function GET(request: Request) {
  try {
    const user = await viewer(request)
    const conversation = await readConversation(user, readCookie(request, guestChatCookieName))
    return Response.json({ conversation }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    console.error('leitura da conversa falhou')
    return jsonError(500, 'não foi possível concluir. tente de novo.')
  }
}

export async function POST(request: Request) {
  if (!originAllowed(request)) return jsonError(403, 'origem não permitida')
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return jsonError(400, 'envie os dados em JSON')
  }
  try {
    const user = await viewer(request)
    const result = await sendMessage(request, user, body)
    const headers = new Headers({ 'Cache-Control': 'no-store' })
    if (result.cookie) headers.set('Set-Cookie', guestCookie(result.cookie.token, result.cookie.expiresAt, request))
    return Response.json({ conversation: result.conversation }, { status: 201, headers })
  } catch (error) {
    if (error instanceof ConversaError) return jsonError(error.status, error.message)
    console.error('envio da conversa falhou')
    return jsonError(500, 'não foi possível concluir. tente de novo.')
  }
}

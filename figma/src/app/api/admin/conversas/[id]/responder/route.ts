import { requireAdmin } from '@/lib/auth'
import { ConversaError, replyToAccountConversation } from '@/lib/conversas'
import { jsonError, originAllowed } from '@/lib/http'

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!originAllowed(request)) return jsonError(403, 'origem não permitida')
  const auth = await requireAdmin(request)
  if (!auth.ok) return auth.response
  const { id } = await context.params
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return jsonError(400, 'envie os dados em JSON')
  }
  try {
    const conversation = await replyToAccountConversation(id, body)
    return Response.json({ conversation }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof ConversaError) return jsonError(error.status, error.message)
    console.error('resposta da conversa falhou')
    return jsonError(500, 'não foi possível concluir. tente de novo.')
  }
}

import { requireAdmin } from '@/lib/auth'
import { listAdminConversations } from '@/lib/conversas'
import { runJson } from '@/lib/http'

export async function GET(request: Request) {
  const auth = await requireAdmin(request)
  if (!auth.ok) return auth.response
  return runJson(async () => ({ body: { conversations: await listAdminConversations() } }), 'lista de conversas falhou')
}

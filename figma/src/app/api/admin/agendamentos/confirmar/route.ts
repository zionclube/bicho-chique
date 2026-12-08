import { confirmAppointments } from '@/lib/agenda'
import { requireAdmin } from '@/lib/auth'
import { jsonError, originAllowed, runJson } from '@/lib/http'

export async function POST(request: Request) {
  if (!originAllowed(request)) return jsonError(403, 'origem não permitida')
  const auth = await requireAdmin(request)
  if (!auth.ok) return auth.response
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return jsonError(400, 'envie os dados em JSON')
  }
  const ids = body && typeof body === 'object' && 'ids' in body && Array.isArray(body.ids) ? body.ids.map(String) : []
  return runJson(async () => ({ body: await confirmAppointments(ids) }), 'confirmação falhou')
}

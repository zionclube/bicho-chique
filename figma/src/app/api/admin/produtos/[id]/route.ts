import { requireAdmin } from '@/lib/auth'
import { atualizarProduto, obterProdutoAdmin } from '@/lib/loja-produtos'
import { jsonError, originAllowed, runJson } from '@/lib/http'

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin(request)
  if (!auth.ok) return auth.response
  const { id } = await context.params
  return runJson(async () => ({ body: { produto: await obterProdutoAdmin(id) } }), 'consulta de produto falhou')
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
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
  return runJson(async () => ({ body: { produto: await atualizarProduto(id, body) } }), 'alteração de produto falhou')
}

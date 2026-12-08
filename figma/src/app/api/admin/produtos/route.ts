import { requireAdmin } from '@/lib/auth'
import { criarProduto, listarProdutosAdmin } from '@/lib/loja-produtos'
import { jsonError, originAllowed, runJson } from '@/lib/http'

export async function GET(request: Request) {
  const auth = await requireAdmin(request)
  if (!auth.ok) return auth.response
  return runJson(async () => ({ body: { produtos: await listarProdutosAdmin() } }), 'lista de produtos falhou')
}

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
  return runJson(async () => ({ status: 201, body: { produto: await criarProduto(body) } }), 'produto falhou')
}

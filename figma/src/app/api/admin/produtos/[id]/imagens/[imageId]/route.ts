import { requireAdmin } from '@/lib/auth'
import { escolherFotoCard, removerFoto } from '@/lib/loja-produtos'
import { jsonError, originAllowed, runJson } from '@/lib/http'

async function guard(request: Request) {
  if (!originAllowed(request)) return jsonError(403, 'origem não permitida')
  const auth = await requireAdmin(request)
  if (!auth.ok) return auth.response
  return null
}

export async function POST(request: Request, context: { params: Promise<{ id: string; imageId: string }> }) {
  const denied = await guard(request)
  if (denied) return denied
  const { id, imageId } = await context.params
  return runJson(async () => ({ body: { produto: await escolherFotoCard(id, imageId) } }), 'escolha da foto falhou')
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string; imageId: string }> }) {
  const denied = await guard(request)
  if (denied) return denied
  const { id, imageId } = await context.params
  return runJson(async () => ({ body: { produto: await removerFoto(id, imageId) } }), 'remoção da foto falhou')
}

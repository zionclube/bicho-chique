import { requireAdmin } from '@/lib/auth'
import { adicionarFotos } from '@/lib/loja-produtos'
import { jsonError, originAllowed, runJson } from '@/lib/http'

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!originAllowed(request)) return jsonError(403, 'origem não permitida')
  const auth = await requireAdmin(request)
  if (!auth.ok) return auth.response
  const { id } = await context.params
  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return jsonError(400, 'envie as fotos no formulário')
  }
  const fotos = form.getAll('fotos').filter((item): item is File => item instanceof File && item.size > 0)
  return runJson(async () => ({ body: { produto: await adicionarFotos(id, fotos) } }), 'envio de foto falhou')
}

import { requireUser } from '@/lib/auth'
import { jsonError, originAllowed } from '@/lib/http'
import { PetError, readPetPhoto, savePetPhoto } from '@/lib/pets'

function clientOnly(role: string) {
  if (role === 'client') return null
  return jsonError(403, 'esta ação é da conta do cliente')
}

async function clientFrom(request: Request) {
  const auth = await requireUser(request)
  if (!auth.ok) return auth
  const denied = clientOnly(auth.user.role)
  if (denied) return { ok: false as const, response: denied }
  return auth
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await clientFrom(request)
  if (!auth.ok) return auth.response
  const { id } = await context.params
  try {
    const photo = await readPetPhoto(auth.user.id, id)
    if (!photo) return jsonError(404, 'este pet ainda não tem foto')
    return new Response(new Uint8Array(photo.bytes), {
      headers: {
        'Content-Type': photo.mime,
        'Cache-Control': 'private, max-age=3600',
      },
    })
  } catch (error) {
    if (error instanceof PetError) return jsonError(error.status, error.message)
    console.error('foto do pet falhou')
    return jsonError(500, 'não foi possível concluir. tente de novo.')
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!originAllowed(request)) return jsonError(403, 'origem não permitida')
  const auth = await clientFrom(request)
  if (!auth.ok) return auth.response
  const { id } = await context.params
  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return jsonError(400, 'envie a foto no formulário')
  }
  const file = form.get('foto')
  if (!(file instanceof File) || file.size === 0) return jsonError(400, 'escolha uma foto')
  try {
    const pet = await savePetPhoto(auth.user.id, id, file)
    return Response.json({ pet }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof PetError) return jsonError(error.status, error.message)
    console.error('envio da foto do pet falhou')
    return jsonError(500, 'não foi possível concluir. tente de novo.')
  }
}

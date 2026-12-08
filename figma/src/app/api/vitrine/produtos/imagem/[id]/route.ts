import { lerFoto } from '@/lib/loja-produtos'

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response(null, { status: 404 })
  try {
    const foto = await lerFoto(id)
    if (!foto) return new Response(null, { status: 404 })
    return new Response(new Uint8Array(foto.bytes), {
      headers: {
        'Content-Type': foto.mime,
        'Cache-Control': 'public, max-age=86400',
      },
    })
  } catch {
    console.error('foto do produto falhou')
    return new Response(null, { status: 500 })
  }
}

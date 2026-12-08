import { and, asc, count, eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { getDb } from '../db/client'
import { shopProductImages, shopProducts } from '../db/schema'
import { AdminError } from './admin'
import { produtos, type Categoria, type Produto } from './produtos'
import { categoriasProduto, imageKind, parsePrecoReais, slugifyNome, splitDescricao } from './loja-produtos-texto'

export const maxFotos = 8
export const maxFotoBytes = 3 * 1024 * 1024

export type FotoProduto = { id: string; url: string; card: boolean }

export type ProdutoVitrine = Produto & {
  id: string
  ativo: boolean
  imagemCard: string | null
  imagens: FotoProduto[]
}

const categoriaSchema = z.enum(categoriasProduto)

const produtoInput = z.object({
  nome: z.string().trim().min(1, 'informe o nome').max(80, 'nome longo demais'),
  categoria: categoriaSchema,
  preco: z.string().trim().min(1, 'informe o preço'),
  medida: z.string().trim().min(1, 'informe a medida').max(40, 'medida longa demais'),
  resumo: z.string().trim().min(1, 'informe o resumo').max(140, 'resumo longo demais'),
  descricao: z.string().trim().min(1, 'informe a descrição').max(4000, 'descrição longa demais'),
  usadoNaLoja: z.boolean(),
  usoNaLoja: z.string().trim().max(180, 'texto longo demais').optional().default(''),
  ativo: z.boolean().optional().default(true),
})

function readProduto(body: unknown) {
  const parsed = produtoInput.safeParse(body)
  if (!parsed.success) throw new AdminError(parsed.error.issues[0]?.message ?? 'dados inválidos', 400)
  const input = parsed.data
  const paragrafos = splitDescricao(input.descricao)
  if (paragrafos.length === 0) throw new AdminError('informe a descrição', 400)
  if (input.usadoNaLoja && !input.usoNaLoja) {
    throw new AdminError('diga como a loja usa este produto', 400)
  }
  return {
    name: input.nome.replace(/\s+/g, ' '),
    category: input.categoria,
    priceCents: (() => {
      const cents = parsePrecoReais(input.preco)
      if (cents == null) throw new AdminError('preço inválido. use 46,90', 400)
      return cents
    })(),
    measure: input.medida.replace(/\s+/g, ' '),
    summary: input.resumo.replace(/\s+/g, ' '),
    description: paragrafos.join('\n\n'),
    usedInShop: input.usadoNaLoja,
    shopUse: input.usadoNaLoja ? input.usoNaLoja.replace(/\s+/g, ' ') : null,
    active: input.ativo,
  }
}

let prepared: Promise<void> | null = null

export function ensureShopCatalog() {
  prepared ??= prepareCatalog()
  return prepared
}

async function prepareCatalog() {
  const db = getDb()
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS shop_products (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      slug text NOT NULL,
      name text NOT NULL,
      category text NOT NULL,
      price_cents integer NOT NULL,
      measure text NOT NULL,
      summary text NOT NULL,
      description text NOT NULL,
      used_in_shop boolean NOT NULL DEFAULT false,
      shop_use text,
      active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT shop_products_slug_unique UNIQUE (slug),
      CONSTRAINT shop_products_category CHECK (category IN ('banho', 'brinquedo', 'comestivel', 'acessorio', 'higiene')),
      CONSTRAINT shop_products_price CHECK (price_cents > 0),
      CONSTRAINT shop_products_used CHECK (used_in_shop = false OR shop_use IS NOT NULL)
    )
  `)
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS shop_product_images (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      product_id uuid NOT NULL REFERENCES shop_products(id) ON DELETE CASCADE,
      position integer NOT NULL,
      mime text NOT NULL,
      bytes bytea NOT NULL,
      is_card boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT shop_product_images_mime CHECK (mime IN ('image/jpeg', 'image/png', 'image/webp')),
      CONSTRAINT shop_product_images_position CHECK (position >= 0),
      CONSTRAINT shop_product_images_bytes CHECK (octet_length(bytes) BETWEEN 1 AND 3145728)
    )
  `)
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS shop_product_images_one_card
      ON shop_product_images (product_id)
      WHERE is_card
  `)
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(8421101)`)
    const [{ total }] = await tx.select({ total: count() }).from(shopProducts)
    if (total > 0) return
    await tx.insert(shopProducts).values(
      produtos.map((item) => ({
        slug: item.slug,
        name: item.nome,
        category: item.categoria,
        priceCents: item.precoCentavos,
        measure: item.medida,
        summary: item.resumo,
        description: item.descricao.join('\n\n'),
        usedInShop: item.usadoNaLoja,
        shopUse: item.usoNaLoja ?? null,
        active: true,
      })),
    )
  })
}

function fotoUrl(id: string) {
  return `/api/vitrine/produtos/imagem/${id}`
}

function toProduto(
  row: typeof shopProducts.$inferSelect,
  imagens: { id: string; isCard: boolean }[],
): ProdutoVitrine {
  const fotos = imagens.map((imagem) => ({ id: imagem.id, url: fotoUrl(imagem.id), card: imagem.isCard }))
  const card = fotos.find((imagem) => imagem.card) ?? fotos[0] ?? null
  return {
    id: row.id,
    slug: row.slug,
    nome: row.name,
    categoria: row.category as Categoria,
    precoCentavos: row.priceCents,
    medida: row.measure,
    resumo: row.summary,
    descricao: splitDescricao(row.description),
    usadoNaLoja: row.usedInShop,
    usoNaLoja: row.shopUse ?? undefined,
    ativo: row.active,
    imagemCard: card?.url ?? null,
    imagens: fotos,
  }
}

async function imagensDe(productId: string) {
  return getDb()
    .select({
      id: shopProductImages.id,
      isCard: shopProductImages.isCard,
    })
    .from(shopProductImages)
    .where(eq(shopProductImages.productId, productId))
    .orderBy(asc(shopProductImages.position), asc(shopProductImages.createdAt))
}

export async function listarProdutosAdmin() {
  await ensureShopCatalog()
  const rows = await getDb().select().from(shopProducts).orderBy(asc(shopProducts.name))
  const imagens = await getDb()
    .select({
      id: shopProductImages.id,
      productId: shopProductImages.productId,
      isCard: shopProductImages.isCard,
      position: shopProductImages.position,
    })
    .from(shopProductImages)
    .orderBy(asc(shopProductImages.position))
  return rows.map((row) =>
    toProduto(
      row,
      imagens.filter((imagem) => imagem.productId === row.id),
    ),
  )
}

export async function obterProdutoAdmin(id: string) {
  await ensureShopCatalog()
  const [row] = await getDb().select().from(shopProducts).where(eq(shopProducts.id, id)).limit(1)
  if (!row) throw new AdminError('produto não encontrado', 404)
  return toProduto(row, await imagensDe(row.id))
}

async function slugLivre(base: string) {
  const db = getDb()
  let slug = base
  for (let attempt = 2; attempt < 50; attempt += 1) {
    const [found] = await db.select({ id: shopProducts.id }).from(shopProducts).where(eq(shopProducts.slug, slug)).limit(1)
    if (!found) return slug
    slug = `${base}-${attempt}`.slice(0, 70)
  }
  throw new AdminError('não foi possível criar o endereço do produto', 400)
}

export async function criarProduto(body: unknown) {
  await ensureShopCatalog()
  const input = readProduto(body)
  const slug = await slugLivre(slugifyNome(input.name))
  const [row] = await getDb().insert(shopProducts).values({ ...input, slug }).returning()
  if (!row) throw new AdminError('não foi possível salvar o produto', 500)
  return toProduto(row, [])
}

export async function atualizarProduto(id: string, body: unknown) {
  await ensureShopCatalog()
  const input = readProduto(body)
  const [row] = await getDb()
    .update(shopProducts)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(shopProducts.id, id))
    .returning()
  if (!row) throw new AdminError('produto não encontrado', 404)
  return toProduto(row, await imagensDe(row.id))
}

export async function adicionarFotos(id: string, files: File[]) {
  await ensureShopCatalog()
  if (files.length === 0) throw new AdminError('escolha ao menos uma foto', 400)
  const [product] = await getDb().select({ id: shopProducts.id }).from(shopProducts).where(eq(shopProducts.id, id)).limit(1)
  if (!product) throw new AdminError('produto não encontrado', 404)
  const atuais = await imagensDe(id)
  if (atuais.length + files.length > maxFotos) {
    throw new AdminError(`cada produto aceita até ${maxFotos} fotos`, 400)
  }
  const preparados: { mime: 'image/jpeg' | 'image/png' | 'image/webp'; bytes: Buffer }[] = []
  for (const file of files) {
    if (file.size <= 0 || file.size > maxFotoBytes) throw new AdminError('cada foto pode ter até 3 MB', 400)
    const bytes = Buffer.from(await file.arrayBuffer())
    const mime = imageKind(bytes)
    if (!mime) throw new AdminError('envie foto JPG, PNG ou WebP', 400)
    preparados.push({ mime, bytes })
  }
  const db = getDb()
  await db.transaction(async (tx) => {
    let position = atuais.length
    let cardLivre = !atuais.some((imagem) => imagem.isCard)
    for (const foto of preparados) {
      await tx.insert(shopProductImages).values({
        productId: id,
        position,
        mime: foto.mime,
        bytes: foto.bytes,
        isCard: cardLivre,
      })
      cardLivre = false
      position += 1
    }
  })
  return obterProdutoAdmin(id)
}

export async function escolherFotoCard(id: string, imageId: string) {
  await ensureShopCatalog()
  const db = getDb()
  await db.transaction(async (tx) => {
    const [imagem] = await tx
      .select({ id: shopProductImages.id })
      .from(shopProductImages)
      .where(and(eq(shopProductImages.id, imageId), eq(shopProductImages.productId, id)))
      .limit(1)
    if (!imagem) throw new AdminError('foto não encontrada', 404)
    await tx.update(shopProductImages).set({ isCard: false }).where(eq(shopProductImages.productId, id))
    await tx.update(shopProductImages).set({ isCard: true }).where(eq(shopProductImages.id, imageId))
  })
  return obterProdutoAdmin(id)
}

export async function removerFoto(id: string, imageId: string) {
  await ensureShopCatalog()
  const db = getDb()
  await db.transaction(async (tx) => {
    const [imagem] = await tx
      .select({ id: shopProductImages.id, isCard: shopProductImages.isCard })
      .from(shopProductImages)
      .where(and(eq(shopProductImages.id, imageId), eq(shopProductImages.productId, id)))
      .limit(1)
    if (!imagem) throw new AdminError('foto não encontrada', 404)
    await tx.delete(shopProductImages).where(eq(shopProductImages.id, imageId))
    if (!imagem.isCard) return
    const [proxima] = await tx
      .select({ id: shopProductImages.id })
      .from(shopProductImages)
      .where(eq(shopProductImages.productId, id))
      .orderBy(asc(shopProductImages.position))
      .limit(1)
    if (proxima) {
      await tx.update(shopProductImages).set({ isCard: true }).where(eq(shopProductImages.id, proxima.id))
    }
  })
  return obterProdutoAdmin(id)
}

export async function lerFoto(imageId: string) {
  await ensureShopCatalog()
  const [imagem] = await getDb()
    .select({ mime: shopProductImages.mime, bytes: shopProductImages.bytes })
    .from(shopProductImages)
    .where(eq(shopProductImages.id, imageId))
    .limit(1)
  if (!imagem) return null
  return imagem
}

export async function listarVitrine() {
  await ensureShopCatalog()
  const rows = await getDb().select().from(shopProducts).where(eq(shopProducts.active, true)).orderBy(asc(shopProducts.name))
  const imagens = await getDb()
    .select({
      id: shopProductImages.id,
      productId: shopProductImages.productId,
      isCard: shopProductImages.isCard,
      position: shopProductImages.position,
    })
    .from(shopProductImages)
    .orderBy(asc(shopProductImages.position))
  return rows.map((row) =>
    toProduto(
      row,
      imagens.filter((imagem) => imagem.productId === row.id),
    ),
  )
}

export async function vitrinePorSlug(slug: string) {
  const itens = await listarVitrine()
  return itens.find((item) => item.slug === slug) ?? null
}

export async function carregarVitrine() {
  try {
    return await listarVitrine()
  } catch {
    return produtos.map(
      (item): ProdutoVitrine => ({
        ...item,
        id: item.slug,
        ativo: true,
        imagemCard: null,
        imagens: [],
      }),
    )
  }
}

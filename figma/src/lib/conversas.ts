import { randomBytes } from 'node:crypto'
import { asc, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'
import { getDb } from '../db/client'
import { conversationMessages, conversations, users } from '../db/schema'
import { hashSessionToken } from './session'

export const guestChatCookieName = 'bicho_conversa'
const guestChatMs = 30 * 24 * 60 * 60 * 1000
const windowMs = 15 * 60 * 1000
const maxMessages = 20

type Viewer = { id: string; role: 'client' | 'admin'; name: string } | null

export class ConversaError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

const requiredText = (empty: string) =>
  z
    .string({ required_error: empty, invalid_type_error: empty })
    .trim()
    .min(1, empty)

const messageField = requiredText('escreva a mensagem').max(1000, 'mensagem longa demais')

const guestSchema = z.object({
  name: requiredText('informe o nome').max(80, 'nome longo demais'),
  phone: requiredText('informe o telefone'),
  body: messageField,
})

const hits = new Map<string, number[]>()

function allowMessage(key: string) {
  const now = Date.now()
  const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs)
  if (recent.length >= maxMessages) return false
  recent.push(now)
  hits.set(key, recent)
  return true
}

function phoneDigits(value: string) {
  const digits = value.replace(/\D/g, '')
  if (digits.length < 10 || digits.length > 13) {
    throw new ConversaError('informe o telefone com DDD', 400)
  }
  return digits
}

export function whatsappUrl(phone: string) {
  const digits = phone.replace(/\D/g, '')
  const international = digits.startsWith('55') && digits.length >= 12 ? digits : `55${digits}`
  const text = encodeURIComponent('Olá, aqui é a Bicho Chique.')
  return `https://wa.me/${international}?text=${text}`
}

function isUnique(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === '23505'
}

function viewerKey(request: Request, viewer: Viewer) {
  if (viewer?.role === 'client') return `user:${viewer.id}`
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return `ip:${forwarded || 'local'}`
}

async function messagesOf(conversationId: string) {
  const rows = await getDb()
    .select({
      id: conversationMessages.id,
      sender: conversationMessages.sender,
      body: conversationMessages.body,
      createdAt: conversationMessages.createdAt,
    })
    .from(conversationMessages)
    .where(eq(conversationMessages.conversationId, conversationId))
    .orderBy(asc(conversationMessages.createdAt))
  return rows.map((row) => ({
    id: row.id,
    sender: row.sender as 'cliente' | 'loja',
    body: row.body,
    createdAt: row.createdAt,
  }))
}

async function accountConversation(userId: string) {
  const db = getDb()
  const existing = await db.select().from(conversations).where(eq(conversations.userId, userId)).limit(1)
  if (existing[0]) return existing[0]
  try {
    const inserted = await db.insert(conversations).values({ userId, channel: 'conta' }).returning()
    const row = inserted[0]
    if (!row) throw new ConversaError('não foi possível concluir. tente de novo.', 500)
    return row
  } catch (error) {
    if (!isUnique(error)) throw error
    const again = await db.select().from(conversations).where(eq(conversations.userId, userId)).limit(1)
    const row = again[0]
    if (!row) throw error
    return row
  }
}

export async function readConversation(viewer: Viewer, guestToken: string | null) {
  if (viewer?.role === 'admin') return null
  if (viewer?.role === 'client') {
    const rows = await getDb().select().from(conversations).where(eq(conversations.userId, viewer.id)).limit(1)
    const conversation = rows[0]
    if (!conversation) return { id: null, channel: 'conta' as const, messages: [] }
    return {
      id: conversation.id,
      channel: 'conta' as const,
      messages: await messagesOf(conversation.id),
    }
  }
  if (!guestToken) return null
  const rows = await getDb()
    .select()
    .from(conversations)
    .where(eq(conversations.guestTokenHash, hashSessionToken(guestToken)))
    .limit(1)
  const conversation = rows[0]
  if (!conversation || conversation.channel !== 'whatsapp') return null
  return {
    id: conversation.id,
    channel: 'whatsapp' as const,
    messages: await messagesOf(conversation.id),
  }
}

export async function sendMessage(request: Request, viewer: Viewer, input: unknown) {
  if (viewer?.role === 'admin') {
    throw new ConversaError('a conta da loja responde no painel', 403)
  }
  if (!allowMessage(viewerKey(request, viewer))) {
    throw new ConversaError('muitas mensagens agora. tente de novo em alguns minutos', 429)
  }

  if (viewer?.role === 'client') {
    const parsed = z.object({ body: messageField }).safeParse(input)
    if (!parsed.success) throw new ConversaError(parsed.error.issues[0]?.message ?? 'dados inválidos', 400)
    const conversation = await accountConversation(viewer.id)
    await getDb().insert(conversationMessages).values({
      conversationId: conversation.id,
      sender: 'cliente',
      body: parsed.data.body,
    })
    return {
      cookie: null,
      conversation: {
        id: conversation.id,
        channel: 'conta' as const,
        messages: await messagesOf(conversation.id),
      },
    }
  }

  const guestToken = readGuestToken(request)
  if (guestToken) {
    const rows = await getDb()
      .select()
      .from(conversations)
      .where(eq(conversations.guestTokenHash, hashSessionToken(guestToken)))
      .limit(1)
    const conversation = rows[0]
    if (conversation?.channel === 'whatsapp') {
      const parsed = z.object({ body: messageField }).safeParse(input)
      if (!parsed.success) throw new ConversaError(parsed.error.issues[0]?.message ?? 'dados inválidos', 400)
      await getDb().insert(conversationMessages).values({
        conversationId: conversation.id,
        sender: 'cliente',
        body: parsed.data.body,
      })
      return {
        cookie: null,
        conversation: {
          id: conversation.id,
          channel: 'whatsapp' as const,
          messages: await messagesOf(conversation.id),
        },
      }
    }
  }

  const parsed = guestSchema.safeParse(input)
  if (!parsed.success) throw new ConversaError(parsed.error.issues[0]?.message ?? 'dados inválidos', 400)
  const phone = phoneDigits(parsed.data.phone)
  const token = randomBytes(32).toString('base64url')
  const inserted = await getDb()
    .insert(conversations)
    .values({
      channel: 'whatsapp',
      guestName: parsed.data.name.replace(/\s+/g, ' '),
      guestPhone: phone,
      guestTokenHash: hashSessionToken(token),
    })
    .returning()
  const conversation = inserted[0]
  if (!conversation) throw new ConversaError('não foi possível concluir. tente de novo.', 500)
  await getDb().insert(conversationMessages).values({
    conversationId: conversation.id,
    sender: 'cliente',
    body: parsed.data.body,
  })
  return {
    cookie: { token, expiresAt: new Date(Date.now() + guestChatMs) },
    conversation: {
      id: conversation.id,
      channel: 'whatsapp' as const,
      messages: await messagesOf(conversation.id),
    },
  }
}

function readGuestToken(request: Request) {
  const header = request.headers.get('cookie')
  if (!header) return null
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=')
    if (key === guestChatCookieName) return decodeURIComponent(rest.join('='))
  }
  return null
}

export async function listAdminConversations() {
  const db = getDb()
  const rows = await db
    .select({
      id: conversations.id,
      channel: conversations.channel,
      guestName: conversations.guestName,
      guestPhone: conversations.guestPhone,
      createdAt: conversations.createdAt,
      userName: users.name,
      userEmail: users.email,
      userPhone: users.phone,
    })
    .from(conversations)
    .leftJoin(users, eq(users.id, conversations.userId))
  if (rows.length === 0) return []
  const messageRows = await db
    .select({
      id: conversationMessages.id,
      conversationId: conversationMessages.conversationId,
      sender: conversationMessages.sender,
      body: conversationMessages.body,
      createdAt: conversationMessages.createdAt,
    })
    .from(conversationMessages)
    .where(
      inArray(
        conversationMessages.conversationId,
        rows.map((row) => row.id),
      ),
    )
    .orderBy(asc(conversationMessages.createdAt))
  return rows
    .map((row) => {
      const messages = messageRows
        .filter((message) => message.conversationId === row.id)
        .map((message) => ({
          id: message.id,
          sender: message.sender as 'cliente' | 'loja',
          body: message.body,
          createdAt: message.createdAt,
        }))
      const phone = row.channel === 'whatsapp' ? row.guestPhone : row.userPhone
      return {
        id: row.id,
        channel: row.channel as 'conta' | 'whatsapp',
        name: row.channel === 'whatsapp' ? (row.guestName ?? 'Contato') : (row.userName ?? 'Cliente'),
        email: row.channel === 'conta' ? row.userEmail : null,
        phone,
        whatsappUrl: row.channel === 'whatsapp' && phone ? whatsappUrl(phone) : null,
        createdAt: row.createdAt,
        messages,
      }
    })
    .sort((a, b) => {
      const aTime = a.messages.at(-1)?.createdAt.getTime() ?? a.createdAt.getTime()
      const bTime = b.messages.at(-1)?.createdAt.getTime() ?? b.createdAt.getTime()
      return bTime - aTime
    })
}

export async function replyToAccountConversation(conversationId: string, input: unknown) {
  const parsed = z.object({ body: messageField }).safeParse(input)
  if (!parsed.success) throw new ConversaError(parsed.error.issues[0]?.message ?? 'dados inválidos', 400)
  if (!z.string().uuid().safeParse(conversationId).success) {
    throw new ConversaError('conversa não encontrada', 404)
  }
  const rows = await getDb().select().from(conversations).where(eq(conversations.id, conversationId)).limit(1)
  const conversation = rows[0]
  if (!conversation) throw new ConversaError('conversa não encontrada', 404)
  if (conversation.channel !== 'conta') {
    throw new ConversaError('este contato recebe a resposta no WhatsApp', 409)
  }
  await getDb().insert(conversationMessages).values({
    conversationId,
    sender: 'loja',
    body: parsed.data.body,
  })
  const all = await listAdminConversations()
  const thread = all.find((item) => item.id === conversationId)
  if (!thread) throw new ConversaError('conversa não encontrada', 404)
  return thread
}

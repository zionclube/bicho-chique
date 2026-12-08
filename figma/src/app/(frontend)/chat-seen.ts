const storageKey = 'bicho-chat-seen'

export type IncomingChat = { id: string; name: string; body: string }

export function incomingChats(
  conversations: { name: string; messages: { id: string; sender: string; body: string }[] }[],
): IncomingChat[] {
  return conversations.flatMap((conversation) =>
    conversation.messages
      .filter((message) => message.sender === 'cliente')
      .map((message) => ({ id: message.id, name: conversation.name, body: message.body })),
  )
}

function readSeen() {
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw === null) return null
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return new Set<string>()
    return new Set(parsed.filter((item) => typeof item === 'string'))
  } catch {
    return new Set<string>()
  }
}

export function markChatsSeen(ids: string[]) {
  const seen = readSeen() ?? new Set<string>()
  for (const id of ids) seen.add(id)
  localStorage.setItem(storageKey, JSON.stringify([...seen]))
}

export function unseenChats(messages: IncomingChat[]) {
  const seen = readSeen()
  if (!seen) {
    markChatsSeen(messages.map((message) => message.id))
    return []
  }
  return messages.filter((message) => !seen.has(message.id))
}

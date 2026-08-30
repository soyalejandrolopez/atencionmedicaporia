import { getQuery } from 'h3'
import { requireUser } from '~~/server/utils/auth'

export default defineEventHandler(async (event) => {
  const { db, user } = await requireUser(event)
  const query = getQuery(event)

  // GET /api/agent/conversations?history=true → lista de conversaciones
  const { results } = await db.prepare(
    `SELECT id, status, created_at, updated_at FROM conversations
     WHERE user_id = ? ORDER BY updated_at DESC`
  ).bind(user.id).all()

  // GET /api/agent/conversations?id=xxx → mensajes de una conversación
  if (typeof query.id === 'string') {
    const conv = await db.prepare('SELECT id FROM conversations WHERE id = ? AND user_id = ?').bind(query.id, user.id).first()
    if (!conv) throw createError({ statusCode: 404, statusMessage: 'Conversación no encontrada' })
    const { results: messages } = await db.prepare(
      'SELECT id, role, content, tool_name, created_at FROM messages WHERE conversation_id = ? ORDER BY id'
    ).bind(query.id).all()
    return { conversationId: query.id, messages }
  }

  return results
})
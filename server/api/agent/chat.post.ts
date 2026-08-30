import { createError, readBody } from 'h3'
import { requireUser } from '~~/server/utils/auth'
import { getEnv } from '~~/server/utils/cloudflare'
import { toolsFor, systemPrompt, type AgentKind } from '~~/server/ai/agents'
import { runAgentLoop } from '~~/server/ai/run-agent'

const HISTORY_LIMIT = 24

export default defineEventHandler(async (event) => {
  const { db, user } = await requireUser(event)
  const env = getEnv(event)
  const body = (await readBody(event)) as { message?: string; agent?: string; conversationId?: string }

  const message = String(body?.message ?? '').trim().slice(0, 2000)
  if (!message) throw createError({ statusCode: 400, statusMessage: 'Mensaje vacío' })

  const agent: AgentKind = body?.agent === 'doctor' ? 'doctor' : 'booking'
  const requestedId = typeof body?.conversationId === 'string' ? body.conversationId : null

  // 1. Resolver la conversación (o crear una nueva)
  let conversationId: string
  if (requestedId) {
    const conv = (await db.prepare('SELECT id, user_id, doctor_id FROM conversations WHERE id = ? AND user_id = ?').bind(requestedId, user.id).first()) as { id: string } | null
    if (!conv) throw createError({ statusCode: 404, statusMessage: 'Conversación no encontrada' })
    conversationId = conv.id
  } else {
    conversationId = crypto.randomUUID()
    await db.prepare('INSERT INTO conversations (id, user_id, status) VALUES (?, ?, ?)').bind(conversationId, user.id, 'open').run()
  }

  // 2. Guardar el mensaje del usuario
  await db.prepare('INSERT INTO messages (conversation_id, role, content) VALUES (?, ?, ?)').bind(conversationId, 'user', message).run()

  // 3. Historial
  const { results } = await db.prepare(
    'SELECT role, content, tool_name FROM messages WHERE conversation_id = ? ORDER BY id DESC LIMIT ?'
  ).bind(conversationId, HISTORY_LIMIT).all()
  const history = (results as any[])
    .reverse()
    .map(m => ({ role: m.role, content: m.content, name: m.tool_name ?? undefined }))

  // 4. Ejecutar el agente
  const { reply, trace } = await runAgentLoop(env, systemPrompt(agent, user), history, toolsFor(agent, env, user))

  // 5. Guardar la respuesta y el rastro de herramientas
  const traceText = trace.map(t => `[${t.tool}] ${typeof t.result === 'string' ? t.result : JSON.stringify(t.result)}`).join('\n')
  await db.prepare('INSERT INTO messages (conversation_id, role, content, tool_name) VALUES (?, ?, ?, ?)').bind(conversationId, 'agent', reply, 'reply').run()
  if (traceText) {
    await db.prepare('INSERT INTO messages (conversation_id, role, content, tool_name) VALUES (?, ?, ?, ?)').bind(conversationId, 'tool', traceText, 'tool_trace').run()
  }
  await db.prepare('UPDATE conversations SET updated_at = datetime(\'now\') WHERE id = ?').bind(conversationId).run()

  return { conversationId, reply, trace }
})
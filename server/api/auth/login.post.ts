import { createError, readBody } from 'h3'
import { getEnv } from '~~/server/utils/cloudflare'
import { createSession, publicUser, verifyPassword } from '~~/server/utils/auth'
import { normalizeEmail } from '~~/server/utils/db'

export default defineEventHandler(async (event) => {
  const env = getEnv(event)
  const body = (await readBody(event)) as { email?: string; password?: string }
  const email = normalizeEmail(String(body?.email ?? ''))
  const password = String(body?.password ?? '')

  const user = (await env.DB.prepare(`
    SELECT u.*, d.id AS doctor_id, d.specialty
    FROM users u
    LEFT JOIN doctors d ON d.user_id = u.id
    WHERE u.email = ?
  `).bind(email).first()) as { id: number; password_hash: string; name: string; email: string; role: string; phone?: string; doctor_id?: number; specialty?: string } | null
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    throw createError({ statusCode: 401, statusMessage: 'Email o contraseña incorrectos' })
  }

  const token = await createSession(env, user.id)
  return { token, user: publicUser(user) }
})
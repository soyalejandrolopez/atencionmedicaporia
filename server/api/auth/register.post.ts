import { createError, readBody } from 'h3'
import { getEnv } from '~~/server/utils/cloudflare'
import { createSession, hashPassword, publicUser } from '~~/server/utils/auth'
import { normalizeEmail } from '~~/server/utils/db'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default defineEventHandler(async (event) => {
  const env = getEnv(event)
  const body = (await readBody(event)) as { name?: string; email?: string; password?: string; role?: string; phone?: string; specialty?: string; bio?: string }
  const name = String(body?.name ?? '').trim()
  const email = normalizeEmail(String(body?.email ?? ''))
  const password = String(body?.password ?? '')
  const role = body?.role === 'doctor' ? 'doctor' : 'patient'
  const phone = String(body?.phone ?? '').trim()

  if (name.length < 2) throw createError({ statusCode: 400, statusMessage: 'El nombre es obligatorio' })
  if (!EMAIL_RE.test(email)) throw createError({ statusCode: 400, statusMessage: 'Email inválido' })
  if (password.length < 6) throw createError({ statusCode: 400, statusMessage: 'La contraseña debe tener al menos 6 caracteres' })

  const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first()
  if (existing) throw createError({ statusCode: 409, statusMessage: 'Ya existe una cuenta con ese email' })

  const passwordHash = await hashPassword(password)
  const result = await env.DB.prepare(
    'INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?)'
  ).bind(name, email, passwordHash, role, phone).run()
  const userId = result.meta.last_row_id

  if (role === 'doctor') {
    const specialty = String(body?.specialty ?? '').trim() || 'Medicina general'
    const bio = String(body?.bio ?? '').trim()
    await env.DB.prepare(
      'INSERT INTO doctors (user_id, specialty, bio) VALUES (?, ?, ?)'
    ).bind(userId, specialty, bio).run()
  }

  const token = await createSession(env, userId)
  const user = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(userId).first()

  return { token, user: publicUser({ ...user, doctor_id: role === 'doctor' ? userId : null, specialty: role === 'doctor' ? body?.specialty : null }) }
})
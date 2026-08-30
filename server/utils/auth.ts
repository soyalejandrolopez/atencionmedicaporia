import { createError, getHeader, getQuery } from 'h3'
import type { H3Event } from 'h3'
import { getEnv, type AppEnv } from './cloudflare'

export const SESSION_DAYS = 30

function toB64(bytes: Uint8Array): string {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s)
}

function fromB64(b64: string): Uint8Array<ArrayBuffer> {
  const raw = atob(b64)
  const arr = new Uint8Array(raw.length) as unknown as Uint8Array<ArrayBuffer>
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i)
  return arr
}

/** Hashea una contraseña con PBKDF2-SHA256 (WebCrypto, funciona en Workers). */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, km, 256))
  return `pbkdf2$100000$${toB64(salt)}$${toB64(bits)}`
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$')
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false
  const iterations = Number(parts[1])
  const salt = fromB64(parts[2])
  const expected = fromB64(parts[3])
  const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, km, expected.length * 8))
  if (bits.length !== expected.length) return false
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] !== expected[i]) return false
  }
  return true
}

export async function createSession(env: AppEnv, userId: number): Promise<string> {
  const token = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '').slice(0, 16)
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString()
  await env.DB.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').bind(token, userId, expiresAt).run()
  return token
}

export async function getUserFromToken(env: AppEnv, token: string | null) {
  if (!token) return null
  return env.DB.prepare(`
    SELECT u.id, u.name, u.email, u.role, u.phone,
           d.id AS doctor_id, d.specialty, d.active AS doctor_active
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    LEFT JOIN doctors d ON d.user_id = u.id
    WHERE s.token = ? AND s.expires_at > datetime('now')
  `).bind(token).first()
}

export function getAuthToken(event: H3Event): string | null {
  const header = getHeader(event, 'authorization')
  if (header?.startsWith('Bearer ')) return header.slice(7)
  const query = getQuery(event)
  if (typeof query.token === 'string') return query.token
  return null
}

export function publicUser(u: any) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    phone: u.phone,
    doctorId: u.doctor_id ?? null,
    specialty: u.specialty ?? null,
  }
}

export async function requireUser(event: H3Event) {
  const env = getEnv(event)
  const user = await getUserFromToken(env, getAuthToken(event))
  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'No autorizado' })
  }
  return { env, user, db: env.DB }
}

export async function requireRole(event: H3Event, role: 'patient' | 'doctor' | 'admin') {
  const ctx = await requireUser(event)
  if (ctx.user.role !== role) {
    throw createError({ statusCode: 403, statusMessage: 'Acceso denegado' })
  }
  return ctx
}
import { getEnv } from '~~/server/utils/cloudflare'
import { getAuthToken } from '~~/server/utils/auth'

export default defineEventHandler(async (event) => {
  const env = getEnv(event)
  const token = getAuthToken(event)
  if (token) {
    await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run()
  }
  return { ok: true }
})
import { getEnv } from '~~/server/utils/cloudflare'
import { getAuthToken, publicUser, getUserFromToken } from '~~/server/utils/auth'

export default defineEventHandler(async (event) => {
  const env = getEnv(event)
  const user = await getUserFromToken(env, getAuthToken(event))
  if (!user) throw createError({ statusCode: 401, statusMessage: 'No autorizado' })
  return publicUser(user)
})
import { getRouterParam, getQuery, createError } from 'h3'
import { getEnv } from '~~/server/utils/cloudflare'
import { getAvailableSlots } from '~~/server/utils/db'

export default defineEventHandler(async (event) => {
  const env = getEnv(event)
  const id = Number(getRouterParam(event, 'id'))
  const query = getQuery(event)
  const date = typeof query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(query.date) ? query.date : null

  if (!Number.isInteger(id)) throw createError({ statusCode: 400, statusMessage: 'ID inválido' })
  if (!date) throw createError({ statusCode: 400, statusMessage: 'Se requiere una fecha (YYYY-MM-DD)' })

  const doctor = await env.DB.prepare('SELECT id FROM doctors WHERE id = ? AND active = 1').bind(id).first()
  if (!doctor) throw createError({ statusCode: 404, statusMessage: 'Médico no encontrado' })

  const slots = await getAvailableSlots(env, id, date)
  return { date, slots }
})
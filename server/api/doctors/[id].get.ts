import { getRouterParam, createError } from 'h3'
import { getEnv } from '~~/server/utils/cloudflare'

export default defineEventHandler(async (event) => {
  const env = getEnv(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id)) throw createError({ statusCode: 400, statusMessage: 'ID inválido' })

  const doctor = await env.DB.prepare(`
    SELECT d.id, d.user_id, d.specialty, d.bio, d.photo_url, d.price_cents, d.rating,
           u.name, u.phone
    FROM doctors d JOIN users u ON u.id = d.user_id
    WHERE d.id = ? AND d.active = 1
  `).bind(id).first()
  if (!doctor) throw createError({ statusCode: 404, statusMessage: 'Médico no encontrado' })

  const availability = await env.DB.prepare(
    'SELECT id, day_of_week, start_time, end_time, slot_minutes FROM availability WHERE doctor_id = ? ORDER BY day_of_week, start_time'
  ).bind(id).all()

  return { ...doctor, availability: availability.results }
})
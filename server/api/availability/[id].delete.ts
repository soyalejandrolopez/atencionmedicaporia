import { createError, getRouterParam } from 'h3'
import { requireRole } from '~~/server/utils/auth'

export default defineEventHandler(async (event) => {
  const { db, user } = await requireRole(event, 'doctor')
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id)) throw createError({ statusCode: 400, statusMessage: 'ID inválido' })

  const doctor = await db.prepare('SELECT id FROM doctors WHERE user_id = ?').bind(user.id).first()
  if (!doctor) throw createError({ statusCode: 404, statusMessage: 'Perfil de médico no encontrado' })

  const block = await db.prepare('SELECT id FROM availability WHERE id = ? AND doctor_id = ?').bind(id, doctor.id).first()
  if (!block) throw createError({ statusCode: 404, statusMessage: 'Bloque no encontrado' })

  await db.prepare('DELETE FROM availability WHERE id = ?').bind(id).run()
  return { ok: true }
})
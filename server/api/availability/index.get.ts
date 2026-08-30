import { requireRole } from '~~/server/utils/auth'

export default defineEventHandler(async (event) => {
  const { db, user } = await requireRole(event, 'doctor')

  const doctor = await db.prepare('SELECT id FROM doctors WHERE user_id = ?').bind(user.id).first()
  if (!doctor) throw createError({ statusCode: 404, statusMessage: 'Perfil de médico no encontrado' })

  const { results } = await db.prepare(
    'SELECT id, day_of_week, start_time, end_time, slot_minutes FROM availability WHERE doctor_id = ? ORDER BY day_of_week, start_time'
  ).bind(doctor.id).all()

  return { doctorId: doctor.id, availability: results }
})
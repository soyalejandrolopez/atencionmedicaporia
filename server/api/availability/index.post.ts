import { createError, readBody } from 'h3'
import { requireRole } from '~~/server/utils/auth'

const DAY_NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

export default defineEventHandler(async (event) => {
  const { db, user } = await requireRole(event, 'doctor')

  const doctor = await db.prepare('SELECT id FROM doctors WHERE user_id = ?').bind(user.id).first()
  if (!doctor) throw createError({ statusCode: 404, statusMessage: 'Perfil de médico no encontrado' })

  const body = (await readBody(event)) as { dayOfWeek?: number; startTime?: string; endTime?: string; slotMinutes?: number }
  const dayOfWeek = Number(body?.dayOfWeek)
  const startTime = String(body?.startTime ?? '')
  const endTime = String(body?.endTime ?? '')
  const slotMinutes = Number(body?.slotMinutes ?? 30)

  if (!Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6) {
    throw createError({ statusCode: 400, statusMessage: `Día inválido (0=domingo, 6=sábado). ${DAY_NAMES[dayOfWeek] ?? ''}` })
  }
  if (!/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime)) {
    throw createError({ statusCode: 400, statusMessage: 'Formato de hora inválido (HH:MM)' })
  }
  if (startTime >= endTime) throw createError({ statusCode: 400, statusMessage: 'La hora de inicio debe ser anterior a la de fin' })

  const existing = await db.prepare(
    'SELECT id FROM availability WHERE doctor_id = ? AND day_of_week = ? AND start_time = ? AND end_time = ?'
  ).bind(doctor.id, dayOfWeek, startTime, endTime).first()

  if (existing) {
    await db.prepare('UPDATE availability SET slot_minutes = ? WHERE id = ?').bind(slotMinutes, existing.id).run()
    return { ok: true, id: existing.id, updated: true }
  }

  const result = await db.prepare(
    'INSERT INTO availability (doctor_id, day_of_week, start_time, end_time, slot_minutes) VALUES (?, ?, ?, ?, ?)'
  ).bind(doctor.id, dayOfWeek, startTime, endTime, slotMinutes).run()

  return { ok: true, id: result.meta.last_row_id, updated: false }
})
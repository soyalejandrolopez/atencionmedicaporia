import { createError, readBody } from 'h3'
import { requireUser } from '~~/server/utils/auth'
import { getEnv } from '~~/server/utils/cloudflare'
import { isSlotAvailable } from '~~/server/utils/db'

export default defineEventHandler(async (event) => {
  const { db, user } = await requireUser(event)
  const env = getEnv(event)
  const body = (await readBody(event)) as { doctorId?: number; date?: string; time?: string; reason?: string }

  const doctorId = Number(body?.doctorId)
  const date = String(body?.date ?? '')
  const time = String(body?.time ?? '')
  const reason = String(body?.reason ?? '').trim().slice(0, 500)

  if (!Number.isInteger(doctorId)) throw createError({ statusCode: 400, statusMessage: 'Médico inválido' })
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw createError({ statusCode: 400, statusMessage: 'Fecha inválida' })
  if (!/^\d{2}:\d{2}$/.test(time)) throw createError({ statusCode: 400, statusMessage: 'Hora inválida' })

  const doctor = await db.prepare('SELECT id FROM doctors WHERE id = ? AND active = 1').bind(doctorId).first()
  if (!doctor) throw createError({ statusCode: 404, statusMessage: 'Médico no encontrado' })

  const free = await isSlotAvailable(env, doctorId, date, time)
  if (!free) throw createError({ statusCode: 409, statusMessage: 'Ese turno ya no está disponible' })

  const slotMinutes = 30
  const [h, m] = time.split(':').map(Number)
  const endMin = (h * 60) + m + slotMinutes
  const endTime = `${String(Math.floor(endMin / 60)).padStart(2, '0')}:${String(endMin % 60).padStart(2, '0')}`

  const result = await db.prepare(
    `INSERT INTO appointments (doctor_id, patient_id, date, start_time, end_time, reason, status, booked_by)
     VALUES (?, ?, ?, ?, ?, ?, 'confirmed', 'patient')`
  ).bind(doctorId, user.id, date, time, endTime, reason).run()

  return { ok: true, id: result.meta.last_row_id }
})
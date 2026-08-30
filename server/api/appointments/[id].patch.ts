import { createError, getRouterParam, readBody } from 'h3'
import { requireUser } from '~~/server/utils/auth'

const VALID_STATUS = ['pending', 'confirmed', 'cancelled', 'completed']

export default defineEventHandler(async (event) => {
  const { db, user } = await requireUser(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id)) throw createError({ statusCode: 400, statusMessage: 'ID inválido' })

  const body = (await readBody(event)) as { status?: string }
  const status = String(body?.status ?? '')
  if (!VALID_STATUS.includes(status)) {
    throw createError({ statusCode: 400, statusMessage: 'Estado inválido' })
  }

  const appt = await db.prepare('SELECT * FROM appointments WHERE id = ?').bind(id).first()
  if (!appt) throw createError({ statusCode: 404, statusMessage: 'Cita no encontrada' })

  // Un paciente solo puede cancelar sus propias citas
  if (user.role === 'patient') {
    if (appt.patient_id !== user.id) throw createError({ statusCode: 403, statusMessage: 'Acceso denegado' })
    if (status !== 'cancelled') throw createError({ statusCode: 403, statusMessage: 'Solo puedes cancelar tu cita' })
  }
  // Un médico solo gestiona sus propias citas
  if (user.role === 'doctor') {
    const doc = await db.prepare('SELECT id FROM doctors WHERE user_id = ?').bind(user.id).first()
    if (!doc || appt.doctor_id !== doc.id) throw createError({ statusCode: 403, statusMessage: 'Acceso denegado' })
  }

  await db.prepare('UPDATE appointments SET status = ? WHERE id = ?').bind(status, id).run()
  return { ok: true, id, status }
})
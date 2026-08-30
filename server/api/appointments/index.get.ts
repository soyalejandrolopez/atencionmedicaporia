import { getQuery } from 'h3'
import { requireUser } from '~~/server/utils/auth'

export default defineEventHandler(async (event) => {
  const { db, user } = await requireUser(event)
  const query = getQuery(event)
  const status = typeof query.status === 'string' ? query.status : null

  const userKey = user.role === 'doctor' ? 'a.doctor_id' : 'a.patient_id'

  let sql = `
    SELECT a.id, a.date, a.start_time, a.end_time, a.reason, a.status, a.booked_by, a.created_at,
           d.id AS doctor_id, d.specialty, d.price_cents AS doctor_price,
           du.name AS doctor_name,
           u.name AS patient_name, u.phone AS patient_phone
    FROM appointments a
    JOIN doctors d ON d.id = a.doctor_id
    JOIN users du ON du.id = d.user_id
    JOIN users u ON u.id = a.patient_id
    WHERE ${userKey} = ?
  `
  const binds: any[] = [user.id]
  if (status) {
    sql += ' AND a.status = ?'
    binds.push(status)
  }
  sql += ' ORDER BY a.date DESC, a.start_time DESC'

  const { results } = await db.prepare(sql).bind(...binds).all()
  return results
})
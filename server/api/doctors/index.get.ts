import { getQuery } from 'h3'
import { getEnv } from '~~/server/utils/cloudflare'

export default defineEventHandler(async (event) => {
  const env = getEnv(event)
  const query = getQuery(event)
  const specialty = typeof query.specialty === 'string' ? query.specialty : null

  let sql = `
    SELECT d.id, d.specialty, d.bio, d.photo_url, d.price_cents, d.rating,
           u.name, u.phone,
           (SELECT COUNT(*) FROM appointments a WHERE a.doctor_id = d.id AND a.status IN ('pending','confirmed')) AS pending_count
    FROM doctors d
    JOIN users u ON u.id = d.user_id
    WHERE d.active = 1
  `
  const binds: any[] = []
  if (specialty && specialty !== 'all') {
    sql += ' AND d.specialty = ?'
    binds.push(specialty)
  }
  sql += ' ORDER BY d.rating DESC'

  const { results } = await env.DB.prepare(sql).bind(...binds).all()
  return results
})
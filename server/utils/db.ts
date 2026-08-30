import type { AppEnv } from './cloudflare'

/** 'YYYY-MM-DD' en UTC. */
export function toDateKey(d: Date): string {
  return d.toISOString().slice(0, 10)
}

/** Convierte 'HH:MM' a minutos desde medianoche. */
export function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number)
  return (h * 60) + m
}

export function minutesToTime(min: number): string {
  const h = Math.floor(min / 60)
  const m = min % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** Genera los turnos libres de un médico para una fecha concreta. */
export async function getAvailableSlots(env: AppEnv, doctorId: number, date: string): Promise<string[]> {
  const dow = new Date(`${date}T00:00:00Z`).getUTCDay()
  const template = await env.DB.prepare(
    'SELECT start_time, end_time, slot_minutes FROM availability WHERE doctor_id = ? AND day_of_week = ?'
  ).bind(doctorId, dow).all()

  const booked = await env.DB.prepare(
    `SELECT start_time FROM appointments
     WHERE doctor_id = ? AND date = ? AND status IN ('pending', 'confirmed')`
  ).bind(doctorId, date).all()
  const taken = new Set(booked.results.map((r: any) => r.start_time))

  const slots: string[] = []
  for (const a of template.results as any[]) {
    const start = timeToMinutes(a.start_time)
    const end = timeToMinutes(a.end_time)
    const step = a.slot_minutes || 30
    for (let t = start; t + step <= end; t += step) {
      const s = minutesToTime(t)
      if (!taken.has(s)) slots.push(s)
    }
  }
  return slots.sort()
}

/** Valida que un turno concreto esté libre y dentro de la plantilla. */
export async function isSlotAvailable(env: AppEnv, doctorId: number, date: string, time: string): Promise<boolean> {
  const dow = new Date(`${date}T00:00:00Z`).getUTCDay()
  const inTemplate = await env.DB.prepare(
    `SELECT 1 FROM availability WHERE doctor_id = ? AND day_of_week = ?
       AND start_time <= ? AND end_time > ?`
  ).bind(doctorId, dow, time, time).first()
  if (!inTemplate) return false

  const clash = await env.DB.prepare(
    `SELECT 1 FROM appointments WHERE doctor_id = ? AND date = ? AND start_time = ?
       AND status IN ('pending', 'confirmed')`
  ).bind(doctorId, date, time).first()
  return !clash
}

/** Normaliza un email. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}
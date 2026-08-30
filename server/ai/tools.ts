import type { AppEnv } from '~~/server/utils/cloudflare'
import { getAvailableSlots, isSlotAvailable } from '~~/server/utils/db'

/** Normaliza texto para búsquedas tolerantes (sin acentos, minúsculas). */
function normalizeText(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

/** Días de la semana en español → número (0=domingo … 6=sábado). */
const DAY_BY_NAME: Record<string, number> = {
  domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6,
  sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6,
  sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6,
}

/** Convierte un día (nombre o número) a su índice numérico. Devuelve -1 si no es válido. */
function dayToNumber(day: unknown): number {
  if (typeof day === 'number' && Number.isInteger(day) && day >= 0 && day <= 6) return day
  if (typeof day === 'string') {
    const key = normalizeText(day)
    if (key in DAY_BY_NAME) return DAY_BY_NAME[key]
    const n = Number(key)
    if (Number.isInteger(n) && n >= 0 && n <= 6) return n
  }
  return -1
}

export interface AgentTool {
  name: string
  description: string
  parameters: Record<string, unknown>
  execute: (args: Record<string, any>) => Promise<any>
}

/**
 * Herramientas compartidas del agente de reserva.
 * Los argumentos llegan como objetos JSON producidos por el LLM.
 */
export function bookingTools(env: AppEnv): AgentTool[] {
  return [
    {
      name: 'get_specialties',
      description: 'Lista las especialidades médicas disponibles en la plataforma.',
      parameters: { type: 'object', properties: {} },
      async execute() {
        const { results } = await env.DB.prepare(
          'SELECT DISTINCT specialty FROM doctors WHERE active = 1 ORDER BY specialty'
        ).all()
        return results.map((r: any) => r.specialty)
      },
    },
    {
      name: 'search_doctors',
      description:
        'Busca médicos activos. Si specialty se omite devuelve todos. Devuelve id, nombre, especialidad, rating y precio en euros.',
      parameters: {
        type: 'object',
        properties: { specialty: { type: 'string', description: 'Especialidad médica (opcional)' } },
      },
      async execute(args) {
        const { results } = await env.DB.prepare(`
          SELECT d.id, u.name, d.specialty, d.rating, d.price_cents,
                 d.bio, d.photo_url
          FROM doctors d JOIN users u ON u.id = d.user_id
          WHERE d.active = 1
          ORDER BY d.rating DESC
        `).all()
        const list = results as any[]
        const specialty = typeof args?.specialty === 'string' ? normalizeText(args.specialty) : null
        if (specialty) {
          return list.filter(d => normalizeText(d.specialty).includes(specialty))
        }
        return list
      },
    },
    {
      name: 'get_doctor_slots',
      description:
        'Devuelve los turnos libres de un médico para una fecha concreta (formato YYYY-MM-DD).',
      parameters: {
        type: 'object',
        properties: {
          doctor_id: { type: 'number', description: 'ID numérico del médico' },
          date: { type: 'string', description: 'Fecha en formato YYYY-MM-DD' },
        },
        required: ['doctor_id', 'date'],
      },
      async execute(args) {
        const doctorId = Number(args?.doctor_id)
        const date = String(args?.date ?? '')
        if (!Number.isInteger(doctorId) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
          return { error: 'doctor_id inválido o fecha con formato incorrecto' }
        }
        const doctor = await env.DB.prepare('SELECT id FROM doctors WHERE id = ? AND active = 1').bind(doctorId).first()
        if (!doctor) return { error: `No existe el médico ${doctorId}` }
        const slots = await getAvailableSlots(env, doctorId, date)
        return { doctor_id: doctorId, date, slots }
      },
    },
    {
      name: 'book_appointment',
      description:
        'Reserva una cita para un paciente con un médico en una fecha y turno concretos. IMPORTANTE: verifica primero la disponibilidad con get_doctor_slots.',
      parameters: {
        type: 'object',
        properties: {
          doctor_id: { type: 'number', description: 'ID del médico' },
          patient_id: { type: 'number', description: 'ID del paciente' },
          date: { type: 'string', description: 'Fecha YYYY-MM-DD' },
          time: { type: 'string', description: 'Hora del turno HH:MM' },
          reason: { type: 'string', description: 'Motivo de la consulta' },
        },
        required: ['doctor_id', 'patient_id', 'date', 'time'],
      },
      async execute(args) {
        const doctorId = Number(args?.doctor_id)
        const patientId = Number(args?.patient_id)
        const date = String(args?.date ?? '')
        const time = String(args?.time ?? '')
        const reason = String(args?.reason ?? '').slice(0, 500)

        if (!Number.isInteger(doctorId) || !Number.isInteger(patientId)) return { error: 'IDs inválidos' }
        const patient = await env.DB.prepare('SELECT id, name, role FROM users WHERE id = ?').bind(patientId).first()
        if (!patient || patient.role !== 'patient') return { error: 'Paciente no válido' }

        const free = await isSlotAvailable(env, doctorId, date, time)
        if (!free) return { error: `El turno ${date} ${time} ya no está disponible` }

        const [h, m] = time.split(':').map(Number)
        const endMin = (h * 60) + m + 30
        const endTime = `${String(Math.floor(endMin / 60)).padStart(2, '0')}:${String(endMin % 60).padStart(2, '0')}`

        const result = await env.DB.prepare(
          `INSERT INTO appointments (doctor_id, patient_id, date, start_time, end_time, reason, status, booked_by)
           VALUES (?, ?, ?, ?, ?, ?, 'confirmed', 'agent')`
        ).bind(doctorId, patientId, date, time, endTime, reason).run()

        return { ok: true, appointment_id: result.meta.last_row_id, date, time, doctor_id: doctorId }
      },
    },
    {
      name: 'get_my_appointments',
      description: 'Lista las citas de un paciente (futuras y pasadas) con su estado.',
      parameters: {
        type: 'object',
        properties: { patient_id: { type: 'number', description: 'ID del paciente' } },
        required: ['patient_id'],
      },
      async execute(args) {
        const patientId = Number(args?.patient_id)
        if (!Number.isInteger(patientId)) return { error: 'patient_id inválido' }
        const { results } = await env.DB.prepare(`
          SELECT a.id, a.date, a.start_time, a.reason, a.status, a.booked_by,
                 d.id AS doctor_id, u.name AS doctor_name, d.specialty
          FROM appointments a
          JOIN doctors d ON d.id = a.doctor_id
          JOIN users u ON u.id = d.user_id
          WHERE a.patient_id = ?
          ORDER BY a.date DESC, a.start_time DESC
        `).bind(patientId).all()
        return results
      },
    },
    {
      name: 'cancel_appointment',
      description: 'Cancela una cita de un paciente. Devuelve si se pudo cancelar.',
      parameters: {
        type: 'object',
        properties: {
          appointment_id: { type: 'number', description: 'ID de la cita' },
          patient_id: { type: 'number', description: 'ID del paciente dueño de la cita' },
        },
        required: ['appointment_id', 'patient_id'],
      },
      async execute(args) {
        const apptId = Number(args?.appointment_id)
        const patientId = Number(args?.patient_id)
        const appt = await env.DB.prepare(
          'SELECT id, patient_id FROM appointments WHERE id = ? AND status IN (?, ?)'
        ).bind(apptId, 'pending', 'confirmed').first()
        if (!appt || appt.patient_id !== patientId) return { error: 'Cita no encontrada o no cancelable' }
        await env.DB.prepare('UPDATE appointments SET status = ? WHERE id = ?').bind('cancelled', apptId).run()
        return { ok: true, appointment_id: apptId, status: 'cancelled' }
      },
    },
  ]
}

/**
 * Herramientas del agente asistente del médico.
 */
export function doctorTools(env: AppEnv): AgentTool[] {
  return [
    {
      name: 'get_doctor_id',
      description: 'Devuelve el ID del perfil médico a partir del user_id del médico.',
      parameters: {
        type: 'object',
        properties: { user_id: { type: 'number', description: 'ID del usuario médico' } },
        required: ['user_id'],
      },
      async execute(args) {
        const doc = await env.DB.prepare('SELECT id, specialty FROM doctors WHERE user_id = ?').bind(Number(args?.user_id)).first()
        return doc ?? { error: 'El usuario no tiene perfil de médico' }
      },
    },
    {
      name: 'get_schedule',
      description: 'Devuelve las citas de un médico para una fecha concreta (YYYY-MM-DD).',
      parameters: {
        type: 'object',
        properties: {
          doctor_id: { type: 'number', description: 'ID del perfil médico' },
          date: { type: 'string', description: 'Fecha YYYY-MM-DD' },
        },
        required: ['doctor_id', 'date'],
      },
      async execute(args) {
        const { results } = await env.DB.prepare(`
          SELECT a.id, a.date, a.start_time, a.end_time, a.reason, a.status, a.booked_by,
                 u.name AS patient_name, u.phone AS patient_phone
          FROM appointments a
          JOIN users u ON u.id = a.patient_id
          WHERE a.doctor_id = ? AND a.date = ? AND a.status IN ('pending','confirmed')
          ORDER BY a.start_time
        `).bind(Number(args?.doctor_id), String(args?.date ?? '')).all()
        return results
      },
    },
    {
      name: 'get_availability_template',
      description: 'Devuelve la plantilla semanal de disponibilidad de un médico.',
      parameters: {
        type: 'object',
        properties: { doctor_id: { type: 'number', description: 'ID del perfil médico' } },
        required: ['doctor_id'],
      },
      async execute(args) {
        const { results } = await env.DB.prepare(
          'SELECT id, day_of_week, start_time, end_time, slot_minutes FROM availability WHERE doctor_id = ? ORDER BY day_of_week, start_time'
        ).bind(Number(args?.doctor_id)).all()
        return results
      },
    },
    {
      name: 'update_availability',
      description:
        'Añade o actualiza un bloque de disponibilidad semanal de un médico. Usa day_name con el nombre del día en español (ej. "martes") o day_of_week numérico (0=domingo, 1=lunes … 6=sábado).',
      parameters: {
        type: 'object',
        properties: {
          doctor_id: { type: 'number', description: 'ID del perfil médico' },
          day_name: { type: 'string', description: 'Nombre del día de la semana en español, ej. "lunes", "martes"' },
          day_of_week: { type: 'number', description: 'Día de la semana numérico (0-6), alternativa a day_name' },
          start_time: { type: 'string', description: 'Hora inicio HH:MM' },
          end_time: { type: 'string', description: 'Hora fin HH:MM' },
          slot_minutes: { type: 'number', description: 'Duración del turno (por defecto 30)' },
        },
        required: ['doctor_id', 'start_time', 'end_time'],
      },
      async execute(args) {
        const doctorId = Number(args?.doctor_id)
        const dow = dayToNumber(args?.day_name ?? args?.day_of_week)
        const start = String(args?.start_time)
        const end = String(args?.end_time)
        const slot = Number(args?.slot_minutes ?? 30)
        if (dow < 0) return { error: 'day_of_week inválido. Usa day_name en español (ej. "martes") o número 0-6 (0=domingo).' }
        if (start >= end) return { error: 'inicio debe ser antes que fin' }
        const existing = await env.DB.prepare(
          'SELECT id FROM availability WHERE doctor_id = ? AND day_of_week = ? AND start_time = ? AND end_time = ?'
        ).bind(doctorId, dow, start, end).first()
        if (existing) {
          await env.DB.prepare('UPDATE availability SET slot_minutes = ? WHERE id = ?').bind(slot, existing.id).run()
          return { ok: true, id: existing.id, updated: true }
        }
        const r = await env.DB.prepare(
          'INSERT INTO availability (doctor_id, day_of_week, start_time, end_time, slot_minutes) VALUES (?, ?, ?, ?, ?)'
        ).bind(doctorId, dow, start, end, slot).run()
        return { ok: true, id: r.meta.last_row_id, updated: false }
      },
    },
    {
      name: 'get_day_summary',
      description: 'Resumen del día de un médico: número de citas, ingresos estimados y próximos pacientes.',
      parameters: {
        type: 'object',
        properties: {
          doctor_id: { type: 'number', description: 'ID del perfil médico' },
          date: { type: 'string', description: 'Fecha YYYY-MM-DD' },
        },
        required: ['doctor_id', 'date'],
      },
      async execute(args) {
        const doctorId = Number(args?.doctor_id)
        const date = String(args?.date ?? '')
        const list = await env.DB.prepare(`
          SELECT a.id, a.start_time, a.status, a.reason, a.booked_by,
                 u.name AS patient_name
          FROM appointments a JOIN users u ON u.id = a.patient_id
          WHERE a.doctor_id = ? AND a.date = ? AND a.status IN ('pending','confirmed')
          ORDER BY a.start_time
        `).bind(doctorId, date).all()
        const doc = await env.DB.prepare('SELECT price_cents FROM doctors WHERE id = ?').bind(doctorId).first()
        const appts = list.results as any[]
        const totalCents = appts.reduce((acc, a) => acc + (doc?.price_cents ?? 0), 0)
        return {
          date,
          total_appointments: appts.length,
          confirmed: appts.filter(a => a.status === 'confirmed').length,
          pending: appts.filter(a => a.status === 'pending').length,
          estimated_income_cents: totalCents,
          estimated_income_euros: (totalCents / 100).toFixed(2),
          patients: appts.map(a => ({ time: a.start_time, patient: a.patient_name, reason: a.reason, status: a.status, booked_by: a.booked_by })),
        }
      },
    },
  ]
}
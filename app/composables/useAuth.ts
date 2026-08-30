import { ref } from 'vue'

export interface SessionUser {
  id: number
  name: string
  email: string
  role: 'patient' | 'doctor'
  phone?: string
  doctorId?: number | null
  specialty?: string | null
}

const token = ref<string | null>(null)
const user = ref<SessionUser | null>(null)
let ready = false

export function useAuth() {
  function setSession(t: string | null, u: SessionUser | null) {
    token.value = t
    user.value = u
    if (t) localStorage.setItem('token', t)
    else localStorage.removeItem('token')
  }

  async function init() {
    if (ready) return
    ready = true
    const t = localStorage.getItem('token')
    if (!t) return
    try {
      const me = await $fetch<SessionUser>('/api/auth/me', { headers: { authorization: `Bearer ${t}` } })
      setSession(t, me)
    } catch {
      setSession(null, null)
    }
  }

  async function login(email: string, password: string) {
    const res = await $fetch<{ token: string; user: SessionUser }>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    })
    setSession(res.token, res.user)
  }

  async function register(payload: Record<string, any>) {
    const res = await $fetch<{ token: string; user: SessionUser }>('/api/auth/register', {
      method: 'POST',
      body: payload,
    })
    setSession(res.token, res.user)
  }

  async function logout() {
    const t = token.value
    setSession(null, null)
    if (t) {
      try { await $fetch('/api/auth/logout', { method: 'POST', headers: { authorization: `Bearer ${t}` } }) } catch {}
    }
    await navigateTo('/')
  }

  return { token, user, init, login, register, logout, setSession }
}

/** Cabeceras de autorización para las llamadas a la API. */
export function authHeaders(): Record<string, string> {
  const t = localStorage.getItem('token')
  return t ? { authorization: `Bearer ${t}` } : {}
}
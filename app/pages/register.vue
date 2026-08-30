<template>
  <div class="auth-wrap">
    <div class="grid-2" style="display: grid; gap: 3rem; align-items: center; max-width: 1000px; width: 100%">
      <!-- Formulario -->
      <div class="card card-pad auth-card" style="max-width: 420px; width: 100%">
        <div class="center mb-2">
          <div class="auth-badge"><AppIcon name="rocket" :size="26" /></div>
          <h2 style="margin-bottom: .25rem">Crear tu cuenta</h2>
          <p class="small muted" style="margin: 0">Únete como paciente o como médico</p>
        </div>

        <form @submit.prevent="onSubmit">
          <div class="field">
            <label>¿Qué tipo de cuenta quieres?</label>
            <div class="grid grid-2" style="gap: .6rem">
              <label class="radio-card flex" :class="{ selected: role === 'patient' }" style="margin: 0">
                <input v-model="role" type="radio" value="patient"> 🧑‍🤝‍🧑 Paciente
              </label>
              <label class="radio-card flex" :class="{ selected: role === 'doctor' }" style="margin: 0">
                <input v-model="role" type="radio" value="doctor"> 🩺 Médico
              </label>
            </div>
          </div>

          <div class="field">
            <label>Nombre completo</label>
            <input v-model="form.name" class="input" placeholder="Nombre y apellidos" required>
          </div>
          <div class="field">
            <label>Email</label>
            <input v-model="form.email" type="email" class="input" placeholder="tu@email.com" required autocomplete="email">
          </div>
          <div class="field">
            <label>Teléfono (opcional)</label>
            <input v-model="form.phone" class="input" placeholder="+34 600 000 000">
          </div>
          <div v-if="role === 'doctor'">
            <div class="field">
              <label>Especialidad</label>
              <input v-model="form.specialty" class="input" placeholder="Ej. Cardiología">
            </div>
            <div class="field">
              <label>Presentación (opcional)</label>
              <textarea v-model="form.bio" class="textarea" placeholder="Cuéntales a tus pacientes sobre ti…"></textarea>
            </div>
          </div>
          <div class="field">
            <label>Contraseña (mín. 6 caracteres)</label>
            <input v-model="form.password" type="password" class="input" placeholder="••••••••" required autocomplete="new-password">
          </div>

          <div v-if="err" class="alert alert-error mb-2">{{ err }}</div>
          <button class="btn btn-grad btn-block" type="submit" :disabled="loading">
            {{ loading ? 'Creando cuenta…' : 'Crear cuenta' }}
          </button>
        </form>

        <p class="small muted center mt-2 mb-0">
          ¿Ya tienes cuenta? <NuxtLink to="/login">Entra aquí</NuxtLink>
        </p>
      </div>

      <!-- Panel de marca -->
      <div class="reveal visible" style="display: flex; flex-direction: column; gap: 1rem">
        <span class="eyebrow">Sin tarjetas · sin llamadas</span>
        <h1 style="font-size: 2.2rem">Tu clínica, un clic más cerca</h1>
        <ul style="list-style: none; padding: 0; display: flex; flex-direction: column; gap: .9rem; margin: 0">
          <li v-for="f in perks" :key="f.title" class="flex" style="align-items: flex-start">
            <span class="feature-icon" :class="f.tint" style="width: 40px; height: 40px; margin: 0; flex: none">
              <AppIcon :name="f.icon" :size="20" />
            </span>
            <div>
              <div style="font-weight: 700; font-size: .95rem">{{ f.title }}</div>
              <div class="small muted">{{ f.desc }}</div>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue'

const auth = useAuth()
const role = ref<'patient' | 'doctor'>('patient')
const form = reactive({ name: '', email: '', phone: '', password: '', specialty: '', bio: '' })
const loading = ref(false)
const err = ref('')

const perks = [
  { icon: 'sparkles', tint: 'feature-tint-teal', title: 'Reservas con IA', desc: 'El asistente reserva por ti hablando en lenguaje natural.' },
  { icon: 'calendar', tint: 'feature-tint-indigo', title: 'Agenda en tiempo real', desc: 'Consulta la disponibilidad exacta de cada especialista.' },
  { icon: 'trend', tint: 'feature-tint-amber', title: 'Paneles para médicos', desc: 'Ingresos estimados y resumen diario con un solo clic.' },
]

async function onSubmit() {
  loading.value = true
  err.value = ''
  try {
    await auth.register({ ...form, role: role.value })
    await navigateTo(role.value === 'doctor' ? '/doctor/dashboard' : '/booking')
  } catch (e: any) {
    err.value = e?.data?.statusMessage ?? 'Error al crear la cuenta'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
@media (max-width: 820px) {
  .grid-2 { grid-template-columns: 1fr; }
}
</style>
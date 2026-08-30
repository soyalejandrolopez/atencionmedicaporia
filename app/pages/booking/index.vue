<template>
  <div class="container">
    <div class="flex-between wrap mb-2">
      <div>
        <span class="eyebrow">Reserva en 3 pasos</span>
        <h1 class="mt-1" style="margin-bottom: .25rem">Reservar cita</h1>
        <p class="muted" style="margin: 0">Elige especialidad, médico y el turno que mejor te venga.</p>
      </div>
      <NuxtLink to="/agent" class="btn btn-blue">
        <AppIcon name="sparkles" :size="17" /> Que lo haga la IA
      </NuxtLink>
    </div>

    <div class="flex wrap mb-3" style="gap: .5rem">
      <button
        v-for="s in ['all', ...specialties]"
        :key="s"
        class="pill"
        :class="specialty === s ? 'pill-teal' : 'pill'"
        style="cursor: pointer; padding: .5rem 1rem; border: 1px solid var(--line); background: #fff; color: var(--ink-soft); font-size: .88rem"
        :style="specialty === s ? 'background: var(--brand-600); color: #fff; border-color: var(--brand-600)' : ''"
        @click="setSpecialty(s)"
      >{{ s === 'all' ? 'Todas' : s }}</button>
    </div>

    <div class="grid" :style="{ gridTemplateColumns: selectedDoctor ? '1fr 380px' : '1fr' }">
      <div class="grid grid-2">
        <DoctorCard v-for="d in doctors" :key="d.id" :doctor="d">
          <template #action>
            <button class="btn btn-sm" @click="selectDoctor(d)">Reservar</button>
          </template>
        </DoctorCard>
        <div v-if="!doctors.length" class="card empty">
          <div class="emoji">🔍</div>
          <p>No hay médicos para esta especialidad.</p>
        </div>
      </div>

      <aside v-if="selectedDoctor" class="card card-pad sticky-side">
        <div class="flex-between">
          <div class="flex">
            <div class="doc-avatar">{{ initials(selectedDoctor.name) }}</div>
            <div>
              <h3 style="margin: 0">{{ selectedDoctor.name }}</h3>
              <div class="small muted">{{ selectedDoctor.specialty }}</div>
            </div>
          </div>
          <button class="btn btn-ghost btn-sm" @click="selectedDoctor = null">
            <AppIcon name="x" :size="16" />
          </button>
        </div>
        <p class="small muted mb-2" style="margin-top: .5rem">
          <AppIcon name="clock" :size="14" /> Turnos de 30 min · <span class="price-tag">{{ formatPrice(selectedDoctor.price_cents) }}</span>
        </p>

        <div class="field">
          <label>Fecha</label>
          <input v-model="date" type="date" class="input" :min="today" @change="loadSlots">
        </div>

        <div v-if="slotsLoading" class="small muted mb-2">Consultando disponibilidad…</div>
        <div v-else-if="slots.length" class="mb-2">
          <label class="small" style="font-weight: 600; display: block; margin-bottom: .5rem">Turnos disponibles</label>
          <div class="flex wrap">
            <span
              v-for="s in slots"
              :key="s"
              class="slot-chip"
              :class="{ selected: time === s }"
              @click="time = s"
            >{{ s }}</span>
          </div>
        </div>
        <div v-else-if="date" class="small muted mb-2">No hay turnos disponibles para esta fecha.</div>

        <div class="field" v-if="time">
          <label>Motivo de la consulta</label>
          <textarea v-model="reason" class="textarea" placeholder="Describe brevemente el motivo…"></textarea>
        </div>

        <div v-if="err" class="alert alert-error mb-2">{{ err }}</div>
        <button class="btn btn-grad btn-block" :disabled="!time || booking" @click="confirmBooking">
          <AppIcon name="calendar" :size="17" /> {{ booking ? 'Reservando…' : 'Confirmar reserva' }}
        </button>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router'
import { authHeaders } from '~/composables/useAuth'
import { useToast } from '~/composables/useToast'

const route = useRoute()
const { error, success } = useToast()

const doctors = ref<any[]>([])
const specialties = ref<string[]>([])
const specialty = ref('all')
const selectedDoctor = ref<any | null>(null)
const date = ref('')
const slots = ref<string[]>([])
const slotsLoading = ref(false)
const time = ref('')
const reason = ref('')
const booking = ref(false)
const err = ref('')

const today = computed(() => new Date().toISOString().slice(0, 10))

function initials(name: string) {
  const parts = (name ?? '').trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

async function loadDoctors() {
  const q = specialty.value === 'all' ? '' : `?specialty=${encodeURIComponent(specialty.value)}`
  doctors.value = await $fetch(`/api/doctors${q}`)
}

async function loadSpecialties() {
  const all = await $fetch<any[]>('/api/doctors')
  specialties.value = [...new Set(all.map((d: any) => d.specialty))].sort()
  doctors.value = all
}

function setSpecialty(s: string) {
  specialty.value = s
  loadDoctors()
}

function selectDoctor(d: any) {
  selectedDoctor.value = d
  time.value = ''
  date.value = ''
  slots.value = []
  err.value = ''
}

async function loadSlots() {
  time.value = ''
  slots.value = []
  if (!selectedDoctor.value || !date.value) return
  slotsLoading.value = true
  try {
    const res = await $fetch<{ slots: string[] }>(`/api/doctors/${selectedDoctor.value.id}/slots?date=${date.value}`)
    slots.value = res.slots
  } catch {
    err.value = 'No se pudo consultar la disponibilidad'
  } finally {
    slotsLoading.value = false
  }
}

async function confirmBooking() {
  if (!selectedDoctor.value || !date.value || !time.value) return
  booking.value = true
  err.value = ''
  try {
    await $fetch('/api/appointments', {
      method: 'POST',
      headers: authHeaders(),
      body: { doctorId: selectedDoctor.value.id, date: date.value, time: time.value, reason: reason.value },
    })
    success(`Cita reservada con ${selectedDoctor.value.name} el ${date.value} a las ${time.value}`)
    selectedDoctor.value = null
    date.value = ''
    time.value = ''
    reason.value = ''
    slots.value = []
  } catch (e: any) {
    if (e?.status === 401) {
      err.value = 'Inicia sesión para reservar'
    } else {
      err.value = e?.data?.statusMessage ?? 'Error al reservar'
      error(err.value)
    }
  } finally {
    booking.value = false
  }
}

function formatPrice(cents?: number): string {
  if (typeof cents !== 'number') return ''
  return `Desde ${(cents / 100).toFixed(2).replace(/\.00$/, '')} €`
}

onMounted(async () => {
  await loadSpecialties()
  const doctorParam = route.query.doctor
  if (doctorParam) {
    const found = doctors.value.find((d: any) => String(d.id) === String(doctorParam))
    if (found) selectDoctor(found)
  }
})
</script>

<style scoped>
@media (max-width: 900px) {
  .grid { grid-template-columns: 1fr !important; }
  .sticky-side { position: static; }
}
</style>
<template>
  <div class="container">
    <div class="flex-between wrap mb-3">
      <div>
        <span class="eyebrow">Panel del médico</span>
        <h1 class="mt-1" style="margin-bottom: .25rem">Hola, {{ auth.user.value?.name?.split(' ')[0] }} 👋</h1>
        <p class="muted" style="margin: 0">Así va tu consulta hoy.</p>
      </div>
      <div class="flex wrap">
        <NuxtLink to="/agent" class="btn btn-blue btn-sm">
          <AppIcon name="sparkles" :size="16" /> Preguntar a mi asistente
        </NuxtLink>
        <NuxtLink to="/doctor/availability" class="btn btn-outline btn-sm">
          <AppIcon name="clock" :size="16" /> Disponibilidad
        </NuxtLink>
      </div>
    </div>

    <div class="grid grid-3 mb-3">
      <div class="card kpi-card">
        <div class="kpi-icon kpi-tint-teal"><AppIcon name="calendar" :size="22" /></div>
        <div class="kpi-num">{{ todayCount }}</div>
        <div class="kpi-label">Citas de hoy</div>
      </div>
      <div class="card kpi-card">
        <div class="kpi-icon kpi-tint-amber"><AppIcon name="clock" :size="22" /></div>
        <div class="kpi-num">{{ pendingCount }}</div>
        <div class="kpi-label">Pendientes de confirmar</div>
      </div>
      <div class="card kpi-card">
        <div class="kpi-icon kpi-tint-indigo"><AppIcon name="euro" :size="22" /></div>
        <div class="kpi-num">{{ incomeToday }} €</div>
        <div class="kpi-label">Ingresos estimados hoy</div>
      </div>
    </div>

    <div class="tabs">
      <button v-for="t in tabs" :key="t.key" class="tab" :class="{ active: tab === t.key }" @click="tab = t.key">
        {{ t.label }}
      </button>
    </div>

    <div v-if="!appointments.length" class="card empty">
      <div class="emoji">📅</div>
      <p>No tienes citas en esta vista.</p>
      <NuxtLink to="/doctor/availability" class="btn btn-outline btn-sm">Abrir más disponibilidad</NuxtLink>
    </div>

    <div v-else class="grid" style="gap: 1rem">
      <div v-for="a in filtered" :key="a.id" class="card card-hover flex-between wrap">
        <div class="flex">
          <div class="doc-avatar" style="background: linear-gradient(135deg, #4f46e5, #818cf8)">{{ initials(a.patient_name) }}</div>
          <div>
            <div class="flex wrap" style="gap: .4rem">
              <strong>{{ a.patient_name }}</strong>
              <Pill :status="a.status" />
              <span v-if="a.booked_by === 'agent'" class="pill pill-blue">
                <AppIcon name="sparkles" :size="11" /> reservada por IA
              </span>
            </div>
            <div class="small muted">
              {{ formatDate(a.date) }} · <span class="appt-time">{{ a.start_time }}–{{ a.end_time }}</span>
              <template v-if="a.reason"> · {{ a.reason }}</template>
            </div>
          </div>
        </div>
        <div class="flex">
          <button
            v-if="a.status === 'pending'"
            class="btn btn-sm"
            @click="updateStatus(a.id, 'confirmed')"
          >Confirmar</button>
          <button
            v-if="a.status === 'confirmed'"
            class="btn btn-sm btn-blue"
            @click="updateStatus(a.id, 'completed')"
          >Completar</button>
          <button
            v-if="a.status === 'pending' || a.status === 'confirmed'"
            class="btn btn-sm btn-danger"
            @click="updateStatus(a.id, 'cancelled')"
          >Cancelar</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { authHeaders } from '~/composables/useAuth'
import { useToast } from '~/composables/useToast'

const auth = useAuth()
const { error, success } = useToast()

const appointments = ref<any[]>([])
const tab = ref('all')
const tabs = [
  { key: 'all', label: 'Todas' },
  { key: 'confirmed', label: 'Confirmadas' },
  { key: 'pending', label: 'Pendientes' },
  { key: 'completed', label: 'Completadas' },
]

const filtered = computed(() => (tab.value === 'all' ? appointments.value : appointments.value.filter(a => a.status === tab.value)))

const todayKey = computed(() => new Date().toISOString().slice(0, 10))
const todayCount = computed(() => appointments.value.filter(a => a.date === todayKey.value && a.status !== 'cancelled').length)
const pendingCount = computed(() => appointments.value.filter(a => a.status === 'pending').length)
const incomeToday = computed(() => {
  const price = Number(appointments.value[0]?.doctor_price ?? 0)
  const count = appointments.value.filter(a => a.date === todayKey.value && a.status === 'confirmed').length
  return (price * count / 100).toFixed(2)
})

function initials(name: string) {
  const parts = (name ?? '').trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

function formatDate(d: string) {
  const [y, m, day] = d.split('-')
  const names = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
  return `${day} ${names[Number(m) - 1]} ${y}`
}

async function load() {
  appointments.value = await $fetch('/api/appointments', { headers: authHeaders() })
}

async function updateStatus(id: number, status: string) {
  try {
    await $fetch(`/api/appointments/${id}`, { method: 'PATCH', headers: authHeaders(), body: { status } })
    success(`Cita ${status}`)
    await load()
  } catch (e: any) {
    error(e?.data?.statusMessage ?? 'Error al actualizar')
  }
}

onMounted(async () => {
  await auth.init()
  if (auth.user.value?.role !== 'doctor') {
    await navigateTo('/login')
    return
  }
  await load()
})
</script>
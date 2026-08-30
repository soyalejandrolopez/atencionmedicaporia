<template>
  <div class="container" style="max-width: 860px">
    <div class="flex-between wrap mb-3">
      <div>
        <span class="eyebrow">Horarios</span>
        <h1 class="mt-1" style="margin-bottom: .25rem">Mi disponibilidad</h1>
        <p class="muted" style="margin: 0">Define tu plantilla semanal; los turnos se generan solos.</p>
      </div>
      <NuxtLink to="/doctor/dashboard" class="btn btn-ghost btn-sm">
        <AppIcon name="chevronRight" :size="16" style="transform: rotate(180deg)" /> Volver a la agenda
      </NuxtLink>
    </div>

    <div class="card card-pad mb-2">
      <h3 class="mb-2">Añadir bloque horario</h3>
      <form class="grid grid-2" style="align-items: end" @submit.prevent="addBlock">
        <div class="field" style="margin-bottom: 0">
          <label>Día</label>
          <select v-model="form.dayOfWeek" class="select">
            <option v-for="(name, i) in DAY_NAMES" :key="i" :value="i">{{ name }}</option>
          </select>
        </div>
        <div class="field" style="margin-bottom: 0">
          <label>Duración del turno</label>
          <select v-model="form.slotMinutes" class="select">
            <option :value="15">15 min</option>
            <option :value="30">30 min</option>
            <option :value="45">45 min</option>
            <option :value="60">60 min</option>
          </select>
        </div>
        <div class="field" style="margin-bottom: 0">
          <label>Inicio</label>
          <input v-model="form.startTime" type="time" class="input" required>
        </div>
        <div class="field" style="margin-bottom: 0">
          <label>Fin</label>
          <input v-model="form.endTime" type="time" class="input" required>
        </div>
        <div style="grid-column: 1 / -1">
          <button class="btn" type="submit" :disabled="saving">
            <AppIcon name="plus" :size="17" /> {{ saving ? 'Guardando…' : 'Añadir / actualizar bloque' }}
          </button>
        </div>
      </form>
    </div>

    <div class="card card-pad">
      <h3 class="mb-2">Plantilla semanal</h3>
      <div v-if="!blocks.length" class="empty">
        <div class="emoji">🗓️</div>
        <p>Aún no has definido horarios. Añade tu primer bloque arriba.</p>
      </div>
      <div v-else class="grid" style="gap: .8rem">
        <div v-for="(dayBlocks, dayIdx) in grouped" :key="dayIdx" class="flex-between wrap" style="border-bottom: 1px solid var(--line); padding-bottom: .8rem">
          <div style="min-width: 130px; font-weight: 700">{{ DAY_NAMES[dayIdx] }}</div>
          <div class="flex wrap" style="gap: .5rem">
            <span v-for="b in dayBlocks" :key="b.id" class="pill pill-teal" style="padding: .45rem .8rem; font-size: .82rem">
              {{ b.start_time }}–{{ b.end_time }} · {{ b.slot_minutes }} min
              <button class="btn btn-danger btn-sm" style="padding: 0 .4rem; margin-left: .2rem" @click="removeBlock(b.id)">
                <AppIcon name="x" :size="12" />
              </button>
            </span>
            <span v-if="!dayBlocks.length" class="small muted">—</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue'
import { authHeaders } from '~/composables/useAuth'
import { useToast } from '~/composables/useToast'

const auth = useAuth()
const { error, success } = useToast()

const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const blocks = ref<any[]>([])
const saving = ref(false)

const form = reactive({ dayOfWeek: 1, startTime: '09:00', endTime: '17:00', slotMinutes: 30 })

const grouped = computed(() => {
  const groups: any[][] = DAY_NAMES.map(() => [])
  for (const b of blocks.value) groups[b.day_of_week].push(b)
  return groups
})

async function load() {
  const res = await $fetch<{ availability: any[] }>('/api/availability', { headers: authHeaders() })
  blocks.value = res.availability
}

async function addBlock() {
  saving.value = true
  try {
    await $fetch('/api/availability', {
      method: 'POST',
      headers: authHeaders(),
      body: { ...form, dayOfWeek: Number(form.dayOfWeek) },
    })
    success('Bloque guardado')
    await load()
  } catch (e: any) {
    error(e?.data?.statusMessage ?? 'Error al guardar')
  } finally {
    saving.value = false
  }
}

async function removeBlock(id: number) {
  try {
    await $fetch(`/api/availability/${id}`, { method: 'DELETE', headers: authHeaders() })
    success('Bloque eliminado')
    await load()
  } catch (e: any) {
    error(e?.data?.statusMessage ?? 'Error al eliminar')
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
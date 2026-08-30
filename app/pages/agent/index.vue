<template>
  <div class="container" style="max-width: 840px">
    <div class="flex-between wrap mb-3">
      <div>
        <span class="eyebrow">Asistente de IA</span>
        <h1 class="mt-1" style="margin-bottom: .25rem">{{ isDoctor ? 'Tu copiloto de consulta' : 'Reserva hablando, no rellenando' }}</h1>
        <p class="muted" style="margin: 0">
          {{ isDoctor
            ? 'Gestiona tu agenda y disponibilidad conversando con tu asistente.'
            : 'Describe tus síntomas y el agente consultará la agenda real y reservará tu cita.' }}
        </p>
      </div>
      <NuxtLink v-if="!isDoctor" to="/booking" class="btn btn-outline btn-sm">
        <AppIcon name="calendar" :size="16" /> Reserva manual
      </NuxtLink>
    </div>

    <AgentChat
      :agent="isDoctor ? 'doctor' : 'booking'"
      :title="isDoctor ? 'Asistente del médico' : 'Asistente de reservas'"
      :subtitle="isDoctor ? 'Agenda · disponibilidad · resumen del día' : 'Consulta la disponibilidad real y reserva por ti'"
      :suggestions="isDoctor
        ? ['Resumen de mi día de hoy', '¿Cómo está mi disponibilidad esta semana?', '¿Qué citas tengo mañana?']
        : ['Quiero una cita con un cardiólogo', '¿Qué especialidades hay disponibles?', 'Muéstrame mis citas']"
    />
  </div>
</template>

<script setup lang="ts">
const auth = useAuth()
const isDoctor = computed(() => auth.user.value?.role === 'doctor')
onMounted(() => auth.init())
</script>
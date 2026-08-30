<template>
  <div>
    <!-- ============ HERO ============ -->
    <section class="hero">
      <div class="container">
        <div class="hero-grid">
          <div>
            <span class="pill pill-glass">✦ Nuevo · Agentes de IA para tu clínica</span>
            <h1 class="mt-2">Tu clínica reserva sola con ayuda de la IA</h1>
            <p>
              MediCuidar IA automatiza todo el ciclo de la cita: el paciente describe sus síntomas,
              un agente recomienda especialidad, consulta la agenda real y reserva al instante.
              Tú solo dedícate a atender.
            </p>
            <div class="hero-cta">
              <NuxtLink to="/register" class="btn btn-white">Crear cuenta gratis</NuxtLink>
              <NuxtLink to="/agent" class="btn btn-ghost-white">
                <AppIcon name="sparkles" :size="17" /> Probar el asistente IA
              </NuxtLink>
            </div>
            <div class="flex mt-3" style="gap: 1.4rem">
              <div v-for="s in heroStats" :key="s.label">
                <div style="font-family: var(--font-display); font-weight: 800; font-size: 1.15rem">{{ s.value }}</div>
                <div style="font-size: .8rem; opacity: .8">{{ s.label }}</div>
              </div>
            </div>
          </div>

          <div class="hero-visual">
            <div class="hero-float">
              <div class="flex" style="margin-bottom: .8rem">
                <span class="doc-avatar" style="width: 40px; height: 40px; font-size: .9rem; background: var(--grad-brand)">IA</span>
                <div>
                  <div style="font-weight: 700; font-size: .92rem">Medi, tu asistente</div>
                  <div class="small muted">Reserva de citas · IA</div>
                </div>
              </div>
              <div class="msg-line">
                <span class="dot"></span>
                <div class="ai-chip">¡Hola! 👋 ¿Qué síntomas tienes hoy?</div>
              </div>
              <div class="msg-line" style="margin-top: .6rem; justify-content: flex-end">
                <div class="ai-chip" style="background: var(--brand-600); color: #fff; border-radius: 12px 12px 4px 12px">Me duele el pecho al hacer esfuerzo</div>
              </div>
              <div class="msg-line" style="margin-top: .6rem">
                <span class="dot"></span>
                <div class="ai-chip">Lo recomiendo una <strong>cardióloga</strong> 🫀 Dra. Laura Méndez. ¿Te reservo el <strong>lunes 10:00</strong>?</div>
              </div>
              <div class="flex-between mt-2">
                <div class="flex" style="gap: .4rem">
                  <span class="pill pill-teal">✓ Confirmada</span>
                  <span class="pill pill-blue">🤖 por IA</span>
                </div>
                <AppIcon name="clock" :size="18" style="color: var(--ink-faint)" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ============ CARACTERÍSTICAS ============ -->
    <div class="container">
      <section class="section" id="features">
        <div class="center mb-3">
          <span class="eyebrow">Todo en uno</span>
          <h2 class="section-title">Una plataforma, tres experiencias</h2>
          <p class="section-sub">Pacientes, médicos y administración conectados por un asistente de IA que nunca se equivoca de turno.</p>
        </div>

        <div class="grid grid-3">
          <div v-for="f in features" :key="f.title" class="card card-hover card-pad reveal">
            <div class="feature-icon" :class="f.tint">
              <AppIcon :name="f.icon" :size="26" />
            </div>
            <h3>{{ f.title }}</h3>
            <p class="small muted" style="margin: 0">{{ f.desc }}</p>
          </div>
        </div>
      </section>

      <!-- ============ STATS ============ -->
      <section class="mb-3 reveal">
        <div class="stat-grid">
          <div v-for="s in stats" :key="s.label" class="stat-card">
            <div class="num">{{ s.value }}</div>
            <div class="label">{{ s.label }}</div>
          </div>
        </div>
      </section>

      <!-- ============ CÓMO FUNCIONA ============ -->
      <section class="mb-3">
        <div class="center mb-3">
          <span class="eyebrow">Cómo funciona</span>
          <h2 class="section-title">De los síntomas a la cita confirmada</h2>
        </div>
        <div class="grid grid-4">
          <div v-for="(step, i) in steps" :key="i" class="card card-pad reveal">
            <div class="flex" style="gap: .6rem; margin-bottom: .75rem">
              <span class="feature-icon" :class="step.tint" style="width: 40px; height: 40px; margin: 0; font-size: .95rem">
                {{ i + 1 }}
              </span>
              <h3 style="font-size: 1.02rem; margin: 0">{{ step.title }}</h3>
            </div>
            <p class="small muted" style="margin: 0">{{ step.desc }}</p>
          </div>
        </div>
      </section>

      <!-- ============ MÉDICOS ============ -->
      <section class="mb-3">
        <div class="flex-between wrap mb-2">
          <div>
            <span class="eyebrow">Nuestros especialistas</span>
            <h2 class="section-title" style="font-size: 1.9rem">Reserva con los mejores</h2>
          </div>
          <NuxtLink to="/booking" class="btn btn-outline btn-sm">Ver todos <AppIcon name="chevronRight" :size="16" /></NuxtLink>
        </div>
        <div v-if="doctors.length" class="grid grid-3">
          <DoctorCard v-for="d in doctors.slice(0, 6)" :key="d.id" :doctor="d">
            <template #action>
              <NuxtLink :to="`/booking?doctor=${d.id}`" class="btn btn-outline btn-sm">Reservar</NuxtLink>
            </template>
          </DoctorCard>
        </div>
        <div v-else class="card empty">
          <div class="emoji">🩺</div>
          <p>Cargando especialistas…</p>
        </div>
      </section>

      <!-- ============ TESTIMONIOS ============ -->
      <section class="mb-3">
        <div class="center mb-3">
          <span class="eyebrow">Opiniones</span>
          <h2 class="section-title">Lo que dicen pacientes y médicos</h2>
        </div>
        <div class="grid grid-3">
          <div v-for="t in testimonials" :key="t.name" class="card card-hover card-pad reveal">
            <div style="color: var(--amber); font-size: .9rem; margin-bottom: .6rem">{{ '★'.repeat(5) }}</div>
            <p class="small" style="margin: 0 0 .9rem">{{ t.quote }}</p>
            <div class="flex">
              <span class="doc-avatar" :style="t.avatarStyle">{{ t.initials }}</span>
              <div>
                <div style="font-weight: 700; font-size: .9rem">{{ t.name }}</div>
                <div class="small muted">{{ t.role }}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ============ CTA ============ -->
      <section class="card center reveal" style="background: linear-gradient(135deg, #0f766e, #115e59); border: none; padding: 3.5rem 2rem; color: #fff">
        <h2 style="color: #fff; font-size: 2rem">¿Listo para automatizar tu clínica?</h2>
        <p style="opacity: .9; max-width: 52ch; margin: 0 auto 1.5rem">
          Crea tu cuenta en menos de un minuto y empieza a recibir citas reservadas por tu agente de IA.
        </p>
        <div class="flex center" style="justify-content: center">
          <NuxtLink to="/register" class="btn btn-white">Empezar ahora</NuxtLink>
          <NuxtLink to="/agent" class="btn btn-ghost-white">
            <AppIcon name="sparkles" :size="17" /> Ver el asistente
          </NuxtLink>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
const heroStats = [
  { value: '24/7', label: 'reservas automáticas' },
  { value: '0', label: 'turnos perdidos' },
  { value: '100%', label: 'disponibilidad real' },
]

const features = [
  { icon: 'sparkles', tint: 'feature-tint-teal', title: 'Agente de reservas', desc: 'El asistente entiende los síntomas, recomienda especialidad y reserva la cita confirmando antes con el paciente.' },
  { icon: 'calendar', tint: 'feature-tint-indigo', title: 'Reserva manual', desc: 'Elige especialidad, médico y turno libre en tiempo real, con protección contra dobles reservas.' },
  { icon: 'stethoscope', tint: 'feature-tint-rose', title: 'Agenda para médicos', desc: 'Gestiona tu disponibilidad semanal y confirma, completa o cancela citas desde un panel claro.' },
  { icon: 'trend', tint: 'feature-tint-amber', title: 'Resumen del día', desc: 'Tu asistente calcula citas e ingresos estimados del día y sugiere ajustes de agenda.' },
  { icon: 'shield', tint: 'feature-tint-teal', title: 'Datos protegidos', desc: 'Autenticación segura, sesiones con token y contraseñas con PBKDF2 en Cloudflare D1.' },
  { icon: 'rocket', tint: 'feature-tint-indigo', title: 'Edge a escala', desc: 'Desplegado en Cloudflare Workers: rápido, sin servidores y listo para escalar tu clínica.' },
]

const stats = [
  { value: '10×', label: 'menos llamadas al mostrador' },
  { value: '30 s', label: 'para reservar con IA' },
  { value: '∞', label: 'citas gestionadas' },
  { value: '99.9%', label: 'uptime en el edge' },
]

const steps = [
  { title: 'El paciente describe', desc: 'Cuenta qué le pasa, sin formularios.', tint: 'feature-tint-teal' },
  { title: 'IA recomienda', desc: 'Sugiere especialidad y médico reales.', tint: 'feature-tint-indigo' },
  { title: 'Consulta agenda', desc: 'Verifica la disponibilidad exacta del médico.', tint: 'feature-tint-rose' },
  { title: 'Reserva confirmada', desc: 'Agenda y confirma la cita automáticamente.', tint: 'feature-tint-amber' },
]

const testimonials = [
  { quote: 'Mis pacientes ya no llaman para reservar. El agente lo hace por ellos y mi agenda nunca tuvo tan pocos huecos.', name: 'Dra. Laura Méndez', role: 'Cardiología', initials: 'LM', avatarStyle: 'background: linear-gradient(135deg, #0d9488, #34d399)' },
  { quote: 'Reservé en el chat contando mis síntomas y en 30 segundos tenía la cita confirmada con el cardiólogo.', name: 'Paciente Demo', role: 'Paciente', initials: 'PD', avatarStyle: 'background: linear-gradient(135deg, #4f46e5, #818cf8)' },
  { quote: 'El resumen diario con ingresos estimados me ahorra toda la administración. Es mi copiloto de consulta.', name: 'Dr. Carlos Herrera', role: 'Medicina general', initials: 'CH', avatarStyle: 'background: linear-gradient(135deg, #e11d48, #fb7185)' },
]

const doctors = ref<any[]>([])
onMounted(async () => {
  try {
    doctors.value = await $fetch('/api/doctors')
  } catch {}
})
</script>
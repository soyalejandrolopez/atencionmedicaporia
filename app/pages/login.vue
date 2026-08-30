<template>
  <div class="auth-wrap">
    <div class="grid-2 card-pad" style="display: grid; gap: 3rem; align-items: center; max-width: 1000px; width: 100%">
      <!-- Panel de marca -->
      <div class="reveal visible" style="display: flex; flex-direction: column; gap: 1rem">
        <span class="doc-avatar" style="width: 56px; height: 56px; font-size: 1.3rem; background: var(--grad-brand)">+</span>
        <h1 style="font-size: 2.2rem">Bienvenido de nuevo</h1>
        <p class="muted" style="margin: 0">
          Entra para reservar tu próxima cita, gestionar tu agenda o seguir tu conversación
          con tu asistente de IA.
        </p>
        <div class="hero-float" style="animation: none; max-width: 420px; margin-top: 1rem">
          <div class="msg-line">
            <span class="dot"></span>
            <div class="ai-chip">Vuelve pronto, te estoy esperando 💚</div>
          </div>
        </div>
      </div>

      <!-- Formulario -->
      <div class="card card-pad auth-card" style="max-width: 420px; width: 100%; justify-self: end">
        <div class="center mb-2">
          <div class="auth-badge"><AppIcon name="heart" :size="26" /></div>
          <h2 style="margin-bottom: .25rem">Iniciar sesión</h2>
          <p class="small muted" style="margin: 0">Accede a MediCuidar IA</p>
        </div>

        <form @submit.prevent="onSubmit">
          <div class="field">
            <label>Email</label>
            <input v-model="email" type="email" class="input" placeholder="tu@email.com" required autocomplete="email">
          </div>
          <div class="field">
            <label>Contraseña</label>
            <input v-model="password" type="password" class="input" placeholder="••••••••" required autocomplete="current-password">
          </div>
          <div v-if="err" class="alert alert-error mb-2">{{ err }}</div>
          <button class="btn btn-grad btn-block" type="submit" :disabled="loading">
            {{ loading ? 'Entrando…' : 'Entrar' }}
          </button>
        </form>

        <p class="small muted center mt-2 mb-0">
          ¿Aún no tienes cuenta? <NuxtLink to="/register">Regístrate gratis</NuxtLink>
        </p>

        <div class="demo-note mt-2">
          <strong>Cuentas demo</strong> · contraseña <code>demo1234</code><br>
          <code>laura@medicuidar.dev</code> (médica) · <code>paciente@medicuidar.dev</code> (paciente)
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const auth = useAuth()
const email = ref('')
const password = ref('')
const loading = ref(false)
const err = ref('')

async function onSubmit() {
  loading.value = true
  err.value = ''
  try {
    await auth.login(email.value, password.value)
    await navigateTo(auth.user.value?.role === 'doctor' ? '/doctor/dashboard' : '/booking')
  } catch (e: any) {
    err.value = e?.data?.statusMessage ?? 'Error al iniciar sesión'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
@media (max-width: 820px) {
  .grid-2 { grid-template-columns: 1fr; }
  .auth-card { justify-self: center; }
}
</style>
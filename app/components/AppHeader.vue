<template>
  <header class="app-header">
    <div class="container">
      <NuxtLink to="/" class="brand">
        <span class="logo">+</span>
        <span>MediCuidar <span style="color: var(--brand-600)">IA</span></span>
      </NuxtLink>

      <nav class="nav">
        <template v-if="auth.user.value">
          <NuxtLink to="/booking"><AppIcon name="calendar" :size="15" /> Reservar</NuxtLink>
          <NuxtLink to="/agent"><AppIcon name="sparkles" :size="15" /> Asistente IA</NuxtLink>
          <NuxtLink v-if="auth.user.value.role === 'doctor'" to="/doctor/dashboard"><AppIcon name="home" :size="15" /> Mi agenda</NuxtLink>
          <NuxtLink v-if="auth.user.value.role === 'doctor'" to="/doctor/availability"><AppIcon name="clock" :size="15" /> Disponibilidad</NuxtLink>
          <span class="pill" :class="auth.user.value.role === 'doctor' ? 'pill-teal' : 'pill-blue'">
            {{ auth.user.value.role === 'doctor' ? 'Médico' : 'Paciente' }}
          </span>
          <button class="btn btn-ghost btn-sm" @click="onLogout">Salir</button>
        </template>
        <template v-else>
          <NuxtLink to="/booking">Reservar</NuxtLink>
          <NuxtLink to="/login">Entrar</NuxtLink>
          <NuxtLink to="/register" class="btn btn-sm">Crear cuenta</NuxtLink>
        </template>
      </nav>
    </div>
  </header>
</template>

<script setup lang="ts">
const auth = useAuth()
onMounted(() => auth.init())

async function onLogout() {
  await auth.logout()
}
</script>

<style scoped>
.nav a {
  display: inline-flex; align-items: center; gap: .35rem;
}
</style>
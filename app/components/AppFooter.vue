<template>
  <footer class="app-footer">
    <div class="container">
      <div class="grid" style="grid-template-columns: 2fr 1fr 1fr; gap: 2rem">
        <div>
          <div class="brand" style="margin-bottom: .6rem">
            <span class="logo">+</span>
            <span>MediCuidar IA</span>
          </div>
          <p class="small muted" style="max-width: 36ch; margin: 0">
            SaaS de gestión de clínicas y reserva de citas con agentes de IA que
            automatizan todo el proceso de reserva.
          </p>
        </div>
        <div>
          <div class="small" style="font-weight: 700; margin-bottom: .5rem">Producto</div>
          <div class="flex" style="flex-direction: column; align-items: flex-start; gap: .3rem">
            <NuxtLink to="/booking" class="small muted">Reservar cita</NuxtLink>
            <NuxtLink to="/agent" class="small muted">Asistente IA</NuxtLink>
            <NuxtLink to="/register" class="small muted">Registro</NuxtLink>
          </div>
        </div>
        <div>
          <div class="small" style="font-weight: 700; margin-bottom: .5rem">Stack</div>
          <div class="small muted">Nuxt 3 · Cloudflare D1</div>
          <div class="small muted">Workers AI · Wrangler</div>
        </div>
      </div>
      <div class="divider" style="margin: 1.75rem 0 1rem"></div>
      <div class="flex-between wrap small muted">
        <span>© {{ new Date().getFullYear() }} MediCuidar IA</span>
        <span>Hecho con 💚 para el sector salud</span>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.brand { display: flex; align-items: center; gap: .6rem; font-weight: 800; font-size: 1.05rem; color: var(--ink); letter-spacing: -.02em; }
.brand .logo {
  width: 34px; height: 34px; border-radius: 10px; background: var(--grad-brand);
  color: #fff; display: grid; place-items: center; font-size: 1.15rem; font-weight: 800;
}
@media (max-width: 720px) {
  .grid { grid-template-columns: 1fr !important; gap: 1.5rem; }
}
</style>
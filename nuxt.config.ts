export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',
  srcDir: 'app/',
  serverDir: 'server/',
  devtools: { enabled: false },
  css: ['~/assets/css/main.css'],
  app: {
    head: {
      htmlAttrs: { lang: 'es' },
      title: 'MediCuidar IA — Gestión de clínicas y reserva de citas',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'SaaS de gestión de clínicas y reserva de citas donde la IA automatiza el proceso de reserva para pacientes y médicos.' }
      ]
    }
  },
  nitro: {
    preset: 'cloudflare_module'
  },
  modules: ['nitro-cloudflare-dev'],
  typescript: {
    strict: true
  }
})
<template>
  <div class="card doc-card card-hover">
    <div class="flex-between">
      <div class="flex">
        <div class="doc-avatar">{{ initials }}</div>
        <div>
          <h3>{{ doctor.name }}</h3>
          <div class="small muted">{{ doctor.specialty }}</div>
        </div>
      </div>
      <span v-if="doctor.rating" class="pill pill-amber">
        <AppIcon name="check" :size="12" /> {{ doctor.rating.toFixed(1) }}
      </span>
    </div>
    <p v-if="doctor.bio" class="small muted" style="margin: 0">{{ doctor.bio }}</p>
    <div class="flex-between mt-2">
      <span class="price-tag">{{ formatPrice(doctor.price_cents) }}</span>
      <slot name="action" />
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  doctor: {
    id: number
    name: string
    specialty: string
    bio?: string
    rating?: number
    price_cents?: number
  }
}>()

const initials = computed(() => {
  const names = props.doctor.name.trim().split(/\s+/)
  const first = names[0]?.[0] ?? '?'
  const second = names.length > 1 ? names[names.length - 1][0] : ''
  return (first + second).toUpperCase()
})

function formatPrice(cents?: number): string {
  if (typeof cents !== 'number') return ''
  return `Desde ${(cents / 100).toFixed(2).replace(/\.00$/, '')} €`
}
</script>
<template>
  <span class="pill" :class="colorClass">
    {{ label }}
  </span>
</template>

<script setup lang="ts">
const props = defineProps<{ status: string }>()

const map: Record<string, { label: string; cls: string }> = {
  pending: { label: 'Pendiente', cls: 'pill-amber' },
  confirmed: { label: 'Confirmada', cls: 'pill-green' },
  cancelled: { label: 'Cancelada', cls: 'pill-red' },
  completed: { label: 'Completada', cls: 'pill-blue' },
}

const colorClass = computed(() => map[props.status]?.cls ?? 'pill-teal')
const label = computed(() => map[props.status]?.label ?? props.status)
</script>
<template>
  <div v-for="t in toasts" :key="t.id" class="toast" :class="t.type">
    {{ t.message }}
  </div>
</template>

<script setup lang="ts">
const { toasts } = useToast()
</script>
import { ref } from 'vue'

interface Toast {
  id: number
  message: string
  type: 'ok' | 'err' | 'info'
}

const toasts = ref<Toast[]>([])
let counter = 0

export function useToast() {
  function show(message: string, type: Toast['type'] = 'info', duration = 3500) {
    const id = ++counter
    toasts.value.push({ id, message, type })
    setTimeout(() => {
      toasts.value = toasts.value.filter(t => t.id !== id)
    }, duration)
  }
  function error(message: string) { show(message, 'err') }
  function success(message: string) { show(message, 'ok') }
  return { toasts, show, error, success }
}
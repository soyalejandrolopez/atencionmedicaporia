<template>
  <div class="chat-shell">
    <div class="chat-head flex">
      <span class="doc-avatar" style="width: 40px; height: 40px; font-size: .85rem; background: var(--grad-brand)">IA</span>
      <div class="grow">
        <div class="flex" style="gap: .5rem">
          <span class="pulse-dot"></span>
          <span>{{ title }}</span>
        </div>
        <div class="small muted">{{ subtitle }}</div>
      </div>
    </div>

    <div ref="scrollEl" class="chat-body">
      <div v-if="messages.length === 0" class="empty">
        <div class="emoji">🤖</div>
        <p style="max-width: 44ch; margin: 0 auto">{{ greeting }}</p>
        <div class="suggestion-chips mt-2">
          <button
            v-for="s in suggestions"
            :key="s"
            class="btn btn-ghost btn-sm"
            @click="send(s)"
          >{{ s }}</button>
        </div>
      </div>

      <template v-for="(m, i) in messages" :key="i">
        <div v-if="m.role === 'tool'" class="msg-tool" :title="m.content">{{ shortTrace(m.content) }}</div>
        <div v-else class="msg" :class="m.role === 'user' ? 'msg-user' : 'msg-agent'">{{ m.content }}</div>
      </template>

      <div v-if="busy" class="msg-typing">
        <span></span><span></span><span></span>
      </div>
    </div>

    <form class="chat-input" @submit.prevent="send(input)">
      <input
        v-model="input"
        class="input"
        :placeholder="placeholder"
        :disabled="busy"
      >
      <button class="btn" type="submit" :disabled="busy || !input.trim()">
        <AppIcon name="rocket" :size="17" /> Enviar
      </button>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick } from 'vue'
import { authHeaders } from '~/composables/useAuth'
import { useToast } from '~/composables/useToast'

const props = withDefaults(defineProps<{
  agent?: 'booking' | 'doctor'
  title?: string
  subtitle?: string
  greeting?: string
  suggestions?: string[]
  placeholder?: string
}>(), {
  agent: 'booking',
  title: 'Asistente de reservas',
  subtitle: 'Automatiza tu cita con la IA',
  greeting: 'Hola 👋, soy Medi, tu asistente. Cuéntame qué necesitas y reservaré tu cita en segundos.',
  suggestions: () => [
    'Quiero una cita con un cardiólogo',
    '¿Qué especialidades hay disponibles?',
    'Muéstrame mis citas',
  ],
  placeholder: 'Escribe tu mensaje…',
})

interface Msg { role: 'user' | 'agent' | 'tool'; content: string }

const input = ref('')
const messages = ref<Msg[]>([])
const busy = ref(false)
const conversationId = ref<string | null>(null)
const scrollEl = ref<HTMLElement | null>(null)
const { error } = useToast()

async function send(text?: string) {
  const content = (text ?? input.value).trim()
  if (!content || busy.value) return
  input.value = ''
  messages.value.push({ role: 'user', content })
  busy.value = true
  scrollToBottom()

  try {
    const res = await $fetch<{ conversationId: string; reply: string; trace: any[] }>('/api/agent/chat', {
      method: 'POST',
      headers: authHeaders(),
      body: { agent: props.agent, message: content, conversationId: conversationId.value },
    })
    conversationId.value = res.conversationId
    messages.value.push({ role: 'agent', content: res.reply })
    if (res.trace?.length) {
      messages.value.push({
        role: 'tool',
        content: res.trace.map((t: any) => `[${t.tool}] ${typeof t.result === 'string' ? t.result : JSON.stringify(t.result)}`).join('\n'),
      })
    }
  } catch (e: any) {
    messages.value.push({ role: 'agent', content: `⚠️ ${e?.data?.statusMessage ?? 'Error de conexión. Inténtalo de nuevo.'}` })
    error(e?.data?.statusMessage ?? 'Error de conexión')
  } finally {
    busy.value = false
    scrollToBottom()
  }
}

function shortTrace(s: string): string {
  return `🔧 ${s.replace(/\n/g, ' · ').slice(0, 220)}${s.length > 220 ? '…' : ''}`
}

function scrollToBottom() {
  nextTick(() => {
    if (scrollEl.value) scrollEl.value.scrollTop = scrollEl.value.scrollHeight
  })
}

defineExpose({ send, messages })
</script>
import type { AppEnv } from '~~/server/utils/cloudflare'
import type { AgentTool } from './tools'

// Modelo recomendado del catálogo Workers AI (2026) para tool calling multilingüe.
// Consulta el catálogo: https://developers.cloudflare.com/workers-ai/models/
const MODEL = '@cf/zai-org/glm-4.7-flash'
const MAX_STEPS = 8

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool'
  content: string
  name?: string
  tool_call_id?: string
}

interface ToolCall {
  id: string
  name: string
  arguments: Record<string, any>
}

/**
 * Extrae contenido y llamadas a herramientas de la respuesta del modelo,
 * soportando tanto el formato OpenAI-compatible (choices[].message.*) como
 * el formato nativo de Workers AI ({ response, tool_calls }).
 */
function extractCompletion(res: any): { content: string | null; toolCalls: ToolCall[] } {
  const msg = res?.choices?.[0]?.message
  if (msg) {
    const raw = Array.isArray(msg.tool_calls) ? msg.tool_calls : []
    return {
      content: typeof msg.content === 'string' && msg.content.trim() ? msg.content : null,
      toolCalls: raw.map(normalizeToolCall).filter(Boolean) as ToolCall[],
    }
  }
  const raw = Array.isArray(res?.tool_calls) ? res.tool_calls : []
  return {
    content: typeof res?.response === 'string' && res.response.trim() ? res.response : null,
    toolCalls: raw.map(normalizeToolCall).filter(Boolean) as ToolCall[],
  }
}

function normalizeToolCall(tc: any): ToolCall | null {
  const fn = tc?.function ?? tc
  let name = fn?.name
  if (typeof name === 'object') name = name?.name
  if (typeof name !== 'string') return null
  const rawArgs = fn?.arguments ?? tc?.arguments
  let args: Record<string, any> = {}
  try {
    args = typeof rawArgs === 'string' ? JSON.parse(rawArgs) : (rawArgs && typeof rawArgs === 'object' ? rawArgs : {})
  } catch {
    args = {}
  }
  return { id: tc?.id ?? name, name, arguments: args }
}

/**
 * Bucle de ejecución del agente: llama al modelo con las herramientas,
 * ejecuta las llamadas a funciones y repite hasta obtener una respuesta final.
 */
export async function runAgentLoop(
  env: AppEnv,
  system: string,
  history: ChatMessage[],
  tools: AgentTool[],
): Promise<{ reply: string; trace: { tool: string; result: any }[] }> {
  const messages: ChatMessage[] = [{ role: 'system', content: system }, ...history]
  const trace: { tool: string; result: any }[] = []

  const toolDefs = tools.map(t => ({
    type: 'function',
    function: { name: t.name, description: t.description, parameters: t.parameters },
  }))

  for (let step = 0; step < MAX_STEPS; step++) {
    const res: any = await env.AI.run(MODEL, {
      messages,
      tools: toolDefs,
      max_tokens: 1024,
      temperature: 0.3,
    })

    const { content, toolCalls } = extractCompletion(res)

    if (toolCalls.length === 0) {
      if (content) return { reply: content, trace }
      // Sin respuesta ni herramientas: reintenta una vez más con un prompt explícito.
      messages.push({ role: 'user', content: 'Continúa. Si necesitas información usa las herramientas; si no, responde directamente en español.' })
      continue
    }

    for (const tc of toolCalls) {
      const tool = tools.find(t => t.name === tc.name)
      let result: any
      if (!tool) {
        result = { error: `Herramienta desconocida: ${tc.name}` }
      } else {
        try {
          result = await tool.execute(tc.arguments)
        } catch (e: any) {
          result = { error: String(e?.message ?? e) }
        }
      }
      trace.push({ tool: tc.name, result })
      messages.push({
        role: 'tool',
        content: typeof result === 'string' ? result : JSON.stringify(result),
        name: tc.name,
        tool_call_id: tc.id,
      })
    }
  }

  return {
    reply: 'Lo siento, no pude completar la gestión en el número de pasos permitido. Inténtalo de nuevo.',
    trace,
  }
}
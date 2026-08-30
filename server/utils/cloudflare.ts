import type { H3Event } from 'h3'

export interface AppEnv {
  DB: D1Database
  AI: any
}

/**
 * Acceso a los bindings de Cloudflare (D1, Workers AI).
 * En desarrollo, nitro-cloudflare-dev inyecta los bindings en
 * event.context.cloudflare.env; en producción lo hace el runtime de Workers.
 */
export function getEnv(event: H3Event): AppEnv {
  const cf = (event.context as any).cloudflare
  if (cf?.env?.DB) {
    return cf.env as AppEnv
  }
  // Fallback defensivo (no debería ocurrir en producción)
  const proc = (globalThis as any).process
  return (proc?.env ?? {}) as AppEnv
}
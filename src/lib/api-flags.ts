/**
 * §32 ↔ runtime bridge: the Internal-API toggles on /admin/api are enforced
 * on the real mutating client surfaces (post publish, comment submit,
 * admin broadcast). Other APIs are read-only UI hints — listed as such,
 * never as fake guarantees. Default: enabled (safe).
 */
const TOGGLES_KEY = 'btl.api-toggles'

export function apiToggles(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(TOGGLES_KEY)
    return (raw ? (JSON.parse(raw) as Record<string, boolean>) : {}) ?? {}
  } catch {
    return {}
  }
}

/** Default ON — absence of a key means enabled. */
export function apiEnabled(name: string): boolean {
  return apiToggles()[name] !== false
}

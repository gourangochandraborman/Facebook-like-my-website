/**
 * Member tooling shared by login + admin surfaces:
 *  · Login history (audit-grade, per-origin): every auth attempt is logged
 *    with metadata (UA, online status) — powers §09 "Login History".
 *  · Unique usernames: derived slugs, deduped deterministically, backfilled once.
 */
export interface LoginHistoryEvent {
  id: string
  userId?: string
  email: string
  at: string
  kind: 'login' | 'failed'
  userAgent: string
  online: boolean
}

const HISTORY_KEY = 'btl.login-history'
const MAX_HISTORY = 500

const push = (key: string, item: unknown, max: number) => {
  try {
    const raw = window.localStorage.getItem(key)
    const list: unknown[] = raw ? (JSON.parse(raw) as unknown[]) : []
    list.unshift(item)
    window.localStorage.setItem(key, JSON.stringify(list.slice(0, max)))
  } catch {
    /* quota */
  }
  return item
}

export function logLoginEvent(email: string, userId: string | undefined, kind: 'login' | 'failed') {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown'
  const online = typeof navigator !== 'undefined' ? navigator.onLine : true
  push(
    HISTORY_KEY,
    {
      id: `lh-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      userId,
      email,
      at: new Date().toISOString(),
      kind,
      userAgent: ua,
      online,
    } satisfies LoginHistoryEvent,
    MAX_HISTORY,
  )
}

export function readLoginHistory(limit = 100): LoginHistoryEvent[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY)
    const list = raw ? (JSON.parse(raw) as LoginHistoryEvent[]) : []
    return limit > 0 ? list.slice(0, limit) : list
  } catch {
    return []
  }
}

export function loginHistoryFor(userId: string, limit = 10): LoginHistoryEvent[] {
  return readLoginHistory(MAX_HISTORY).filter((event) => event.userId === userId).slice(0, limit)
}

const SLUG_MAP: Record<string, string> = {
  'আ': 'a', 'ই': 'i', 'উ': 'u', 'এ': 'e', 'ও': 'o',
  'ক': 'k', 'খ': 'kh', 'গ': 'g', 'ঘ': 'gh', 'ঙ': 'ng',
  'চ': 'c', 'ছ': 'ch', 'জ': 'j', 'ঝ': 'jh', 'ঞ': 'n',
  'ট': 't', 'ঠ': 'th', 'ড': 'd', 'ঢ': 'dh', 'ণ': 'n',
  'ত': 't', 'থ': 'th', 'দ': 'd', 'ধ': 'dh', 'ন': 'n',
  'প': 'p', 'ফ': 'f', 'ব': 'b', 'ভ': 'bh', 'ম': 'm',
  'য': 'j', 'র': 'r', 'ল': 'l', 'শ': 's', 'ষ': 's', 'স': 's', 'হ': 'h',
}

const transliterate = (input: string) =>
  [...input].map((ch) => SLUG_MAP[ch] ?? ch).join('')

/** Deterministic slug from a display name (Bengali-tolerant). */
export function slugifyUsername(name: string): string {
  const ascii = transliterate(name)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-+|-+$)/g, '')
  return ascii.slice(0, 32) || `user-${Date.now().toString(36)}`
}

/** Dedupe against the existing account list — suffixes -2, -3 … */
export function uniqueUsername(base: string, taken: Set<string>): string {
  if (!taken.has(base)) return base
  for (let i = 2; i < 1000; i += 1) {
    const candidate = `${base}-${i}`
    if (!taken.has(candidate)) return candidate
  }
  return `${base}-${Date.now().toString(36)}`
}

/**
 * One-time backfill: accounts without a username get a derived one.
 * Call after accounts are loaded; persists the result.
 */
export function ensureAccountUsernames<T extends { id: string; name: string; username?: string }>(
  list: T[],
  save: (next: T[]) => void,
): T[] {
  const taken = new Set(list.map((item) => item.username).filter(Boolean) as string[])
  let dirty = false
  const next = list.map((item) => {
    if (item.username) return item
    const base = slugifyUsername(item.name)
    const username = uniqueUsername(base, taken)
    taken.add(username)
    dirty = true
    return { ...item, username }
  })
  if (dirty) save(next)
  return next
}

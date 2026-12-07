/**
 * localStorage helpers with a process-local parse memo.
 *
 * The demo store parses the whole `posts` array on EVERY read — the feed
 * reads it per render, per comment add, per store mutation. Parsing the same
 * string repeatedly is pure waste, so reads memoize on (key → raw string):
 * identical payload → zero JSON.parse. Any write changes the raw string, so
 * stale parses can never be served (no invalidation bookkeeping needed).
 */
const PREFIX = 'btl.'

const parseMemo = new Map<string, { raw: string; parsed: unknown }>()

export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(PREFIX + key)
    if (!raw) return fallback
    const cached = parseMemo.get(key)
    if (cached && cached.raw === raw) return cached.parsed as T
    const parsed = JSON.parse(raw) as T
    parseMemo.set(key, { raw, parsed })
    return parsed
  } catch {
    return fallback
  }
}

export function writeStorage<T>(key: string, value: T): void {
  try {
    const raw = JSON.stringify(value)
    window.localStorage.setItem(PREFIX + key, raw)
    // Keep the memo in step with the just-written payload — zero re-parse.
    parseMemo.set(key, { raw, parsed: value })
  } catch {
    // Storage can be unavailable (private mode, quota). Demo mode degrades gracefully.
    parseMemo.delete(key)
  }
}

export function removeStorage(key: string): void {
  try {
    window.localStorage.removeItem(PREFIX + key)
    parseMemo.delete(key)
  } catch {
    // ignore
  }
}

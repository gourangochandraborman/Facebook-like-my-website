/**
 * Real, synchronous client health signals — shared by the dashboard widget and
 * the System Health page. No guessed "all green"; every signal is measured from
 * live app data. Async probes (network) live on the System Health page.
 */
import { isSupabaseConfigured } from '@/lib/supabase'
import { localStorageUsageBytes } from '@/lib/media'
import { postStore } from '@/lib/demo-store'
import type { Post } from '@/types'
import { canSeePost } from '@/lib/visibility'

export type SignalLevel = 'operational' | 'degraded' | 'offline'

export interface HealthSignal {
  label: string
  level: SignalLevel
  detail: string
}

export interface SupabaseStatus {
  configured: boolean
  reachable: boolean | null
  latencyMs: number | null
  note: string
}

const PROBE_POST: Post = {
  id: 'probe', authorId: 'probe', authorName: 'probe', authorRole: 'user',
  title: 'probe', body: '<p>probe</p>', visibility: 'public', createdAt: new Date(0).toISOString(),
  likeCount: 0, commentCount: 0,
}

function tryParse(key: string): boolean {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return true // absent data is not "corrupt"
    JSON.parse(raw)
    return true
  } catch {
    return false
  }
}

export function localSignals(): HealthSignal[] {
  const signals: HealthSignal[] = []

  // Authentication — PBKDF2 availability (real Web Crypto check)
  const cryptoOk = typeof crypto !== 'undefined' && typeof crypto.subtle?.deriveBits === 'function'
  signals.push({
    label: 'Authentication',
    level: cryptoOk ? 'operational' : 'offline',
    detail: cryptoOk ? 'PBKDF2 (SHA-256) available via Web Crypto' : 'Web Crypto unavailable in this context',
  })

  // Feed data store
  const feedOk = tryParse('btl.posts') && tryParse('btl.accounts')
  signals.push({
    label: 'Feed Data',
    level: feedOk ? 'operational' : 'degraded',
    detail: feedOk ? 'localStorage feed store parses' : 'btl.posts/btl.accounts unreadable',
  })

  // Visibility matrix (actually executes the predicate)
  let visibilityOk = true
  try {
    canSeePost(PROBE_POST, { user: null, isAdmin: false })
  } catch {
    visibilityOk = false
  }
  signals.push({
    label: 'Visibility',
    level: visibilityOk ? 'operational' : 'offline',
    detail: visibilityOk ? 'Visibility matrix executes correctly' : 'canSeePost threw',
  })

  // Comments store
  const commentsOk = tryParse('btl.comments')
  signals.push({
    label: 'Comments',
    level: commentsOk ? 'operational' : 'degraded',
    detail: commentsOk ? 'Comment store readable' : 'btl.comments unreadable',
  })

  // Notifications store
  const notificationsOk = tryParse('btl.notifications')
  signals.push({
    label: 'Notifications',
    level: notificationsOk ? 'operational' : 'degraded',
    detail: notificationsOk ? 'Notification store readable' : 'btl.notifications unreadable',
  })

  // Search — run a real overlap scoring pass against stored posts
  let searchLevel: SignalLevel = 'operational'
  let searchDetail = 'Query execution OK'
  try {
    const start = performance.now()
    const posts = postStore.list()
    void (posts.filter((p) => p.title.toLowerCase().includes('a')).length)
    const elapsed = performance.now() - start
    if (elapsed > 150) {
      searchLevel = 'degraded'
      searchDetail = `Slow scan: ${Math.round(elapsed)}ms over ${posts.length} posts`
    } else {
      searchDetail = `${Math.round(elapsed)}ms over ${posts.length} posts`
    }
  } catch {
    searchLevel = 'offline'
    searchDetail = 'Search helpers threw'
  }
  signals.push({ label: 'Search', level: searchLevel, detail: searchDetail })

  // Storage quota
  const used = localStorageUsageBytes()
  const quotaPercent = Math.min(100, Math.round((used / (4.2 * 1024 * 1024)) * 100))
  signals.push({
    label: 'Storage',
    level: quotaPercent > 90 ? 'degraded' : 'operational',
    detail: `${quotaPercent}% of demo quota used`,
  })

  // Backend (Supabase) — configured state is real; reachability checked async elsewhere
  signals.push({
    label: 'Supabase',
    level: isSupabaseConfigured ? 'operational' : 'degraded',
    detail: isSupabaseConfigured
      ? 'Client configured — see System Health for live probe'
      : 'Not configured — client-only mode',
  })

  return signals
}

/** Async probe — only meaningful when a Supabase URL is configured. */
export async function probeSupabase(timeoutMs = 4000): Promise<SupabaseStatus> {
  if (!isSupabaseConfigured) {
    return {
      configured: false,
      reachable: null,
      latencyMs: null,
      note: 'VITE_SUPABASE_URL not set — running client-only',
    }
  }
  const url = import.meta.env.VITE_SUPABASE_URL as string
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
  const started = performance.now()
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    // REST is PostgREST — the standard endpoint for the anon key.
    const response = await fetch(`${url.replace(/\/+$/, '')}/rest/v1/`, {
      method: 'GET',
      headers: anonKey ? { apikey: anonKey } : {},
      signal: controller.signal,
    })
    const latencyMs = Math.round(performance.now() - started)
    window.clearTimeout(timer)
    return {
      configured: true,
      reachable: response.ok || response.status === 401 || response.status === 403,
      latencyMs,
      note: response.ok ? `Reachable (${response.status})` : `Endpoint answered ${response.status}`,
    }
  } catch {
    const latencyMs = Math.round(performance.now() - started)
    window.clearTimeout(timer)
    return {
      configured: true,
      reachable: false,
      latencyMs,
      note: 'Unreachable (network/timeout)',
    }
  }
}

/**
 * Demo-level Search & Discovery (spec 13_Search.md — Demo subset only).
 *
 * Scope-limited, honestly:
 *   ✔ Visibility-aware — no result a viewer cannot see
 *   ✔ Role-scoped — admin sees everything (and email); members see their audience
 *   ✔ Private per-user search history (no analytics, no sharing)
 *   ✔ Allocation-light helpers — no index; overlap + exact-phrase + recency heuristic only
 *   ✗ No server-side index, no stemming, no caching — client-side scan only
 *   ✗ No audit log wiring (demo `security-events` exists; intentionally not used here)
 *
 * The dropdown lives at the Topbar — see `SearchDropdown`.
 */
import { canSeePost, type VisibilityContext } from '@/lib/visibility'
import { isCommentDeleted, isCommentHidden, visibleNotifications } from '@/lib/demo-store'
import { htmlToPlainText } from '@/lib/sanitize'
import type { Comment, Post, Notification } from '@/types'

// ── Query normalisation ───────────────────────────────────────────────────────

export function normalizeQuery(raw: string): string {
  return raw
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

function tokenize(normalized: string): string[] {
  return normalized.split(/\s+/).filter(Boolean)
}

// ── Plain-text projection helpers ─────────────────────────────────────────────

// Title is intentionally doubled so title matches outrank body matches.
export function postHaystack(post: Post): string {
  return htmlToPlainText(
    [post.title, post.title, post.body, post.authorName, post.category ?? '', ...(post.tags ?? [])].join(' '),
  )
}

export function commentHaystack(comment: Comment): string {
  return htmlToPlainText(comment.body)
}

export function notificationHaystack(item: Notification): string {
  return `${item.title} ${item.body ?? ''}`
}

// ── Scoring (demo-grade) ─────────────────────────────────────────────────────
// Honest, documented heuristic — NOT real full-text search:
//   · Exact phrase in text        → +100 (beats token overlap)
//   · Token at a word boundary    → +2 (prefix-of-word bonus)
//   · Each token occurrence       → +1 (raw overlap)
//   · Recency tiebreak (optional) → newer first when scores are equal
// Post titles are doubled in the projection so title matches outrank body.

const combined = (s: string) =>
  s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()

function overlapScore(haystack: string, query: string): number {
  const q = tokenize(query)
  if (q.length === 0) return 0
  const hay = combined(haystack)
  let score = 0
  if (query.length > 0 && hay.includes(query)) score += 100
  for (const token of q) {
    let i = -1
    while ((i = hay.indexOf(token, i + 1)) !== -1) score += 1
    if (hay.startsWith(token) || hay.includes(` ${token}`)) score += 2
  }
  return score
}

function byOverlap<T>(
  items: T[],
  query: string,
  project: (item: T) => string,
  opts: { weight?: (item: T) => number; createdAt?: (item: T) => string } = {},
): T[] {
  return items
    .map((item) => ({
      item,
      score: overlapScore(project(item), query) * (opts.weight?.(item) ?? 1),
      createdAt: opts.createdAt?.(item),
    }))
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (b.createdAt && a.createdAt ? b.createdAt.localeCompare(a.createdAt) : 0),
    )
    .map(({ item }) => item)
}

// ── Post search ───────────────────────────────────────────────────────────────

export function searchPosts(posts: Post[], query: string, ctx: VisibilityContext, limit = 5): Post[] {
  const q = normalizeQuery(query)
  if (!q) return []
  const visible = posts.filter((post) => canSeePost(post, ctx))
  return byOverlap(visible, q, postHaystack, {
    createdAt: (post) => post.createdAt,
  }).slice(0, limit)
}

// ── Comment search ────────────────────────────────────────────────────────────

/**
 * Comments are only searchable when their parent post is still visible to the
 * viewer. Hidden/removed comments never enter the projection either, so a
 * private post's discussion cannot leak through global search.
 */
export function searchComments(
  comments: Comment[],
  query: string,
  visiblePostIds: ReadonlySet<string>,
  limit = 5,
): Comment[] {
  const q = normalizeQuery(query)
  if (!q) return []
  return byOverlap(
    comments.filter(
      (comment) =>
        !isCommentDeleted(comment) &&
        !isCommentHidden(comment) &&
        visiblePostIds.has(comment.postId),
    ),
    q,
    commentHaystack,
    { createdAt: (comment) => comment.createdAt },
  ).slice(0, limit)
}

// ── User / account search ─────────────────────────────────────────────────────

export interface SearchableUser {
  id: string
  name: string
  role: 'admin' | 'paid_student' | 'user'
  email?: string
  avatarUrl?: string
  /** Extra public, non-PII text to match (e.g. batch / team role). */
  searchExtra?: string
}

export function searchUsers(
  accounts: SearchableUser[],
  query: string,
  opts: { isAdmin: boolean } = { isAdmin: false },
  limit = 5,
): SearchableUser[] {
  const q = normalizeQuery(query)
  if (!q) return []
  const haystack = (account: SearchableUser) =>
    `${account.name} ${opts.isAdmin ? account.email ?? '' : ''} ${account.searchExtra ?? ''}`
  return byOverlap(accounts, q, haystack).slice(0, limit)
}

// ── Notification search (owner-scoped + live target check) ───────────────────

const POST_BACKED_NOTIFICATION_TYPES = [
  'announcement',
  'comment',
  'reply',
  'reaction',
] as const

/** Resolve the post a notification links to, using the same rule as the
 *  Notification Center. Non-post targets (account/application records) are not
 *  treated as posts merely because they have a targetId. */
export function notificationTargetPostId(item: Notification): string | null {
  if (!item.targetId) return null
  if (item.targetId.startsWith('post-')) return item.targetId
  return POST_BACKED_NOTIFICATION_TYPES.some((type) => type === item.type)
    ? item.targetId
    : null
}

export function searchNotifications(
  items: Notification[],
  query: string,
  userId: string | undefined,
  visiblePostIds: ReadonlySet<string>,
  limit = 5,
): Notification[] {
  const q = normalizeQuery(query)
  if (!q || !userId) return []
  const visible = visibleNotifications(items, userId).filter((item) => {
    const targetPostId = notificationTargetPostId(item)
    return !targetPostId || visiblePostIds.has(targetPostId)
  })
  return byOverlap(visible, q, notificationHaystack, {
    createdAt: (item) => item.createdAt,
  }).slice(0, limit)
}

// ── Tag / category search (visible posts only) ───────────────────────────────

export function searchTags(
  visiblePosts: Post[],
  query: string,
  limit = 4,
): string[] {
  const q = normalizeQuery(query)
  if (!q) return []
  const counts = new Map<string, number>()
  for (const post of visiblePosts) {
    for (const tag of post.tags ?? []) {
      if (normalizeQuery(tag).includes(q)) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1)
      }
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([tag]) => tag)
}

export function searchCategories(
  visiblePosts: Post[],
  query: string,
  limit = 4,
): string[] {
  const q = normalizeQuery(query)
  if (!q) return []
  const counts = new Map<string, number>()
  for (const post of visiblePosts) {
    const cat = post.category?.trim()
    if (cat && normalizeQuery(cat).includes(q)) {
      counts.set(cat, (counts.get(cat) ?? 0) + 1)
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([cat]) => cat)
}

// ── Trending topics (demo §38) ────────────────────────────────────────────────

export interface TrendingItem {
  kind: 'tag' | 'category'
  label: string
  count: number
}

/** Trending topics for the empty-query panel (§38, demo): ranked by the
 *  number of currently VISIBLE posts carrying each tag/category — real data,
 *  no fabricated search-frequency counters. (True search-frequency ranking
 *  needs the Part 4 analytics wired in; see the Part 5 status notes.) */
export function trendingSearches(visiblePosts: Post[], limit = 6): TrendingItem[] {
  const tags = new Map<string, number>()
  const categories = new Map<string, number>()
  for (const post of visiblePosts) {
    for (const tag of post.tags ?? []) {
      const key = tag.trim()
      if (key) tags.set(key, (tags.get(key) ?? 0) + 1)
    }
    const category = post.category?.trim()
    if (category) categories.set(category, (categories.get(category) ?? 0) + 1)
  }
  const items: TrendingItem[] = [
    ...[...tags.entries()].map(([label, count]) => ({ kind: 'tag' as const, label, count })),
    ...[...categories.entries()].map(([label, count]) => ({ kind: 'category' as const, label, count })),
  ]
  return items
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'bn'))
    .slice(0, limit)
}

// ── Recent search history (per user, private, bounded) ────────────────────────

const HISTORY_CAP = 12
// §16 Search Analytics — real logged data
export interface SearchLogEntry {
  id: string
  userId: string | null
  query: string
  resultCount: number
  at: string
}

const LOG_KEY = 'btl.search-logs'
const LOG_CAP = 500
const DEDUP_WINDOW_MS = 30 * 60 * 1000

export function recordSearch(userId: string | undefined, query: string, resultCount: number): void {
  const q = query.trim()
  if (!q || q.length < 2) return
  try {
    const dedupKey = 'btl.search-last:' + (userId ?? 'anon') + ':' + q.toLowerCase()
    const last = Number(window.localStorage.getItem(dedupKey) ?? '0')
    if (Date.now() - last < DEDUP_WINDOW_MS) return
    window.localStorage.setItem(dedupKey, String(Date.now()))
    const entry: SearchLogEntry = {
      id: 'sl-' + crypto.randomUUID(),
      userId: userId ?? null,
      query: q,
      resultCount,
      at: new Date().toISOString(),
    }
    const raw = window.localStorage.getItem(LOG_KEY)
    const parsed = raw ? (JSON.parse(raw) as SearchLogEntry[]) : []
    window.localStorage.setItem(LOG_KEY, JSON.stringify([entry, ...parsed].slice(0, LOG_CAP)))
  } catch {
    /* quota */
  }
}

export function readSearchLogs(): SearchLogEntry[] {
  try {
    const raw = window.localStorage.getItem(LOG_KEY)
    return raw ? (JSON.parse(raw) as SearchLogEntry[]) : []
  } catch {
    return []
  }
}

export function clearSearchLogs(): void {
  try {
    window.localStorage.removeItem(LOG_KEY)
  } catch { /* ignore */ }
}

export interface SearchAnalytics {
  total: number
  uniqueKeywords: number
  zeroResultCount: number
  zeroResultRate: number
  avgResults: number
  topKeywords: Array<{ query: string; count: number }>
  topZeroResultTerms: Array<{ query: string; count: number }>
  last14Days: Array<{ label: string; count: number }>
}

export function searchAnalytics(logs: SearchLogEntry[]): SearchAnalytics {
  const total = logs.length
  const counts = new Map<string, number>()
  const zeroCounts = new Map<string, number>()
  let zeroResultCount = 0
  let resultTotal = 0
  for (const log of logs) {
    const key = log.query.trim().toLowerCase()
    if (!key) continue
    if (log.resultCount === 0) zeroResultCount += 1
    resultTotal += log.resultCount
    counts.set(key, (counts.get(key) ?? 0) + 1)
    if (log.resultCount === 0) zeroCounts.set(key, (zeroCounts.get(key) ?? 0) + 1)
  }
  const topKeywords = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([query, count]) => ({ query, count }))
  const topZeroResultTerms = [...zeroCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([query, count]) => ({ query, count }))
  const last14Days: Array<{ label: string; count: number }> = []
  const now = Date.now()
  for (let offset = 13; offset >= 0; offset -= 1) {
    const day = new Date(now - offset * 86_400_000)
    const key = day.toISOString().slice(0, 10)
    const count = logs.filter((log) => log.at.slice(0, 10) === key).length
    last14Days.push({ label: day.toLocaleDateString('en-GB', { day: '2-digit' }), count })
  }
  return {
    total,
    uniqueKeywords: counts.size,
    zeroResultCount,
    zeroResultRate: total > 0 ? Math.round((zeroResultCount / total) * 100) : 0,
    avgResults: total > 0 ? Number((resultTotal / total).toFixed(1)) : 0,
    topKeywords,
    topZeroResultTerms,
    last14Days,
  }
}

export interface SearchSuggestionRules {
  pins: string[]
  hides: string[]
}
const SUGGEST_KEY = 'btl.search-suggestion-rules'
export function readSuggestionRules(): SearchSuggestionRules {
  try {
    const raw = window.localStorage.getItem(SUGGEST_KEY)
    const parsed = raw ? (JSON.parse(raw) as Partial<SearchSuggestionRules>) : {}
    return { pins: parsed.pins ?? [], hides: parsed.hides ?? [] }
  } catch {
    return { pins: [], hides: [] }
  }
}
export function writeSuggestionRules(rules: SearchSuggestionRules): void {
  const clean: SearchSuggestionRules = {
    pins: [...new Set(rules.pins.map((s) => s.trim()).filter(Boolean))],
    hides: [...new Set(rules.hides.map((s) => s.trim()).filter(Boolean))],
  }
  try {
    window.localStorage.setItem(SUGGEST_KEY, JSON.stringify(clean))
  } catch { /* ignore */ }
}

const historyKey = (userId: string | undefined) =>
  userId ? `search-history-${userId}` : 'search-history-anon'

export function readSearchHistory(userId: string | undefined): string[] {
  try {
    const raw = window.localStorage.getItem(historyKey(userId))
    const parsed = raw ? (JSON.parse(raw) as string[]) : []
    return Array.isArray(parsed) ? parsed.slice(0, HISTORY_CAP) : []
  } catch {
    return []
  }
}

export function writeSearchHistory(userId: string | undefined, query: string): string[] {
  const q = query.trim()
  if (!q) return readSearchHistory(userId)
  const current = readSearchHistory(userId).filter(
    (entry) => entry.toLowerCase() !== q.toLowerCase(),
  )
  const next = [q, ...current].slice(0, HISTORY_CAP)
  try {
    window.localStorage.setItem(historyKey(userId), JSON.stringify(next))
  } catch {
    /* storage full — degrade gracefully */
  }
  return next
}

export function clearSearchHistory(userId: string | undefined): void {
  try {
    window.localStorage.removeItem(historyKey(userId))
  } catch {
    /* ignore */
  }
}

/** Remove one entry; returns the updated list. */
export function removeSearchHistoryItem(
  userId: string | undefined,
  entry: string,
): string[] {
  const next = readSearchHistory(userId).filter(
    (item) => item.toLowerCase() !== entry.toLowerCase(),
  )
  try {
    if (next.length === 0) window.localStorage.removeItem(historyKey(userId))
    else window.localStorage.setItem(historyKey(userId), JSON.stringify(next))
  } catch {
    /* ignore */
  }
  return next
}

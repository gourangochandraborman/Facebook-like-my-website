/*
 * 14_Admin_CMS.md §16 — Search Management (demo-grade).
 * Real data where the demo has it: trending tags/categories computed from
 * VISIBLE posts, most-viewed/most-liked posts, and this admin's own history.
 *
 * Everything that needs the Part 4 SQL (search_logs analytics, index
 * rebuilds, trending ranking off real search frequency, failed-search
 * buckets, cache controls, module toggles, export) is honestly marked
 * Coming Soon — that migration is written but unapplied, and these panels
 * would be hollow if faked.
 */
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  Eye,
  Hash,
  Heart,
  Search,
  TrendingUp,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { postStore, logSecurityEvent } from '@/lib/demo-store'
import {
  trendingSearches,
  readSearchHistory,
  readSearchLogs,
  searchAnalytics,
  clearSearchLogs,
  readSuggestionRules,
  writeSuggestionRules,
} from '@/lib/search'
import { canSeePost, type VisibilityContext } from '@/lib/visibility'
import { ComingSoonPill } from '@/components/ui/coming-soon'
import { formatCount, formatRelativeTime } from '@/lib/utils'
import { Download, Plus, Trash2, Eraser } from 'lucide-react'
import { useState } from 'react'
import type { Post } from '@/types'

const SOON_PANELS: Array<{ title: string; body: string }> = [
  {
    title: 'Manage Search Index (FTS/GIN)',
    body: 'Postgres tsvector + GIN partial indexes are written in 202611180001_search.sql — live DB not linked, so the index cannot be managed from here yet.',
  },
  {
    title: 'Rebuild Index',
    body: 'posts/comments/profiles/notifications tsvector rebuild — needs the live DB migration applied (v1.1).',
  },
  {
    title: 'Cache Settings',
    body: 'Permission-aware cache TTL/refresh — client-side demo never caches queries; no real cache to tune.',
  },
  {
    title: 'Module Toggles & Ranking Rules',
    body: 'Enable/disable search modules + ranking weights per type — config surface of the backend rollout (spec Part 4).',
  },
]

export default function AdminSearchPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const visibilityCtx = useMemo<VisibilityContext>(
    () => ({ user: user ?? null, isAdmin }),
    [user, isAdmin],
  )
  const visiblePosts = useMemo(
    () => postStore.list().filter((post) => canSeePost(post, visibilityCtx)),
    [visibilityCtx],
  )
  const trending = useMemo(() => trendingSearches(visiblePosts, 8), [visiblePosts])
  const topViewed = useMemo(
    () =>
      [...visiblePosts]
        .sort((a, b) => (b.viewCount ?? 0) - (a.viewCount ?? 0))
        .slice(0, 5),
    [visiblePosts],
  )
  const topLiked = useMemo(
    () =>
      [...visiblePosts].sort((a, b) => b.likeCount - a.likeCount).slice(0, 5),
    [visiblePosts],
  )
  const myHistory = useMemo(() => readSearchHistory(user?.id), [user?.id])
  const [tick, setTick] = useState(0)

  const analytics = useMemo(() => {
    void tick
    return searchAnalytics(readSearchLogs())
  }, [tick])

  const [rules, setRules] = useState(() => readSuggestionRules())
  const [pinDraft, setPinDraft] = useState('')
  const [hideDraft, setHideDraft] = useState('')

  const updateRules = (next: { pins: string[]; hides: string[] }) => {
    writeSuggestionRules(next)
    setRules(readSuggestionRules())
    logSecurityEvent({
      action: 'search_suggestions_updated',
      detail: [...next.pins, ...next.hides].join(', ') || 'suggestion rules cleared',
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: 'info',
    })
  }
  const addPin = () => {
    const value = pinDraft.trim()
    if (!value) return
    updateRules({ ...rules, pins: [...rules.pins, value] })
    setPinDraft('')
  }
  const addHide = () => {
    const value = hideDraft.trim()
    if (!value) return
    updateRules({ ...rules, hides: [...rules.hides, value] })
    setHideDraft('')
  }

  const csvDownload = (filename: string, rows: Array<Array<string | number>>) => {
    const escape = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`
    const csv = rows.map((row) => row.map(escape).join(',')).join('\r\n')
    const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  }
  const exportAggregate = () =>
    csvDownload(
      `btl-search-aggregate-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        ['metric', 'value'],
        ['total_searches', analytics.total],
        ['unique_keywords', analytics.uniqueKeywords],
        ['zero_result_searches', analytics.zeroResultCount],
        ['zero_result_rate_pct', analytics.zeroResultRate],
        ['avg_results_per_query', analytics.avgResults],
        ...analytics.topKeywords.map((k, i) => [`top_keyword_${i + 1}`, `${k.query} (${k.count})`] as [string, string]),
        ...analytics.topZeroResultTerms.map((k, i) => [`zero_result_term_${i + 1}`, `${k.query} (${k.count})`] as [string, string]),
      ],
    )
  const exportLogsCsv = () => {
    const logs = readSearchLogs()
    csvDownload(
      `btl-search-logs-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        ['id', 'at', 'userId', 'query', 'resultCount'],
        ...logs.map((log) => [log.id, log.at, log.userId ?? '', log.query, String(log.resultCount)]),
      ],
    )
  }
  const maxTrend = Math.max(1, ...analytics.last14Days.map((day) => day.count))



  const topRow = (post: Post, meta: string) => (
    <li key={post.id}>
      <Link
        to={`/feed?post=${post.id}`}
        className="flex items-baseline justify-between gap-3 rounded px-1 py-2 transition-colors hover:bg-surface-hover"
      >
        <span className="min-w-0 flex-1 truncate text-xs font-medium text-ink">
          {post.title}
        </span>
        <span className="shrink-0 text-[10px] tabular-nums text-ink-subtle">
          {meta} · {formatRelativeTime(post.createdAt)}
        </span>
      </Link>
    </li>
  )

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
            <Search className="size-5 text-[#8ab4f8]" aria-hidden="true" />
            সার্চ ম্যানেজমেন্ট
          </h1>
          <p className="mt-1 text-xs text-ink-subtle">
            Global search-এর real signal (demo) + spec §16 অনুযায়ী Coming Soon-গুলোও ঠিক মতো labeled।
          </p>
        </div>

        {/* Real demo stats */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'দৃশ্যমান পোস্ট', value: visiblePosts.length, icon: BarChart3 },
            { label: 'ট্রেন্ডিং Tag/Cat', value: trending.length, icon: TrendingUp },
            { label: 'আপনার সার্চ হিস্ট্রি', value: myHistory.length, icon: Activity },
            {
              label: 'ইনডেক্স',
              value: 'Client-side',
              icon: Search,
            },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-card border border-line/70 bg-surface p-4">
              <Icon className="size-4 text-ink-subtle" aria-hidden="true" />
              <p className="mt-2 text-xl font-bold tabular-nums text-ink">{value}</p>
              <p className="mt-0.5 text-[10px] leading-snug text-ink-subtle">{label}</p>
            </div>
          ))}
        </div>

        {/* Trending (real) */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <TrendingUp className="size-4 text-[#8ab4f8]" aria-hidden="true" />
              ট্রেন্ডিং — দৃশ্যমান পোস্ট থেকে হিসাব করা
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2 pt-2">
            {trending.map((item) => (
              <Link
                key={`${item.kind}-${item.label}`}
                to={
                  item.kind === 'tag'
                    ? `/feed?tag=${encodeURIComponent(item.label)}`
                    : `/feed?cat=${encodeURIComponent(item.label)}`
                }
                className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-brand/30 bg-brand-soft/20 px-3 text-[11px] font-medium text-[#8ab4f8] transition-colors hover:border-brand/60 hover:bg-brand-soft/40 hover:text-white"
                title={`${item.count} টি দৃশ্যমান পোস্টে`}
              >
                <Hash className="size-3" aria-hidden="true" />
                {item.label}
                <span className="tabular-nums text-[9px] opacity-75">{item.count}</span>
              </Link>
            ))}
            {trending.length === 0 ? (
              <p className="text-xs text-ink-subtle">কোনো ট্যাগ/ক্যাটাগরি নেই।</p>
            ) : null}
          </CardContent>
        </Card>

        {/* Top viewed / liked */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Eye className="size-4 text-[#8ab4f8]" aria-hidden="true" />
                সবচেয়ে বেশি দেখা
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-line/60 pt-2">
              <ol>{topViewed.map((post) => topRow(post, `${post.viewCount ?? 0} দেখেছেন`))}</ol>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Heart className="size-4 text-[#8ab4f8]" aria-hidden="true" />
                সবচেয়ে বেশি লাইক
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-line/60 pt-2">
              <ol>{topLiked.map((post) => topRow(post, `${formatCount(post.likeCount)} লাইক`))}</ol>
            </CardContent>
          </Card>
        </div>

        {/* §16 Search Analytics — real, logged data */}
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-2">
                  <Activity className="size-4 text-[#8ab4f8]" aria-hidden="true" />
                  Search Analytics — logged ({analytics.total})
                </span>
                <span className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={exportAggregate}
                    title="Export aggregate stats as CSV"
                    aria-label="Export aggregate CSV"
                    className="grid size-8 cursor-pointer place-items-center rounded-control border border-line text-ink-muted transition-colors hover:border-brand/50 hover:text-ink"
                  >
                    <Download className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={exportLogsCsv}
                    title="Export raw logs as CSV"
                    aria-label="Export logs CSV"
                    className="grid size-8 cursor-pointer place-items-center rounded-control border border-line text-ink-muted transition-colors hover:border-brand/50 hover:text-ink"
                  >
                    <Download className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('সব search logs মুছে ফেলবেন? এটি স্থায়ী।')) {
                        clearSearchLogs()
                        setTick((value) => value + 1)
                      }
                    }}
                    title="Clear search logs (permanent)"
                    aria-label="Clear search logs"
                    className="grid size-8 cursor-pointer place-items-center rounded-control border border-danger/40 text-[#ff9aa9] transition-colors hover:border-danger/70"
                  >
                    <Eraser className="size-4" aria-hidden="true" />
                  </button>
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-3">
              <div className="grid grid-cols-2 gap-2 text-center text-[11px] sm:grid-cols-4">
                {[
                  { label: 'Total', value: analytics.total },
                  { label: 'Unique keywords', value: analytics.uniqueKeywords },
                  { label: 'Zero-result', value: `${analytics.zeroResultCount} (${analytics.zeroResultRate}%)` },
                  { label: 'Avg / query', value: analytics.avgResults },
                ].map((item) => (
                  <div key={item.label} className="rounded-control border border-line/60 bg-surface-raised px-2 py-1.5">
                    <p className="text-sm font-bold tabular-nums text-ink">{item.value}</p>
                    <p className="text-[9px] uppercase tracking-wide text-ink-subtle">{item.label}</p>
                  </div>
                ))}
              </div>
              <div className="flex h-16 items-end justify-between gap-1" role="img" aria-label="14-day search volume">
                {analytics.last14Days.map((day, index) => (
                  <div key={index} className="flex h-full min-w-0 flex-1 flex-col items-center">
                    <span className="text-[9px] font-semibold text-ink-muted">{day.count > 0 ? day.count : ''}</span>
                    <div
                      className="w-full rounded-t bg-brand/60"
                      style={{ height: `${(day.count / maxTrend) * 100}%`, minHeight: day.count > 0 ? 4 : 1.5 }}
                      title={`${day.count} searches`}
                    />
                    <span className="text-[8px] text-ink-subtle">{day.label}</span>
                  </div>
                ))}
              </div>
              {analytics.topKeywords.length > 0 ? (
                <div>
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">Top keywords</p>
                  <div className="flex flex-wrap gap-1">
                    {analytics.topKeywords.map((item) => (
                      <span
                        key={item.query}
                        className="inline-flex items-center gap-1 rounded-full border border-brand/20 bg-brand-soft/10 px-2 py-0.5 text-[10px] text-[#8ab4f8]"
                      >
                        {item.query}
                        <span className="tabular-nums text-[9px] opacity-80">{item.count}</span>
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-[10px] text-ink-subtle">এখনো কোনো search লগ নেই — feed-এ গিয়ে যেকোনো query run করলে রেকর্ড হবে।</p>
              )}
              {analytics.topZeroResultTerms.length > 0 ? (
                <div>
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">No-result terms</p>
                  <div className="flex flex-wrap gap-1">
                    {analytics.topZeroResultTerms.map((item) => (
                      <span
                        key={item.query}
                        className="inline-flex items-center gap-1 rounded-full border border-danger/20 bg-danger-soft/30 px-2 py-0.5 text-[10px] text-[#ff9aa9]"
                      >
                        {item.query}
                        <span className="tabular-nums text-[9px] opacity-80">{item.count}</span>
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Plus className="size-4 text-[#ffd166]" aria-hidden="true" />
                Suggestion Rules — pin / hide
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-3">
              <div>
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">Pinned suggestions ({rules.pins.length})</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={pinDraft}
                    onChange={(event) => setPinDraft(event.target.value)}
                    onKeyDown={(event) => event.key === 'Enter' && addPin()}
                    placeholder="e.g. react"
                    aria-label="Pin a suggestion"
                    maxLength={60}
                    className="h-9 min-w-0 flex-1 rounded-control border border-line bg-surface-raised px-2 text-[11px] text-ink focus:border-brand focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addPin}
                    aria-label="Add pin"
                    title="Add pin"
                    className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-control border border-success/40 text-[#7ee2a0] transition-colors hover:bg-success-soft/30"
                  >
                    <Plus className="size-4" aria-hidden="true" />
                  </button>
                </div>
                {rules.pins.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {rules.pins.map((item, index) => (
                      <span key={`${item}-${index}`} className="inline-flex items-center gap-1 rounded-full border border-success/30 bg-success-soft/20 py-0.5 pl-2 pr-1 text-[10px] text-[#7ee2a0]">
                        {item}
                        <button
                          type="button"
                          onClick={() => updateRules({ ...rules, pins: rules.pins.filter((_, i) => i !== index) })}
                          aria-label={`Remove pin ${item}`}
                          className="grid size-5 cursor-pointer place-items-center rounded-full hover:bg-success-soft/60"
                        >
                          <Trash2 className="size-3" aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
              <div>
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">Hidden suggestions ({rules.hides.length})</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={hideDraft}
                    onChange={(event) => setHideDraft(event.target.value)}
                    onKeyDown={(event) => event.key === 'Enter' && addHide()}
                    placeholder="e.g. leaked"
                    aria-label="Hide a suggestion"
                    maxLength={60}
                    className="h-9 min-w-0 flex-1 rounded-control border border-line bg-surface-raised px-2 text-[11px] text-ink focus:border-brand focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addHide}
                    aria-label="Add hidden term"
                    title="Add hidden term"
                    className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-control border border-warning/40 text-[#ffd166] transition-colors hover:bg-warning-soft/30"
                  >
                    <Plus className="size-4" aria-hidden="true" />
                  </button>
                </div>
                {rules.hides.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {rules.hides.map((item, index) => (
                      <span key={`${item}-${index}`} className="inline-flex items-center gap-1 rounded-full border border-warning/30 bg-warning-soft/20 py-0.5 pl-2 pr-1 text-[10px] text-[#ffd166]">
                        {item}
                        <button
                          type="button"
                          onClick={() => updateRules({ ...rules, hides: rules.hides.filter((_, i) => i !== index) })}
                          aria-label={`Remove hidden term ${item}`}
                          className="grid size-5 cursor-pointer place-items-center rounded-full hover:bg-warning-soft/60"
                        >
                          <Trash2 className="size-3" aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Coming Soon panels */}
        <div>
          <p className="mb-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
            <Badge tone="warning">Coming Soon</Badge> §16-এর বাকিগুলো — এই বিল্ডে আসেনি
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {SOON_PANELS.map(({ title, body }) => (
              <div
                key={title}
                className="rounded-card border border-dashed border-warning/30 bg-surface p-3"
              >
                <p className="flex items-center justify-between gap-2 text-xs font-semibold text-ink">
                  {title}
                  <ComingSoonPill />
                </p>
                <p className="mt-1 text-[10px] leading-relaxed text-ink-muted">{body}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="text-center text-[10px] text-ink-subtle">
          Spec: 13_Search.md Part 4 (§25–32, written) → যেকোনো সময় v1.1-এ rollout করা যাবে; এই
          পৃষ্ঠা তখন real analytics surface হয়ে যাবে।
        </p>
      </div>
    </AppShell>
  )
}

/**
 * Part 3 — Admin Moderation surface (spec §18–§21, §23).
 *
 * What this page is:
 *   §20 View Reaction Statistics — aggregate, privacy-safe counters
 *   §20 Remove Invalid Reactions — Admin-only wipe with mandatory reason,
 *       logged as `reaction_moderated` with a before-snapshot (§19: reaction
 *       records are deleted, never reassigned — admins cannot impersonate)
 *
 * What this page deliberately is NOT (all spec-Future, honest):
 *   ✗ §20 Lock Reaction System / Bulk Moderation / Analytics Dashboard
 *   ✗ §22 Reaction Abuse Reports — the post/comment report flow exists; the
 *     reaction-specific one is not built. See 11_Likes.md Part 3 footer.
 *
 * §23 Reaction Privacy — this surface shows counts only. The demo does not
 * store per-user reaction rows, so WHO reacted is not merely hidden here —
 * it does not exist. Audit entries (`reaction_*`) record actorName because
 * admins are accountable for their moderation actions (§19/§20).
 */
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowLeft,
  BarChart3,
  Heart,
  TrendingUp,
  Download,
  Info,
  Lock,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { VisibilityBadge } from '@/components/feed/VisibilityBadge'
import { StatCard } from '@/components/security/StatCard'
import { EmptyState } from '@/components/ui/state'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Field, Textarea } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import {
  getReactionStats,
  moderateRemoveReactions,
  postStore,
  reactionStore,
  securityEventStore,
} from '@/lib/demo-store'
import { actionLabelFor } from '@/lib/activity-labels'
import { identityById } from '@/lib/accounts'
import { cn, formatCount, formatRelativeTime } from '@/lib/utils'
import { REACTION_KINDS, REACTION_META } from '@/types'
import type { SecurityEventTone } from '@/types'

const toneDot: Record<SecurityEventTone, string> = {
  info: 'bg-[#5eead4]',
  success: 'bg-[#7ee2a0]',
  warning: 'bg-[#ffd166]',
  danger: 'bg-[#ff9aa9]',
}

export default function AdminReactionsPage() {
  const { user } = useAuth()
  // Snapshot of both stores — re-read on every mutation so the memo-deps
  // below depend on real values, never on a synthetic counter.
  const [snapshot, setSnapshot] = useState(() => ({
    posts: postStore.list(),
    events: securityEventStore.list(),
  }))
  const [flash, setFlash] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const [target, setTarget] = useState<{ id: string; title: string } | null>(null)
  const [note, setNote] = useState('')

  const stats = useMemo(() => getReactionStats(snapshot.posts), [snapshot])
  const trend = useMemo(() => {
    const rows = reactionStore.list()
    const days: Array<{ label: string; count: number }> = []
    const now = Date.now()
    for (let offset = 13; offset >= 0; offset -= 1) {
      const day = new Date(now - offset * 86_400_000)
      const key = day.toISOString().slice(0, 10)
      const count = rows.filter((row) => (row.createdAt ?? '').slice(0, 10) === key).length
      days.push({ label: day.toLocaleDateString('en-GB', { day: '2-digit' }), count })
    }
    return days
  }, [snapshot])
  const maxTrend = Math.max(1, ...trend.map((day) => day.count))
  const trendTotal = trend.reduce((sum, day) => sum + day.count, 0)
  const reactionEvents = useMemo(
    () =>
      snapshot.events
        .filter((event) => event.action.startsWith('reaction_'))
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        ),
    [snapshot],
  )
  const blockedCount = useMemo(
    () => reactionEvents.filter((event) => event.action === 'reaction_blocked').length,
    [reactionEvents],
  )
  const moderatedCount = useMemo(
    () => reactionEvents.filter((event) => event.action === 'reaction_moderated').length,
    [reactionEvents],
  )
  const recentEvents = reactionEvents.slice(0, 10)
  const zeroReactionPosts = useMemo(
    () => snapshot.posts.filter((post) => !post.deletedAt && (post.likeCount ?? 0) === 0),
    [snapshot],
  )
  const maxDistribution = Math.max(1, ...stats.distribution.map((entry) => entry.count))

  useEffect(() => {
    if (!flash) return
    const timer = window.setTimeout(() => setFlash(null), 3200)
    return () => window.clearTimeout(timer)
  }, [flash])

  const exportAggregate = () => {
    const escape = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`
    const rows = [
      ['metric', 'value'],
      ['total_reactions', String(stats.totalReactions)],
      ...stats.distribution.map((entry) => [`distribution_${entry.kind}`, String(entry.count)] as const),
      ['posts_with_reactions', String(stats.postsWithReactions)],
      ['reaction_events_blocked', String(blockedCount)],
      ['reactions_moderated', String(moderatedCount)],
      ...trend.map((day, index) => [`trend_day_${13 - index}_ago_count`, String(day.count)] as const),
    ]
    const csv = rows.map((row) => row.map(escape).join(',')).join('\r\n')
    const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `btl-reactions-aggregate-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
    setFlash({ tone: 'ok', text: 'Aggregate CSV এক্সপোর্ট হয়েছে' })
  }

  const submitReset = () => {
    if (!target || !user) return
    const result = moderateRemoveReactions(
      target.id,
      { id: user.id, name: user.name, role: user.role },
      note,
    )
    if (!result.ok) {
      setFlash({ tone: 'error', text: result.error })
      return
    }
    setTarget(null)
    setNote('')
    setSnapshot({ posts: postStore.list(), events: securityEventStore.list() })
    setFlash({
      tone: 'ok',
      text: 'রিঅ্যাকশন মুছা হয়েছে — অডিট ট্রেইলে জমা আছে।',
    })
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-subtle transition-colors hover:text-ink"
            >
              <ArrowLeft className="size-3.5" /> অ্যাডমিন প্যানেল
            </Link>
            <h1 className="mt-1 flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
              <Heart className="size-5 text-[#f28b82]" /> রিঅ্যাকশন মডারেশন
            </h1>
            <p className="mt-1 max-w-xl text-sm text-ink-muted">
              Part 3 · §17–24 — Visibility · Role Permissions · Ownership ·
              Admin Moderation · Hidden Reactions · Reaction Privacy।
            </p>
          </div>
          <Badge tone="outline" className="mt-1">
            <Lock className="size-3.5" /> Admin-only
          </Badge>
        </div>

        {flash ? (
          <div
            role="status"
            className={cn(
              'rounded-control border px-4 py-2.5 text-sm',
              flash.tone === 'ok'
                ? 'border-success/40 bg-success-soft text-[#7ee2a0]'
                : 'border-danger/40 bg-danger-soft text-[#ff9aa9]',
            )}
          >
            {flash.text}
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="মোট রিঅ্যাকশন"
            value={formatCount(stats.totalReactions)}
            icon={Heart}
            tone="brand"
            hint="সব দৃশ্যমান পোস্টের যোগফল"
          />
          <StatCard
            label="রিঅ্যাকশন থাকা পোস্ট"
            value={stats.postsWithReactions}
            icon={BarChart3}
            tone="info"
          />
          <StatCard
            label="ব্লকড প্রচেষ্টা"
            value={blockedCount}
            icon={ShieldCheck}
            tone="danger"
            hint="রেট-লিমিট / অনুমতি-বিহীন — সব সময়"
          />
          <StatCard
            label="মডারেটেড"
            value={moderatedCount}
            icon={Trash2}
            tone="warning"
            hint="অ্যাডমিন রিসেট — অডিটে আছে"
          />
        </div>

        <Card>
          <CardContent className="p-4">
            <h2 className="text-sm font-semibold text-ink">
              রিঅ্যাকশন ডিস্ট্রিবিউশন{' '}
              <span className="text-[11px] font-normal text-ink-subtle">
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                <TrendingUp className="size-4 text-[#8ab4f8]" aria-hidden="true" />
                Reaction Trends — গত ১৪ দিন
                <span className="text-[11px] font-normal text-ink-subtle">
                  ({trendTotal} reactions)
                </span>
              </h2>
              <button
                type="button"
                onClick={exportAggregate}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-control border border-line px-3 text-[11px] font-semibold text-ink-muted transition-colors hover:border-brand/50 hover:text-ink"
              >
                <Download className="size-3.5" aria-hidden="true" /> Export Aggregate CSV
              </button>
            </div>
            <div
              className="mt-3 flex h-24 items-end justify-between gap-1"
              role="img"
              aria-label="14-day reaction trend"
            >
              {trend.map((day, index) => (
                <div key={index} className="flex h-full min-w-0 flex-1 flex-col items-center">
                  <span className="text-[10px] font-semibold text-ink-muted">
                    {day.count > 0 ? day.count : ''}
                  </span>
                  <div className="flex w-full flex-1 items-end overflow-hidden rounded-t">
                    <div
                      className="w-full rounded-t bg-brand/70"
                      style={{
                        height: `${(day.count / maxTrend) * 100}%`,
                        minHeight: day.count > 0 ? 4 : 1.5,
                      }}
                      title={`${day.count} reactions`}
                    />
                  </div>
                  <span className="text-[9px] text-ink-subtle">{day.label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

                (aggregate — §23)
              </span>
            </h2>
            <ul className="mt-3 space-y-2">
              {REACTION_KINDS.map((kind) => {
                const count =
                  stats.distribution.find((entry) => entry.kind === kind)?.count ?? 0
                const meta = REACTION_META[kind]
                return (
                  <li key={kind} className="flex items-center gap-2.5">
                    <span aria-hidden="true" className="w-6 text-center text-base">
                      {meta.emoji}
                    </span>
                    <span className="w-16 text-xs text-ink-muted">{meta.label}</span>
                    <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-hover">
                      <span
                        className="block h-full rounded-full bg-brand/70 transition-all duration-300"
                        style={{ width: `${(count / maxDistribution) * 100}%` }}
                      />
                    </span>
                    <span className="w-10 text-right text-xs tabular-nums text-ink-subtle">
                      {formatCount(count)}
                    </span>
                  </li>
                )
              })}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink">
                সবচেয়ে বেশি রিঅ্যাকশন পাওয়া পোস্ট
              </h2>
              <span className="text-[11px] text-ink-subtle">শীর্ষ ১০ · deleted বাদ</span>
            </div>
            {stats.topPosts.length === 0 ? (
              <EmptyState
                icon={Heart}
                title="এখনো কোনো রিঅ্যাকশন নেই"
                body="কেউ কোনো পোস্টে রিঅ্যাকশন দিলে এখানে দেখা যাবে।"
                className="mt-3"
              />
            ) : (
              <ol className="mt-3 divide-y divide-line/60">
                {stats.topPosts.map((post, index) => {
                  const kinds = REACTION_KINDS.map((kind) => ({
                    kind,
                    count: post.reactionCounts[kind] ?? 0,
                  })).filter((entry) => entry.count > 0)
                  return (
                    <li
                      key={post.id}
                      className="flex items-center gap-3 py-2.5"
                      data-testid="top-reaction-post"
                    >
                      <span className="w-5 shrink-0 text-center text-xs font-bold tabular-nums text-ink-subtle">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink" title={post.title}>
                          {post.title}
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-subtle">
                          <span>{(identityById(post.authorId).name) || post.authorName}</span>
                          <VisibilityBadge visibility={post.visibility} />
                          <span aria-hidden="true">
                            {kinds
                              .map(({ kind, count }) => `${REACTION_META[kind].emoji}${count}`)
                              .join('  ')}
                          </span>
                        </p>
                      </div>
                      <span className="shrink-0 text-xs font-semibold tabular-nums text-ink-muted">
                        {formatCount(post.likeCount)} রিঅ্যাকশন
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setTarget({ id: post.id, title: post.title })
                          setNote('')
                        }}
                        aria-label={`"${post.title}"-এর রিঅ্যাকশন মুছো`}
                        title="সব রিঅ্যাকশন মুছো (মডারেশন)"
                        data-testid="moderate-reactions-button"
                        className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-[#ff9aa9] transition-colors hover:bg-danger-soft"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </button>
                    </li>
                  )
                })}
              </ol>
            )}
          </CardContent>
        </Card>

        {zeroReactionPosts.length > 0 ? (
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-ink">
                  সবচেয়ে কম রিঅ্যাকশন — ০{' '}
                  <span className="text-[11px] font-normal text-ink-subtle">
                    ডেড কন্টেন্ট সংকেত (§37)
                  </span>
                </h2>
                <span className="text-[11px] text-ink-subtle">
                  {zeroReactionPosts.length}টি পোস্ট · deleted বাদ · ৫টি দেখানো
                </span>
              </div>
              <ul className="mt-3 divide-y divide-line/60">
                {zeroReactionPosts.slice(0, 5).map((post) => (
                  <li
                    key={post.id}
                    data-testid="zero-reaction-post"
                    className="flex items-center gap-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink" title={post.title}>
                        {post.title}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-subtle">
                        <span>{post.authorName}</span>
                        <VisibilityBadge visibility={post.visibility} />
                      </p>
                    </div>
                    <Badge tone="outline">0</Badge>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Activity className="size-4 text-[#8ab4f8]" aria-hidden="true" />
                সাম্প্রতিক রিঅ্যাকশন অডিট
              </h2>
              <Link
                to="/admin/security/audit"
                className="text-[11px] font-medium text-[#8ab4f8] transition-colors hover:underline"
              >
                সম্পূর্ণ অডিট দেখুন →
              </Link>
            </div>
            {recentEvents.length === 0 ? (
              <p className="mt-3 text-xs text-ink-subtle">
                এখনো কোনো রিঅ্যাকশন অডিট ইভেন্ট নেই।
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-line/60">
                {recentEvents.map((event) => (
                  <li key={event.id} className="flex items-center gap-2.5 py-2 text-xs">
                    <span
                      aria-hidden="true"
                      className={cn('size-2 shrink-0 rounded-full', toneDot[event.tone])}
                    />
                    <span className="shrink-0 font-medium text-ink-muted">
                      {actionLabelFor(event.action)}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-ink-subtle" title={event.detail}>
                      {(event.actorId ? identityById(event.actorId).name : '') || event.actorName}
                    </span>
                    <span className="shrink-0 tabular-nums text-ink-subtle">
                      {formatRelativeTime(event.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2 p-4 text-xs leading-relaxed text-ink-muted">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Info className="size-4 text-[#5eead4]" aria-hidden="true" />
              Visibility ও Privacy নিয়ম (§17 / §21 / §23) — যেমন আছে
            </h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-ink">§17 Visibility First</strong> — প্রতিটি
                রিঅ্যাকশনের আগে <code>canSeePost</code> যাচাই হয় (store boundary-তে, UI-তে নয়)।
                অদৃশ্য পোস্টে রিঅ্যাকশন বাটন/কাউন্টার/সারাংশ কোথাও render হয় না।
              </li>
              <li>
                <strong className="text-ink">§21 Hidden Reactions</strong> — লুকানো বা
                মুছে-ফেলা পোস্টের রিঅ্যাকশন ও কাউন্টার unauthorized দর্শকের জন্য সম্পূর্ণ
                লুকানো; deep-link-ও শুধু একটি notice দেখায়, কার্ড নয়।
              </li>
              <li>
                <strong className="text-ink">§19 Ownership</strong> — নিজের রিঅ্যাকশন
                শুধু owner-ই change/remove করতে পারে; অ্যাডমিন মুছতে পারেন, কিন্তু
                কাউকে ছদ্মবেশী রিঅ্যাকশন দিতে পারেন না। সব মডারেশন অডিটে জমা থাকে।
              </li>
              <li>
                <strong className="text-ink">§23 Reaction Privacy</strong> — এই পেজে
                শুধু aggregate সংখ্যা; demo-তে per-user reaction row নেই বলে
                «কে দিয়েছে» জানার কোনো উপায়ই নেই।
              </li>
            </ul>
            <p className="border-t border-line/60 pt-2 text-[11px] text-ink-subtle">
              Spec-Future (এখনো build হয়নি): §20 Lock Reaction System · Bulk Moderation ·
              Analytics Dashboard · §22 Reaction Abuse Reports — বিস্তারিত:{' '}
              <code>docs/Done/11_Likes.md</code>, Part 3 footer।
            </p>
          </CardContent>
        </Card>
      </div>

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title="এই পোস্টের সব রিঅ্যাকশন মুছবে?"
        description="মডারেশন মানে মুছে ফেলা — অ্যাডমিন কাউকে ছদ্মবেশী রিঅ্যাকশন দিতে পারে না (§19)। মুছে-ফেলা সংখ্যা ও কারণ অডিট ট্রেইলে জমা থাকবে (before-snapshot সহ)।"
        footer={
          <>
            <Button variant="ghost" onClick={() => setTarget(null)}>
              ফিরে যাও
            </Button>
            <Button variant="danger" onClick={submitReset}>
              <Trash2 className="size-4" /> সব রিঅ্যাকশন মুছো
            </Button>
          </>
        }
      >
        <Field
          label={`"${target?.title ?? ''}" — কারণ (কমপক্ষে ১০ অক্ষর)`}
          htmlFor="moderation-note"
        >
          <Textarea
            id="moderation-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="যেমন: সমন্বিত স্প্যাম রিঅ্যাকশন / বট সক্রিয়তা ধরা পড়েছে…"
            className="min-h-24"
            maxLength={300}
          />
        </Field>
      </Modal>
    </AppShell>
  )
}

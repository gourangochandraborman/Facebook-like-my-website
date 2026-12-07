/*
 * 15_Student_Dashboard.md — Part 6: Activity Timeline.
 *
 * A personal, owner-scoped history of genuine recorded actions (post updates,
 * comments/replies, reactions, saves and account changes). It reuses the
 * existing security-event trail through `lib/user-activity.ts`; nothing is
 * duplicated, fabricated or seeded for display.
 *
 * Every related post is re-authorized on read. A title or link is only shown
 * while `canSeePost` still passes, so a later visibility change, removal or
 * deletion can never leak private content through an old activity row.
 */
import type { LucideIcon } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertCircle,
  Archive,
  Bookmark,
  CalendarDays,
  ChevronDown,
  Clock,
  ExternalLink,
  FilePlus2,
  FileText,
  Heart,
  History,
  MessageSquare,
  Pencil,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
  UserRound,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { EmptyState } from '@/components/ui/state'
import {
  listUserActivity,
  resolveActivityTarget,
  SECURITY_EVENTS_CHANGED_EVENT,
  type ActivityCategory,
  type ActivityTargetState,
  type ResolvedActivityTarget,
  type UserActivity,
} from '@/lib/user-activity'
import type { VisibilityContext } from '@/lib/visibility'
import { cn, formatCount, formatRelativeTime } from '@/lib/utils'

const PAGE_SIZE = 10
const RECENT_WINDOW_DAYS = 30

type Loadable =
  | { status: 'loading' }
  | { status: 'ready'; data: UserActivity[] }
  | { status: 'error' }

type CategoryFilter = 'all' | ActivityCategory
type DateFilter = 'all' | 'today' | '7' | '30' | 'custom'
type SortOrder = 'newest' | 'oldest'

const CATEGORY_META: Record<
  ActivityCategory,
  { label: string; icon: LucideIcon }
> = {
  post: { label: 'Posts', icon: FileText },
  comment: { label: 'Comments & replies', icon: MessageSquare },
  reaction: { label: 'Likes & reactions', icon: Heart },
  saved: { label: 'Saved posts', icon: Bookmark },
  account: { label: 'Account', icon: UserRound },
}

const CATEGORY_FILTERS: Array<{ id: CategoryFilter; label: string }> = [
  { id: 'all', label: 'All activity' },
  { id: 'post', label: 'Posts' },
  { id: 'comment', label: 'Comments & replies' },
  { id: 'reaction', label: 'Likes & reactions' },
  { id: 'saved', label: 'Saved posts' },
  { id: 'account', label: 'Account' },
]

const DATE_FILTERS: Array<{ id: DateFilter; label: string }> = [
  { id: 'all', label: 'All time' },
  { id: 'today', label: 'Today' },
  { id: '7', label: 'Last 7 days' },
  { id: '30', label: 'Last 30 days' },
  { id: 'custom', label: 'Custom range' },
]

const ACTION_ICON: Record<string, LucideIcon> = {
  post_created: FilePlus2,
  post_published: FilePlus2,
  post_edited: Pencil,
  post_updated: Pencil,
  post_archived: Archive,
  post_unarchived: Archive,
  archive_post: Archive,
  unarchive_post: Archive,
  delete_post: Trash2,
  post_deleted: Trash2,
  comment_created: MessageSquare,
  comment_edited: MessageSquare,
  comment_deleted: MessageSquare,
  reaction_added: Heart,
  reaction_changed: Heart,
  reaction_removed: Heart,
  post_saved: Bookmark,
  post_unsaved: Bookmark,
  profile_updated: UserRound,
}

const TARGET_FALLBACK: Record<ActivityTargetState, string> = {
  ok: '',
  none: '',
  missing: 'This content is no longer available.',
  unavailable: 'This content was deleted and is no longer available.',
  restricted:
    'This content is not available to you anymore, so its title is hidden.',
}

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-canvas'

function startOfDay(date: Date): Date {
  const next = new Date(date)
  next.setHours(0, 0, 0, 0)
  return next
}

function endOfDay(date: Date): Date {
  const next = new Date(date)
  next.setHours(23, 59, 59, 999)
  return next
}

function parseLocalDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  )
  return Number.isNaN(date.getTime()) ? null : date
}

function daysAgoStart(now: number, days: number): Date {
  const start = startOfDay(new Date(now))
  start.setDate(start.getDate() - (days - 1))
  return start
}

function fullDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Unknown date'
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function withinRecentWindow(activity: UserActivity, now: number): boolean {
  const time = new Date(activity.createdAt).getTime()
  if (Number.isNaN(time)) return false
  return time >= daysAgoStart(now, RECENT_WINDOW_DAYS).getTime() && time <= now
}

function SkeletonRow() {
  return (
    <li className="flex gap-3 border-b border-line/40 py-4 last:border-b-0">
      <span className="size-9 shrink-0 animate-pulse rounded-full bg-surface-hover" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="h-3.5 w-2/3 animate-pulse rounded bg-surface-hover" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-surface-hover" />
        <div className="h-3 w-24 animate-pulse rounded bg-surface-hover" />
      </div>
    </li>
  )
}

function CategoryBadge({ category }: { category: ActivityCategory }) {
  const { label, icon: Icon } = CATEGORY_META[category]
  return (
    <Badge tone="outline" className="gap-1">
      <Icon className="size-3" aria-hidden="true" />
      {label}
    </Badge>
  )
}

export default function ActivityTimelinePage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const [state, setState] = useState<Loadable>({ status: 'loading' })
  const [reloadToken, setReloadToken] = useState(0)
  const [now, setNow] = useState(() => Date.now())

  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<CategoryFilter>('all')
  const [dateFilter, setDateFilter] = useState<DateFilter>('all')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [sort, setSort] = useState<SortOrder>('newest')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [openId, setOpenId] = useState<string | null>(null)

  const refresh = useCallback(() => {
    if (!user) return
    try {
      setState({ status: 'ready', data: listUserActivity(user.id) })
      setNow(Date.now())
    } catch (error) {
      console.error('[ActivityTimeline] failed to load activity', error)
      setState({ status: 'error' })
    }
  }, [user])

  // One tick of delay gives the loading skeleton a real render pass without
  // inventing network latency. Retry and account changes reload the snapshot.
  useEffect(() => {
    const timer = window.setTimeout(refresh, 60)
    return () => window.clearTimeout(timer)
  }, [refresh, reloadToken])

  // Same-tab events dispatch a custom signal; other tabs use `storage`.
  useEffect(() => {
    const onRefresh = () => refresh()
    const onStorage = (event: StorageEvent) => {
      if (
        !event.key ||
        event.key === 'btl.security-events' ||
        event.key === 'btl.posts' ||
        event.key === 'btl.comments'
      ) {
        refresh()
      }
    }
    window.addEventListener(SECURITY_EVENTS_CHANGED_EVENT, onRefresh)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(SECURITY_EVENTS_CHANGED_EVENT, onRefresh)
      window.removeEventListener('storage', onStorage)
    }
  }, [refresh])

  // Keep relative timestamps and "Today"/"Last 7 days" boundaries fresh.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  // Changing a filter restarts pagination (never leave a half-filtered page);
  // each control resets it inline so there is no cascading render from an effect.
  const activities = useMemo(
    () => (state.status === 'ready' ? state.data : []),
    [state],
  )

  const visibilityCtx: VisibilityContext = useMemo(
    () => ({ user, isAdmin }),
    [user, isAdmin],
  )

  const resolved = useMemo(() => {
    const map = new Map<string, ResolvedActivityTarget>()
    for (const item of activities) {
      map.set(item.id, resolveActivityTarget(item, visibilityCtx))
    }
    return map
  }, [activities, visibilityCtx])

  const customError = useMemo(() => {
    if (dateFilter !== 'custom') return null
    if (!customFrom || !customTo) {
      return 'Choose both a start date and an end date.'
    }
    const from = parseLocalDate(customFrom)
    const to = parseLocalDate(customTo)
    if (!from || !to) return 'Enter valid dates.'
    if (from.getTime() > to.getTime()) {
      return 'The start date must be on or before the end date.'
    }
    return null
  }, [dateFilter, customFrom, customTo])

  const matchesDate = useCallback(
    (item: UserActivity): boolean => {
      const time = new Date(item.createdAt).getTime()
      if (Number.isNaN(time)) return false
      if (dateFilter === 'all') return true
      if (dateFilter === 'today') {
        return time >= startOfDay(new Date(now)).getTime() && time <= now
      }
      if (dateFilter === '7') {
        return time >= daysAgoStart(now, 7).getTime() && time <= now
      }
      if (dateFilter === '30') {
        return time >= daysAgoStart(now, 30).getTime() && time <= now
      }
      // Custom range only filters once both dates are valid.
      if (customError) return true
      const from = parseLocalDate(customFrom)
      const to = parseLocalDate(customTo)
      if (!from || !to) return true
      return time >= startOfDay(from).getTime() && time <= endOfDay(to).getTime()
    },
    [dateFilter, now, customError, customFrom, customTo],
  )

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const rows = activities.filter((item) => {
      if (category !== 'all' && item.category !== category) return false
      if (!matchesDate(item)) return false
      if (!needle) return true
      const target = resolved.get(item.id)
      const searchable = [
        item.label,
        CATEGORY_META[item.category].label,
        target?.state === 'ok' ? target.title ?? '' : '',
      ]
        .join(' ')
        .toLowerCase()
      return searchable.includes(needle)
    })
    rows.sort((a, b) => {
      const diff =
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      const ordered = diff !== 0 ? diff : a.id.localeCompare(b.id)
      return sort === 'newest' ? -ordered : ordered
    })
    return rows
  }, [activities, category, matchesDate, query, resolved, sort])

  const visible = filtered.slice(0, visibleCount)
  const activeFilters =
    query.trim() !== '' ||
    category !== 'all' ||
    dateFilter !== 'all' ||
    sort !== 'newest'

  const total = activities.length
  const recentCount = useMemo(
    () => activities.filter((item) => withinRecentWindow(item, now)).length,
    [activities, now],
  )
  const categoryCounts = useMemo(() => {
    const counts: Record<ActivityCategory, number> = {
      post: 0,
      comment: 0,
      reaction: 0,
      saved: 0,
      account: 0,
    }
    for (const item of activities) counts[item.category] += 1
    return counts
  }, [activities])

  const clearFilters = () => {
    setQuery('')
    setCategory('all')
    setDateFilter('all')
    setCustomFrom('')
    setCustomTo('')
    setSort('newest')
    setVisibleCount(PAGE_SIZE)
  }

  const retry = () => {
    setState({ status: 'loading' })
    setReloadToken((token) => token + 1)
  }

  const selected = openId
    ? activities.find((item) => item.id === openId) ?? null
    : null
  const selectedTarget = selected ? resolved.get(selected.id) : undefined

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-3xl space-y-5">
        <header className="rounded-card border border-line/70 bg-surface p-5 shadow-card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-ink-subtle">
                Student Dashboard — Activity Timeline
              </p>
              <h1 className="mt-1 flex flex-wrap items-center gap-2 text-xl font-bold tracking-tight text-ink">
                <History className="size-5 text-[#8ab4f8]" aria-hidden="true" />
                Activity Timeline
                {state.status === 'ready' ? (
                  <Badge tone="brand" data-testid="activity-total-badge">
                    {formatCount(total)}
                  </Badge>
                ) : null}
              </h1>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-ink-muted">
                A chronological record of your posts, comments, reactions and
                saved posts.
              </p>
              <p className="mt-1 max-w-xl text-[11px] leading-relaxed text-ink-subtle">
                Only your own genuine recorded activity appears here. Related
                content is re-checked against its current visibility, and
                deleted or restricted posts are never linked or titled.
              </p>
            </div>
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-soft text-[#8ab4f8]">
              <Activity className="size-5" aria-hidden="true" />
            </span>
          </div>
        </header>

        <section
          aria-label="Activity summary"
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-3"
        >
          <div className="rounded-card border border-line/70 bg-surface p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
              Total events
            </p>
            <p
              className="mt-1 text-xl font-bold text-ink"
              data-testid="activity-summary-total"
            >
              {state.status === 'ready' ? formatCount(total) : state.status === 'error' ? '—' : '…'}
            </p>
          </div>
          <div className="rounded-card border border-line/70 bg-surface p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
              Last {RECENT_WINDOW_DAYS} days
            </p>
            <p className="mt-1 text-xl font-bold text-ink">
              {state.status === 'ready' ? formatCount(recentCount) : state.status === 'error' ? '—' : '…'}
            </p>
          </div>
          <div className="col-span-2 rounded-card border border-line/70 bg-surface p-3.5 sm:col-span-1">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
              Filtered now
            </p>
            <p className="mt-1 text-xl font-bold text-ink">
              {state.status === 'ready' ? formatCount(filtered.length) : '—'}
            </p>
          </div>
        </section>

        <section
          aria-labelledby="activity-filters-title"
          className="rounded-card border border-line/70 bg-surface p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="activity-filters-title"
              className="flex items-center gap-1.5 text-sm font-bold text-ink"
            >
              <SlidersHorizontal className="size-4 text-[#8ab4f8]" aria-hidden="true" />
              Filters &amp; search
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              disabled={!activeFilters}
              data-testid="activity-clear-filters"
            >
              <X className="size-3.5" aria-hidden="true" />
              Clear filters
            </Button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-control border border-line bg-surface-raised px-2.5 py-1.5">
              <Search className="size-4 shrink-0 text-ink-subtle" aria-hidden="true" />
              <input
                type="text"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setVisibleCount(PAGE_SIZE)
                }}
                placeholder="Search activity or a visible post title"
                aria-label="Search activity"
                className="w-full bg-transparent text-xs text-ink outline-none placeholder:text-ink-subtle"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear activity search"
                  className={cn(
                    'grid size-6 shrink-0 cursor-pointer place-items-center rounded text-ink-subtle hover:text-ink',
                    focusRing,
                  )}
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1 rounded-full border border-line/60 bg-surface-raised/40 p-0.5" role="group" aria-label="Filter by activity type">
            {CATEGORY_FILTERS.map((item) => {
              const count =
                item.id === 'all' ? total : categoryCounts[item.id]
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={category === item.id}
                  data-filter={item.id}
                  onClick={() => {
                    setCategory(item.id)
                    setVisibleCount(PAGE_SIZE)
                  }}
                  className={cn(
                    'cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors',
                    category === item.id
                      ? 'bg-brand text-white'
                      : 'text-ink-muted hover:text-ink',
                    focusRing,
                  )}
                >
                  {item.label}
                  {state.status === 'ready' ? (
                    <span className="ml-1 opacity-70">{count}</span>
                  ) : null}
                </button>
              )
            })}
          </div>

          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-ink-muted">
                <CalendarDays className="size-3.5" aria-hidden="true" />
                Date range
              </span>
              <span className="relative block">
                <select
                  value={dateFilter}
                  onChange={(event) => {
                    setDateFilter(event.target.value as DateFilter)
                    setVisibleCount(PAGE_SIZE)
                  }}
                  aria-label="Filter activity by date range"
                  className={cn(
                    'h-10 w-full appearance-none rounded-control border border-line bg-surface-raised px-3 pr-9 text-xs text-ink focus:border-brand focus:outline-none',
                    focusRing,
                  )}
                >
                  {DATE_FILTERS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
                  aria-hidden="true"
                />
              </span>
            </label>

            <label className="block">
              <span className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-ink-muted">
                <Clock className="size-3.5" aria-hidden="true" />
                Sort order
              </span>
              <span className="relative block">
                <select
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value as SortOrder)
                    setVisibleCount(PAGE_SIZE)
                  }}
                  aria-label="Sort activity"
                  className={cn(
                    'h-10 w-full appearance-none rounded-control border border-line bg-surface-raised px-3 pr-9 text-xs text-ink focus:border-brand focus:outline-none',
                    focusRing,
                  )}
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
                  aria-hidden="true"
                />
              </span>
            </label>
          </div>

          {dateFilter === 'custom' ? (
            <div className="mt-3">
              <div className="grid gap-2.5 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold text-ink-muted">
                    From
                  </span>
                  <Input
                    type="date"
                    value={customFrom}
                    max={customTo || undefined}
                    onChange={(event) => {
                      setCustomFrom(event.target.value)
                      setVisibleCount(PAGE_SIZE)
                    }}
                    aria-label="Activity start date"
                    aria-invalid={Boolean(customError)}
                    className="h-10 text-xs"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold text-ink-muted">
                    To
                  </span>
                  <Input
                    type="date"
                    value={customTo}
                    min={customFrom || undefined}
                    onChange={(event) => {
                      setCustomTo(event.target.value)
                      setVisibleCount(PAGE_SIZE)
                    }}
                    aria-label="Activity end date"
                    aria-invalid={Boolean(customError)}
                    className="h-10 text-xs"
                  />
                </label>
              </div>
              {customError ? (
                <p role="alert" className="mt-2 text-xs font-medium text-danger">
                  {customError}
                </p>
              ) : null}
            </div>
          ) : null}
        </section>

        <section
          aria-labelledby="activity-list-title"
          className="rounded-card border border-line/70 bg-surface"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/60 px-4 pt-4 pb-2">
            <h2
              id="activity-list-title"
              className="flex items-center gap-1.5 text-sm font-bold text-ink"
            >
              <History className="size-4 text-[#8ab4f8]" aria-hidden="true" />
              Your activity
            </h2>
            <p className="text-[11px] text-ink-subtle" aria-live="polite">
              {state.status === 'ready'
                ? `Showing ${visible.length} of ${filtered.length} matching events`
                : state.status === 'error'
                  ? 'Activity could not be loaded'
                  : 'Loading activity…'}
            </p>
          </div>

          {state.status === 'loading' ? (
            <ul className="px-4" aria-label="Loading activity">
              <SkeletonRow />
              <SkeletonRow />
              <SkeletonRow />
            </ul>
          ) : state.status === 'error' ? (
            <div className="p-4" data-testid="activity-error">
              <EmptyState
                icon={AlertCircle}
                title="We couldn't load your activity. Please try again."
                body="Your recorded events are still stored safely. Retry to read them again."
                action={
                  <Button variant="outline" size="sm" onClick={retry}>
                    <RefreshCw className="size-4" aria-hidden="true" />
                    Retry
                  </Button>
                }
              />
            </div>
          ) : total === 0 ? (
            <div className="p-4" data-testid="activity-empty">
              <EmptyState
                icon={History}
                title="No activity yet."
                body="Post, comment, reaction and saved-post activity will appear here as you use the platform."
                action={
                  <Link
                    to="/feed"
                    className={cn(
                      'inline-flex items-center gap-1.5 text-xs font-semibold text-[#8ab4f8] hover:underline',
                      focusRing,
                    )}
                  >
                    Browse the feed
                  </Link>
                }
              />
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-4" data-testid="activity-no-results">
              <EmptyState
                icon={Search}
                title="No activity matches your search or filters."
                body="Try a different keyword, a wider date range, or clear the filters."
                action={
                  <Button variant="outline" size="sm" onClick={clearFilters}>
                    <X className="size-4" aria-hidden="true" />
                    Clear filters
                  </Button>
                }
              />
            </div>
          ) : (
            <>
              <ol
                className="divide-y divide-line/50 px-4"
                data-testid="activity-list"
              >
                {visible.map((item) => {
                  const Icon = ACTION_ICON[item.action] ?? Activity
                  const target = resolved.get(item.id)
                  const showTitle = target?.state === 'ok' && target.title
                  const fallback =
                    target && target.state !== 'ok' && target.state !== 'none'
                      ? TARGET_FALLBACK[target.state]
                      : null
                  return (
                    <li
                      key={item.id}
                      data-activity-id={item.id}
                      data-activity-category={item.category}
                      className="flex gap-3 py-4"
                    >
                      <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-surface-hover text-[#8ab4f8]">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                          <p className="text-sm font-semibold text-ink">
                            {item.label}
                          </p>
                          <time
                            dateTime={item.createdAt}
                            title={fullDate(item.createdAt)}
                            className="shrink-0 text-[11px] text-ink-subtle"
                          >
                            {formatRelativeTime(item.createdAt)}
                          </time>
                        </div>

                        {showTitle ? (
                          <p className="mt-1 min-w-0 text-xs text-ink-muted">
                            <Link
                              to={target.href ?? '/feed'}
                              className={cn(
                                'break-words font-medium text-[#8ab4f8] hover:underline',
                                focusRing,
                              )}
                            >
                              {target.title}
                            </Link>
                          </p>
                        ) : fallback ? (
                          <p className="mt-1 text-xs italic text-ink-subtle">
                            {fallback}
                          </p>
                        ) : item.category === 'account' ? (
                          <p className="mt-1 text-xs text-ink-subtle">
                            Account activity — visible only to you.
                          </p>
                        ) : null}

                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <CategoryBadge category={item.category} />
                          <button
                            type="button"
                            onClick={() => setOpenId(item.id)}
                            aria-label={`View details for: ${item.label}`}
                            className={cn(
                              'cursor-pointer text-[11px] font-semibold text-ink-muted hover:text-ink hover:underline',
                              focusRing,
                            )}
                          >
                            View details
                          </button>
                          {target?.state === 'ok' && target.href ? (
                            <Link
                              to={target.href}
                              className={cn(
                                'inline-flex items-center gap-1 text-[11px] font-semibold text-[#8ab4f8] hover:underline',
                                focusRing,
                              )}
                            >
                              Open post
                              <ExternalLink className="size-3" aria-hidden="true" />
                            </Link>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ol>

              {filtered.length > visible.length ? (
                <div className="border-t border-line/60 p-4 text-center">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                    data-testid="activity-load-more"
                  >
                    Load more activity
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </section>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setOpenId(null)}
        title="Activity details"
        description="This event belongs to your own history and is visible only to you."
        footer={
          <Button variant="secondary" size="sm" onClick={() => setOpenId(null)}>
            Close
          </Button>
        }
      >
        {selected ? (
          <div className="space-y-4 text-sm" data-testid="activity-details">
            <div>
              <p className="font-semibold text-ink">{selected.label}</p>
              <p className="mt-1 text-xs text-ink-muted">
                {fullDate(selected.createdAt)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <CategoryBadge category={selected.category} />
              {selected.isReply ? <Badge tone="info">Reply</Badge> : null}
            </div>
            <div className="rounded-control border border-line/70 bg-surface-raised/50 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wide text-ink-subtle">
                Related content
              </p>
              {selectedTarget?.state === 'ok' && selectedTarget.href ? (
                <div className="mt-1.5">
                  <p className="break-words text-xs font-medium text-ink">
                    {selectedTarget.title}
                  </p>
                  <Link
                    to={selectedTarget.href}
                    className={cn(
                      'mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#8ab4f8] hover:underline',
                      focusRing,
                    )}
                  >
                    Open post
                    <ExternalLink className="size-3" aria-hidden="true" />
                  </Link>
                </div>
              ) : selectedTarget && selectedTarget.state !== 'none' ? (
                <p className="mt-1.5 text-xs italic text-ink-subtle">
                  {TARGET_FALLBACK[selectedTarget.state]}
                </p>
              ) : (
                <p className="mt-1.5 text-xs text-ink-subtle">
                  This event has no linked post.
                </p>
              )}
            </div>
            <p className="text-[11px] leading-relaxed text-ink-subtle">
              Titles and links are resolved from the current post state every
              time this page loads. They are hidden automatically if the post
              is deleted, removed, or no longer visible to you.
            </p>
          </div>
        ) : null}
      </Modal>
    </AppShell>
  )
}

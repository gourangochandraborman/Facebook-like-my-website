/*
 * 12_Notifications.md + 15_Student_Dashboard.md Part 5 — Notification Center.
 *
 * Owner-enforced: every action here requires the item to live in the
 * `notifications` store AND be addressed to this user (or a broadcast).
 * Critical notifications can never be soft-deleted — not by a user, not
 * by a preference toggle.
 *
 * Part 5 additions: pagination, loading/error/no-result states, category and
 * sort controls, link authorization, same-tab count synchronization and
 * truthful action reconciliation.
 *
 * Cross-tab: re-reads on storage changes + visibility changes.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Bell,
  BellOff,
  CheckCheck,
  CheckCircle2,
  AlertTriangle,
  Info,
  ShieldAlert,
  Lock,
  Search,
  Settings,
  Trash2,
  RotateCcw,
  RefreshCw,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/state'
import { Modal } from '@/components/ui/modal'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { cn, formatRelativeTime } from '@/lib/utils'
import { canSeePost, type VisibilityContext } from '@/lib/visibility'
import {
  accountStore,
  NOTIFICATIONS_CHANGED_EVENT,
  notificationStore,
  notificationPreferencesStore,
  postStore,
  deleteNotification,
  markAllNotificationsRead,
  restoreNotification,
  setNotificationRead,
  visibleNotifications,
  type NotificationPrefs,
} from '@/lib/demo-store'
import {
  NOTIFICATION_KIND_LABEL,
  NOTIFICATION_PRIORITY_LABEL,
  type Notification,
  type NotificationKind,
  type NotificationPriority,
  type Post,
} from '@/types'

type Filter = 'all' | 'unread' | 'read' | 'social' | 'system' | 'deleted'
type PriorityFilter = 'all' | NotificationPriority
type DateFilter = 'all' | 'today' | 'week' | 'older'
type KindFilter = 'all' | NotificationKind
type SortMode = 'newest' | 'oldest' | 'unread'
type LoadStatus = 'loading' | 'ready' | 'error'
type Flash = { tone: 'success' | 'error' | 'info'; text: string } | null

const PAGE_SIZE = 10

const filterLabel: Record<Filter, string> = {
  all: 'সব',
  unread: 'অপঠিত',
  read: 'পঠিত',
  social: 'Social',
  system: 'System',
  deleted: 'মুছে ফেলা',
}

const DATE_FILTER_LABEL: Record<DateFilter, string> = {
  all: 'সব সময়',
  today: 'আজ',
  week: 'এই সপ্তাহে',
  older: 'পুরোনো',
}

const SORT_LABEL: Record<SortMode, string> = {
  newest: 'নতুন আগে',
  oldest: 'পুরোনো আগে',
  unread: 'অপঠিত আগে',
}

// Distinct from the item badge labels so a filter option can never be mistaken
// for a rendered notification title/body by state assertions or screen scans.
const KIND_FILTER_LABEL: Record<NotificationKind, string> = {
  announcement: 'ঘোষণা',
  comment: 'নতুন কমেন্ট',
  reply: 'কমেন্ট উত্তর',
  reaction: 'রিঅ্যাকশন',
  moderation: 'মডারেশন',
  system: 'সিস্টেম',
}

const POST_BACKED_TYPES: ReadonlyArray<NotificationKind> = [
  'announcement',
  'comment',
  'reply',
  'reaction',
]

const filterOfKind = (item: Notification): Filter => {
  if (item.type === 'system') return 'system'
  if (
    item.type === 'announcement' ||
    item.type === 'reaction' ||
    item.type === 'comment' ||
    item.type === 'reply' ||
    item.type === 'moderation'
  )
    return 'social'
  return 'system'
}

const isPostBackedNotification = (item: Notification): boolean =>
  Boolean(
    item.targetId &&
      (item.targetId.startsWith('post-') ||
        (item.type ? POST_BACKED_TYPES.includes(item.type) : false)),
  )

const toneIcon = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: ShieldAlert,
}
const toneClass = {
  info: 'bg-[#123a3a] text-[#5eead4]',
  success: 'bg-success-soft text-[#7ee2a0]',
  warning: 'bg-warning-soft text-[#ffd166]',
  danger: 'bg-danger-soft text-[#ff9aa9]',
}
const priorityTone: Record<NotificationPriority, 'danger' | 'warning' | 'brand' | 'neutral'> = {
  critical: 'danger',
  high: 'warning',
  normal: 'brand',
  low: 'neutral',
}

function groupLabel(createdAt: string, now: number): string {
  const t = new Date(createdAt).getTime()
  const diffSec = (now - t) / 1000
  if (diffSec < 86_400) return 'আজ'
  if (diffSec < 172_800) return 'গতকাল'
  if (diffSec < 7 * 86_400) return 'এই সপ্তাহে'
  return 'পুরোনো'
}

function LoadRows() {
  return (
    <div aria-label="নোটিফিকেশন লোড হচ্ছে" role="status" className="divide-y divide-line/60">
      {[0, 1, 2].map((index) => (
        <div key={index} className="flex items-start gap-3 p-3">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-3.5 w-2/3" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-2.5 w-20" />
          </div>
        </div>
      ))}
    </div>
  )
}

export default function NotificationsPage() {
  const { user } = useAuth()
  const userId = user?.id
  const [items, setItems] = useState<Notification[]>([])
  const [deleted, setDeleted] = useState<Notification[]>([])
  const [posts, setPosts] = useState<Post[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [reloadToken, setReloadToken] = useState(0)
  const [now, setNow] = useState(() => Date.now())

  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all')
  const [dateFilter, setDateFilter] = useState<DateFilter>('all')
  const [kindFilter, setKindFilter] = useState<KindFilter>('all')
  const [sortMode, setSortMode] = useState<SortMode>('newest')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [flashId, setFlashId] = useState<string | null>(null)
  const [searchParams, setSearchParams] = useSearchParams()
  // §35 Deep-link — /notifications?n=<id> (from global search). Show the
  // target regardless of the active filter, then scroll + flash it.
  const focusId = searchParams.get('n')

  // Account Settings links here with ?prefs=1 so there is still exactly one
  // preference editor (no duplicate controls on two screens).
  const [prefsOpen, setPrefsOpen] = useState(
    () => searchParams.get('prefs') === '1',
  )
  const [prefs, setPrefs] = useState<NotificationPrefs | null>(() =>
    userId ? notificationPreferencesStore.list(userId) : null,
  )
  const [prefMessage, setPrefMessage] = useState<string | null>(null)
  const [flash, setFlash] = useState<Flash>(null)
  const [pendingId, setPendingId] = useState<string | null>(null)

  useEffect(() => {
    if (!flash) return
    const timer = window.setTimeout(() => setFlash(null), 4500)
    return () => window.clearTimeout(timer)
  }, [flash])

  const refresh = useCallback(() => {
    if (!userId) {
      setItems([])
      setDeleted([])
      setPosts([])
      setStatus('ready')
      return
    }
    try {
      const all = notificationStore.list()
      setItems(visibleNotifications(all, userId))
      setDeleted(
        all.filter(
          (item) =>
            Boolean(item.deletedAt) &&
            (!item.userId || item.userId === userId || item.userId === 'all'),
        ),
      )
      setPosts(postStore.list())
      setNow(Date.now())
      setStatus('ready')
    } catch {
      setStatus('error')
    }
  }, [userId])

  // Deferred one tick so the loading skeleton gets a real render pass without
  // inventing network latency. Retry and account changes reload the snapshot.
  useEffect(() => {
    const timer = window.setTimeout(refresh, 60)
    return () => window.clearTimeout(timer)
  }, [userId, reloadToken, refresh])

  // Same-tab mutations emit a custom event; other tabs still use `storage`.
  useEffect(() => {
    const onRefresh = () => refresh()
    const onStorage = (event: StorageEvent) => {
      if (
        !event.key ||
        event.key === 'btl.notifications' ||
        event.key === 'btl.posts'
      ) {
        refresh()
      }
    }
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, onRefresh)
    window.addEventListener('storage', onStorage)
    document.addEventListener('visibilitychange', onRefresh)
    return () => {
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, onRefresh)
      window.removeEventListener('storage', onStorage)
      document.removeEventListener('visibilitychange', onRefresh)
    }
  }, [refresh])

  const postsById = useMemo(
    () => new Map(posts.map((post) => [post.id, post])),
    [posts],
  )

  const actorNames = useMemo(() => {
    const names = new Map<string, string>()
    for (const account of accountStore.list()) names.set(account.id, account.name)
    return names
  }, [])

  /**
   * Resolve a notification's related resource WITHOUT trusting the stored
   * preview. If a post is missing or no longer visible to this viewer, the
   * stored body (which may contain the title) is never rendered and no link is
   * offered. This is the frontend mirror of the backend authorization rule.
   */
  const resolveItem = useCallback(
    (item: Notification): { body: string; to: string | null; blocked: boolean } => {
      if (!isPostBackedNotification(item)) {
        return { body: item.body, to: null, blocked: false }
      }
      const target = item.targetId ? postsById.get(item.targetId) : undefined
      if (!target) {
        return {
          body: 'এই নোটিফিকেশনের পোস্টটি আর উপলব্ধ নেই।',
          to: null,
          blocked: true,
        }
      }
      const ctx: VisibilityContext = {
        user,
        isAdmin: user?.role === 'admin',
        viaDirectLink: true,
      }
      if (!canSeePost(target, ctx)) {
        return {
          body: 'এই নোটিফিকেশনের কনটেন্ট আপনার জন্য আর উপলব্ধ নয়।',
          to: null,
          blocked: true,
        }
      }
      return { body: item.body, to: `/feed?post=${target.id}`, blocked: false }
    },
    [postsById, user],
  )

  const targetTitleOf = useCallback(
    (item: Notification): string => {
      if (!isPostBackedNotification(item) || !item.targetId) return ''
      const target = postsById.get(item.targetId)
      if (!target) return ''
      const ctx: VisibilityContext = {
        user,
        isAdmin: user?.role === 'admin',
        viaDirectLink: true,
      }
      return canSeePost(target, ctx) ? target.title : ''
    },
    [postsById, user],
  )

  // Only bypass filters when the deep-linked row really exists in this user's
  // live inbox. An unknown/deleted/foreign id must not pin the page in focus
  // mode; the effect below still removes the stale ?n= parameter.
  const focusActive = Boolean(focusId && items.some((item) => item.id === focusId))

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    // While a deep-linked notification is focused, show the full live inbox so
    // the target cannot be hidden by a previously active filter/sort. The
    // ?n= param is dropped after the flash, restoring normal filtering.
    const base = focusActive ? items : filter === 'deleted' ? deleted : items
    const DAY_MS = 86_400_000
    return base
      .filter((item) => {
        if (focusActive) return true
        if (filter === 'unread') {
          if (item.read) return false
        } else if (filter === 'read') {
          if (!item.read) return false
        } else if (filter !== 'all' && filter !== 'deleted') {
          if (filterOfKind(item) !== filter) return false
        }
        if (kindFilter !== 'all' && (item.type ?? 'system') !== kindFilter)
          return false
        if (priorityFilter !== 'all' && (item.priority ?? 'normal') !== priorityFilter)
          return false
        if (dateFilter !== 'all') {
          const age = now - new Date(item.createdAt).getTime()
          if (dateFilter === 'today' && age >= DAY_MS) return false
          if (dateFilter === 'week' && (age < DAY_MS || age >= 7 * DAY_MS)) return false
          if (dateFilter === 'older' && age < 7 * DAY_MS) return false
        }
        return true
      })
      .filter((item) => {
        if (focusActive || !needle) return true
        const resolved = resolveItem(item)
        const actor = item.actorId ? actorNames.get(item.actorId) ?? '' : ''
        return [
          item.title,
          resolved.body,
          actor,
          targetTitleOf(item),
          item.type ? NOTIFICATION_KIND_LABEL[item.type] : '',
        ]
          .join(' ')
          .toLowerCase()
          .includes(needle)
      })
      .sort((a, b) => {
        if (sortMode === 'unread' && a.read !== b.read) return a.read ? 1 : -1
        const at = new Date(a.createdAt).getTime()
        const bt = new Date(b.createdAt).getTime()
        return sortMode === 'oldest' ? at - bt : bt - at
      })
  }, [
    items,
    deleted,
    filter,
    query,
    priorityFilter,
    dateFilter,
    kindFilter,
    sortMode,
    focusActive,
    now,
    resolveItem,
    actorNames,
    targetTitleOf,
  ])

  // §35 Deep-link — scroll to + flash the target, then drop the ?n= param.
  useEffect(() => {
    if (!focusId) return
    const clearTimer = window.setTimeout(() => {
      setFlashId(null)
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          next.delete('n')
          return next
        },
        { replace: true },
      )
    }, 2600)
    const target = filtered.find((item) => item.id === focusId)
    if (!target) return () => window.clearTimeout(clearTimer)
    const raf = window.requestAnimationFrame(() => setFlashId(focusId))
    const scrollTimer = window.setTimeout(() => {
      const reduceMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches
      document
        .querySelector(`[data-notif-id="${CSS.escape(focusId)}"]`)
        ?.scrollIntoView({
          behavior: reduceMotion ? 'auto' : 'smooth',
          block: 'center',
        })
    }, 350)
    return () => {
      window.cancelAnimationFrame(raf)
      window.clearTimeout(scrollTimer)
      window.clearTimeout(clearTimer)
    }
  }, [focusId, filtered, setSearchParams])

  const shown = filtered.slice(
    0,
    focusActive ? filtered.length : visibleCount,
  )
  const remaining = Math.max(0, filtered.length - shown.length)

  const grouped = useMemo(() => {
    const groups: Record<string, Notification[]> = {
      'আজ': [],
      'গতকাল': [],
      'এই সপ্তাহে': [],
      'পুরোনো': [],
    }
    for (const item of shown) {
      const label = groupLabel(item.createdAt, now)
      groups[label].push(item)
    }
    return Object.entries(groups).filter(([, list]) => list.length > 0)
  }, [shown, now])

  const unread = items.filter((item) => !item.read).length
  const hasActiveFilters =
    filter !== 'all' ||
    query.trim().length > 0 ||
    priorityFilter !== 'all' ||
    dateFilter !== 'all' ||
    kindFilter !== 'all'
  const clearFilters = () => {
    setFilter('all')
    setQuery('')
    setPriorityFilter('all')
    setDateFilter('all')
    setKindFilter('all')
    setSortMode('newest')
    setVisibleCount(PAGE_SIZE)
  }

  const handleMarkAllRead = () => {
    if (!user?.id) return
    const res = markAllNotificationsRead(user.id)
    if (!res.ok) {
      setFlash({ tone: 'error', text: res.error ?? 'পাঠানো সম্ভব হয়নি।' })
      return
    }
    refresh()
    setFlash({
      tone: 'success',
      text:
        res.updated > 0
          ? `${res.updated}টি নোটিফিকেশন পঠিত হিসেবে চিহ্নিত হয়েছে।`
          : 'সব নোটিফিকেশন আগেই পঠিত ছিল।',
    })
  }

  const toggleRead = (item: Notification) => {
    if (!user?.id || pendingId) return
    setPendingId(item.id)
    const res = setNotificationRead(item.id, user.id, !item.read)
    if (!res.ok) {
      setFlash({ tone: 'error', text: res.error ?? 'আপডেট করা সম্ভব হয়নি।' })
    } else if (res.changed) {
      refresh()
      setFlash({
        tone: 'success',
        text: item.read ? 'নোটিফিকেশনটি অপঠিত করা হয়েছে।' : 'নোটিফিকেশনটি পঠিত করা হয়েছে।',
      })
    }
    setPendingId(null)
  }

  const handleDelete = (id: string) => {
    const res = deleteNotification(id, user?.id ?? '')
    if (!res.ok) {
      setFlash({ tone: 'error', text: res.error ?? 'মুছতে সমস্যা হয়েছে।' })
      return
    }
    refresh()
    setFlash({ tone: 'success', text: 'নোটিফিকেশনটি মুছে ফেলা হয়েছে।' })
  }

  const handleRestore = (id: string) => {
    const res = restoreNotification(id, user?.id ?? '')
    if (!res.ok) {
      setFlash({ tone: 'error', text: res.error ?? 'ফিরিয়ে আনতে সমস্যা হয়েছে।' })
      return
    }
    refresh()
    setFlash({ tone: 'success', text: 'নোটিফিকেশনটি ফিরিয়ে আনা হয়েছে।' })
  }

  const togglePref = (key: keyof NotificationPrefs) => {
    if (!user?.id || !prefs) return
    if (key === 'system') {
      setPrefMessage('সিস্টেম (critical) নোটিফিকেশন বন্ধ করা যায় না।')
      return
    }
    const next = { ...prefs, [key]: !prefs[key] }
    notificationPreferencesStore.save(user.id, next)
    const verified = notificationPreferencesStore.list(user.id)
    setPrefs(verified)
    if (verified[key] === next[key]) {
      setPrefMessage('সেটিংস সেভ হয়েছে।')
    } else {
      setPrefMessage('সেটিংস সেভ করা যায়নি; আগের অবস্থা ফিরিয়ে আনা হয়েছে।')
    }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
              <Bell className="size-5 text-[#8ab4f8]" /> নোটিফিকেশন
            </h1>
            <p className="mt-1 text-sm text-ink-muted" aria-live="polite">
              {status === 'loading'
                ? 'নোটিফিকেশন লোড হচ্ছে…'
                : status === 'error'
                  ? 'নোটিফিকেশন সংখ্যা পাওয়া যায়নি।'
                  : `${items.length}টি নোটিফিকেশন · ${unread}টি অপঠিত`}
            </p>
          </div>
          <div className="flex shrink items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleMarkAllRead}
              disabled={status !== 'ready' || unread === 0}
            >
              <CheckCheck className="size-4" />{' '}
              <span className="hidden min-[360px]:inline">সব পড়ুন</span>
            </Button>
            <button
              type="button"
              onClick={() => {
                setPrefMessage(null)
                setPrefsOpen(true)
              }}
              aria-label="নোটিফিকেশন সেটিংস"
              className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
            >
              <Settings className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {flash ? (
          <div
            role="status"
            aria-live="polite"
            className={cn(
              'rounded-control border px-4 py-2 text-xs',
              flash.tone === 'error'
                ? 'border-danger/40 bg-danger-soft/10 text-[#ff9aa9]'
                : flash.tone === 'success'
                  ? 'border-success/40 bg-success-soft/10 text-[#7ee2a0]'
                  : 'border-warning/40 bg-warning-soft/10 text-[#ffd166]',
            )}
          >
            {flash.text}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-control border border-line bg-surface px-2 py-1.5">
            <Search className="size-4 shrink-0 text-ink-subtle" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setVisibleCount(PAGE_SIZE)
              }}
              placeholder="খোঁজো…"
              aria-label="নোটিফিকেশন খুঁজুন"
              className="w-full bg-transparent text-xs text-ink outline-none placeholder:text-ink-subtle"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setVisibleCount(PAGE_SIZE)
                }}
                aria-label="মুছুন"
                className="grid size-6 shrink-0 cursor-pointer place-items-center rounded text-ink-subtle hover:text-ink"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-1 rounded-full border border-line/60 bg-surface p-0.5" role="tablist" aria-label="ফিল্টার">
            {(['all', 'unread', 'read', 'social', 'system', 'deleted'] as const).map((f) => (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={filter === f}
                onClick={() => {
                  setFilter(f)
                  setVisibleCount(PAGE_SIZE)
                }}
                className={cn(
                  'cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors',
                  filter === f
                    ? 'bg-brand text-white'
                    : 'text-ink-muted hover:text-ink',
                )}
              >
                {filterLabel[f]}
              </button>
            ))}
          </div>
          <Select
            value={kindFilter}
            onChange={(event) => {
              setKindFilter(event.target.value as KindFilter)
              setVisibleCount(PAGE_SIZE)
            }}
            aria-label="নোটিফিকেশন ধরন"
            className="h-8 w-auto min-w-[118px] text-[11px]"
          >
            <option value="all">সব ধরন</option>
            {(Object.entries(KIND_FILTER_LABEL) as [NotificationKind, string][]).map(
              ([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ),
            )}
          </Select>
          <Select
            value={priorityFilter}
            onChange={(event) => {
              setPriorityFilter(event.target.value as PriorityFilter)
              setVisibleCount(PAGE_SIZE)
            }}
            aria-label="প্রায়োরিটি ফিল্টার"
            className="h-8 w-auto min-w-[112px] text-[11px]"
          >
            <option value="all">সব প্রায়োরিটি</option>
            <option value="critical">{NOTIFICATION_PRIORITY_LABEL.critical}</option>
            <option value="high">{NOTIFICATION_PRIORITY_LABEL.high}</option>
            <option value="normal">{NOTIFICATION_PRIORITY_LABEL.normal}</option>
            <option value="low">{NOTIFICATION_PRIORITY_LABEL.low}</option>
          </Select>
          <Select
            value={dateFilter}
            onChange={(event) => {
              setDateFilter(event.target.value as DateFilter)
              setVisibleCount(PAGE_SIZE)
            }}
            aria-label="তারিখ ফিল্টার"
            className="h-8 w-auto min-w-[104px] text-[11px]"
          >
            {(Object.keys(DATE_FILTER_LABEL) as DateFilter[]).map((id) => (
              <option key={id} value={id}>
                {DATE_FILTER_LABEL[id]}
              </option>
            ))}
          </Select>
          <Select
            value={sortMode}
            onChange={(event) => {
              setSortMode(event.target.value as SortMode)
              setVisibleCount(PAGE_SIZE)
            }}
            aria-label="সাজানোর নিয়ম"
            className="h-8 w-auto min-w-[112px] text-[11px]"
          >
            {(Object.keys(SORT_LABEL) as SortMode[]).map((id) => (
              <option key={id} value={id}>
                {SORT_LABEL[id]}
              </option>
            ))}
          </Select>
          {hasActiveFilters ? (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X className="size-3.5" /> ফিল্টার মুছুন
            </Button>
          ) : null}
        </div>

        <div className="overflow-hidden rounded-card border border-line/70 bg-surface shadow-card">
          {status === 'loading' ? (
            <LoadRows />
          ) : status === 'error' ? (
            <div role="alert" className="p-8 text-center">
              <span className="mx-auto grid size-12 place-items-center rounded-full bg-danger-soft text-[#ff9aa9]">
                <ShieldAlert className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-semibold text-ink">
                আমরা আপনার নোটিফিকেশন লোড করতে পারিনি।
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                আবার চেষ্টা করুন; কোনো তথ্য অনুমান করে দেখানো হবে না।
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-4"
                onClick={() => {
                  setStatus('loading')
                  setReloadToken((token) => token + 1)
                }}
              >
                <RefreshCw className="size-4" /> আবার চেষ্টা করুন
              </Button>
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={filter === 'deleted' ? Trash2 : hasActiveFilters ? Search : BellOff}
              title={
                filter === 'deleted'
                  ? 'কোনো মুছে ফেলা নোটিফিকেশন নেই'
                  : hasActiveFilters
                    ? 'কোনো নোটিফিকেশন মেলেনি'
                    : 'সব পড়া হয়ে গেছে!'
              }
              body={
                filter === 'deleted'
                  ? 'মুছে ফেলা নোটিফিকেশন এখানে দেখা যাবে।'
                  : hasActiveFilters
                    ? 'অন্য শব্দ চেষ্টা করুন বা ফিল্টার মুছে দিন।'
                    : 'আপনার অ্যাকাউন্টের জন্য নতুন কার্যকলাপ এলে এখানে দেখা যাবে।'
              }
              action={
                hasActiveFilters && filter !== 'deleted' ? (
                  <Button variant="secondary" size="sm" onClick={clearFilters}>
                    ফিল্টার মুছুন
                  </Button>
                ) : undefined
              }
              className="border-0"
            />
          ) : (
            <>
              {grouped.map(([label, entries]) => (
                <section key={label} aria-label={label} className="border-b border-line/60 last:border-b-0">
                  <h2 className="sticky top-0 z-10 border-b border-line/60 bg-surface-raised px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">
                    {label} · {entries.length}
                  </h2>
                  <ul className="divide-y divide-line/60">
                    {entries.map((item) => {
                      const Icon = toneIcon[item.tone]
                      const isCritical = item.priority === 'critical'
                      const isDeleted = Boolean(item.deletedAt)
                      const resolved = resolveItem(item)
                      return (
                        <li
                          key={item.id}
                          data-notif-id={item.id}
                          className={cn(
                            'flex items-start gap-3 p-3 transition-shadow duration-300',
                            !item.read && !isDeleted && 'bg-brand-soft/20',
                            flashId === item.id && 'bg-brand-soft/40 ring-2 ring-inset ring-brand',
                          )}
                        >
                          <span className={cn('grid size-9 shrink-0 place-items-center rounded-full', toneClass[item.tone])}>
                            <Icon className="size-5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className={cn('text-sm font-semibold', !item.read ? 'text-ink' : 'text-ink-muted')}>
                                {item.title}
                              </span>
                              {item.type ? (
                                <Badge tone="outline" className="text-[10px]">
                                  {NOTIFICATION_KIND_LABEL[item.type as NotificationKind] ?? item.type}
                                </Badge>
                              ) : null}
                              {item.priority && item.priority !== 'normal' ? (
                                <Badge tone={priorityTone[item.priority]} className="text-[10px]">
                                  {NOTIFICATION_PRIORITY_LABEL[item.priority]}
                                </Badge>
                              ) : null}
                              {resolved.blocked ? (
                                <Badge tone="outline" className="text-[10px]">
                                  <Lock className="size-3" aria-hidden="true" /> সীমাবদ্ধ
                                </Badge>
                              ) : null}
                              {!item.read && !isDeleted ? (
                                <>
                                  <span className="text-[10px] font-semibold text-[#8ab4f8]">অপঠিত</span>
                                  <span className="size-2 shrink-0 rounded-full bg-brand" aria-hidden="true" />
                                </>
                              ) : null}
                              {isCritical ? (
                                <span aria-label="critical" title="Critical — অপরিবর্তনীয়">
                                  <Lock className="size-3.5 text-[#ff9aa9]" aria-hidden="true" />
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                              {resolved.body}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-ink-subtle">
                              <time dateTime={item.createdAt}>{formatRelativeTime(item.createdAt)}</time>
                              {resolved.to ? (
                                <Link to={resolved.to} className="transition-colors hover:text-[#8ab4f8]">
                                  পোস্ট দেখুন →
                                </Link>
                              ) : item.targetId && isPostBackedNotification(item) ? (
                                <span>কনটেন্ট অনুপলব্ধ</span>
                              ) : null}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-0.5">
                            {isDeleted ? (
                              <button
                                type="button"
                                onClick={() => handleRestore(item.id)}
                                aria-label="ফিরিয়ে আনো"
                                title="ফিরিয়ে আনো"
                                data-testid="restore-notification"
                                className="grid size-8 cursor-pointer place-items-center rounded-lg text-ink-subtle transition-colors hover:bg-surface-hover hover:text-ink"
                              >
                                <RotateCcw className="size-4" aria-hidden="true" />
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => toggleRead(item)}
                                  aria-label={item.read ? 'অপঠিত করো' : 'পঠিত করো'}
                                  aria-pressed={!item.read}
                                  title={item.read ? 'অপঠিত করো' : 'পঠিত করো'}
                                  disabled={pendingId === item.id}
                                  className="grid size-8 cursor-pointer place-items-center rounded-lg text-ink-subtle transition-colors hover:bg-surface-hover hover:text-ink disabled:opacity-50"
                                >
                                  {item.read ? <BellOff className="size-4" aria-hidden="true" /> : <Bell className="size-4" aria-hidden="true" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(item.id)}
                                  aria-label="মুছো"
                                  title="মুছো"
                                  aria-disabled={isCritical}
                                  disabled={isCritical}
                                  className={cn(
                                    'grid size-8 cursor-pointer place-items-center rounded-lg transition-colors',
                                    isCritical
                                      ? 'cursor-not-allowed text-ink-subtle/40'
                                      : 'text-ink-subtle hover:bg-danger-soft hover:text-[#ff9aa9]',
                                  )}
                                >
                                  <Trash2 className="size-4" aria-hidden="true" />
                                </button>
                              </>
                            )}
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              ))}
              {remaining > 0 ? (
                <div className="border-t border-line/60 p-3 text-center">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                  >
                    আরও দেখুন ({remaining}টি বাকি)
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </div>

        <Modal
          open={prefsOpen}
          onClose={() => {
            setPrefsOpen(false)
            if (searchParams.get('prefs') === '1') {
              const next = new URLSearchParams(searchParams)
              next.delete('prefs')
              setSearchParams(next, { replace: true })
            }
          }}
          title="নোটিফিকেশন সেটিংস"
          description="শুধু সমর্থিত in-app নোটিফিকেশন এখানে নিয়ন্ত্রণ করা যায়। ইমেইল বা ব্রাউজার পুশ এখনো সমর্থিত নয়। সিস্টেম (critical) নোটিফিকেশন বন্ধ করা যায় না।"
        >
          {prefMessage ? (
            <p role="status" className="mb-2 rounded-control border border-line bg-surface-hover/40 px-3 py-2 text-[11px] text-ink-muted">
              {prefMessage}
            </p>
          ) : null}
          {prefs ? (
            <ul className="divide-y divide-line/60">
              {(Object.entries(NOTIFICATION_KIND_LABEL) as [NotificationKind, string][]).map(
                ([key, label]) => {
                  const isSystem = key === 'system'
                  const enabled = prefs[key]
                  return (
                    <li
                      key={key}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div>
                        <p id={`pref-label-${key}`} className="text-sm font-semibold text-ink">
                          {label}
                        </p>
                        {isSystem ? (
                          <p className="text-[11px] text-ink-subtle">essential — critical</p>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        aria-disabled={isSystem}
                        aria-labelledby={`pref-label-${key}`}
                        disabled={isSystem}
                        onClick={() => togglePref(key)}
                        className={cn(
                          'relative h-6 w-11 shrink-0 rounded-full transition-colors',
                          isSystem
                            ? 'cursor-not-allowed bg-surface-hover/60'
                            : enabled
                              ? 'cursor-pointer bg-brand'
                              : 'cursor-pointer bg-surface-hover',
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            'absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform',
                            enabled ? 'translate-x-5' : 'translate-x-0',
                            isSystem && 'opacity-60',
                          )}
                        />
                      </button>
                    </li>
                  )
                },
              )}
            </ul>
          ) : null}
        </Modal>
      </div>
    </AppShell>
  )
}

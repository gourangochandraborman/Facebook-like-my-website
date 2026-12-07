/*
 * 15_Student_Dashboard.md — Part 1 (foundation) + Part 2 (overview)
 *
 * Part 1 — role-aware foundation:
 *   • Paid Student — standard features + explicitly granted student entry points
 *   • General User — standard features only
 *   • Admin        — shortcut to the Admin CMS (never dashboard-managed controls)
 *
 * Part 2 — Overview, Stats Cards, Quick Actions & Recent Activity:
 *   • every count comes from the real demo store, scoped to the signed-in user
 *   • visibility is re-checked for saved posts / notification targets
 *   • loading, empty, error and partial-failure states per section
 *   • nothing unimplemented is rendered as a working control
 */
import type { HTMLAttributes, ReactNode } from 'react'
import { useEffect, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  Activity,
  AlertCircle,
  Archive,
  ArrowRight,
  Bell,
  Bookmark,
  CalendarDays,
  Clock,
  FilePlus2,
  FileText,
  GraduationCap,
  Heart,
  History,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
  UserRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { buttonClasses } from '@/components/ui/button'
import { ComingSoonPill } from '@/components/ui/coming-soon'
import { Skeleton } from '@/components/ui/skeleton'
import {
  NOTIFICATIONS_CHANGED_EVENT,
  notificationStore,
  postStore,
  savedPostStore,
  securityEventStore,
  visibleNotifications,
} from '@/lib/demo-store'
import { canSeePost, type VisibilityContext } from '@/lib/visibility'
import { postStatus, postUpdatedAt } from '@/lib/post-status'
import { cn, formatCount, formatRelativeTime } from '@/lib/utils'
import { useAuth } from '@/context/AuthContext'
import {
  ROLE_LABEL,
  VISIBILITY_LABEL,
  type Notification,
  type Post,
  type SecurityEvent,
} from '@/types'

const SUPPORT_EMAIL = 'support@besttimelearn.com'

/** Part 2 §12.4 — one consistent window for the Recent Activity stat + list. */
const ACTIVITY_WINDOW_DAYS = 30
const RECENT_LIMIT = 5

/** role → header badge tone + caption line (Part 1 §4 — role structure). */
const ROLE_PRESENTATION: Record<
  'admin' | 'paid_student' | 'user',
  { tone: 'brand' | 'warning' | 'neutral'; suffix?: string; blurb: string }
> = {
  admin: {
    tone: 'brand',
    blurb: 'Admin — প্রশাসনিক অপারেশন Admin CMS-এ হয়; ড্যাশবোর্ড শুধু কুইক শর্টকাট।',
  },
  paid_student: {
    tone: 'warning',
    suffix: ' 🎓',
    blurb: 'Paid Student — আপনার রোলের জন্য অনুমোদিত সুবিধাসহ ড্যাশবোর্ড।',
  },
  user: {
    tone: 'neutral',
    blurb: 'General User — স্ট্যান্ডার্ড ড্যাশবোর্ড অ্যাক্সেস।',
  },
}

/** Only these audit actions are user-facing activity (§12.2). Security events
 *  such as rate-limit / blocked attempts never reach the member dashboard. */
const USER_ACTIVITY_ACTIONS = new Set([
  'post_created',
  'post_published',
  'post_edited',
  'post_updated',
  'post_archived',
  'post_unarchived',
  'archive_post',
  'unarchive_post',
  'delete_post',
  'post_deleted',
  'draft_saved',
  'draft_deleted',
  'comment_created',
  'comment_edited',
  'comment_deleted',
  'comment_reported',
  'reaction_added',
  'reaction_changed',
  'reaction_removed',
  'post_saved',
  'post_unsaved',
  'profile_updated',
  'media_uploaded',
  'media_replaced',
])

const ACTIVITY_LABEL: Record<string, string> = {
  post_created: 'পোস্ট তৈরি হয়েছে',
  post_published: 'পোস্ট প্রকাশিত',
  post_edited: 'পোস্ট এডিট হয়েছে',
  post_updated: 'পোস্ট এডিট হয়েছে',
  post_archived: 'পোস্ট আর্কাইভ হয়েছে',
  post_unarchived: 'পোস্ট আর্কাইভ থেকে ফিরেছে',
  archive_post: 'পোস্ট আর্কাইভ হয়েছে',
  unarchive_post: 'পোস্ট আর্কাইভ থেকে ফিরেছে',
  delete_post: 'পোস্ট মুছে ফেলা হয়েছে',
  post_deleted: 'পোস্ট মুছে ফেলা হয়েছে',
  draft_saved: 'ড্রাফট সেভ হয়েছে',
  draft_deleted: 'ড্রাফট মুছে ফেলা হয়েছে',
  comment_created: 'কমেন্ট যোগ হয়েছে',
  comment_edited: 'কমেন্ট এডিট হয়েছে',
  comment_deleted: 'কমেন্ট মুছে ফেলা হয়েছে',
  comment_reported: 'কমেন্ট রিপোর্ট করা হয়েছে',
  reaction_added: 'রিঅ্যাকশন দেওয়া হয়েছে',
  reaction_changed: 'রিঅ্যাকশন পরিবর্তন করা হয়েছে',
  reaction_removed: 'রিঅ্যাকশন সরানো হয়েছে',
  post_saved: 'পোস্ট সেভ হয়েছে',
  post_unsaved: 'সেভ করা পোস্ট সরানো হয়েছে',
  profile_updated: 'প্রোফাইল আপডেট হয়েছে',
  media_uploaded: 'মিডিয়া আপলোড হয়েছে',
  media_replaced: 'মিডিয়া প্রতিস্থাপন হয়েছে',
}

const ACTIVITY_ICON: Record<string, LucideIcon> = {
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
  draft_saved: FileText,
  draft_deleted: FileText,
  comment_created: MessageSquare,
  comment_edited: MessageSquare,
  comment_deleted: MessageSquare,
  comment_reported: AlertCircle,
  reaction_added: Heart,
  reaction_changed: Heart,
  reaction_removed: Heart,
  post_saved: Bookmark,
  post_unsaved: Bookmark,
  profile_updated: UserRound,
  media_uploaded: Upload,
  media_replaced: Upload,
}

type Loadable<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error' }

interface PostsSnapshot {
  /** Owned, non-deleted posts the current user may still see. */
  mine: Post[]
  /** Saved posts whose original content is still accessible (§13.3 / Part 4 §47). */
  saved: Post[]
  /** Every post, used only for authorized target-link resolution. */
  byId: Map<string, Post>
}

function withinActivityWindow(iso: string): boolean {
  const time = new Date(iso).getTime()
  if (!Number.isFinite(time)) return false
  return Date.now() - time <= ACTIVITY_WINDOW_DAYS * 86_400_000
}

function byNewest<T extends { createdAt: string }>(a: T, b: T): number {
  return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
}

function TileShell({
  className,
  children,
  ...rest
}: {
  className?: string
  children: ReactNode
} & HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'flex h-full flex-col rounded-card border border-line/70 bg-surface p-3.5 text-left transition-colors',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  )
}

function SectionHeading({
  id,
  icon: Icon,
  title,
  caption,
  action,
}: {
  id?: string
  icon: LucideIcon
  title: string
  caption?: string
  action?: ReactNode
}) {
  return (
    <div className="mb-2 flex flex-wrap items-end justify-between gap-2 px-0.5">
      <div className="min-w-0">
        <h2 id={id} className="flex items-center gap-2 text-sm font-bold text-ink">
          <Icon className="size-4 text-[#8ab4f8]" aria-hidden="true" />
          {title}
        </h2>
        {caption ? <p className="mt-0.5 text-[10px] text-ink-subtle">{caption}</p> : null}
      </div>
      {action}
    </div>
  )
}

function LoadingRows({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2 p-3" role="status" aria-label="লোড হচ্ছে">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-3">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  )
}

function SectionError({
  label,
  onRetry,
}: {
  label: string
  onRetry: () => void
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs text-ink-muted"
    >
      <p className="flex items-center gap-2">
        <AlertCircle className="size-4 shrink-0 text-[#ff9aa9]" aria-hidden="true" />
        {label} লোড করা যায়নি। আবার চেষ্টা করুন।
      </p>
      <button
        type="button"
        onClick={onRetry}
        className={buttonClasses({ variant: 'outline', size: 'sm' })}
      >
        <RefreshCw className="size-3.5" aria-hidden="true" /> Retry
      </button>
    </div>
  )
}

function EmptyRow({ icon: Icon, title, body }: { icon: LucideIcon; title: string; body: string }) {
  return (
    <div className="px-4 py-6 text-center">
      <span className="mx-auto grid size-10 place-items-center rounded-full bg-surface-hover text-ink-subtle">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <p className="mt-2 text-xs font-semibold text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-[11px] leading-relaxed text-ink-muted">{body}</p>
    </div>
  )
}

export default function DashboardPage() {
  const { user, logout } = useAuth()

  // Part 2 §15 — independent section states so one failed source never blanks
  // the whole overview (partial failure is a first-class outcome).
  const [postsState, setPostsState] = useState<Loadable<PostsSnapshot>>({ status: 'loading' })
  const [notificationsState, setNotificationsState] = useState<Loadable<Notification[]>>({
    status: 'loading',
  })
  const [activityState, setActivityState] = useState<Loadable<SecurityEvent[]>>({
    status: 'loading',
  })
  const [reloadToken, setReloadToken] = useState(0)
  const [today, setToday] = useState<string | null>(null)

  // Retry is a user event, so resetting to the loading state here keeps the
  // effect free of synchronous setState calls (and re-shows the skeletons).
  const reload = () => {
    setPostsState({ status: 'loading' })
    setNotificationsState({ status: 'loading' })
    setActivityState({ status: 'loading' })
    setReloadToken((token) => token + 1)
  }

  useEffect(() => {
    if (!user) return
    let cancelled = false

    // The demo store is synchronous; deferring one tick gives the loading
    // skeleton a real render pass without inventing artificial latency. The
    // date is formatted here too so no impure call happens during render.
    const timer = window.setTimeout(() => {
      if (cancelled) return
      setToday(new Intl.DateTimeFormat('bn-BD', { dateStyle: 'full' }).format(new Date()))
      const ctx: VisibilityContext = { user, isAdmin: user.role === 'admin' }

      try {
        const all = postStore.list()
        const mine = all
          .filter(
            (post) =>
              post.authorId === user.id &&
              !post.deletedAt &&
              canSeePost(post, ctx),
          )
          .sort((a, b) => postUpdatedAt(b) - postUpdatedAt(a))
        const savedIds = new Set(savedPostStore.list())
        const saved = all.filter(
          (post) =>
            savedIds.has(post.id) &&
            canSeePost(post, { ...ctx, viaDirectLink: true }),
        )
        const byId = new Map(all.map((post) => [post.id, post]))
        setPostsState({ status: 'ready', data: { mine, saved, byId } })
      } catch (error) {
        console.error('[Dashboard] failed to load posts', error)
        setPostsState({ status: 'error' })
      }

      try {
        const items = visibleNotifications(notificationStore.list(), user.id).sort(byNewest)
        setNotificationsState({ status: 'ready', data: items })
      } catch (error) {
        console.error('[Dashboard] failed to load notifications', error)
        setNotificationsState({ status: 'error' })
      }

      try {
        const events = securityEventStore
          .list()
          .filter(
            (event) =>
              event.actorId === user.id &&
              USER_ACTIVITY_ACTIONS.has(event.action) &&
              withinActivityWindow(event.createdAt),
          )
          .sort(byNewest)
        setActivityState({ status: 'ready', data: events })
      } catch (error) {
        console.error('[Dashboard] failed to load activity', error)
        setActivityState({ status: 'error' })
      }
    }, 0)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [user, reloadToken])

  // Part 5 §62.4 — keep the Overview unread count + recent preview in step with
  // the Notification Center (same tab) and other tabs without a full reload.
  useEffect(() => {
    if (!user) return
    const refreshNotifications = () => {
      try {
        const next = visibleNotifications(notificationStore.list(), user.id).sort(byNewest)
        setNotificationsState({ status: 'ready', data: next })
      } catch (error) {
        console.error('[Dashboard] failed to refresh notifications', error)
        setNotificationsState({ status: 'error' })
      }
    }
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key === 'btl.notifications') refreshNotifications()
    }
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, refreshNotifications)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, refreshNotifications)
      window.removeEventListener('storage', onStorage)
    }
  }, [user])

  // RequireAuth guarantees a non-null user for this route. All hooks above run
  // unconditionally; bail out only after them (Rules of Hooks).
  if (!user) return null

  const role = user.role
  const presentation = ROLE_PRESENTATION[role]
  const firstName = user.name.trim().split(/\s+/)[0] ?? user.name
  const isPaid = role === 'paid_student'
  const isAdmin = role === 'admin'
  const visibilityCtx: VisibilityContext = { user, isAdmin }

  const postsReady = postsState.status === 'ready' ? postsState.data : null
  const notificationsReady =
    notificationsState.status === 'ready' ? notificationsState.data : null
  const activityReady = activityState.status === 'ready' ? activityState.data : null

  const myPostsCount = postsReady ? postsReady.mine.length : null
  const savedCount = postsReady ? postsReady.saved.length : null
  const unreadCount = notificationsReady
    ? notificationsReady.filter((item) => !item.read).length
    : null
  const activityCount = activityReady ? activityReady.length : null

  const recentPosts = postsReady ? postsReady.mine.slice(0, RECENT_LIMIT) : []
  const recentActivity = activityReady ? activityReady.slice(0, RECENT_LIMIT) : []
  const recentNotifications = notificationsReady
    ? notificationsReady.slice(0, RECENT_LIMIT)
    : []

  const stats: Array<{
    key: string
    label: string
    caption: string
    icon: LucideIcon
    to: string
    value: number | null
    state: Loadable<unknown>['status']
  }> = [
    {
      key: 'my-posts',
      label: 'My Posts',
      caption: 'আপনার মোট পোস্ট',
      icon: FileText,
      to: '/my-posts',
      value: myPostsCount,
      state: postsState.status,
    },
    {
      key: 'saved-posts',
      label: 'Saved Posts',
      caption: 'দৃশ্যমান সেভ করা পোস্ট',
      icon: Bookmark,
      to: '/saved',
      value: savedCount,
      state: postsState.status,
    },
    {
      key: 'unread',
      label: 'Unread Notifications',
      caption: 'অপঠিত নোটিফিকেশন',
      icon: Bell,
      to: '/notifications',
      value: unreadCount,
      state: notificationsState.status,
    },
    {
      key: 'activity',
      label: 'Recent Activity',
      caption: `গত ${ACTIVITY_WINDOW_DAYS} দিনের কার্যকলাপ`,
      icon: Activity,
      to: '/profile',
      value: activityCount,
      state: activityState.status,
    },
  ]

  const quickActions: Array<{
    key: string
    label: string
    caption: string
    icon: LucideIcon
    to?: string
    badge?: number
  }> = [
    {
      key: 'create',
      label: 'Create Post',
      caption: 'নতুন পোস্ট লিখুন',
      icon: Plus,
      to: '/create',
    },
    {
      key: 'my-posts',
      label: 'View My Posts',
      caption: 'নিজের পোস্ট ম্যানেজ করুন',
      icon: FileText,
      to: '/my-posts',
      badge: myPostsCount ?? 0,
    },
    {
      key: 'saved',
      label: 'View Saved Posts',
      caption: 'সেভ করা কন্টেন্ট',
      icon: Bookmark,
      to: '/saved',
      badge: savedCount ?? 0,
    },
    {
      key: 'notifications',
      label: 'View Notifications',
      caption: 'নোটিফিকেশন কেন্দ্র',
      icon: Bell,
      to: '/notifications',
      badge: unreadCount ?? 0,
    },
    {
      key: 'activity',
      label: 'Activity Timeline',
      caption: 'পোস্ট, কমেন্ট, লাইক ও সেভের ইতিহাস',
      icon: History,
      to: '/activity',
    },
    {
      key: 'profile',
      label: 'Edit Profile',
      caption: 'প্রোফাইল দেখা ও সম্পাদনা',
      icon: UserRound,
      to: '/profile',
    },
    {
      key: 'settings',
      label: 'Account Settings',
      caption: 'Profile, Password ও Privacy',
      icon: Settings,
      to: '/settings',
    },
    ...(isPaid
      ? [
          {
            key: 'learning',
            label: 'Video Lessons',
            caption: 'ভিডিও লেসন ও কোর্স কন্টেন্ট',
            icon: GraduationCap,
            to: '/feed?f=video',
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            key: 'admin',
            label: 'Admin CMS',
            caption: 'প্রশাসনিক অপারেশন',
            icon: ShieldCheck,
            to: '/admin',
          },
        ]
      : []),
  ]

  const tiles: Array<
    | {
        kind: 'link'
        to: string
        label: string
        caption: string
        icon: LucideIcon
        badge?: number
        current?: boolean
        emphasis?: boolean
      }
    | { kind: 'external'; href: string; label: string; caption: string; icon: LucideIcon }
    | { kind: 'action'; onClick: () => void; label: string; caption: string; icon: LucideIcon }
    | { kind: 'soon'; label: string; caption: string; icon: LucideIcon; part: string }
  > = [
    {
      kind: 'link',
      to: '/dashboard',
      label: 'Overview',
      caption: 'ড্যাশবোর্ড হোম',
      icon: LayoutDashboard,
      current: true,
    },
    {
      kind: 'link',
      to: '/my-posts',
      label: 'My Posts',
      caption: 'নিজের পোস্ট ম্যানেজমেন্ট',
      icon: FileText,
      badge: myPostsCount ?? 0,
    },
    {
      kind: 'link',
      to: '/saved',
      label: 'Saved Posts',
      caption: 'সেভ করা পোস্ট',
      icon: Bookmark,
      badge: savedCount ?? 0,
    },
    {
      kind: 'link',
      to: '/notifications',
      label: 'Notifications',
      caption: 'নোটিফিকেশন কেন্দ্র',
      icon: Bell,
      badge: unreadCount ?? 0,
    },
    {
      kind: 'link',
      to: '/activity',
      label: 'Activity',
      caption: 'আপনার কার্যকলাপের টাইমলাইন',
      icon: Activity,
      badge: activityCount ?? 0,
    },
    {
      kind: 'link',
      to: '/profile',
      label: 'My Profile',
      caption: 'প্রোফাইল দেখা ও সম্পাদনা',
      icon: UserRound,
    },
    {
      kind: 'link',
      to: '/settings',
      label: 'Account Settings',
      caption: 'Profile, Password ও Privacy',
      icon: Settings,
    },
    ...(isPaid
      ? [
          {
            kind: 'link' as const,
            to: '/feed?f=video',
            label: 'Video Lessons',
            caption: 'কোর্স প্লেয়ারের ভিডিও লেসন',
            icon: GraduationCap,
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            kind: 'link' as const,
            to: '/admin',
            label: 'Admin CMS',
            caption: 'প্রশাসনিক অপারেশন',
            icon: ShieldCheck,
            emphasis: true,
          },
        ]
      : []),
    {
      kind: 'external',
      href: `mailto:${SUPPORT_EMAIL}`,
      label: 'Help / Support',
      caption: 'সাপোর্ট-এ ইমেইল',
      icon: LifeBuoy,
    },
    {
      kind: 'action',
      onClick: logout,
      label: 'Sign Out',
      caption: 'সেশন শেষ করুন',
      icon: LogOut,
    },
  ]

  const focusRing =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-canvas'

  const statsHaveError =
    postsState.status === 'error' ||
    notificationsState.status === 'error' ||
    activityState.status === 'error'

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-4xl space-y-5">
        {/* ── Welcome header — identity + current date (Part 2 §9.3) ─── */}
        <header className="flex flex-wrap items-center gap-4 rounded-card border border-line/70 bg-surface p-5 shadow-card">
          <Avatar name={user.name} src={user.avatarUrl} size="xl" className="shrink-0" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-ink-subtle">
              Student Dashboard
            </p>
            <h1 className="text-xl font-bold leading-tight tracking-tight text-ink">
              Welcome back, {firstName}
              <span aria-hidden="true"> 👋</span>
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={presentation.tone}>
                {ROLE_LABEL[role]}
                {presentation.suffix ?? ''}
              </Badge>
              <span className="truncate text-xs text-ink-subtle">{user.email}</span>
            </div>
            <p className="text-xs leading-relaxed text-ink-muted">{presentation.blurb}</p>
            <div className="flex items-center gap-1.5 text-[10px] text-ink-subtle">
              <CalendarDays className="size-3.5" aria-hidden="true" />
              {today ?? (
                <>
                  <span className="sr-only">তারিখ লোড হচ্ছে</span>
                  <Skeleton className="h-3 w-28" />
                </>
              )}
            </div>
          </div>
        </header>

        {/* ── Role access panel — Paid Student vs General User (§4) ─── */}
        {isPaid ? (
          <section
            aria-labelledby="paid-access-title"
            className="rounded-card border border-warning/30 bg-warning-soft/10 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                id="paid-access-title"
                className="flex items-center gap-2 text-sm font-bold text-ink"
              >
                <GraduationCap className="size-4 text-[#ffd166]" aria-hidden="true" />
                🎓 Paid Student — অনুমোদিত সুবিধা
              </h2>
              <Link
                to="/feed?f=video"
                data-testid="paid-video-lessons-link"
                className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-warning/40 bg-warning-soft/30 px-3 text-xs font-semibold text-[#ffd166] transition-colors hover:bg-warning-soft/50"
              >
                <GraduationCap className="size-3.5" aria-hidden="true" />
                Video Lessons দেখো
              </Link>
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-ink-muted">
              <li>
                স্ট্যান্ডার্ড ড্যাশবোর্ড ফিচার ছাড়াও নিচের স্টুডেন্ট-স্পেসিফিক সুবিধাগুলো
                <strong className="text-ink"> শুধুমাত্র অনুমোদিত হলে</strong> প্রযোজ্য।
              </li>
              <li>
                Paid status একা নিজে থেকে কোনো course, private post, paid resource বা
                administrative function unlock করে না — প্রতিটি resource-এর নিজস্ব access rule
                আছে (<code className="text-[10px]">09_Visibility.md</code>)।
              </li>
            </ul>
            <ul
              aria-label="স্টুডেন্ট-স্পেসিফিক ভবিষ্যৎ সুবিধা"
              className="mt-3 flex flex-wrap gap-1.5"
            >
              {[
                'Course / Batch তথ্য',
                'Learning resources',
                'Learning announcements',
                'Student support links',
              ].map((label) => (
                <li
                  key={label}
                  className="rounded-full border border-warning/30 bg-warning-soft/20 px-2.5 py-1 text-[10px] font-semibold text-[#ffd166]"
                >
                  {label}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[10px] text-ink-subtle">
              Video Lessons ফিল্টার ও Course Player এখন উপলব্ধ। উপরের বাকি সুবিধাগুলো এখনো
              তৈরি হয়নি — ভবিষ্যৎ কাজের জন্য চিহ্নিত।
            </p>
          </section>
        ) : isAdmin ? (
          <section
            aria-labelledby="admin-access-title"
            className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-brand/40 bg-brand-soft/20 p-4"
          >
            <div className="min-w-0">
              <h2
                id="admin-access-title"
                className="flex items-center gap-2 text-sm font-bold text-ink"
              >
                <ShieldCheck className="size-4 text-[#8ab4f8]" aria-hidden="true" />
                Admin — Admin CMS ব্যবহার করুন
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Admin effective control হয় Admin CMS-এ। ড্যাশবোর্ড শুধু একটি অনুমোদিত শর্টকাট —
                CMS-এর বিকল্প নয় এবং ordinary user-কে administrative control দেয় না।
              </p>
            </div>
            <Link
              to="/admin"
              className={cn(
                'inline-flex h-9 shrink-0 items-center gap-2 rounded-control border border-brand/50 bg-brand/20 px-4 text-xs font-semibold text-[#8ab4f8] transition-colors hover:border-brand hover:bg-brand/30',
                focusRing,
              )}
            >
              <ShieldCheck className="size-4" aria-hidden="true" /> Admin CMS খুলুন
            </Link>
          </section>
        ) : (
          <section
            aria-labelledby="user-access-title"
            className="rounded-card border border-line/70 bg-surface p-4"
          >
            <h2
              id="user-access-title"
              className="flex items-center gap-2 text-sm font-bold text-ink"
            >
              <UserRound className="size-4 text-ink-muted" aria-hidden="true" />
              General User — স্ট্যান্ডার্ড অ্যাক্সেস
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-ink-muted">
              <li>
                Overview, My Posts, Saved Posts, Notifications, Activity, Profile ও Account
                Settings — আপনার রোলের জন্য প্রযোজ্য স্ট্যান্ডার্ড ফিচার।
              </li>
              <li>
                Paid Student-only সেকশনগুলো এখানে দেখা যাবে না। সুবিধা চাইলে admin-এর সাথে যোগাযোগ
                করুন — কোনো ফিচার আপনি নিজে unlock করতে পারবেন না।
              </li>
            </ul>
          </section>
        )}

        {/* ── Stats Cards (Part 2 §10) ──────────────────────────────── */}
        <section aria-labelledby="stats-title">
          <SectionHeading
            id="stats-title"
            icon={Activity}
            title="এক নজরে"
            caption="আপনার নিজের ডেটা · visibility ও ownership অনুযায়ী"
          />
          <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon
              return (
                <li key={stat.key}>
                  <Link
                    to={stat.to}
                    className={cn(
                      'block h-full rounded-card focus-visible:outline-none',
                    )}
                  >
                    <TileShell className="gap-1 hover:border-brand/50 hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-brand">
                      <span className="flex items-center justify-between gap-2">
                        <Icon className="size-5 text-[#8ab4f8]" aria-hidden="true" />
                        {stat.state === 'error' ? (
                          <span className="text-[9px] font-bold uppercase text-[#ff9aa9]">
                            লোড হয়নি
                          </span>
                        ) : null}
                      </span>
                      {stat.state === 'loading' ? (
                        <>
                          <Skeleton className="mt-2 h-7 w-12" />
                          <Skeleton className="mt-1 h-3 w-4/5" />
                          <Skeleton className="mt-0.5 h-3 w-3/5" />
                        </>
                      ) : (
                        <>
                          <span className="mt-1.5 block text-2xl font-bold tabular-nums leading-none text-ink">
                            {stat.value === null ? '—' : formatCount(stat.value)}
                          </span>
                          <span className="mt-1 block text-xs font-bold text-ink">
                            {stat.label}
                          </span>
                          <span className="mt-0.5 block text-[10px] leading-snug text-ink-subtle">
                            {stat.caption}
                          </span>
                        </>
                      )}
                    </TileShell>
                  </Link>
                </li>
              )
            })}
          </ul>
          {statsHaveError ? (
            <div className="mt-2 rounded-control border border-danger/30 bg-danger-soft/10 px-3 py-2 text-[11px] text-[#ff9aa9]">
              <span className="flex flex-wrap items-center justify-between gap-2">
                কিছু সংখ্যা লোড করা যায়নি — “—” মানে অজানা, শূন্য নয়।
                <button
                  type="button"
                  onClick={reload}
                  className={buttonClasses({ variant: 'outline', size: 'sm' })}
                >
                  <RefreshCw className="size-3.5" aria-hidden="true" /> আবার চেষ্টা
                </button>
              </span>
            </div>
          ) : null}
        </section>

        {/* ── Quick Actions (Part 2 §11) ─────────────────────────────── */}
        <section aria-labelledby="quick-actions-title">
          <SectionHeading
            id="quick-actions-title"
            icon={Plus}
            title="Quick Actions"
            caption="প্রতিটি অ্যাকশন existing module খোলে · তৈরি না হলে disabled"
          />
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {quickActions.map((action) => {
              const Icon = action.icon
              const badge = action.badge && action.badge > 0 ? action.badge : null
              const body = (
                <>
                  <span className="flex items-start justify-between gap-2">
                    <Icon className="size-5 text-[#8ab4f8]" aria-hidden="true" />
                    {badge ? (
                      <span className="rounded-full bg-danger px-1.5 text-[10px] font-bold text-white">
                        {badge > 99 ? '99+' : badge}
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-2 block text-xs font-bold text-ink">{action.label}</span>
                  <span className="mt-0.5 block text-[10px] leading-snug text-ink-subtle">
                    {action.caption}
                  </span>
                </>
              )

              if (action.to) {
                return (
                  <li key={action.key}>
                    <Link to={action.to} className="group block h-full focus-visible:outline-none">
                      <TileShell className="group-hover:border-brand/50 group-hover:bg-surface-hover group-focus-visible:ring-2 group-focus-visible:ring-brand">
                        {body}
                      </TileShell>
                    </Link>
                  </li>
                )
              }

              return (
                <li key={action.key}>
                  <TileShell aria-disabled="true" className="border-dashed opacity-75">
                    {body}
                  </TileShell>
                </li>
              )
            })}
          </ul>
        </section>

        {/* ── Recent Activity (Part 2 §12) ───────────────────────────── */}
        <section
          id="recent-activity"
          aria-labelledby="activity-title"
          className="rounded-card border border-line/70 bg-surface"
        >
          <div className="border-b border-line/60 px-4 pt-4 pb-1">
            <SectionHeading
              id="activity-title"
              icon={Clock}
              title="Recent Activity"
              caption={`শেষ ${ACTIVITY_WINDOW_DAYS} দিনের নিজের কার্যকলাপ`}
              action={
                <Link
                  to="/activity"
                  className={cn(
                    'inline-flex items-center gap-1 text-[11px] font-semibold text-[#8ab4f8] hover:underline',
                    focusRing,
                  )}
                >
                  Activity দেখুন <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            />
          </div>
          {activityState.status === 'loading' ? (
            <LoadingRows />
          ) : activityState.status === 'error' ? (
            <SectionError label="Recent Activity" onRetry={reload} />
          ) : recentActivity.length === 0 ? (
            <EmptyRow
              icon={Clock}
              title="No recent activity yet."
              body="আপনার সাম্প্রতিক কাজগুলো এখানে দেখা যাবে — এখনো কোনো রেকর্ড নেই।"
            />
          ) : (
            <ul className="divide-y divide-line/60">
              {recentActivity.map((event) => {
                const Icon = ACTIVITY_ICON[event.action] ?? Activity
                const label = ACTIVITY_LABEL[event.action] ?? event.action
                const target = event.targetId
                  ? postsReady?.byId.get(event.targetId)
                  : undefined
                const linkable = Boolean(target && canSeePost(target, visibilityCtx))
                // Never echo a title/preview for content the user can no longer
                // access (§12.5). A safe fallback replaces the detail entirely.
                const detail =
                  event.targetId && !linkable && target
                    ? 'সম্পর্কিত কন্টেন্ট এখন আর পাওয়া যাচ্ছে না।'
                    : event.detail
                const row = (
                  <>
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-hover text-ink-muted">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-ink">{label}</p>
                      {detail ? (
                        <p
                          className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-ink-subtle"
                          title={detail}
                        >
                          {detail}
                        </p>
                      ) : null}
                    </div>
                    <time
                      className="shrink-0 text-[10px] text-ink-subtle"
                      dateTime={event.createdAt}
                    >
                      {formatRelativeTime(event.createdAt)}
                    </time>
                  </>
                )
                return (
                  <li key={event.id}>
                    {linkable && target ? (
                      <Link
                        to={`/feed?post=${target.id}`}
                        className={cn(
                          'flex items-start gap-2.5 px-4 py-2.5 transition-colors hover:bg-surface-hover',
                          focusRing,
                        )}
                      >
                        {row}
                      </Link>
                    ) : (
                      <div className="flex items-start gap-2.5 px-4 py-2.5">{row}</div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* ── Recent Posts (Part 2 §13) ─────────────────────────────── */}
        <section
          aria-labelledby="recent-posts-title"
          className="rounded-card border border-line/70 bg-surface"
        >
          <div className="border-b border-line/60 px-4 pt-4 pb-1">
            <SectionHeading
              id="recent-posts-title"
              icon={FileText}
              title="Recent Posts"
              caption="সর্বশেষ তৈরি বা আপডেট হওয়া নিজের পোস্ট"
              action={
                <Link
                  to="/my-posts"
                  className={cn(
                    'inline-flex items-center gap-1 text-[11px] font-semibold text-[#8ab4f8] hover:underline',
                    focusRing,
                  )}
                >
                  সব দেখুন <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            />
          </div>
          {postsState.status === 'loading' ? (
            <LoadingRows />
          ) : postsState.status === 'error' ? (
            <SectionError label="Recent Posts" onRetry={reload} />
          ) : recentPosts.length === 0 ? (
            <div className="px-4 py-6 text-center">
              <span className="mx-auto grid size-10 place-items-center rounded-full bg-surface-hover text-ink-subtle">
                <FileText className="size-4" aria-hidden="true" />
              </span>
              <p className="mt-2 text-xs font-semibold text-ink">No posts yet.</p>
              <p className="mx-auto mt-1 max-w-sm text-[11px] leading-relaxed text-ink-muted">
                প্রথম পোস্ট লিখলে সেটি এখানে দেখা যাবে।
              </p>
              <Link
                to="/create"
                className={cn(
                  'mt-3 inline-flex items-center gap-1.5 rounded-control bg-brand px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-brand-hover',
                  focusRing,
                )}
              >
                <Plus className="size-3.5" aria-hidden="true" /> Create Post
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-line/60">
              {recentPosts.map((post) => {
                const status = postStatus(post)
                const image = post.imageUrls?.[0]
                const stamp = post.editedAt ?? post.createdAt
                return (
                  <li key={post.id} className="flex items-center gap-3 px-4 py-3">
                    {image ? (
                      <img
                        src={image}
                        alt=""
                        className="size-11 shrink-0 rounded-lg border border-line/60 object-cover"
                      />
                    ) : (
                      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-surface-hover text-ink-subtle">
                        <FileText className="size-4" aria-hidden="true" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/feed?post=${post.id}`}
                        className={cn(
                          'line-clamp-1 text-xs font-semibold text-ink hover:text-[#8ab4f8]',
                          focusRing,
                        )}
                      >
                        {post.title || 'শিরোনামহীন পোস্ট'}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge tone={status.tone}>{status.label}</Badge>
                        <Badge tone="outline">{VISIBILITY_LABEL[post.visibility]}</Badge>
                        <time
                          className="text-[10px] text-ink-subtle"
                          dateTime={stamp}
                          title={new Date(stamp).toLocaleString('bn-BD')}
                        >
                          {formatRelativeTime(stamp)}
                        </time>
                      </div>
                    </div>
                    <Link
                      to={`/create?edit=${post.id}`}
                      aria-label={`${post.title || 'পোস্ট'} এডিট করুন`}
                      className={cn(
                        'inline-flex h-8 shrink-0 items-center gap-1 rounded-control border border-line px-2 text-[10px] font-semibold text-ink-muted transition-colors hover:border-brand/50 hover:text-ink',
                        focusRing,
                      )}
                    >
                      <Pencil className="size-3" aria-hidden="true" />
                      <span className="hidden sm:inline">এডিট</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* ── Recent Notifications preview (Part 2 §14) ─────────────── */}
        <section
          aria-labelledby="notifications-title"
          className="rounded-card border border-line/70 bg-surface"
        >
          <div className="border-b border-line/60 px-4 pt-4 pb-1">
            <SectionHeading
              id="notifications-title"
              icon={Bell}
              title="Notifications"
              caption={
                unreadCount === null
                  ? 'অপঠিত নোটিফিকেশন'
                  : `${formatCount(unreadCount)}টি অপঠিত · সর্বশেষ ${RECENT_LIMIT}টি`
              }
              action={
                <Link
                  to="/notifications"
                  className={cn(
                    'inline-flex items-center gap-1 text-[11px] font-semibold text-[#8ab4f8] hover:underline',
                    focusRing,
                  )}
                >
                  সব দেখুন <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            />
          </div>
          {notificationsState.status === 'loading' ? (
            <LoadingRows />
          ) : notificationsState.status === 'error' ? (
            <SectionError label="Notifications" onRetry={reload} />
          ) : recentNotifications.length === 0 ? (
            <EmptyRow
              icon={Bell}
              title="কোনো নোটিফিকেশন নেই"
              body="নতুন কমেন্ট, রিঅ্যাকশন বা ঘোষণা এলে এখানে দেখা যাবে।"
            />
          ) : (
            <ul className="divide-y divide-line/60">
              {recentNotifications.map((item) => {
                const target = item.targetId
                  ? postsReady?.byId.get(item.targetId)
                  : undefined
                const linkable = Boolean(target && canSeePost(target, visibilityCtx))
                const body = (
                  <>
                    <span
                      className={cn(
                        'mt-1.5 size-2 shrink-0 rounded-full',
                        item.read ? 'bg-line' : 'bg-brand',
                      )}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                        {item.title}
                        {!item.read ? <span className="sr-only">অপঠিত</span> : null}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-ink-muted">
                        {item.body}
                      </p>
                      <time
                        className="mt-0.5 block text-[10px] text-ink-subtle"
                        dateTime={item.createdAt}
                      >
                        {formatRelativeTime(item.createdAt)}
                      </time>
                    </div>
                  </>
                )
                return (
                  <li key={item.id}>
                    {linkable && target ? (
                      <Link
                        to={`/feed?post=${target.id}`}
                        className={cn(
                          'flex items-start gap-2.5 px-4 py-2.5 transition-colors hover:bg-surface-hover',
                          focusRing,
                        )}
                      >
                        {body}
                      </Link>
                    ) : (
                      <div className="flex items-start gap-2.5 px-4 py-2.5">{body}</div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* ── Dashboard navigation grid (Part 1 §7) ─────────────────── */}
        <nav aria-label="ড্যাশবোর্ড নেভিগেশন">
          <div className="mb-2 flex items-end justify-between gap-2 px-0.5">
            <h2 className="text-sm font-bold text-ink">ড্যাশবোর্ড মেনু</h2>
            <p className="text-[10px] text-ink-subtle">Permission-aware · deep-link সক্ষম</p>
          </div>
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {tiles.map((tile) => {
              const Icon = tile.icon
              const body = (
                <>
                  <span className="flex items-start justify-between gap-2">
                    <Icon className="size-5 text-[#8ab4f8]" aria-hidden="true" />
                    {tile.kind === 'soon' ? <ComingSoonPill /> : null}
                    {tile.kind === 'link' && tile.badge !== undefined && tile.badge > 0 ? (
                      <span className="rounded-full bg-danger px-1.5 text-[10px] font-bold text-white">
                        {tile.badge > 99 ? '99+' : tile.badge}
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-2 block text-xs font-bold text-ink">{tile.label}</span>
                  <span className="mt-0.5 block text-[10px] leading-snug text-ink-subtle">
                    {tile.caption}
                  </span>
                  {tile.kind === 'soon' ? (
                    <span className="mt-1.5 block text-[9px] font-semibold uppercase tracking-wide text-ink-subtle/70">
                      {tile.part}
                    </span>
                  ) : null}
                </>
              )

              if (tile.kind === 'link') {
                const current = tile.current === true
                return (
                  <li key={tile.label}>
                    <Link
                      to={tile.to}
                      aria-current={current ? 'page' : undefined}
                      className={cn('group block h-full focus-visible:outline-none')}
                    >
                      <TileShell
                        className={cn(
                          'group-hover:border-brand/50 group-hover:bg-surface-hover group-focus-visible:ring-2 group-focus-visible:ring-brand',
                          current && 'border-brand/50 bg-brand-soft/20',
                          tile.emphasis && 'border-brand/40',
                        )}
                      >
                        {body}
                      </TileShell>
                    </Link>
                  </li>
                )
              }
              if (tile.kind === 'external') {
                return (
                  <li key={tile.label}>
                    <a href={tile.href} className={cn('block h-full', focusRing)}>
                      <TileShell className="hover:border-brand/50 hover:bg-surface-hover">
                        {body}
                      </TileShell>
                    </a>
                  </li>
                )
              }
              if (tile.kind === 'action') {
                return (
                  <li key={tile.label}>
                    <button
                      type="button"
                      onClick={tile.onClick}
                      className={cn('block h-full w-full cursor-pointer text-left', focusRing)}
                    >
                      <TileShell className="w-full hover:border-danger/40 hover:bg-surface-hover">
                        {body}
                      </TileShell>
                    </button>
                  </li>
                )
              }
              // soon — not a control, never focusable as if it were one
              return (
                <li key={tile.label}>
                  <TileShell aria-disabled="true" className="border-dashed opacity-75">
                    {body}
                  </TileShell>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* ── Remaining roadmap — Part 9 onwards ────────────────────── */}
        <section
          aria-labelledby="coming-soon-title"
          className="rounded-card border border-line/70 bg-surface p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="coming-soon-title" className="text-sm font-bold text-ink">
              Coming Soon — পরবর্তী Part গুলো
            </h2>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
              Specification: 15_Student_Dashboard.md
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
            Part 2–8-এর Overview, My Posts, Saved Posts, Notifications, Activity Timeline,
            Account Settings এবং global search/quick navigation এখন app-এ আছে — বাস্তব ডেটা
            থেকে। নিচের সেকশনগুলো এখনো নেই; কোনোটিই completed ফিচার হিসেবে দেখানো হয় না।
          </p>
          <ul className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
            {[
              ['Part 9', 'Database / API / RLS / Security Integration যাচাই'],
              ['Part 10', 'Responsive, Accessibility, Performance ও Acceptance Criteria'],
              ['Part 11', 'Related Documents, Future Features ও Document Status'],
            ].map(([part, text]) => (
              <li
                key={part}
                className="flex items-start gap-2 rounded-control border border-dashed border-warning/25 bg-surface-raised/40 p-2.5"
              >
                <span className="mt-0.5 inline-flex shrink-0 items-center rounded-md bg-warning-soft/30 px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#ffd166]">
                  {part}
                </span>
                <span className="leading-snug text-ink-muted">{text}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 border-t border-line/60 pt-2 text-[10px] leading-relaxed text-ink-subtle">
            মনে রাখবেন: ডকুমেন্টে লেখা থাকলেই ফিচার তৈরি হয়নি। Implementation ও Testing Part
            অনুযায়ী আলাদা করে যাচাই হবে (18_Testing.md) — কোনো false completion দাবি করা হবে না।
          </p>
        </section>
      </div>
    </AppShell>
  )
}

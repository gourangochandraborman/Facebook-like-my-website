import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  Bell,
  CheckCircle2,
  Clock,
  Database,
  FileImage,
  Fingerprint,
  Flag,
  Heart,
  History,
  IdCard,
  MessageSquare,
  Zap,
  Images,
  LockKeyhole,
  LockOpen,
  Search,
  Settings2,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  Video,
  XCircle,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useSettings } from '@/context/SettingsContext'
import { AppShell } from '@/components/layout/AppShell'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button, buttonClasses } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, Textarea } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { Switch } from '@/components/ui/switch'
import {
  postStore,
  commentStore,
  notificationStore,
  openReportCount,
  unreadNotificationCountFor,
  isCommentDeleted,
  isCommentHidden,
  reportStore,
  isReportOpen,
} from '@/lib/demo-store'
import { trendingSearches } from '@/lib/search'
import { formatBytes, localStorageUsageBytes } from '@/lib/media'
import { localSignals } from '@/lib/health-probes'
import { htmlToPlainText } from '@/lib/sanitize'
import { ComingSoonCard } from '@/components/ui/coming-soon'
import type { User } from '@/types'
import { cn, formatRelativeTime } from '@/lib/utils'
import { ROLE_LABEL, STATUS_LABEL, type RegistrationRequest } from '@/types'
import { ApplicantBadge } from '@/components/security/ApplicantBadge'

const RANGE_LABEL: Record<'today' | '7d' | '30d' | '90d', string> = { today: 'আজকে', '7d': '৭ দিন', '30d': '৩০ দিন', '90d': '৯০ দিন' }

const toneDot: Record<string, string> = {
  info: 'bg-info',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
}

export default function AdminPage() {
  const {
    user,
    accounts,
    requests,
    deletionRequests,
    securityEvents,
    pendingCount,
    isOwner,
    recordSecurityEvent,
    rejectRequest,
    suspendUser,
    reactivateUser,
  } = useAuth()
  const { registrationOpen, setRegistrationOpen } = useSettings()

  const [lockModalOpen, setLockModalOpen] = useState(false)
  const [rejectTarget, setRejectTarget] = useState<RegistrationRequest | null>(null)
  const [rejectNote, setRejectNote] = useState('')
  const [suspendTarget, setSuspendTarget] = useState<User | null>(null)
  const [flash, setFlash] = useState<string | null>(null)
  // §24 Admin Search — filter the approval queue and the member table.
  const [requestQuery, setRequestQuery] = useState('')
  const [memberQuery, setMemberQuery] = useState('')
  const [range, setRange] = useState<'all' | 'today' | '7d' | '30d' | '90d'>('all')
  const [now] = useState(() => Date.now())

  const posts = postStore.list()
  const openReports = openReportCount()

  const allPosts = posts ?? []
  const paidStudents = accounts.filter(
    (account) => account.role === 'paid_student' && account.status === 'approved',
  ).length
  const totalLikes = allPosts.reduce((sum, post) => sum + (post.likeCount ?? 0), 0)
  const totalComments = useMemo(
    () => commentStore.list().filter((comment) => !isCommentDeleted(comment)).length,
    [],
  )
  const unreadAdmin = useMemo(() => unreadNotificationCountFor(user?.id), [user?.id])
  const storageBytes = useMemo(() => localStorageUsageBytes(), [])
  const signals = useMemo(() => localSignals(), [])
  const storageQuota = 4.2 * 1024 * 1024
  const storagePercent = Math.min(100, Math.round((storageBytes / storageQuota) * 100))

  // §33 Dashboard Filters — date-scoped metrics (posts/comments/reports/new users).
  const rangeMs =
    range === 'today' ? 86_400_000 : range === '7d' ? 7 * 86_400_000 : range === '30d' ? 30 * 86_400_000 : range === '90d' ? 90 * 86_400_000 : Infinity
  const inRange = (iso: string) => rangeMs === Infinity || new Date(iso).getTime() >= now - rangeMs
  const windowedPosts = range === 'all' ? allPosts.length : allPosts.filter((post) => inRange(post.createdAt)).length
  const windowedComments =
    range === 'all'
      ? totalComments
      : commentStore.list().filter((comment) => !isCommentDeleted(comment) && inRange(comment.createdAt)).length
  const windowedReports =
    range === 'all'
      ? openReports
      : reportStore.list().filter((report) => isReportOpen(report) && inRange(report.createdAt)).length
  const newUsersInRange = accounts.filter((account) => inRange(account.createdAt)).length
  const rangeSuffix = range === 'all' ? '' : ' (' + RANGE_LABEL[range] + ')'
  const trending = trendingSearches(allPosts.filter((post) => !post.deletedAt), 3)

  const recentPosts = useMemo(
    () =>
      [...allPosts]
        .filter((post) => !post.deletedAt)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  const recentUsers = useMemo(
    () =>
      [...accounts]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5),
    [accounts],
  )
  const recentComments = useMemo(
    () =>
      [...commentStore.list()]
        .filter((comment) => !isCommentDeleted(comment) && !isCommentHidden(comment))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5),
    [],
  )
  const recentNotifications = useMemo(
    () =>
      [...notificationStore.list()]
        .filter(
          (item) =>
            !item.deletedAt &&
            (!item.userId || item.userId === user?.id || item.userId === 'all'),
        )
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5),
    [user?.id],
  )
  const pending = requests.filter((item) => item.status === 'pending')
  const pendingDeletions = deletionRequests.filter(
    (item) => item.status === 'pending',
  )


  const requestNeedle = requestQuery.trim().toLowerCase()
  const filteredPending = useMemo(
    () =>
      requestNeedle
        ? pending.filter((request) =>
            [request.name, request.email, request.phone, request.nidNumber]
              .join(' ')
              .toLowerCase()
              .includes(requestNeedle),
          )
        : pending,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [requests, requestNeedle],
  )

  const memberNeedle = memberQuery.trim().toLowerCase()
  const filteredAccounts = useMemo(
    () =>
      memberNeedle
        ? accounts.filter((account) =>
            [
              account.name,
              account.email,
              account.batchName ?? '',
              ROLE_LABEL[account.role],
              STATUS_LABEL[account.status],
            ]
              .join(' ')
              .toLowerCase()
              .includes(memberNeedle),
          )
        : accounts,
    [accounts, memberNeedle],
  )

  const notify = (message: string) => {
    setFlash(message)
    window.setTimeout(() => setFlash(null), 3500)
  }

  const handleReject = () => {
    if (!rejectTarget) return
    const note = rejectNote.trim()
    if (note.length < 10) {
      notify('Reject করতে অন্তত ১০ অক্ষরের কারণ লিখুন।')
      return
    }
    rejectRequest(rejectTarget.id, note)
    notify(`${rejectTarget.name}-এর আবেদন বাতিল করা হয়েছে।`)
    setRejectTarget(null)
    setRejectNote('')
  }

  const changeGate = (open: boolean) => {
    if (!isOwner) return
    try {
      setRegistrationOpen(open)
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Owner-only gate change failed.')
      return
    }
    recordSecurityEvent({
      action: 'set_registration_open',
      detail: open
        ? 'Registration gate opened from the Admin panel.'
        : 'Registration gate closed from the Admin panel; existing members keep access.',
      actorId: user?.id,
      actorName: user?.name ?? 'Owner',
      tone: open ? 'success' : 'warning',
    })
    setLockModalOpen(false)
    notify(open ? 'রেজিস্ট্রেশন তালা খুলে দেওয়া হয়েছে।' : 'রেজিস্ট্রেশন তালা লাগানো হয়েছে।')
  }

  const handleLockChange = (open: boolean) => {
    if (!isOwner) return
    if (!open) {
      setLockModalOpen(true)
      return
    }
    changeGate(true)
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
            <ShieldCheck className="size-5 text-[#8ab4f8]" /> Admin Panel
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            রেজিস্ট্রেশন তালা, অ্যাকাউন্ট অ্যাপ্রুভাল ও ইউজার ম্যানেজমেন্ট।
          </p>
        </div>

        <Link
          to="/admin/security"
          className="group relative flex items-center gap-3 overflow-hidden rounded-card border border-brand/30 bg-brand-soft/50 p-4 transition-colors hover:border-brand/60 hover:bg-brand-soft"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand text-white">
            <Fingerprint className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-ink">
              BTLDiT Secure Access & Trust Management
            </span>
            <span className="mt-0.5 block text-xs leading-relaxed text-ink-muted">
              Owner-controlled registration gate, verification queue, Trust-Draft
              Vault ও security audit — নতুন Security Center-এ।
            </span>
          </span>
          <ArrowRight className="size-4 shrink-0 text-[#8ab4f8] transition-transform group-hover:translate-x-0.5" />
        </Link>

        <div className="grid grid-cols-2 gap-3 min-[480px]:grid-cols-3 sm:grid-cols-5">
          {[
            { to: '/admin/analytics', label: 'Analytics', sub: 'রিয়েল স্ট্যাটস', icon: BarChart3 },
            { to: '/admin/reports', label: 'Reports', sub: 'রিপোর্ট কিউ', icon: Flag, badge: openReports },
            { to: '/admin/reactions', label: 'Reactions', sub: 'মডারেশন · স্ট্যাটস', icon: Heart },
            { to: '/admin/media', label: 'Media Library', sub: 'স্টোরেজ ট্র্যাকিং', icon: Images },
            { to: '/admin/cms', label: 'CMS & Settings', sub: 'ট্যাগ · ক্যাটাগরি', icon: Settings2 },
          ].map(({ to, label, sub, icon: Icon, badge }) => (
            <Link
              key={to}
              to={to}
              className="group relative rounded-card border border-line/70 bg-surface p-3 transition-colors hover:border-brand/50 hover:bg-surface-hover"
            >
              {badge ? (
                <span className="absolute right-2 top-2 rounded-full bg-danger px-1.5 text-[10px] font-bold text-white">
                  {badge}
                </span>
              ) : null}
              <Icon className="size-5 text-[#8ab4f8]" />
              <p className="mt-1.5 text-xs font-semibold text-ink">{label}</p>
              <p className="text-[10px] text-ink-subtle">{sub}</p>
            </Link>
          ))}
        </div>

        {flash ? (
          <div
            role="status"
            className="animate-fade-in rounded-control border border-success/40 bg-success-soft px-4 py-2.5 text-sm text-[#7ee2a0]"
          >
            {flash}
          </div>
        ) : null}

        {/* Part 1 §07 — Quick Actions */}
        <div className="rounded-card border border-line/70 bg-surface p-3">
          <p className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
            <Zap className="size-3.5 text-[#8ab4f8]" aria-hidden="true" /> কুইক অ্যাকশন
          </p>
          <div className="flex flex-wrap gap-2">
            {([
              { to: '/create', label: 'Create Post', icon: FileImage },
              { to: '/admin/users', label: 'Manage Users', icon: Users },
              { to: '/admin/reports', label: `Review Reports${openReports ? ` (${openReports})` : ''}`, icon: Flag },
              { to: '/admin/notifications', label: 'Manage Notifications', icon: Bell },
              { to: '/admin/media', label: 'Media Library', icon: Images },
              { to: '/admin/security/audit', label: 'Activity Logs', icon: History },
              { to: '/admin/general-settings', label: 'Open Settings', icon: Settings2 },
            ]).map(({ to, label, icon: Icon }) => (
              <Link
                key={to + label}
                to={to}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-control border border-line bg-surface-raised px-3 text-xs font-semibold text-ink-muted transition-colors hover:border-brand/50 hover:text-ink"
              >
                <Icon className="size-4 text-[#8ab4f8]" aria-hidden="true" />
                {label}
              </Link>
            ))}
          </div>
        </div>

        {/* §33 Dashboard Filters — date range (applies to Posts/Comments/Reports; Users stays total, new-in-range shown) */}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="সময়সীমা ফিল্টার">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">সময়সীমা</span>
          {([
            { id: 'all', label: 'সব সময়' },
            { id: 'today', label: 'আজকে' },
            { id: '7d', label: '৭ দিন' },
            { id: '30d', label: '৩০ দিন' },
            { id: '90d', label: '৯০ দিন' },
          ] as const).map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={range === id}
              onClick={() => setRange(id)}
              className={cn(
                'cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors',
                range === id
                  ? 'border-brand bg-brand text-white'
                  : 'border-line text-ink-muted hover:border-brand/50 hover:text-ink',
              )}
            >
              {label}
            </button>
          ))}
          <span className="text-[10px] text-ink-subtle">
            প্রযোজ্য: Posts · Comments · Reports {' · '}নতুন ব্যবহারকারী: {newUsersInRange}
          </span>
        </div>

        {/* §33 Search Analytics — client-side, untracked (honest) */}
        <div className="flex flex-wrap items-center gap-2 rounded-card border border-line/70 bg-surface px-4 py-2.5 text-xs text-ink-muted">
          <Search className="size-4 shrink-0 text-ink-subtle" aria-hidden="true" />
          <span className="font-semibold text-ink">Search Analytics</span>
          {trending.length > 0
            ? trending.map((item) => (
                <span
                  key={`${item.kind}-${item.label}`}
                  className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-raised px-2 py-0.5 text-[10px] text-ink-muted"
                >
                  {item.kind === 'tag' ? '#' : ''}{item.label}
                  <span className="tabular-nums text-[9px] text-ink-subtle">{item.count}</span>
                </span>
              ))
            : <span className="text-[11px] text-ink-subtle">এখনো trending নেই</span>}
          <span className="ml-auto text-[10px] text-ink-subtle">
            Client-side · noise/failed untracked · 13_Search Part 4 SQL = v1.1
          </span>
        </div>

        {/* Part 1 §08 — Statistics Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'মোট অ্যাকাউন্ট', value: accounts.length, icon: Users },
            { label: 'পেইড স্টুডেন্ট', value: paidStudents, icon: UserCheck },
            { label: `মোট পোস্ট` + rangeSuffix, value: windowedPosts, icon: FileImage },
            { label: `মোট কমেন্ট` + rangeSuffix, value: windowedComments, icon: MessageSquare },
            { label: 'মোট লাইক', value: totalLikes, icon: Heart },
            { label: 'অপঠিত নোটিফিকেশন', value: unreadAdmin, icon: Bell },
            { label: `খোলা রিপোর্ট` + rangeSuffix, value: windowedReports, icon: Flag },
            { label: `স্টোরেজ (ডেমো)`, value: formatBytes(storageBytes), icon: Database },
          ].map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="rounded-card border border-line/70 bg-surface p-4"
            >
              <Icon className="size-4 text-ink-subtle" />
              <p className="mt-2 truncate text-2xl font-bold tabular-nums text-ink">{value}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-ink-subtle">{label}</p>
            </div>
          ))}
        </div>

        {/* Part 1 §08 — Recent widgets + storage + system status */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">সাম্প্রতিক পোস্ট</CardTitle>
            </CardHeader>
            <CardContent className="pt-2">
              {recentPosts.length === 0 ? (
                <p className="py-3 text-center text-xs text-ink-subtle">কোনো পোস্ট নেই</p>
              ) : (
                <ul className="divide-y divide-line/60">
                  {recentPosts.map((post) => (
                    <li key={post.id}>
                      <Link
                        to={`/feed?post=${post.id}`}
                        className="flex items-baseline justify-between gap-3 rounded px-1 py-2 transition-colors hover:bg-surface-hover"
                      >
                        <span className="min-w-0 flex-1 truncate text-xs font-medium text-ink">
                          {post.title}
                        </span>
                        <time className="shrink-0 text-[10px] tabular-nums text-ink-subtle">
                          {formatRelativeTime(post.createdAt)}
                        </time>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">সাম্প্রতিক সদস্য</CardTitle>
            </CardHeader>
            <CardContent className="pt-2">
              <ul className="divide-y divide-line/60">
                {recentUsers.map((account) => (
                  <li key={account.id}>
                    <Link
                      to="/members"
                      className="flex items-center gap-2.5 rounded px-1 py-2 transition-colors hover:bg-surface-hover"
                    >
                      <Avatar name={account.name} src={account.avatarUrl} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold text-ink">
                          {account.name}
                        </span>
                        <span className="block text-[10px] text-ink-subtle">
                          {ROLE_LABEL[account.role]} · {formatRelativeTime(account.createdAt)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">সাম্প্রতিক কমেন্ট</CardTitle>
            </CardHeader>
            <CardContent className="pt-2">
              {recentComments.length === 0 ? (
                <p className="py-3 text-center text-xs text-ink-subtle">কোনো কমেন্ট নেই</p>
              ) : (
                <ul className="divide-y divide-line/60">
                  {recentComments.map((comment) => (
                    <li key={comment.id}>
                      <Link
                        to={`/feed?post=${comment.postId}`}
                        className="block rounded px-1 py-2 transition-colors hover:bg-surface-hover"
                      >
                        <span className="block text-[10px] font-medium text-ink-subtle">
                          {comment.authorName} · {formatRelativeTime(comment.createdAt)}
                        </span>
                        <span className="mt-0.5 line-clamp-1 text-xs text-ink-muted">
                          {htmlToPlainText(comment.body)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">শেষ নোটিফিকেশন</CardTitle>
            </CardHeader>
            <CardContent className="pt-2">
              {recentNotifications.length === 0 ? (
                <p className="py-3 text-center text-xs text-ink-subtle">নেই</p>
              ) : (
                <ul className="divide-y divide-line/60">
                  {recentNotifications.map((item) => (
                    <li key={item.id}>
                      <Link
                        to="/notifications"
                        className="flex items-center gap-2 rounded px-1 py-2 transition-colors hover:bg-surface-hover"
                      >
                        <span
                          className={cn(
                            'size-1.5 shrink-0 rounded-full',
                            item.read ? 'bg-line' : 'bg-brand',
                          )}
                          aria-hidden="true"
                        />
                        <span className="min-w-0 flex-1 truncate text-xs text-ink">
                          {item.title}
                        </span>
                        <time className="shrink-0 text-[10px] tabular-nums text-ink-subtle">
                          {formatRelativeTime(item.createdAt)}
                        </time>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">স্টোরেজ (ডেমো localStorage)</CardTitle>
            </CardHeader>
            <CardContent className="pt-3">
              <div className="flex items-center justify-between gap-3 text-[11px] text-ink-muted">
                <span>{formatBytes(storageBytes)} ব্যবহৃত</span>
                <span>~{Math.round(storageQuota / (1024 * 1024) * 10) / 10} MB কোটা</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-hover">
                <div
                  role="progressbar"
                  aria-valuenow={storagePercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="স্টোরেজ ব্যবহৃত"
                  className={cn(
                    'h-full rounded-full',
                    storagePercent > 80 ? 'bg-danger' : 'bg-success',
                  )}
                  style={{ width: `${Math.max(storagePercent, 2)}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-ink-subtle">
                <span>{storagePercent}% ব্যবহৃত</span>
                <Link to="/admin/media" className="font-semibold text-[#8ab4f8] hover:underline">
                  Media Library →
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-2 text-sm">
                System Status
                <Link to="/admin/health" className="text-[10px] font-semibold text-[#8ab4f8] hover:underline">
                  Full health →
                </Link>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-2">
              <ul className="space-y-1.5">
                {signals.map((signal) => (
                  <li
                    key={signal.label}
                    className="flex items-center gap-2 text-[11px] text-ink-muted"
                    title={signal.detail}
                  >
                    <span
                      className={cn(
                        'size-2 rounded-full',
                        signal.level === 'operational'
                          ? 'bg-success'
                          : signal.level === 'degraded'
                            ? 'bg-warning'
                            : 'bg-danger',
                      )}
                      aria-hidden="true"
                    />
                    <span className="flex-1">{signal.label}</span>
                    <span className="max-w-[46%] truncate text-[10px] text-ink-subtle" title={signal.detail}>
                      {signal.detail}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 border-t border-line/60 pt-2 text-[10px] leading-relaxed text-ink-subtle">
                Real client-side signals — measured from live stores. Backend reachability is probed on the Health page.
              </p>
            </CardContent>
          </Card>

          <ComingSoonCard
            icon={Zap}
            title="Realtime Events"
            body="Supabase Realtime (postgres_changes) — feed/comment/notification/admin events লাইভে। v1.1 rollout-এর সাথে আসে; এখন event trail = SecurityEvent + storage-event (cross-tab)।"
            className="lg:col-span-2"
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {registrationOpen ? (
                <LockOpen className="size-4 text-success" />
              ) : (
                <LockKeyhole className="size-4 text-danger" />
              )}
              রেজিস্ট্রেশন তালা (Main Lock)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-3">
            <div className="flex items-center justify-between gap-4 rounded-control bg-surface-raised p-4">
              <div>
                <p className="text-sm font-semibold text-ink">
                  নতুন অ্যাকাউন্ট খোলা {registrationOpen ? 'চালু' : 'বন্ধ'} আছে
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  {registrationOpen
                    ? 'যে কেউ আবেদন করতে পারবে — তবে অ্যাডমিন অ্যাপ্রুভাল ছাড়া লগইন করতে পারবে না।'
                    : 'কেউ রেজিস্ট্রেশন ফর্ম দেখতে পাবে না; বন্ধ থাকা মেসেজ দেখাবে।'}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <Switch
                  checked={registrationOpen}
                  disabled={!isOwner}
                  onCheckedChange={handleLockChange}
                  label="রেজিস্ট্রেশন চালু/বন্ধ"
                />
                <span className="text-[10px] font-medium text-ink-subtle">
                  {isOwner ? 'Owner control' : 'Owner-only'}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-control bg-surface-raised p-4">
              <div>
                <p className="text-sm font-semibold text-ink">
                  পরিচয় যাচাই
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  NID/Passport, গ্রহণযোগ্য ছবি এবং ৩০ সেকেন্ডের ভিডিও ছাড়া আবেদন
                  জমা হবে না। এটি mandatory platform policy।
                </p>
              </div>
              <Badge tone="warning">Always required</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              অপেক্ষমাণ আবেদন
              <Badge tone={pendingCount > 0 ? 'warning' : 'neutral'}>
                {pendingCount}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-3">
            {pending.length > 0 ? (
              <div className="flex items-center gap-1.5 rounded-control border border-line bg-surface px-2 py-1.5">
                <Search className="size-4 shrink-0 text-ink-subtle" aria-hidden="true" />
                <input
                  type="text"
                  value={requestQuery}
                  onChange={(event) => setRequestQuery(event.target.value)}
                  placeholder="নাম, ইমেইল, ফোন বা NID দিয়ে খোঁজো…"
                  aria-label="আবেদন খুঁজুন"
                  className="w-full bg-transparent text-xs text-ink outline-none placeholder:text-ink-subtle"
                />
                {requestQuery ? (
                  <button
                    type="button"
                    onClick={() => setRequestQuery('')}
                    aria-label="মুছুন"
                    className="cursor-pointer text-xs text-ink-subtle hover:text-ink"
                  >
                    মুছো
                  </button>
                ) : null}
              </div>
            ) : null}
            {filteredPending.length === 0 ? (
              <p className="rounded-control border border-dashed border-line px-4 py-8 text-center text-sm text-ink-muted">
                {requestQuery.trim()
                  ? 'এই খোঁজে কোনো আবেদন মেলেনি।'
                  : 'নতুন কোনো আবেদন নেই।'}
              </p>
            ) : (
              filteredPending.map((request) => (
                <div
                  key={request.id}
                  className="rounded-card border border-line/70 bg-surface-raised p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-wrap items-start gap-3">
                      <Avatar name={request.name} />
                      <div className="min-w-0 flex-1">
                        <p className="break-all text-sm font-semibold text-ink">
                          {request.name}
                        </p>
                        <p className="break-all text-xs text-ink-subtle">{request.email}</p>
                        <p className="break-all text-xs text-ink-subtle">{request.phone}</p>
                        <ApplicantBadge request={request} className="mt-1" />
                      </div>
                    </div>
                    <Badge tone="warning">
                      <Clock className="size-3.5" /> Pending
                    </Badge>
                  </div>

                  <div className="mt-3 grid gap-2 text-xs text-ink-muted sm:grid-cols-2">
                    <p className="flex items-center gap-1.5">
                      <IdCard className="size-3.5 text-ink-subtle" /> NID:{' '}
                      <span className="font-mono">{request.nidNumber}</span>
                    </p>
                    <p className="flex min-w-0 items-center gap-1.5">
                      <FileImage className="size-3.5 shrink-0 text-ink-subtle" />
                      <span className="min-w-0 break-all">{request.passportFileName || '—'}</span>
                    </p>
                    <p className="flex min-w-0 items-center gap-1.5">
                      <Video className="size-3.5 shrink-0 text-ink-subtle" />
                      <span className="min-w-0 break-all">{request.videoFileName || '—'}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Clock className="size-3.5 text-ink-subtle" />
                      {formatRelativeTime(request.createdAt)}
                    </p>
                  </div>

                  {request.message ? (
                    <p className="mt-3 rounded-lg bg-canvas/60 px-3 py-2 text-xs leading-relaxed text-ink-muted">
                      “{request.message}”
                    </p>
                  ) : null}

                  <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setRejectTarget(request)
                        setRejectNote('')
                      }}
                    >
                      <XCircle className="size-4" /> বাতিল করো
                    </Button>
                    <Link
                      to={`/admin/security/verification/${request.id}`}
                      className={buttonClasses({ variant: 'success', size: 'sm' })}
                    >
                      <CheckCircle2 className="size-4" /> রিভিউ করো
                    </Link>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trash2 className="size-4 text-[#ff9aa9]" /> Trust-Draft —
              ডিলিট রিকোয়েস্ট
              <Badge tone={pendingDeletions.length > 0 ? 'danger' : 'neutral'}>
                {pendingDeletions.length}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-3">
            <p className="text-xs leading-relaxed text-ink-subtle">
              ইউজার ডিলিটের আবেদন করলে অ্যাকাউন্ট সাথে সাথে মুছে যায় না।
              অ্যাডমিন অডিট করে অনুমোদন দিলে অ্যাকাউন্ট মুছে যায়, কিন্তু অডিটের
              জন্য snapshot এখানে থেকে যায়।
            </p>

            {deletionRequests.length === 0 ? (
              <p className="rounded-control border border-dashed border-line px-4 py-8 text-center text-sm text-ink-muted">
                কোনো ডিলিট রিকোয়েস্ট নেই।
              </p>
            ) : (
              deletionRequests.map((request) => (
                <div
                  key={request.id}
                  className="rounded-card border border-line/70 bg-surface-raised p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="break-all text-sm font-semibold text-ink">
                        {request.snapshot.name}
                      </p>
                      <p className="break-all text-xs text-ink-subtle">
                        {request.snapshot.email} · {request.snapshot.phone}
                      </p>
                    </div>
                    <Badge
                      tone={
                        request.status === 'pending'
                          ? 'warning'
                          : request.status === 'approved'
                            ? 'danger'
                            : 'neutral'
                      }
                    >
                      {request.status === 'pending'
                        ? 'Pending'
                        : request.status === 'approved'
                          ? 'Deleted'
                          : 'Rejected'}
                    </Badge>
                  </div>

                  <p className="mt-3 rounded-lg bg-canvas/60 px-3 py-2 text-xs leading-relaxed text-ink-muted">
                    “{request.reason}”
                  </p>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-subtle">
                    <Clock className="size-3.5" />
                    {formatRelativeTime(request.createdAt)}
                    {request.status === 'approved'
                      ? ' · Trust-Draft snapshot সংরক্ষিত'
                      : ''}
                  </p>

                  {request.status === 'pending' ? (
                    <div className="mt-3 flex justify-end">
                      <Link to="/admin/security/trust-vault">
                        <Button size="sm" variant="danger">
                          <Trash2 className="size-4" /> Trust-Draft-এ রিভিউ করো
                        </Button>
                      </Link>
                    </div>
                  ) : null}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>সব ইউজার</CardTitle>
          </CardHeader>
          <CardContent className="pt-3">
            <div className="mb-3 flex items-center gap-1.5 rounded-control border border-line bg-surface px-2 py-1.5">
              <Search className="size-4 shrink-0 text-ink-subtle" aria-hidden="true" />
              <input
                type="text"
                value={memberQuery}
                onChange={(event) => setMemberQuery(event.target.value)}
                placeholder="নাম, ইমেইল, ব্যাচ, রোল বা স্ট্যাটাস দিয়ে খোঁজো…"
                aria-label="ইউজার খুঁজুন"
                className="w-full bg-transparent text-xs text-ink outline-none placeholder:text-ink-subtle"
              />
              {memberQuery ? (
                <button
                  type="button"
                  onClick={() => setMemberQuery('')}
                  aria-label="মুছুন"
                  className="cursor-pointer text-xs text-ink-subtle hover:text-ink"
                >
                  মুছো
                </button>
              ) : null}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line/70 text-xs uppercase tracking-wide text-ink-subtle">
                    <th scope="col" className="pb-2 font-medium">নাম</th>
                    <th scope="col" className="pb-2 font-medium">রোল</th>
                    <th scope="col" className="pb-2 font-medium">স্ট্যাটাস</th>
                    <th scope="col" className="pb-2 text-right font-medium">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {filteredAccounts.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-sm text-ink-muted">
                        এই খোঁজে কোনো ইউজার মেলেনি।
                      </td>
                    </tr>
                  ) : null}
                  {filteredAccounts.map((account) => (
                    <tr key={account.id}>
                      <td className="py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={account.name} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink">
                              {account.name}
                              {account.id === user?.id ? ' (তুমি)' : ''}
                            </p>
                            <p className="truncate text-xs text-ink-subtle">
                              {account.email}
                            </p>
                            <ApplicantBadge request={account} className="mt-1" />
                          </div>
                        </div>
                      </td>
                      <td className="py-3">
                        <Badge
                          tone={account.role === 'admin' ? 'brand' : 'neutral'}
                        >
                          {ROLE_LABEL[account.role]}
                        </Badge>
                      </td>
                      <td className="py-3">
                        <Badge
                          tone={
                            account.status === 'approved'
                              ? 'success'
                              : account.status === 'pending'
                                ? 'warning'
                                : 'danger'
                          }
                        >
                          {STATUS_LABEL[account.status]}
                        </Badge>
                      </td>
                      <td className="py-3 text-right">
                        {account.id === user?.id ? (
                          <span className="text-xs text-ink-subtle">—</span>
                        ) : account.status === 'suspended' ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => reactivateUser(account.id)}
                          >
                            সক্রিয় করো
                          </Button>
                        ) : account.status === 'approved' ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSuspendTarget(account)}
                          >
                            সাসপেন্ড
                          </Button>
                        ) : (
                          <span className="text-xs text-ink-subtle">
                            আবেদন থেকে অ্যাপ্রুভ করো
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="size-4 text-[#8ab4f8]" /> সাম্প্রতিক অ্যাক্টিভিটি
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3">
            {securityEvents.length === 0 ? (
              <p className="text-sm text-ink-muted">এখনো কোনো অ্যাক্টিভিটি নেই।</p>
            ) : (
              <ul className="divide-y divide-line/70">
                {securityEvents.slice(0, 5).map((event) => (
                  <li key={event.id} className="flex items-start gap-3 py-2.5">
                    <span
                      className={cn(
                        'mt-1.5 size-2 shrink-0 rounded-full',
                        toneDot[event.tone] ?? 'bg-ink-subtle',
                      )}
                    />
                    <span className="min-w-0 flex-1 text-sm leading-snug text-ink-muted">
                      {event.detail}
                    </span>
                    <time
                      className="shrink-0 text-[11px] text-ink-subtle"
                      dateTime={event.createdAt}
                    >
                      {formatRelativeTime(event.createdAt)}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Modal
        open={lockModalOpen}
        onClose={() => setLockModalOpen(false)}
        title="রেজিস্ট্রেশন বন্ধ করবে?"
        description="তালা লাগালে নতুন কেউ অ্যাকাউন্টের জন্য আবেদন করতে পারবে না। পুরোনো ইউজাররা স্বাভাবিকভাবে লগইন করতে পারবে।"
        footer={
          <>
            <Button variant="ghost" onClick={() => setLockModalOpen(false)}>
              না, খোলা রাখো
            </Button>
            <Button
              variant="danger"
              onClick={() => changeGate(false)}
            >
              <LockKeyhole className="size-4" /> তালা লাগাও
            </Button>
          </>
        }
      />

      <Modal
        open={Boolean(suspendTarget)}
        onClose={() => setSuspendTarget(null)}
        title="অ্যাকাউন্ট সাসপেন্ড করবে?"
        description={`${suspendTarget?.name ?? ''} লগইন করতে পারবেন না, তবে পোস্ট ও ডেটা থেকে যাবে। সিদ্ধান্তটি অডিট লগে লেখা হবে।`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setSuspendTarget(null)}>
              ফিরে যাও
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (!suspendTarget) return
                suspendUser(suspendTarget.id)
                notify(`${suspendTarget.name}-এর অ্যাকাউন্ট সাসপেন্ড করা হয়েছে।`)
                setSuspendTarget(null)
              }}
            >
              সাসপেন্ড করো
            </Button>
          </>
        }
      />

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="আবেদন বাতিল করবে?"
        description={`${rejectTarget?.name ?? ''}-এর আবেদন বাতিল হলে তিনি আর লগইন করতে পারবেন না। কারণ লিখে রাখলে অডিট ট্রেইলে থাকবে।`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setRejectTarget(null)}>
              ফিরে যাও
            </Button>
            <Button variant="danger" onClick={handleReject}>
              <XCircle className="size-4" /> বাতিল করো
            </Button>
          </>
        }
      >
        <Field label="কারণ (কমপক্ষে ১০ অক্ষর)" htmlFor="reject-note">
          <Textarea
            id="reject-note"
            value={rejectNote}
            onChange={(event) => setRejectNote(event.target.value)}
            placeholder="যেমন: NID ছবি স্পষ্ট নয়, ভিডিও ৩০ সেকেন্ডের বেশি..."
            className="min-h-24"
            maxLength={300}
          />
        </Field>
      </Modal>
    </AppShell>
  )
}

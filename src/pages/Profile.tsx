import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  AtSign,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileImage,
  FileText,
  Globe,
  History,
  Eye,
  Heart,
  IdCard,
  LogOut,
  Mail,
  MessageSquareText,
  Pencil,
  GraduationCap,
  Phone,
  Settings2,
  Shield,
  ThumbsUp,
  Trash2,
  Video,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { myDraftCount } from '@/lib/drafts'
import { CourseManagerModal } from '@/components/profile/CourseManagerModal'
import { securityEventStore, postStore, commentStore, isCommentDeleted } from '@/lib/demo-store'
import { htmlToPlainText } from '@/lib/sanitize'
import { VisibilityBadge } from '@/components/feed/PostCard'
import { actionLabelFor } from '@/lib/activity-labels'
import { formatCount, formatRelativeTime } from '@/lib/utils'
import { safeWebsiteHref } from '@/lib/profile'
import { AppShell } from '@/components/layout/AppShell'
import { Avatar } from '@/components/ui/avatar'
import { EditProfileModal } from '@/components/profile/EditProfileModal'
import { Badge } from '@/components/ui/badge'
import { Button, buttonClasses } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { REACTION_META, ROLE_LABEL, STATUS_LABEL, type ReactionKind } from '@/types'

function maskNid(nid?: string) {
  if (!nid) return '—'
  if (nid.length <= 7) return nid
  return `${nid.slice(0, 4)}•••••${nid.slice(-3)}`
}

function formatDate(iso?: string) {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('bn-BD', {
    dateStyle: 'medium',
  }).format(new Date(iso))
}

export default function ProfilePage() {
  const { user, logout, deletionRequests } = useAuth()
  const [editOpen, setEditOpen] = useState(false)
  const [managerOpen, setManagerOpen] = useState(false)
  const [savedFlash, setSavedFlash] = useState(false)

  useEffect(() => {
    if (!savedFlash) return
    const timer = window.setTimeout(() => setSavedFlash(false), 3200)
    return () => window.clearTimeout(timer)
  }, [savedFlash])

  const myEvents = useMemo(
    () =>
      user
        ? securityEventStore
            .list()
            .filter((event) => event.actorId === user.id)
            .slice(0, 8)
        : [],
    [user],
  )
  // §37 — owner's own comment history (any visibility, newest first).
  const myComments = useMemo(
    () =>
      user
        ? commentStore
            .list()
            .filter(
              (comment) =>
                comment.authorId === user.id && !isCommentDeleted(comment),
            )
            .sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime(),
            )
        : [],
    [user],
  )
  const myCommentStats = useMemo(
    () => ({
      total: myComments.length,
      replies: myComments.filter((comment) => comment.parentId).length,
    }),
    [myComments],
  )
  const postTitles = useMemo(
    () => new Map(postStore.list().map((post) => [post.id, post.title])),
    [],
  )

  const myPosts = useMemo(
    () =>
      user
        ? postStore
            .list()
            .filter((post) => post.authorId === user.id && !post.deletedAt)
            .sort(
              (a, b) =>
                new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
            )
        : [],
    [user],
  )

  // §36 Profile Integration — reactions received on own posts (total, most
  // popular) + reactions given (own view only). Last-reactor identity is
  // never exposed; counts are the only public signal.
  const myReactionStats = useMemo(() => {
    const received = myPosts.reduce((sum, post) => sum + (post.likeCount ?? 0), 0)
    const receivedViews = myPosts.reduce((sum, post) => sum + (post.viewCount ?? 0), 0)
    const mostPopular =
      [...myPosts].sort((a, b) => b.likeCount - a.likeCount)[0] ?? null
    const given = postStore.list().filter((post) => post.myReaction)
    const counts = new Map<ReactionKind, number>()
    for (const post of given) {
      const kind = post.myReaction
      if (kind) counts.set(kind, (counts.get(kind) ?? 0) + 1)
    }
    const topKinds = [...counts.entries()].sort((a, b) => b[1] - a[1])
    const givenList = [...given]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
      .slice(0, 5)
    return { received, receivedViews, givenCount: given.length, mostPopular, topKinds, givenList }
  }, [myPosts])

  if (!user) return null

  const isVerified = user.status === 'approved'
  const myDeletion = deletionRequests.find(
    (item) => item.userId === user.id && item.status === 'pending',
  )
  const websiteHref = safeWebsiteHref(user.website)

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl space-y-4">
        <Card className="overflow-hidden">
          <div className="h-32 bg-gradient-to-r from-[#1d3a5f] via-[#1877f2]/50 to-[#0f2a44]" />
          <CardContent className="relative pt-0">
            <div className="-mt-10 flex flex-wrap items-end justify-between gap-3">
              <div className="flex items-end gap-3">
                <Avatar
                  name={user.name}
                  src={user.avatarUrl}
                  size="xl"
                  className="ring-4 ring-surface"
                />
                <div className="pb-1">
                  <h1 className="text-lg font-bold tracking-tight text-ink">
                    {user.name}
                  </h1>
                  {user.username ? (
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-subtle">
                      <AtSign className="size-3" aria-hidden="true" />
                      {user.username}
                    </p>
                  ) : null}
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Badge tone={user.role === 'admin' ? 'brand' : 'success'}>
                      {ROLE_LABEL[user.role]}
                    </Badge>
                    <Badge tone={isVerified ? 'success' : 'warning'}>
                      {isVerified ? (
                        <>
                          <BadgeCheck className="size-3.5" /> Verified
                        </>
                      ) : (
                        STATUS_LABEL[user.status]
                      )}
                    </Badge>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pb-1">
                {user.role === 'admin' ? (
                  <Link
                    to="/admin"
                    className={buttonClasses({ variant: 'secondary', size: 'sm' })}
                  >
                    <Shield className="size-4" /> Admin Panel
                  </Link>
                ) : null}
                <Link
                  to="/settings"
                  className={buttonClasses({ variant: 'outline', size: 'sm' })}
                >
                  <Settings2 className="size-4" /> Settings
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEditOpen(true)}
                >
                  <Pencil className="size-4" /> এডিট করো
                </Button>
                <Button variant="ghost" size="sm" onClick={logout}>
                  <LogOut className="size-4" /> লগআউট
                </Button>
              </div>
            </div>

            <div className="mt-5 grid gap-3 border-t border-line/70 pt-4 sm:grid-cols-2">
              <div className="flex items-center gap-2.5 text-sm text-ink-muted">
                <Mail className="size-4 shrink-0 text-ink-subtle" />
                <span className="truncate">{user.email}</span>
              </div>
              <div className="flex items-center gap-2.5 text-sm text-ink-muted">
                <Phone className="size-4 shrink-0 text-ink-subtle" />
                {user.phone || '—'}
              </div>
              <div className="flex items-center gap-2.5 text-sm text-ink-muted">
                <CalendarDays className="size-4 shrink-0 text-ink-subtle" />
                যোগ দিয়েছেন {formatDate(user.createdAt)}
              </div>
              <div className="flex items-center gap-2.5 text-sm text-ink-muted">
                <CheckCircle2 className="size-4 shrink-0 text-ink-subtle" />
                অ্যাপ্রুভড {formatDate(user.approvedAt)}
              </div>
            </div>

            {user.bio || websiteHref ? (
              <div className="mt-4 space-y-2 border-t border-line/70 pt-4">
                {user.bio ? (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-ink-muted">
                    {user.bio}
                  </p>
                ) : null}
                {websiteHref ? (
                  <a
                    href={websiteHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-w-0 items-center gap-2 text-sm font-medium text-[#8ab4f8] hover:underline"
                  >
                    <Globe className="size-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{websiteHref}</span>
                  </a>
                ) : null}
              </div>
            ) : null}
          </CardContent>
        </Card>

        {user?.role === 'admin' ? (
          <button
            type="button"
            onClick={() => setManagerOpen(true)}
            className="group relative flex w-full cursor-pointer items-center justify-between gap-3 overflow-hidden rounded-card border border-[#8b5cf6]/40 bg-gradient-to-r from-[#1b1430] via-[#241a3f] to-[#1b1430] p-4 text-left shadow-[0_0_36px_-14px_rgba(139,92,246,0.55)] transition-all duration-200 hover:border-[#8b5cf6]/70 hover:shadow-[0_0_46px_-12px_rgba(139,92,246,0.65)]"
            aria-label="কোর্স কন্টেন্ট ম্যানেজার খুলুন"
          >
            <span aria-hidden="true" className="pointer-events-none absolute -left-10 -top-16 size-44 rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.35),transparent_70%)]" />
            <span aria-hidden="true" className="pointer-events-none absolute -bottom-16 right-0 size-44 rounded-full bg-[radial-gradient(circle,rgba(217,70,239,0.22),transparent_70%)]" />
            <span className="relative flex min-w-0 items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#8b5cf6] via-[#a855f7] to-[#d946ef] shadow-[0_0_18px_rgba(168,85,247,0.55)]">
                <GraduationCap className="size-6 text-white" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold tracking-tight text-[#e9d5ff]">
                  কোর্স কন্টেন্ট ম্যানেজার
                </span>
                <span className="mt-0.5 block truncate text-[11px] text-[#c4b5fd]/80">
                  Part → Milestone → Module → Lesson — হাজারো ভিডিও হ্যান্ডেল করুন
                </span>
              </span>
            </span>
            <span className="relative shrink-0 rounded-control border border-[#a78bfa]/40 bg-[#8b5cf6]/20 px-3 py-2 text-[11px] font-bold text-[#ddd0ff] transition-colors group-hover:border-[#a78bfa]/70 group-hover:text-white">
              ম্যানেজার খুলুন
            </span>
          </button>
        ) : null}

        {savedFlash ? (
          <div
            role="status"
            aria-live="polite"
            className="animate-fade-in rounded-control border border-success/40 bg-success-soft px-4 py-2.5 text-sm text-[#7ee2a0]"
          >
            প্রোফাইল আপডেট হয়েছে ✓
          </div>
        ) : null}

        <Link
          to="/drafts"
          className="group flex items-center justify-between gap-3 rounded-card border border-line/70 bg-surface p-4 transition-colors hover:border-brand/50 hover:bg-surface-hover"
        >
          <span className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-hover text-[#8ab4f8]">
              <FileText className="size-5" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-ink">
                অসমাপ্ত পোস্ট
              </span>
              <span className="block text-xs text-ink-muted">
                {myDraftCount(user.id) > 0
                  ? `${myDraftCount(user.id)}টি ড্রাফ্ট জমা আছে — এডিট করো বা পোস্ট করো`
                  : 'কোনো ড্রাফ্ট নেই'}
              </span>
            </span>
          </span>
          <ArrowRight className="size-4 shrink-0 text-[#8ab4f8] transition-transform group-hover:translate-x-0.5" />
        </Link>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IdCard className="size-4 text-[#8ab4f8]" /> পরিচয় যাচাই
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-3">
            <div className="flex items-center justify-between rounded-control bg-surface-raised px-3.5 py-3 text-sm">
              <span className="text-ink-muted">NID নম্বর</span>
              <span className="font-mono text-ink">{maskNid(user.nidNumber)}</span>
            </div>
            <div className="flex items-center justify-between rounded-control bg-surface-raised px-3.5 py-3 text-sm">
              <span className="flex items-center gap-2 text-ink-muted">
                <FileImage className="size-4" /> পাসপোর্ট/পরিচয়পত্র
              </span>
              <span className="max-w-[55%] truncate text-ink">
                {user.passportFileName ?? 'Demo account'}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-control bg-surface-raised px-3.5 py-3 text-sm">
              <span className="flex items-center gap-2 text-ink-muted">
                <Video className="size-4" /> পরিচয় ভিডিও
              </span>
              <span className="max-w-[55%] truncate text-ink">
                {user.videoFileName ?? 'Demo account'}
              </span>
            </div>
            <p className="flex items-start gap-2 rounded-control border border-warning/25 bg-warning-soft px-3.5 py-3 text-xs leading-relaxed text-[#ffd166]">
              <Clock className="mt-0.5 size-4 shrink-0" />
              ডেমো মোডে ফাইলগুলো শুধু নাম হিসেবে সংরক্ষিত। Supabase Storage
              কানেক্ট করলে এনক্রিপ্টেড বাকেটে আপলোড হবে এবং শুধু অ্যাডমিন দেখতে
              পারবেন।
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="size-4 text-[#8ab4f8]" /> আমার পোস্ট
              {myPosts.length > 0 ? (
                <span className="text-xs font-semibold text-ink-subtle">
                  ({myPosts.length})
                </span>
              ) : null}
              <Link
                to="/my-posts"
                className="ml-auto text-[11px] font-semibold text-ink-subtle transition-colors hover:text-ink"
              >
                সব দেখো →
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3">
            {myPosts.length === 0 ? (
              <p className="rounded-control border border-dashed border-line px-4 py-3 text-xs text-ink-subtle">
                এখনো কোনো পোস্ট নেই —{' '}
                <Link to="/create" className="font-semibold text-brand hover:underline">
                  প্রথম পোস্টটা লিখো
                </Link>
              </p>
            ) : (
              <ul className="divide-y divide-line/60">
                {myPosts.slice(0, 6).map((post) => (
                  <li key={post.id} className="flex items-start gap-2.5 py-2">
                    <VisibilityBadge visibility={post.visibility} />
                    <Link
                      to={`/feed?post=${post.id}`}
                      className="min-w-0 flex-1 truncate text-sm font-medium text-ink transition-colors hover:text-[#8ab4f8]"
                    >
                      {post.title}
                    </Link>
                    <time
                      className="shrink-0 text-[10px] tabular-nums text-ink-subtle"
                      dateTime={post.createdAt}
                    >
                      {formatRelativeTime(post.createdAt)}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Heart className="size-4 text-[#f28b82]" /> রিঅ্যাকশন
              <span className="ml-auto text-[11px] font-normal text-ink-subtle">
                নিজের প্রোফাইল — শুধু তুমি
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-3">
            <div className="grid grid-cols-3 gap-2 max-[420px]:grid-cols-2">
              <div className="rounded-control border border-line/70 bg-surface-raised p-3">
                <p className="flex items-center gap-1.5 text-[10px] font-medium text-ink-subtle">
                  <Heart className="size-3" aria-hidden="true" /> রিঅ্যাকশন পেয়েছো
                </p>
                <p className="mt-1 text-lg font-bold tabular-nums text-ink">
                  {formatCount(myReactionStats.received)}
                </p>
              </div>
              <div className="rounded-control border border-line/70 bg-surface-raised p-3">
                <p className="flex items-center gap-1.5 text-[10px] font-medium text-ink-subtle">
                  <ThumbsUp className="size-3" aria-hidden="true" /> দিয়েছো
                </p>
                <p className="mt-1 text-lg font-bold tabular-nums text-ink">
                  {formatCount(myReactionStats.givenCount)}
                </p>
              </div>
              <div className="rounded-control border border-line/70 bg-surface-raised p-3 max-[420px]:col-span-2">
                <p className="flex items-center gap-1.5 text-[10px] font-medium text-ink-subtle">
                  <Eye className="size-3" aria-hidden="true" /> Views পেয়েছো
                </p>
                <p className="mt-1 text-lg font-bold tabular-nums text-ink">
                  {formatCount(myReactionStats.receivedViews)}
                </p>
              </div>
            </div>

            {myReactionStats.mostPopular && myReactionStats.mostPopular.likeCount > 0 ? (
              <p className="text-xs leading-relaxed text-ink-muted">
                সবচেয়ে জনপ্রিয় পোস্ট:{' '}
                <Link
                  to={`/feed?post=${myReactionStats.mostPopular.id}`}
                  className="font-semibold text-[#8ab4f8] hover:underline"
                >
                  {myReactionStats.mostPopular.title}
                </Link>{' '}
                — {formatCount(myReactionStats.mostPopular.likeCount)} রিঅ্যাকশন
              </p>
            ) : (
              <p className="text-xs text-ink-subtle">এখনো কোনো পোস্টে রিঅ্যাকশন আসেনি।</p>
            )}

            {myReactionStats.topKinds.length > 0 ? (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
                  তুমি বেশি যেই রিঅ্যাকশন দাও
                </p>
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {myReactionStats.topKinds.map(([kind, count]) => (
                    <li
                      key={kind}
                      className="flex items-center gap-1 rounded-full border border-line bg-surface-raised px-2 py-0.5 text-[11px] text-ink-muted"
                    >
                      <span aria-hidden="true">{REACTION_META[kind].emoji}</span>
                      {REACTION_META[kind].label} · {count}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {myReactionStats.givenList.length > 0 ? (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
                  রিঅ্যাকশন দিয়েছো (শেষ ৫)
                </p>
                <ul className="mt-1 divide-y divide-line/60">
                  {myReactionStats.givenList.map((post) => (
                    <li key={post.id} className="flex items-center gap-2 py-1.5 text-xs">
                      <span aria-hidden="true" className="text-base leading-none">
                        {post.myReaction ? REACTION_META[post.myReaction].emoji : '👍'}
                      </span>
                      <Link
                        to={`/feed?post=${post.id}`}
                        className="min-w-0 flex-1 truncate text-ink-muted transition-colors hover:text-ink"
                      >
                        {post.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquareText className="size-4 text-[#8ab4f8]" /> আমার মন্তব্য
              {myCommentStats.total > 0 ? (
                <span className="text-xs font-semibold text-ink-subtle">
                  ({myCommentStats.total})
                </span>
              ) : null}
              <span className="ml-auto text-[11px] font-normal text-ink-subtle">
                {myCommentStats.replies}টি উত্তর ·{' '}
                {myCommentStats.total - myCommentStats.replies}টি শীর্ষ
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3">
            {myCommentStats.total === 0 ? (
              <p className="rounded-control border border-dashed border-line px-4 py-3 text-xs text-ink-subtle">
                এখনো কোনো মন্তব্য নেই — আলোচনায় অংশ নাও।
              </p>
            ) : (
              <ul className="divide-y divide-line/60">
                {myComments.slice(0, 5).map((comment) => {
                  const plain = htmlToPlainText(comment.body).trim()
                  return (
                    <li key={comment.id} className="flex items-start gap-2.5 py-2">
                      <Link
                        to={`/feed?post=${comment.postId}`}
                        className="min-w-0 flex-1 truncate text-sm font-medium text-ink transition-colors hover:text-[#8ab4f8]"
                        title={plain}
                      >
                        {plain.slice(0, 90)}
                        {plain.length > 90 ? '…' : ''}
                      </Link>
                      <span
                        className="max-w-[35%] shrink-0 truncate text-[11px] text-ink-subtle"
                        title={postTitles.get(comment.postId) ?? 'পোস্টটি মুছে ফেলা হয়েছে'}
                      >
                        {postTitles.get(comment.postId) ?? 'পোস্টটি মুছে ফেলা হয়েছে'}
                      </span>
                      <time
                        className="shrink-0 text-[10px] tabular-nums text-ink-subtle"
                        dateTime={comment.createdAt}
                      >
                        {formatRelativeTime(comment.createdAt)}
                      </time>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>অ্যাকাউন্ট স্ট্যাটাস</CardTitle>
          </CardHeader>
          <CardContent className="pt-3">
            <ol className="space-y-3">
              {[
                { label: 'আবেদন জমা', done: true },
                { label: 'পরিচয় যাচাই', done: isVerified },
                { label: 'অ্যাডমিন অ্যাপ্রুভাল', done: isVerified },
                { label: 'ফিডে পোস্ট করার অনুমতি', done: isVerified },
              ].map((step, index) => (
                <li key={step.label} className="flex items-center gap-3">
                  <span
                    className={
                      step.done
                        ? 'grid size-7 shrink-0 place-items-center rounded-full bg-success-soft text-[#7ee2a0]'
                        : 'grid size-7 shrink-0 place-items-center rounded-full bg-surface-hover text-ink-subtle'
                    }
                  >
                    {step.done ? (
                      <CheckCircle2 className="size-4" />
                    ) : (
                      <span className="text-xs font-bold">{index + 1}</span>
                    )}
                  </span>
                  <span
                    className={
                      step.done
                        ? 'text-sm font-medium text-ink'
                        : 'text-sm text-ink-muted'
                    }
                  >
                    {step.label}
                  </span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="size-4 text-[#8ab4f8]" /> আমার Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3">
            {myEvents.length === 0 ? (
              <p className="text-sm text-ink-muted">
                এখনো কোনো Activity নেই। পোস্ট করলে বা মিডিয়া আপলোড করলে এখানে
                দেখা যাবে।
              </p>
            ) : (
              <ul className="divide-y divide-line/70">
                {myEvents.map((event) => (
                  <li
                    key={event.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink">
                        {actionLabelFor(event.action)}
                      </p>
                      {event.detail ? (
                        <p
                          className="mt-0.5 truncate text-xs text-ink-subtle"
                          title={event.detail}
                        >
                          {event.detail}
                        </p>
                      ) : null}
                    </div>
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

        <Card className="border-danger/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[#ff9aa9]">
              <Trash2 className="size-4" /> অ্যাকাউন্ট ডিলিট
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-3">
            <p className="text-sm leading-relaxed text-ink-muted">
              অ্যাকাউন্ট ডিলিট করলে সাথে সাথে মুছে যায় না। কারণ লিখে আবেদন
              করতে হয়, অ্যাডমিন অডিট করে সিদ্ধান্ত নেন। অডিটের জন্য আপনার
              Trust-Draft snapshot সংরক্ষিত থাকে।
            </p>

            <Link
              to="/settings/delete-account"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#ff9aa9] hover:underline"
            >
              সম্পূর্ণ deletion workflow দেখো →
            </Link>

            {myDeletion ? (
              <div className="rounded-control border border-warning/30 bg-warning-soft px-3.5 py-3 text-xs leading-relaxed text-[#ffd166]">
                <p className="flex items-center gap-2 font-semibold">
                  <Clock className="size-4" /> ডিলিট রিকোয়েস্ট অপেক্ষমাণ
                </p>
                <p className="mt-1">কারণ: {myDeletion.reason}</p>
              </div>
            ) : (
              <Link to="/settings/delete-account">
                <Button variant="danger" size="sm">
                  <Trash2 className="size-4" /> Secure deletion request
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
        </div>
      <EditProfileModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSaved={() => {
          setEditOpen(false)
          setSavedFlash(true)
        }}
      />
      {managerOpen ? <CourseManagerModal onClose={() => setManagerOpen(false)} /> : null}
    </AppShell>
  )
}

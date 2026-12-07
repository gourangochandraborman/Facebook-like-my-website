/*
 * 15_Student_Dashboard.md — Part 3 (My Posts)
 *
 * Reuses the existing post store, feed card, visibility matrix, edit composer
 * (`/create?edit=`), draft registry and soft-delete policy. This page only
 * shapes them into an owner-scoped management surface — it does not create a
 * second post system.
 *
 * Ownership is checked before every mutation. In the demo store the UI is the
 * only caller, but the checks remain here so a stale/changed card can never
 * edit or delete a post that is not the signed-in user's.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Filter,
  Inbox,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { PostCard, type PostCardAction } from '@/components/feed/PostCard'
import { Badge } from '@/components/ui/badge'
import { Button, buttonClasses } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/state'
import { Input } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  hiddenPostStore,
  logSecurityEvent,
  postStore,
  savedPostStore,
  setReaction,
  toggleHiddenPost,
  toggleSavedPost,
} from '@/lib/demo-store'
import { myDraftCount } from '@/lib/drafts'
import { postStatus, postUpdatedAt, type PostStatusKey } from '@/lib/post-status'
import { htmlToPlainText } from '@/lib/sanitize'
import { canSeePost, type VisibilityContext } from '@/lib/visibility'
import { cn, formatCount, formatRelativeTime } from '@/lib/utils'
import {
  VISIBILITY_LABEL,
  type Post,
  type ReactionKind,
  type User,
  type Visibility,
} from '@/types'

const PAGE_SIZE = 6
const EMPTY_POSTS: Post[] = []
const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-canvas'

type Loadable<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error' }

type StatusFilter = 'all' | Exclude<PostStatusKey, 'rejected'>
type DateFilter = 'all' | '7' | '30'
type MediaFilter = 'all' | 'images' | 'attachments'
type SortKey = 'newest' | 'oldest' | 'updated' | 'commented' | 'reacted'

interface MyPostsSnapshot {
  posts: Post[]
  savedIds: string[]
  hiddenIds: string[]
  /** Null means the separate draft registry could not be read (not zero). */
  draftsCount: number | null
}

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'All eligible posts' },
  { value: 'published', label: 'Published' },
  { value: 'pending', label: 'Pending Review' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'archived', label: 'Archived' },
  { value: 'expired', label: 'Expired' },
]

const DATE_FILTERS: Array<{ value: DateFilter; label: string }> = [
  { value: 'all', label: 'All time' },
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
]

const MEDIA_FILTERS: Array<{ value: MediaFilter; label: string }> = [
  { value: 'all', label: 'All posts' },
  { value: 'images', label: 'With images' },
  { value: 'attachments', label: 'With attachments' },
]

const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'updated', label: 'Recently Updated' },
  { value: 'commented', label: 'Most Commented' },
  { value: 'reacted', label: 'Most Reacted' },
]

const VISIBILITY_OPTIONS = Object.entries(VISIBILITY_LABEL) as Array<[Visibility, string]>

const STATUS_LABEL: Record<StatusFilter, string> = {
  all: 'All',
  published: 'Published',
  pending: 'Pending Review',
  scheduled: 'Scheduled',
  archived: 'Archived',
  expired: 'Expired',
}

const DATE_LABEL: Record<DateFilter, string> = {
  all: 'All time',
  '7': 'Last 7 days',
  '30': 'Last 30 days',
}

const MEDIA_LABEL: Record<MediaFilter, string> = {
  all: 'All posts',
  images: 'With images',
  attachments: 'With attachments',
}

const SORT_LABEL: Record<SortKey, string> = {
  newest: 'Newest First',
  oldest: 'Oldest First',
  updated: 'Recently Updated',
  commented: 'Most Commented',
  reacted: 'Most Reacted',
}

function readSnapshot(user: User): MyPostsSnapshot {
  const ctx: VisibilityContext = { user, isAdmin: user.role === 'admin' }
  const posts = postStore
    .list()
    .filter(
      (post) =>
        post.authorId === user.id &&
        !post.deletedAt &&
        canSeePost(post, ctx),
    )

  let draftsCount: number | null = null
  try {
    draftsCount = myDraftCount(user.id)
  } catch (error) {
    console.error('[MyPosts] failed to read draft count', error)
  }

  return {
    posts,
    savedIds: savedPostStore.list(),
    hiddenIds: hiddenPostStore.list(),
    draftsCount,
  }
}

function fallbackCopyText(text: string) {
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  try {
    document.execCommand('copy')
  } catch {
    // Clipboard access can be unavailable in private/headless contexts.
  }
  document.body.removeChild(textarea)
}

function LoadingMyPosts() {
  return (
    <div className="space-y-5" role="status" aria-label="আপনার পোস্ট লোড হচ্ছে">
      <div className="space-y-2.5">
        <Skeleton className="h-4 w-36" />
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="rounded-card border border-line/70 bg-surface p-3.5"
            >
              <Skeleton className="size-5 rounded-md" />
              <Skeleton className="mt-2 h-7 w-12" />
              <Skeleton className="mt-1 h-3 w-4/5" />
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-card border border-line/70 bg-surface p-4">
        <Skeleton className="h-10 w-full rounded-control" />
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="space-y-1.5">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-10 w-full rounded-control" />
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {Array.from({ length: 2 }).map((_, index) => (
          <div
            key={index}
            className="rounded-card border border-line/70 bg-surface p-4 shadow-card"
          >
            <div className="flex items-center gap-3">
              <Skeleton className="size-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-40" />
                <Skeleton className="h-3 w-28" />
              </div>
            </div>
            <div className="mt-4 space-y-2">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-5/6" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function MyPostsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [snapshotState, setSnapshotState] = useState<Loadable<MyPostsSnapshot>>({
    status: 'loading',
  })
  const [reloadToken, setReloadToken] = useState(0)
  const [now, setNow] = useState(() => Date.now())

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | Visibility>('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState<DateFilter>('all')
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>('all')
  const [sort, setSort] = useState<SortKey>('newest')
  // Paging is keyed to the active filter set, so changing a filter resets the
  // page without a setState-in-effect cascade.
  const [paging, setPaging] = useState<{ key: string; count: number }>({
    key: '',
    count: PAGE_SIZE,
  })

  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Post | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const deletingRef = useRef(false)

  const snapshot = snapshotState.status === 'ready' ? snapshotState.data : null
  const posts = snapshot?.posts ?? EMPTY_POSTS
  const snapshotRef = useRef<MyPostsSnapshot | null>(null)

  useEffect(() => {
    snapshotRef.current = snapshot
  }, [snapshot])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 4_200)
    return () => window.clearTimeout(timer)
  }, [notice])

  const retry = () => {
    setSnapshotState({ status: 'loading' })
    setReloadToken((token) => token + 1)
  }

  useEffect(() => {
    if (!user) return
    let cancelled = false
    // The demo store is synchronous. Deferring one tick lets the loading
    // skeleton render without inventing artificial network latency.
    const timer = window.setTimeout(() => {
      if (cancelled) return
      try {
        setSnapshotState({ status: 'ready', data: readSnapshot(user) })
      } catch (error) {
        console.error('[MyPosts] failed to load posts', error)
        setSnapshotState({ status: 'error' })
      }
    }, 0)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [user, reloadToken])

  const refreshSnapshot = useCallback(() => {
    if (!user) return
    try {
      setSnapshotState({ status: 'ready', data: readSnapshot(user) })
    } catch (error) {
      console.error('[MyPosts] failed to refresh posts', error)
      setSnapshotState({ status: 'error' })
    }
  }, [user])

  // Keep the management list in step with edits made in another tab.
  useEffect(() => {
    if (!user) return
    const onStorage = (event: StorageEvent) => {
      if (
        event.key === null ||
        event.key === 'btl.posts' ||
        event.key === 'btl.saved-post-ids' ||
        event.key === 'btl.hidden-post-ids'
      ) {
        refreshSnapshot()
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [user, refreshSnapshot])

  const categories = useMemo(
    () =>
      Array.from(new Set(posts.map((post) => post.category).filter(Boolean)))
        .filter((value): value is string => Boolean(value))
        .sort((a, b) => a.localeCompare(b, 'bn')),
    [posts],
  )

  const statusCounts = useMemo(() => {
    const counts: Record<PostStatusKey, number> = {
      published: 0,
      pending: 0,
      rejected: 0,
      archived: 0,
      scheduled: 0,
      expired: 0,
    }
    for (const post of posts) counts[postStatus(post, now).key] += 1
    return counts
  }, [posts, now])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const cutoff = dateFilter === 'all' ? null : now - Number(dateFilter) * 86_400_000
    const byNewest = (a: Post, b: Post) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()

    return posts
      .filter((post) => {
        const status = postStatus(post, now).key
        if (statusFilter !== 'all' && status !== statusFilter) return false
        if (visibilityFilter !== 'all' && post.visibility !== visibilityFilter) return false
        if (categoryFilter !== 'all' && post.category !== categoryFilter) return false

        if (cutoff !== null) {
          const createdAt = new Date(post.createdAt).getTime()
          if (!Number.isFinite(createdAt) || createdAt < cutoff) return false
        }

        if (mediaFilter === 'images' && !(post.imageUrls?.length ?? 0)) return false
        if (mediaFilter === 'attachments' && !(post.attachments?.length ?? 0)) return false

        if (needle) {
          const haystack = [
            post.title,
            htmlToPlainText(post.body),
            post.category ?? '',
            ...(post.tags ?? []),
          ]
            .join(' ')
            .toLowerCase()
          if (!haystack.includes(needle)) return false
        }

        return true
      })
      .sort((a, b) => {
        switch (sort) {
          case 'oldest':
            return (
              new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime() ||
              a.id.localeCompare(b.id)
            )
          case 'updated':
            return postUpdatedAt(b) - postUpdatedAt(a) || a.id.localeCompare(b.id)
          case 'commented':
            return b.commentCount - a.commentCount || byNewest(a, b)
          case 'reacted':
            return b.likeCount - a.likeCount || byNewest(a, b)
          default:
            return byNewest(a, b) || a.id.localeCompare(b.id)
        }
      })
  }, [
    posts,
    query,
    statusFilter,
    visibilityFilter,
    categoryFilter,
    dateFilter,
    mediaFilter,
    sort,
    now,
  ])

  const filterKey = [
    query,
    statusFilter,
    visibilityFilter,
    categoryFilter,
    dateFilter,
    mediaFilter,
    sort,
  ].join('\u0000')

  const visibleCount = paging.key === filterKey ? paging.count : PAGE_SIZE
  const visible = filtered.slice(0, visibleCount)
  const hasMore = visibleCount < filtered.length

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
    setVisibilityFilter('all')
    setCategoryFilter('all')
    setDateFilter('all')
    setMediaFilter('all')
    setSort('newest')
  }

  const copyLink = useCallback((postId: string) => {
    const url = `${window.location.origin}/feed?post=${postId}`
    const done = () => setNotice({ tone: 'success', text: 'পোস্টের লিংক কপি হয়েছে।' })
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(done, () => {
        fallbackCopyText(url)
        done()
      })
    } else {
      fallbackCopyText(url)
      done()
    }
  }, [])

  const toggleArchive = useCallback(
    (post: Post) => {
      if (!user || post.authorId !== user.id) {
        setNotice({ tone: 'error', text: 'এই পোস্ট পরিবর্তনের অনুমতি নেই।' })
        return
      }

      const all = postStore.list()
      const target = all.find((item) => item.id === post.id)
      if (!target || target.authorId !== user.id || target.deletedAt) {
        setNotice({ tone: 'error', text: 'পোস্টটি এখন আর পরিবর্তনযোগ্য নয়।' })
        refreshSnapshot()
        return
      }

      const nextArchived = !target.isArchived
      postStore.save(
        all.map((item) =>
          item.id === post.id
            ? { ...item, isArchived: nextArchived || undefined }
            : item,
        ),
      )

      const saved = postStore.list().find((item) => item.id === post.id)
      if (!saved || Boolean(saved.isArchived) !== nextArchived) {
        setNotice({
          tone: 'error',
          text: 'Archive পরিবর্তন সেভ করা যায়নি — আবার চেষ্টা করুন।',
        })
        refreshSnapshot()
        return
      }

      logSecurityEvent({
        action: nextArchived ? 'archive_post' : 'unarchive_post',
        detail: target.title,
        actorId: user.id,
        actorName: user.name,
        tone: 'info',
        targetId: target.id,
        targetName: target.title,
      })
      refreshSnapshot()
      setNotice({
        tone: 'success',
        text: nextArchived ? 'পোস্ট Archive করা হয়েছে।' : 'পোস্ট Archive থেকে ফিরিয়ে আনা হয়েছে।',
      })
    },
    [user, refreshSnapshot],
  )

  const handleCardAction = useCallback(
    (action: PostCardAction, postId: string, reaction?: ReactionKind | null) => {
      const current = snapshotRef.current
      if (!user || !current) return
      const post = current.posts.find((item) => item.id === postId)
      if (!post) return

      if (action === 'like' || action === 'react') {
        const kind =
          action === 'like'
            ? post.myReaction
              ? null
              : 'like'
            : (reaction ?? null)
        const result = setReaction(postId, kind, {
          id: user.id,
          name: user.name,
          role: user.role,
        })
        if (!result.ok) {
          setNotice({ tone: 'error', text: result.error })
          return
        }
        refreshSnapshot()
        return
      }

      if (action === 'save') {
        const saved = toggleSavedPost(
          postId,
          user ? { id: user.id, name: user.name } : undefined,
        )
        refreshSnapshot()
        setNotice({
          tone: 'success',
          text: saved ? 'পোস্ট সেভ করা হয়েছে।' : 'পোস্ট সেভ থেকে সরানো হয়েছে।',
        })
        return
      }

      if (action === 'hide') {
        const hidden = toggleHiddenPost(postId)
        refreshSnapshot()
        setNotice({
          tone: 'success',
          text: hidden ? 'পোস্ট তোমার ফিড থেকে লুকানো হয়েছে।' : 'পোস্ট আবার ফিডে দেখা যাবে।',
        })
        return
      }

      if (action === 'edit') {
        navigate(`/create?edit=${postId}`)
        return
      }

      if (action === 'duplicate') {
        navigate(`/create?duplicate=${postId}`)
        return
      }

      if (action === 'archive') {
        toggleArchive(post)
        return
      }

      if (action === 'delete') {
        setDeleteError(null)
        setDeleteTarget(post)
        return
      }

      if (action === 'copy') {
        if (post.visibility !== 'public' && post.visibility !== 'unlisted') return
        copyLink(post.id)
      }
    },
    [copyLink, navigate, refreshSnapshot, toggleArchive, user],
  )

  const handleCommentsChanged = useCallback(() => {
    refreshSnapshot()
  }, [refreshSnapshot])

  const confirmDelete = () => {
    if (!deleteTarget || !user || deletingRef.current) return
    deletingRef.current = true
    setDeleting(true)
    setDeleteError(null)

    try {
      const all = postStore.list()
      const fresh = all.find((item) => item.id === deleteTarget.id)
      if (!fresh || fresh.authorId !== user.id) {
        setDeleteError('পোস্টটি পাওয়া যায়নি অথবা এটি তোমার নয়।')
        refreshSnapshot()
        return
      }

      if (fresh.deletedAt) {
        setDeleteTarget(null)
        refreshSnapshot()
        setNotice({ tone: 'success', text: 'পোস্টটি আগেই ডিলিট করা হয়েছে।' })
        return
      }

      postStore.save(
        all.map((item) =>
          item.id === deleteTarget.id
            ? { ...item, deletedAt: new Date().toISOString() }
            : item,
        ),
      )

      const saved = postStore.list().find((item) => item.id === deleteTarget.id)
      if (!saved?.deletedAt) {
        setDeleteError('ডিলিট সেভ করা যায়নি — স্টোরেজ সমস্যা হতে পারে। আবার চেষ্টা করুন।')
        refreshSnapshot()
        return
      }

      logSecurityEvent({
        action: 'delete_post',
        detail: deleteTarget.title,
        actorId: user.id,
        actorName: user.name,
        tone: 'warning',
        targetId: deleteTarget.id,
        targetName: deleteTarget.title,
      })
      setDeleteTarget(null)
      refreshSnapshot()
      setNotice({
        tone: 'success',
        text: 'পোস্ট ডিলিট হয়েছে (soft delete) — ফিড ও সার্চ থেকে সরছে।',
      })
    } finally {
      deletingRef.current = false
      setDeleting(false)
    }
  }

  if (!user) return null

  const total = posts.length
  const draftsCount = snapshot?.draftsCount ?? null

  const statCards: Array<{
    key: string
    label: string
    caption: string
    value: number
    icon: typeof FileText
    target: StatusFilter
  }> = [
    {
      key: 'total',
      label: 'Total Posts',
      caption: 'সব eligible পোস্ট',
      value: total,
      icon: FileText,
      target: 'all',
    },
    {
      key: 'published',
      label: 'Published',
      caption: 'লাইভ ও দৃশ্যমান',
      value: statusCounts.published,
      icon: CheckCircle2,
      target: 'published',
    },
    {
      key: 'pending',
      label: 'Pending Review',
      caption: 'অ্যাডমিন রিভিউয়ের অপেক্ষায়',
      value: statusCounts.pending,
      icon: AlertCircle,
      target: 'pending',
    },
    {
      key: 'scheduled',
      label: 'Scheduled',
      caption: 'ভবিষ্যতে প্রকাশ হবে',
      value: statusCounts.scheduled,
      icon: Clock,
      target: 'scheduled',
    },
    {
      key: 'archived',
      label: 'Archived',
      caption: 'আর্কাইভ করা পোস্ট',
      value: statusCounts.archived,
      icon: Archive,
      target: 'archived',
    },
  ]

  const activeChips: Array<{ key: string; label: string; onRemove: () => void }> = []
  if (query.trim()) {
    activeChips.push({
      key: 'query',
      label: `Search: “${query.trim()}”`,
      onRemove: () => setQuery(''),
    })
  }
  if (statusFilter !== 'all') {
    activeChips.push({
      key: 'status',
      label: `Status: ${STATUS_LABEL[statusFilter]}`,
      onRemove: () => setStatusFilter('all'),
    })
  }
  if (visibilityFilter !== 'all') {
    activeChips.push({
      key: 'visibility',
      label: `Visibility: ${VISIBILITY_LABEL[visibilityFilter]}`,
      onRemove: () => setVisibilityFilter('all'),
    })
  }
  if (categoryFilter !== 'all') {
    activeChips.push({
      key: 'category',
      label: `Category: ${categoryFilter}`,
      onRemove: () => setCategoryFilter('all'),
    })
  }
  if (dateFilter !== 'all') {
    activeChips.push({
      key: 'date',
      label: `Date: ${DATE_LABEL[dateFilter]}`,
      onRemove: () => setDateFilter('all'),
    })
  }
  if (mediaFilter !== 'all') {
    activeChips.push({
      key: 'media',
      label: `Media: ${MEDIA_LABEL[mediaFilter]}`,
      onRemove: () => setMediaFilter('all'),
    })
  }
  if (sort !== 'newest') {
    activeChips.push({
      key: 'sort',
      label: `Sort: ${SORT_LABEL[sort]}`,
      onRemove: () => setSort('newest'),
    })
  }

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-3xl space-y-5">
        <header className="rounded-card border border-line/70 bg-surface p-5 shadow-card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-ink-subtle">
                Student Dashboard · My Posts
              </p>
              <h1 className="mt-1 flex flex-wrap items-center gap-2 text-xl font-bold tracking-tight text-ink">
                <FileText className="size-5 text-[#8ab4f8]" aria-hidden="true" />
                My Posts
                {snapshotState.status === 'ready' ? (
                  <Badge tone="brand">{formatCount(total)}</Badge>
                ) : null}
              </h1>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-ink-muted">
                View and manage the posts you have created. Ownership, visibility and the
                existing soft-delete policy are checked before every action.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/drafts"
                className={buttonClasses({ variant: 'outline', size: 'sm' })}
              >
                <FileText className="size-4" aria-hidden="true" />
                Drafts
                {draftsCount !== null ? ` (${formatCount(draftsCount)})` : ''}
              </Link>
              <Link to="/create" className={buttonClasses({ size: 'sm' })}>
                <Plus className="size-4" aria-hidden="true" /> Create Post
              </Link>
            </div>
          </div>
        </header>

        {notice ? (
          <div
            role={notice.tone === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            className={cn(
              'flex items-start justify-between gap-3 rounded-card border px-4 py-2.5 text-xs',
              notice.tone === 'error'
                ? 'border-danger/40 bg-danger-soft/10 text-[#ff9aa9]'
                : 'border-success/30 bg-success-soft/10 text-[#7ee2a0]',
            )}
          >
            <span className="flex items-start gap-2">
              {notice.tone === 'error' ? (
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              )}
              {notice.text}
            </span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="বার্তা বন্ধ করুন"
              className={cn('shrink-0 cursor-pointer rounded-md p-0.5 hover:bg-surface-hover', FOCUS_RING)}
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        {snapshotState.status === 'loading' ? (
          <LoadingMyPosts />
        ) : snapshotState.status === 'error' ? (
          <div
            role="alert"
            className="rounded-card border border-danger/30 bg-danger-soft/10 p-6 text-center"
          >
            <AlertCircle className="mx-auto size-8 text-[#ff9aa9]" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-ink">
              We couldn&apos;t load your posts. Please try again.
            </p>
            <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-ink-muted">
              localStorage থেকে পোস্ট পড়া যায়নি। রিফ্রেশ করলে আবার চেষ্টা করা হবে।
            </p>
            <Button variant="outline" size="sm" className="mt-4" onClick={retry}>
              <RefreshCw className="size-3.5" aria-hidden="true" /> Retry
            </Button>
          </div>
        ) : (
          <>
            <section aria-labelledby="my-posts-stats-title">
              <div className="mb-2 flex flex-wrap items-end justify-between gap-2 px-0.5">
                <div>
                  <h2
                    id="my-posts-stats-title"
                    className="flex items-center gap-2 text-sm font-bold text-ink"
                  >
                    <FileText className="size-4 text-[#8ab4f8]" aria-hidden="true" />
                    Post Statistics
                  </h2>
                  <p className="mt-0.5 text-[10px] text-ink-subtle">
                    শুধু তোমার eligible পোস্ট · visibility matrix অনুযায়ী
                  </p>
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
                  Published ≠ Public
                </span>
              </div>

              <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                {statCards.map((card) => {
                  const Icon = card.icon
                  const active = statusFilter === card.target
                  return (
                    <li key={card.key}>
                      <button
                        type="button"
                        onClick={() => setStatusFilter(card.target)}
                        aria-pressed={active}
                        className={cn(
                          'flex h-full w-full cursor-pointer flex-col rounded-card border bg-surface p-3.5 text-left transition-colors hover:border-brand/50 hover:bg-surface-hover',
                          active ? 'border-brand/60 bg-brand-soft/20' : 'border-line/70',
                          FOCUS_RING,
                        )}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <Icon className="size-5 text-[#8ab4f8]" aria-hidden="true" />
                          {active ? (
                            <span className="text-[9px] font-bold uppercase text-[#8ab4f8]">
                              Filter
                            </span>
                          ) : null}
                        </span>
                        <span className="mt-1.5 block text-2xl font-bold tabular-nums leading-none text-ink">
                          {formatCount(card.value)}
                        </span>
                        <span className="mt-1 block text-xs font-bold text-ink">
                          {card.label}
                        </span>
                        <span className="mt-0.5 block text-[10px] leading-snug text-ink-subtle">
                          {card.caption}
                        </span>
                      </button>
                    </li>
                  )
                })}

                <li>
                  <Link
                    to="/drafts"
                    className={cn(
                      'flex h-full flex-col rounded-card border border-line/70 bg-surface p-3.5 text-left transition-colors hover:border-brand/50 hover:bg-surface-hover',
                      FOCUS_RING,
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <FileText className="size-5 text-[#ffd166]" aria-hidden="true" />
                      <span className="text-[9px] font-bold uppercase text-[#ffd166]">
                        Separate
                      </span>
                    </span>
                    <span className="mt-1.5 block text-2xl font-bold tabular-nums leading-none text-ink">
                      {draftsCount === null ? '—' : formatCount(draftsCount)}
                    </span>
                    <span className="mt-1 block text-xs font-bold text-ink">Drafts</span>
                    <span className="mt-0.5 block text-[10px] leading-snug text-ink-subtle">
                      Drafts পেজে খোলা হবে
                    </span>
                  </Link>
                </li>
              </ul>
              {draftsCount === null ? (
                <p className="mt-2 text-[10px] text-ink-subtle">
                  Draft count পড়া যায়নি — “—” মানে অজানা, শূন্য নয়।
                </p>
              ) : null}
            </section>

            <section
              aria-labelledby="my-posts-filters-title"
              className="rounded-card border border-line/70 bg-surface p-4"
            >
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2
                    id="my-posts-filters-title"
                    className="flex items-center gap-2 text-sm font-bold text-ink"
                  >
                    <Filter className="size-4 text-[#8ab4f8]" aria-hidden="true" />
                    Search &amp; Filters
                  </h2>
                  <p className="mt-0.5 text-[10px] text-ink-subtle">
                    Search, filters and sorting এই পেজের নিজের পোস্টের মধ্যেই সীমাবদ্ধ।
                  </p>
                </div>
                <p className="text-[11px] font-medium text-ink-muted" aria-live="polite">
                  {formatCount(filtered.length)} of {formatCount(total)} posts
                </p>
              </div>

              <label htmlFor="my-posts-search" className="sr-only">
                Search your posts by title, body, category or tags
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
                  aria-hidden="true"
                />
                <Input
                  id="my-posts-search"
                  data-testid="my-posts-search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search title, body, category or tags…"
                  className="pl-10 pr-10"
                  autoComplete="off"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="সার্চ মুছুন"
                    className={cn(
                      'absolute right-2 top-1/2 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-md text-ink-subtle transition-colors hover:bg-surface-hover hover:text-ink',
                      FOCUS_RING,
                    )}
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1">
                  <label
                    htmlFor="my-posts-status"
                    className="block text-[10px] font-semibold uppercase tracking-wide text-ink-subtle"
                  >
                    Status
                  </label>
                  <Select
                    id="my-posts-status"
                    data-testid="my-posts-status"
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
                    className="h-10 text-xs"
                  >
                    {STATUS_FILTERS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="my-posts-visibility"
                    className="block text-[10px] font-semibold uppercase tracking-wide text-ink-subtle"
                  >
                    Visibility
                  </label>
                  <Select
                    id="my-posts-visibility"
                    data-testid="my-posts-visibility"
                    value={visibilityFilter}
                    onChange={(event) =>
                      setVisibilityFilter(event.target.value as 'all' | Visibility)
                    }
                    className="h-10 text-xs"
                  >
                    <option value="all">All visibilities</option>
                    {VISIBILITY_OPTIONS.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="my-posts-category"
                    className="block text-[10px] font-semibold uppercase tracking-wide text-ink-subtle"
                  >
                    Category
                  </label>
                  <Select
                    id="my-posts-category"
                    data-testid="my-posts-category"
                    value={categoryFilter}
                    onChange={(event) => setCategoryFilter(event.target.value)}
                    className="h-10 text-xs"
                  >
                    <option value="all">All categories</option>
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="my-posts-date"
                    className="block text-[10px] font-semibold uppercase tracking-wide text-ink-subtle"
                  >
                    Date
                  </label>
                  <Select
                    id="my-posts-date"
                    data-testid="my-posts-date"
                    value={dateFilter}
                    onChange={(event) => setDateFilter(event.target.value as DateFilter)}
                    className="h-10 text-xs"
                  >
                    {DATE_FILTERS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="my-posts-media"
                    className="block text-[10px] font-semibold uppercase tracking-wide text-ink-subtle"
                  >
                    Media
                  </label>
                  <Select
                    id="my-posts-media"
                    data-testid="my-posts-media"
                    value={mediaFilter}
                    onChange={(event) => setMediaFilter(event.target.value as MediaFilter)}
                    className="h-10 text-xs"
                  >
                    {MEDIA_FILTERS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="my-posts-sort"
                    className="block text-[10px] font-semibold uppercase tracking-wide text-ink-subtle"
                  >
                    Sort
                  </label>
                  <Select
                    id="my-posts-sort"
                    data-testid="my-posts-sort"
                    value={sort}
                    onChange={(event) => setSort(event.target.value as SortKey)}
                    className="h-10 text-xs"
                  >
                    {SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              {activeChips.length > 0 ? (
                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line/60 pt-3">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
                    Active:
                  </span>
                  {activeChips.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={chip.onRemove}
                      className={cn(
                        'inline-flex cursor-pointer items-center gap-1 rounded-full border border-brand/40 bg-brand-soft/30 px-2.5 py-1 text-[10px] font-semibold text-[#8ab4f8] transition-colors hover:bg-brand-soft/50',
                        FOCUS_RING,
                      )}
                      aria-label={`${chip.label} ফিল্টার সরান`}
                    >
                      {chip.label}
                      <X className="size-3" aria-hidden="true" />
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={clearFilters}
                    className={cn(
                      'ml-auto inline-flex cursor-pointer items-center gap-1 rounded-control px-2.5 py-1 text-[10px] font-semibold text-[#ff9aa9] transition-colors hover:bg-danger-soft',
                      FOCUS_RING,
                    )}
                  >
                    Clear filters
                  </button>
                </div>
              ) : null}
            </section>

            <section aria-labelledby="my-posts-list-title" className="space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-2 px-0.5">
                <div>
                  <h2
                    id="my-posts-list-title"
                    className="text-sm font-bold text-ink"
                  >
                    Your Posts
                  </h2>
                  <p className="mt-0.5 text-[10px] text-ink-subtle">
                    প্রতিটি কার্ডে View, Edit, Archive/Delete ও visibility ব্যবস্থাপনা আছে।
                  </p>
                </div>
                {filtered.length > 0 ? (
                  <span className="text-[10px] font-semibold text-ink-subtle">
                    Showing {formatCount(visible.length)} of {formatCount(filtered.length)}
                  </span>
                ) : null}
              </div>

              {filtered.length === 0 ? (
                total === 0 ? (
                  <EmptyState
                    icon={Inbox}
                    title="You haven't created any posts yet."
                    body="Create your first post to start sharing your learning and productivity updates."
                    action={
                      <div className="flex flex-wrap justify-center gap-2">
                        <Link to="/create" className={buttonClasses({ size: 'sm' })}>
                          <Plus className="size-4" aria-hidden="true" /> Create Post
                        </Link>
                        {draftsCount !== null && draftsCount > 0 ? (
                          <Link
                            to="/drafts"
                            className={buttonClasses({ variant: 'outline', size: 'sm' })}
                          >
                            Drafts দেখুন
                          </Link>
                        ) : null}
                      </div>
                    }
                  />
                ) : (
                  <EmptyState
                    icon={Search}
                    title={
                      query.trim()
                        ? 'No posts match your search.'
                        : 'No posts match these filters.'
                    }
                    body="Try another keyword or clear the active filters. Your other posts are still available."
                    action={
                      <Button variant="outline" size="sm" onClick={clearFilters}>
                        <X className="size-3.5" aria-hidden="true" /> Clear filters
                      </Button>
                    }
                  />
                )
              ) : (
                <>
                  <div className="space-y-3" data-testid="my-posts-list">
                    {visible.map((post) => {
                      const status = postStatus(post, now)
                      return (
                        <div
                          key={post.id}
                          data-testid={`my-post-${post.id}`}
                          data-post-id={post.id}
                          className="space-y-1.5"
                        >
                          <div className="flex flex-wrap items-center gap-1.5 px-1">
                            <Badge tone={status.tone}>{status.label}</Badge>
                            {post.editedAt ? (
                              <span className="inline-flex items-center gap-1 text-[10px] text-ink-subtle">
                                <Clock className="size-3" aria-hidden="true" />
                                Updated {formatRelativeTime(post.editedAt)}
                              </span>
                            ) : null}
                            <span className="ml-auto flex items-center gap-1">
                              <Link
                                to={`/feed?post=${post.id}`}
                                className={cn(
                                  'inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-semibold text-[#8ab4f8] transition-colors hover:bg-brand-soft/30',
                                  FOCUS_RING,
                                )}
                              >
                                <Eye className="size-3.5" aria-hidden="true" /> View
                              </Link>
                              <Link
                                to={`/create?edit=${post.id}`}
                                className={cn(
                                  'inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-semibold text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink',
                                  FOCUS_RING,
                                )}
                              >
                                <Pencil className="size-3.5" aria-hidden="true" /> Edit
                              </Link>
                            </span>
                          </div>

                          <PostCard
                            postId={post.id}
                            authorName={post.authorName}
                            authorRole={post.authorRole}
                            authorId={post.authorId}
                            title={post.title}
                            body={post.body}
                            visibility={post.visibility}
                            createdAt={post.createdAt}
                            likeCount={post.likeCount}
                            commentCount={post.commentCount}
                            viewCount={post.viewCount ?? 0}
                            tags={post.tags}
                            imageUrls={post.imageUrls}
                            imageAlts={post.imageAlts}
                            attachments={post.attachments}
                            video={post.video}
                            reaction={post.myReaction ?? null}
                            reactionCounts={post.reactionCounts}
                            saved={snapshot?.savedIds.includes(post.id) ?? false}
                            hidden={snapshot?.hiddenIds.includes(post.id) ?? false}
                            onAction={handleCardAction}
                            onCommentsChanged={handleCommentsChanged}
                            isPinned={post.isPinned}
                            isFeatured={post.isFeatured}
                            isArchived={post.isArchived}
                            scheduledAt={post.scheduledAt}
                            expiresAt={post.expiresAt}
                            audienceUserIds={post.audienceUserIds}
                            editedAt={post.editedAt}
                            highlight={query.trim()}
                            canEdit={post.authorId === user.id}
                            canDelete={post.authorId === user.id}
                            canAdmin={false}
                            canReport={false}
                            canCopy={
                              post.visibility === 'public' || post.visibility === 'unlisted'
                            }
                            canShare={false}
                          />
                        </div>
                      )
                    })}
                  </div>

                  <div className="flex flex-col items-center gap-2 py-2">
                    {hasMore ? (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setPaging({ key: filterKey, count: visibleCount + PAGE_SIZE })
                          }
                        >
                          Load more posts
                        </Button>
                        <span className="text-[10px] text-ink-subtle">
                          {formatCount(filtered.length - visible.length)} more available
                        </span>
                      </>
                    ) : (
                      <span className="flex items-center gap-1.5 text-[10px] text-ink-subtle">
                        <CheckCircle2 className="size-3.5" aria-hidden="true" />
                        সব মিলিয়ে {formatCount(filtered.length)}টি পোস্ট দেখানো হয়েছে।
                      </span>
                    )}
                  </div>
                </>
              )}
            </section>
          </>
        )}
      </div>

      <Modal
        open={deleteTarget !== null}
        onClose={() => {
          if (deletingRef.current) return
          setDeleteTarget(null)
          setDeleteError(null)
        }}
        title="Delete this post?"
        description="এটি soft delete — পোস্ট ফিড ও সার্চ থেকে সরবে, কিন্তু ডেটাবেসে deleted marker হিসেবে থাকবে। অ্যাডমিন প্রয়োজনে restore করতে পারে।"
        footer={
          <>
            <Button
              variant="ghost"
              size="sm"
              disabled={deleting}
              onClick={() => {
                setDeleteTarget(null)
                setDeleteError(null)
              }}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={deleting}
              onClick={confirmDelete}
              data-testid="confirm-delete-post"
            >
              <Trash2 className="size-4" aria-hidden="true" />
              {deleting ? 'Deleting…' : 'Delete Post'}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="line-clamp-3 rounded-control border border-line bg-surface-raised px-3.5 py-3 text-sm text-ink">
            {deleteTarget?.title}
          </p>
          <p className="flex items-start gap-2 rounded-control border border-warning/40 bg-warning-soft/10 px-3 py-2 text-xs leading-relaxed text-[#ffd166]">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            এই কাজটি ফিড থেকে পোস্ট সরিয়ে দেবে। Comments ও reactions deletion/retention
            policy অনুযায়ী সংরক্ষিত থাকবে; restore শুধু authorized admin করতে পারবে।
          </p>
          {deleteError ? (
            <p role="alert" className="rounded-control border border-danger/40 bg-danger-soft px-3 py-2 text-xs text-[#ffb3c1]">
              {deleteError}
            </p>
          ) : null}
        </div>
      </Modal>
    </AppShell>
  )
}

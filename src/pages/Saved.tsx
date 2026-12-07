/*
 * 15_Student_Dashboard.md — Part 4 (Saved Posts)
 *
 * The saved-post relationship already exists in the demo store (a list of ids,
 * newest saved first). This page shapes that relationship into a searchable,
 * filterable collection without creating another bookmark system.
 *
 * A bookmark does not grant access: every card is re-checked through
 * `canSeePost()` before it is listed. Inaccessible, deleted or restricted posts
 * are omitted rather than rendered as placeholders.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  Bookmark,
  BookmarkMinus,
  CheckCircle2,
  Compass,
  Filter,
  Inbox,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { PostCard, type PostCardAction } from '@/components/feed/PostCard'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button, buttonClasses } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/state'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  commentStore,
  hiddenPostStore,
  postStore,
  savedCommentStore,
  savedPostStore,
  setReaction,
  toggleHiddenPost,
  toggleSavedComment,
  toggleSavedPost,
} from '@/lib/demo-store'
import { htmlToPlainText } from '@/lib/sanitize'
import { canSeePost, type VisibilityContext } from '@/lib/visibility'
import { cn, formatCount } from '@/lib/utils'
import {
  VISIBILITY_LABEL,
  type Comment,
  type Post,
  type ReactionKind,
  type User,
  type Visibility,
} from '@/types'

const PAGE_SIZE = 6
const EMPTY_POSTS: Post[] = []
const EMPTY_COMMENTS: Comment[] = []
const EMPTY_IDS: string[] = []
const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-canvas'

type Loadable<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error' }

type MediaFilter = 'all' | 'images' | 'attachments'
type SavedSort = 'recent' | 'oldest' | 'published-new' | 'published-old'

interface SavedSnapshot {
  /** Authorised posts only, in newest-saved-first store order. */
  savedPosts: Post[]
  savedIds: string[]
  hiddenIds: string[]
  savedComments: Comment[]
}

const MEDIA_FILTERS: Array<{ value: MediaFilter; label: string }> = [
  { value: 'all', label: 'All posts' },
  { value: 'images', label: 'With images' },
  { value: 'attachments', label: 'With attachments' },
]

const SORT_OPTIONS: Array<{ value: SavedSort; label: string }> = [
  { value: 'recent', label: 'Recently Saved' },
  { value: 'oldest', label: 'Oldest Saved' },
  { value: 'published-new', label: 'Newest Published' },
  { value: 'published-old', label: 'Oldest Published' },
]

const MEDIA_LABEL: Record<MediaFilter, string> = {
  all: 'All posts',
  images: 'With images',
  attachments: 'With attachments',
}

const SORT_LABEL: Record<SavedSort, string> = {
  recent: 'Recently Saved',
  oldest: 'Oldest Saved',
  'published-new': 'Newest Published',
  'published-old': 'Oldest Published',
}

function readSnapshot(user: User): SavedSnapshot {
  const savedIds = Array.from(new Set(savedPostStore.list()))
  const postsById = new Map(postStore.list().map((post) => [post.id, post]))
  const ctx: VisibilityContext = {
    user,
    isAdmin: user.role === 'admin',
    viaDirectLink: true,
  }

  const savedPosts = savedIds
    .map((id) => postsById.get(id))
    .filter((post): post is Post => Boolean(post))
    .filter((post) => canSeePost(post, ctx))

  const savedCommentIds = new Set(savedCommentStore.list())
  const commentsById = new Map(commentStore.list().map((comment) => [comment.id, comment]))
  const savedComments = Array.from(savedCommentIds)
    .map((id) => commentsById.get(id))
    .filter((comment): comment is Comment => Boolean(comment))
    .filter((comment) => !comment.deletedAt)

  return {
    savedPosts,
    savedIds,
    hiddenIds: hiddenPostStore.list(),
    savedComments,
  }
}

function fallbackCopyText(text: string): boolean {
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  let copied = false
  try {
    copied = document.execCommand('copy')
  } catch {
    copied = false
  }
  document.body.removeChild(textarea)
  return copied
}

function LoadingSaved() {
  return (
    <div className="space-y-5" role="status" aria-label="Saved Posts লোড হচ্ছে">
      <div className="space-y-2.5">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-3 w-64 max-w-full" />
      </div>

      <div className="rounded-card border border-line/70 bg-surface p-4">
        <Skeleton className="h-10 w-full rounded-control" />
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 4 }).map((_, index) => (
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

export default function SavedPage() {
  const { user, accounts } = useAuth()
  const navigate = useNavigate()

  const [snapshotState, setSnapshotState] = useState<Loadable<SavedSnapshot>>({
    status: 'loading',
  })
  const [reloadToken, setReloadToken] = useState(0)

  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [authorFilter, setAuthorFilter] = useState('all')
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>('all')
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | Visibility>('all')
  const [sort, setSort] = useState<SavedSort>('recent')
  const [paging, setPaging] = useState<{ key: string; count: number }>({
    key: '',
    count: PAGE_SIZE,
  })

  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)

  const snapshot = snapshotState.status === 'ready' ? snapshotState.data : null
  const savedPosts = snapshot?.savedPosts ?? EMPTY_POSTS
  const savedIds = snapshot?.savedIds ?? EMPTY_IDS
  const savedComments = snapshot?.savedComments ?? EMPTY_COMMENTS
  const hiddenIds = snapshot?.hiddenIds ?? EMPTY_IDS

  const identities = useMemo(
    () =>
      new Map(
        accounts.map((account) => [
          account.id,
          {
            name: account.name,
            avatarUrl: account.avatarUrl,
          },
        ]),
      ),
    [accounts],
  )

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 4_500)
    return () => window.clearTimeout(timer)
  }, [notice])

  const refreshSnapshot = useCallback(() => {
    if (!user) return
    try {
      setSnapshotState({ status: 'ready', data: readSnapshot(user) })
    } catch (error) {
      console.error('[Saved] failed to refresh saved posts', error)
      setSnapshotState({ status: 'error' })
    }
  }, [user])

  useEffect(() => {
    if (!user) return
    let cancelled = false
    // The demo store is synchronous; one deferred tick gives the loading state
    // a real render without inventing network latency.
    const timer = window.setTimeout(() => {
      if (cancelled) return
      try {
        setSnapshotState({ status: 'ready', data: readSnapshot(user) })
      } catch (error) {
        console.error('[Saved] failed to load saved posts', error)
        setSnapshotState({ status: 'error' })
      }
    }, 0)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [user, reloadToken])

  // Keep the collection in step with saves/removes in another tab.
  useEffect(() => {
    if (!user) return
    const onStorage = (event: StorageEvent) => {
      if (
        event.key === null ||
        event.key === 'btl.saved-post-ids' ||
        event.key === 'btl.saved-comment-ids' ||
        event.key === 'btl.posts' ||
        event.key === 'btl.comments' ||
        event.key === 'btl.hidden-post-ids'
      ) {
        refreshSnapshot()
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [user, refreshSnapshot])

  const retry = () => {
    setSnapshotState({ status: 'loading' })
    setReloadToken((token) => token + 1)
  }

  const categories = useMemo(
    () =>
      Array.from(new Set(savedPosts.map((post) => post.category).filter(Boolean)))
        .filter((value): value is string => Boolean(value))
        .sort((a, b) => a.localeCompare(b, 'bn')),
    [savedPosts],
  )

  const authors = useMemo(() => {
    const names = new Map<string, string>()
    for (const post of savedPosts) {
      if (!names.has(post.authorId)) names.set(post.authorId, post.authorName)
    }
    return [...names.entries()].sort((a, b) => a[1].localeCompare(b[1], 'bn'))
  }, [savedPosts])

  const visibilities = useMemo(() => {
    const present = new Set(savedPosts.map((post) => post.visibility))
    return (Object.entries(VISIBILITY_LABEL) as Array<[Visibility, string]>).filter(
      ([value]) => present.has(value),
    )
  }, [savedPosts])

  const savedIndex = useMemo(
    () => new Map(savedIds.map((id, index) => [id, index])),
    [savedIds],
  )

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const byPublishedNewest = (a: Post, b: Post) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()

    return savedPosts
      .filter((post) => {
        if (categoryFilter !== 'all' && post.category !== categoryFilter) return false
        if (authorFilter !== 'all' && post.authorId !== authorFilter) return false
        if (visibilityFilter !== 'all' && post.visibility !== visibilityFilter) return false
        if (mediaFilter === 'images' && !(post.imageUrls?.length ?? 0)) return false
        if (mediaFilter === 'attachments' && !(post.attachments?.length ?? 0)) return false

        if (needle) {
          const haystack = [
            post.title,
            htmlToPlainText(post.body),
            post.authorName,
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
        const aSaved = savedIndex.get(a.id) ?? Number.MAX_SAFE_INTEGER
        const bSaved = savedIndex.get(b.id) ?? Number.MAX_SAFE_INTEGER
        switch (sort) {
          case 'oldest':
            return bSaved - aSaved || a.id.localeCompare(b.id)
          case 'published-new':
            return byPublishedNewest(a, b) || aSaved - bSaved
          case 'published-old':
            return -byPublishedNewest(a, b) || aSaved - bSaved
          default:
            return aSaved - bSaved || a.id.localeCompare(b.id)
        }
      })
  }, [
    savedPosts,
    savedIndex,
    query,
    categoryFilter,
    authorFilter,
    visibilityFilter,
    mediaFilter,
    sort,
  ])

  const filterKey = [
    query,
    categoryFilter,
    authorFilter,
    visibilityFilter,
    mediaFilter,
    sort,
  ].join('\u0000')

  const visibleCount = paging.key === filterKey ? paging.count : PAGE_SIZE
  const visible = filtered.slice(0, visibleCount)
  const hasMore = visibleCount < filtered.length

  const clearFilters = () => {
    setQuery('')
    setCategoryFilter('all')
    setAuthorFilter('all')
    setVisibilityFilter('all')
    setMediaFilter('all')
    setSort('recent')
  }

  const copyLink = useCallback((postId: string) => {
    const url = `${window.location.origin}/feed?post=${postId}`
    const success = () =>
      setNotice({ tone: 'success', text: 'পোস্টের লিংক কপি হয়েছে।' })
    const failure = () =>
      setNotice({ tone: 'error', text: 'লিংক কপি করা যায়নি — আবার চেষ্টা করুন।' })

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(success, () => {
        if (fallbackCopyText(url)) success()
        else failure()
      })
    } else if (fallbackCopyText(url)) {
      success()
    } else {
      failure()
    }
  }, [])

  const removeSavedPost = useCallback(
    (postId: string) => {
      if (!user) return
      const current = savedPostStore.list()
      if (!current.includes(postId)) {
        setNotice({ tone: 'error', text: 'পোস্টটি আর Saved Posts-এ নেই।' })
        refreshSnapshot()
        return
      }

      toggleSavedPost(postId, user ? { id: user.id, name: user.name } : undefined)
      const after = savedPostStore.list()
      if (after.includes(postId)) {
        setNotice({
          tone: 'error',
          text: 'Saved Posts থেকে সরানো যায়নি — আবার চেষ্টা করুন।',
        })
        refreshSnapshot()
        return
      }

      refreshSnapshot()
      setNotice({
        tone: 'success',
        text: 'পোস্টটি Saved Posts থেকে সরানো হয়েছে। মূল পোস্ট অপরিবর্তিত আছে।',
      })
    },
    [refreshSnapshot, user],
  )

  const handleCardAction = useCallback(
    (action: PostCardAction, postId: string, reaction?: ReactionKind | null) => {
      if (!user) return
      const post = savedPosts.find((item) => item.id === postId)

      if (action === 'like' || action === 'react') {
        const kind =
          action === 'like'
            ? post?.myReaction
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
        removeSavedPost(postId)
        return
      }

      if (action === 'hide') {
        const hidden = toggleHiddenPost(postId)
        refreshSnapshot()
        setNotice({
          tone: 'success',
          text: hidden
            ? 'পোস্টটি ফিড থেকে লুকানো হয়েছে; Saved Posts-এ থাকবে।'
            : 'পোস্টটি আবার ফিডে দেখা যাবে।',
        })
        return
      }

      if (action === 'copy' || action === 'share') {
        if (post?.visibility !== 'public' && post?.visibility !== 'unlisted') return
        copyLink(postId)
        return
      }

      if (action === 'edit') {
        if (post?.authorId !== user.id) return
        navigate(`/create?edit=${postId}`)
        return
      }

      if (action === 'duplicate') {
        if (post?.authorId !== user.id) return
        navigate(`/create?duplicate=${postId}`)
      }
    },
    [copyLink, navigate, refreshSnapshot, removeSavedPost, savedPosts, user],
  )

  const handleCommentsChanged = useCallback(() => {
    refreshSnapshot()
  }, [refreshSnapshot])

  const removeSavedComment = useCallback(
    (commentId: string) => {
      const current = savedCommentStore.list()
      if (!current.includes(commentId)) {
        setNotice({ tone: 'error', text: 'কমেন্টটি আর Saved Comments-এ নেই।' })
        refreshSnapshot()
        return
      }

      toggleSavedComment(commentId)
      if (savedCommentStore.list().includes(commentId)) {
        setNotice({
          tone: 'error',
          text: 'Saved Comments থেকে সরানো যায়নি — আবার চেষ্টা করুন।',
        })
        refreshSnapshot()
        return
      }

      refreshSnapshot()
      setNotice({
        tone: 'success',
        text: 'কমেন্টটি Saved Comments থেকে সরানো হয়েছে। মূল কমেন্ট অপরিবর্তিত আছে।',
      })
    },
    [refreshSnapshot],
  )

  if (!user) return null

  const activeChips: Array<{ key: string; label: string; onRemove: () => void }> = []
  if (query.trim()) {
    activeChips.push({
      key: 'query',
      label: `Search: “${query.trim()}”`,
      onRemove: () => setQuery(''),
    })
  }
  if (categoryFilter !== 'all') {
    activeChips.push({
      key: 'category',
      label: `Category: ${categoryFilter}`,
      onRemove: () => setCategoryFilter('all'),
    })
  }
  if (authorFilter !== 'all') {
    const authorName = authors.find(([id]) => id === authorFilter)?.[1] ?? authorFilter
    activeChips.push({
      key: 'author',
      label: `Author: ${authorName}`,
      onRemove: () => setAuthorFilter('all'),
    })
  }
  if (visibilityFilter !== 'all') {
    activeChips.push({
      key: 'visibility',
      label: `Visibility: ${VISIBILITY_LABEL[visibilityFilter]}`,
      onRemove: () => setVisibilityFilter('all'),
    })
  }
  if (mediaFilter !== 'all') {
    activeChips.push({
      key: 'media',
      label: `Media: ${MEDIA_LABEL[mediaFilter]}`,
      onRemove: () => setMediaFilter('all'),
    })
  }
  if (sort !== 'recent') {
    activeChips.push({
      key: 'sort',
      label: `Sort: ${SORT_LABEL[sort]}`,
      onRemove: () => setSort('recent'),
    })
  }

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-3xl space-y-5">
        <header className="rounded-card border border-line/70 bg-surface p-5 shadow-card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-ink-subtle">
                Student Dashboard · Saved Posts
              </p>
              <h1 className="mt-1 flex flex-wrap items-center gap-2 text-xl font-bold tracking-tight text-ink">
                <Bookmark className="size-5 text-[#8ab4f8]" aria-hidden="true" />
                Saved Posts
                {snapshotState.status === 'ready' ? (
                  <Badge tone="brand" data-testid="saved-count">
                    {formatCount(savedPosts.length)}
                  </Badge>
                ) : null}
              </h1>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-ink-muted">
                Find and revisit posts you have saved.
              </p>
              <p className="mt-1 max-w-xl text-[11px] leading-relaxed text-ink-subtle">
                A bookmark does not grant extra access — every post is re-checked against its
                current visibility and deletion state.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/my-posts" className={buttonClasses({ variant: 'outline', size: 'sm' })}>
                My Posts
              </Link>
              <Link to="/feed" className={buttonClasses({ size: 'sm' })}>
                Back to Feed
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
              className={cn(
                'shrink-0 cursor-pointer rounded-md p-0.5 hover:bg-surface-hover',
                FOCUS_RING,
              )}
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        {snapshotState.status === 'loading' ? (
          <LoadingSaved />
        ) : snapshotState.status === 'error' ? (
          <div
            role="alert"
            className="rounded-card border border-danger/30 bg-danger-soft/10 p-6 text-center"
          >
            <AlertCircle className="mx-auto size-8 text-[#ff9aa9]" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-ink">
              We couldn&apos;t load your saved posts. Please try again.
            </p>
            <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-ink-muted">
              localStorage থেকে Saved Posts পড়া যায়নি। Retry করলে আবার চেষ্টা করা হবে।
            </p>
            <Button variant="outline" size="sm" className="mt-4" onClick={retry}>
              <RefreshCw className="size-3.5" aria-hidden="true" /> Retry
            </Button>
          </div>
        ) : (
          <>
            <section
              aria-labelledby="saved-filters-title"
              className="rounded-card border border-line/70 bg-surface p-4"
            >
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2
                    id="saved-filters-title"
                    className="flex items-center gap-2 text-sm font-bold text-ink"
                  >
                    <Filter className="size-4 text-[#8ab4f8]" aria-hidden="true" />
                    Search &amp; Filters
                  </h2>
                  <p className="mt-0.5 text-[10px] text-ink-subtle">
                    Search and filters only look inside your authorised saved collection.
                  </p>
                </div>
                <p className="text-[11px] font-medium text-ink-muted" aria-live="polite">
                  {formatCount(filtered.length)} of {formatCount(savedPosts.length)} saved posts
                </p>
              </div>

              <label htmlFor="saved-search" className="sr-only">
                Search saved posts by title, body, author, category or tags
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
                  aria-hidden="true"
                />
                <Input
                  id="saved-search"
                  data-testid="saved-search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search saved posts…"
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
                    htmlFor="saved-category"
                    className="block text-[10px] font-semibold uppercase tracking-wide text-ink-subtle"
                  >
                    Category
                  </label>
                  <Select
                    id="saved-category"
                    data-testid="saved-category"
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
                    htmlFor="saved-author"
                    className="block text-[10px] font-semibold uppercase tracking-wide text-ink-subtle"
                  >
                    Author
                  </label>
                  <Select
                    id="saved-author"
                    data-testid="saved-author"
                    value={authorFilter}
                    onChange={(event) => setAuthorFilter(event.target.value)}
                    className="h-10 text-xs"
                  >
                    <option value="all">All authors</option>
                    {authors.map(([id, name]) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="saved-visibility"
                    className="block text-[10px] font-semibold uppercase tracking-wide text-ink-subtle"
                  >
                    Visibility
                  </label>
                  <Select
                    id="saved-visibility"
                    data-testid="saved-visibility"
                    value={visibilityFilter}
                    onChange={(event) =>
                      setVisibilityFilter(event.target.value as 'all' | Visibility)
                    }
                    className="h-10 text-xs"
                  >
                    <option value="all">All visibilities</option>
                    {visibilities.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="saved-media"
                    className="block text-[10px] font-semibold uppercase tracking-wide text-ink-subtle"
                  >
                    Media
                  </label>
                  <Select
                    id="saved-media"
                    data-testid="saved-media"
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
                    htmlFor="saved-sort"
                    className="block text-[10px] font-semibold uppercase tracking-wide text-ink-subtle"
                  >
                    Sort
                  </label>
                  <Select
                    id="saved-sort"
                    data-testid="saved-sort"
                    value={sort}
                    onChange={(event) => setSort(event.target.value as SavedSort)}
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

            <section aria-labelledby="saved-list-title" className="space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-2 px-0.5">
                <div>
                  <h2 id="saved-list-title" className="text-sm font-bold text-ink">
                    Your Saved Posts
                  </h2>
                  <p className="mt-0.5 text-[10px] text-ink-subtle">
                    Removing a bookmark never deletes or changes the original post.
                  </p>
                </div>
                {filtered.length > 0 ? (
                  <span className="text-[10px] font-semibold text-ink-subtle">
                    Showing {formatCount(visible.length)} of {formatCount(filtered.length)}
                  </span>
                ) : null}
              </div>

              {filtered.length === 0 ? (
                savedPosts.length === 0 ? (
                  savedIds.length > 0 ? (
                    <EmptyState
                      icon={Inbox}
                      title="No saved posts are currently available."
                      body="Saved posts you can no longer access stay hidden. The original posts were not changed."
                      action={
                        <Link
                          to="/feed"
                          data-testid="saved-empty-feed-link"
                          className={buttonClasses({ size: 'sm' })}
                        >
                          <Compass className="size-4" aria-hidden="true" /> Go to Feed
                        </Link>
                      }
                    />
                  ) : (
                    <EmptyState
                      icon={Inbox}
                      title="No saved posts yet."
                      body="Save useful posts from the feed to find them here later."
                      action={
                        <Link
                          to="/feed"
                          data-testid="saved-empty-feed-link"
                          className={buttonClasses({ size: 'sm' })}
                        >
                          <Compass className="size-4" aria-hidden="true" /> Go to Feed
                        </Link>
                      }
                    />
                  )
                ) : (
                  <EmptyState
                    icon={Search}
                    title={
                      query.trim()
                        ? 'No saved posts match your search.'
                        : 'No saved posts match these filters.'
                    }
                    body="Try a different keyword or clear your filters."
                    action={
                      <Button variant="outline" size="sm" onClick={clearFilters}>
                        <X className="size-3.5" aria-hidden="true" /> Clear filters
                      </Button>
                    }
                  />
                )
              ) : (
                <>
                  <div className="space-y-3" data-testid="saved-posts-list">
                    {visible.map((post) => (
                      <div
                        key={post.id}
                        data-testid={`saved-post-${post.id}`}
                        data-post-id={post.id}
                        className="space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center gap-1.5 px-1">
                          <Badge tone="brand">
                            <Bookmark className="size-3" aria-hidden="true" /> Saved
                          </Badge>
                          {post.category ? (
                            <span className="rounded-full border border-line/70 px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
                              {post.category}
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
                              <Compass className="size-3.5" aria-hidden="true" /> Open
                            </Link>
                            <button
                              type="button"
                              onClick={() => removeSavedPost(post.id)}
                              aria-label={`${post.title} — Saved Posts থেকে সরান`}
                              className={cn(
                                'inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-semibold text-[#ff9aa9] transition-colors hover:bg-danger-soft',
                                FOCUS_RING,
                              )}
                            >
                              <BookmarkMinus className="size-3.5" aria-hidden="true" /> Remove
                            </button>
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
                          saved
                          hidden={hiddenIds.includes(post.id)}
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
                          canEdit={false}
                          canDelete={false}
                          canAdmin={false}
                          canReport={false}
                          canCopy={
                            post.visibility === 'public' || post.visibility === 'unlisted'
                          }
                          canShare={false}
                        />
                      </div>
                    ))}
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
                          Load more saved posts
                        </Button>
                        <span className="text-[10px] text-ink-subtle">
                          {formatCount(filtered.length - visible.length)} more available
                        </span>
                      </>
                    ) : (
                      <span className="flex items-center gap-1.5 text-[10px] text-ink-subtle">
                        <CheckCircle2 className="size-3.5" aria-hidden="true" />
                        সব মিলিয়ে {formatCount(filtered.length)}টি সেভ করা পোস্ট দেখানো হয়েছে।
                      </span>
                    )}
                  </div>
                </>
              )}
            </section>

            {savedComments.length > 0 ? (
              <section aria-labelledby="saved-comments-title" className="space-y-2">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <h2
                    id="saved-comments-title"
                    className="flex items-center gap-2 text-sm font-bold text-ink"
                  >
                    <Bookmark className="size-4 text-[#8ab4f8]" aria-hidden="true" />
                    Saved Comments
                    <span className="text-xs font-semibold text-ink-subtle">
                      ({savedComments.length})
                    </span>
                  </h2>
                  <span className="text-[10px] text-ink-subtle">
                    পোস্টের বাইরের আলাদা সেভ করা কমেন্ট
                  </span>
                </div>
                <ul
                  className="divide-y divide-line/60 overflow-hidden rounded-card border border-line/70 bg-surface"
                  data-testid="saved-comments-list"
                >
                  {savedComments.map((comment) => {
                    const identity = identities.get(comment.authorId)
                    const name = identity?.name ?? comment.authorName
                    return (
                      <li key={comment.id} className="flex items-start gap-3 p-3">
                        <Avatar
                          name={name}
                          src={identity?.avatarUrl}
                          size="sm"
                          className="shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-ink">
                            {name}
                            <span className="text-[10px] font-normal text-ink-subtle">
                              {' '}
                              ·{' '}
                              <time dateTime={comment.createdAt}>
                                {comment.createdAt
                                  ? new Date(comment.createdAt).toLocaleDateString('bn-BD')
                                  : ''}
                              </time>
                            </span>
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-xs text-ink-muted">
                            {htmlToPlainText(comment.body)}
                          </p>
                          <Link
                            to={`/feed?post=${comment.postId}`}
                            className="mt-1 inline-flex text-[10px] font-semibold text-[#8ab4f8] transition-colors hover:underline"
                          >
                            মূল পোস্টে দেখুন →
                          </Link>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeSavedComment(comment.id)}
                          aria-label="সেভ করা কমেন্ট সরান"
                          title="সেভ করা কমেন্ট সরান"
                          data-testid="unsave-comment"
                          className={cn(
                            'grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-ink-subtle transition-colors hover:bg-danger-soft hover:text-[#ff9aa9]',
                            FOCUS_RING,
                          )}
                        >
                          <X className="size-4" aria-hidden="true" />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ) : null}
          </>
        )}
      </div>
    </AppShell>
  )
}

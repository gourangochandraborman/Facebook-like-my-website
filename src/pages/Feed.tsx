import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { recordSearch } from '@/lib/search'
import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Flame,
  Image as ImageIcon,
  PenLine,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useSettings } from '@/context/SettingsContext'
import { AppShell } from '@/components/layout/AppShell'
import { PostCard, type PostCardAction } from '@/components/feed/PostCard'
import { EmptyState, ErrorState } from '@/components/ui/state'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { buttonClasses } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Modal } from '@/components/ui/modal'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  addReport,
  commentStore,
  hiddenPostStore,
  isCommentDeleted,
  isCommentHidden,
  logSecurityEvent,
  postStore,
  recordPostViews,
  reportStore,
  savedPostStore,
  setReaction,
  toggleHiddenPost,
  toggleSavedPost,
} from '@/lib/demo-store'
import { cn } from '@/lib/utils'
import { htmlToPlainText } from '@/lib/sanitize'
import { canSeePost } from '@/lib/visibility'
import { canAccessCategory } from '@/lib/category-access'
import {
  REPORT_REASON_LABEL,
  type Post,
  type PostReport,
  type ReactionKind,
  type ReportReason,
} from '@/types'
import { ROLE_LABEL } from '@/types'

type FeedFilter =
  | 'mine'
  | 'saved'
  | 'pinned'
  | 'featured'
  | 'public'
  | 'private'
  | 'unlisted'
  | 'images'
  | 'video'
  | 'attachments'
  | 'announcements'

type SortKey = 'newest' | 'oldest' | 'liked' | 'commented' | 'viewed' | 'relevance'

const MEMBER_FILTERS: Array<{ id: FeedFilter; label: string }> = [
  { id: 'mine', label: 'আমার পোস্ট' },
  { id: 'saved', label: 'সেভড' },
  { id: 'pinned', label: '📌 Pinned' },
  { id: 'featured', label: '⭐ Featured' },
  { id: 'public', label: '🌐 Public' },
  { id: 'private', label: '🔒 Private' },
  { id: 'unlisted', label: '🔗 Unlisted' },
  { id: 'images', label: '📷 With Images' },
  { id: 'video', label: '🎬 Video Lessons' },
  { id: 'attachments', label: '📎 With Attachments' },
  { id: 'announcements', label: '📢 Announcements' },
]

const ADMIN_ROLE_FILTERS = [
  { role: 'paid_student', label: '🎓 Paid Students' },
  { role: 'user', label: '👤 Users' },
  { role: 'admin', label: '👑 Admin Posts' },
] as const

const ADMIN_STATUS_FILTERS = [
  { admin: 'reported', label: '🚩 Reported' },
  { admin: 'deleted', label: '🗑 Deleted' },
  { admin: 'archived', label: '📦 Archived' },
] as const

const REPORT_REASONS: ReportReason[] = [
  'spam',
  'harassment',
  'fake',
  'violence',
  'adult',
  'copyright',
  'other',
]

const PAGE_SIZE = 6
const INITIAL_LOAD_MS = 650
const LOAD_MORE_MS = 280

function readPosts(): Post[] | null {
  try {
    return postStore.list()
  } catch (error) {
    console.error('[Feed] failed to read posts', error)
    return null
  }
}

export default function FeedPage() {
  const { user, pendingCount } = useAuth()
  const { registrationOpen } = useSettings()
  const isAdmin = user?.role === 'admin'
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const query = (searchParams.get('q') ?? '').trim().toLowerCase()
  const sort = (searchParams.get('sort') as SortKey) || 'newest'
  const f = useMemo(
    () =>
      (searchParams.get('f') ?? '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean) as FeedFilter[],
    [searchParams],
  )
  const tag = searchParams.get('tag') ?? ''
  const cat = searchParams.get('cat') ?? ''
  const role = searchParams.get('role') ?? ''
  const adminFilter = searchParams.get('admin') ?? ''
  const deepLinkId = searchParams.get('post')

  const [posts, setPosts] = useState<Post[] | null>(readPosts)
  const [reports, setReports] = useState<PostReport[]>(() => reportStore.list())
  const [savedIds, setSavedIds] = useState<string[]>(() => savedPostStore.list())
  const [hiddenIds, setHiddenIds] = useState<string[]>(() =>
    hiddenPostStore.list(),
  )
  const [showHidden, setShowHidden] = useState(false)
  /** §33 Temporary / Scheduled visibility flips — re-render on a slow timer. */
  const [nowTick, setNowTick] = useState(() => Date.now())
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [reportTarget, setReportTarget] = useState<Post | null>(null)
  const [reportReason, setReportReason] = useState<ReportReason>('spam')
  const [reportDetail, setReportDetail] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<Post | null>(null)
  const [shareTarget, setShareTarget] = useState<Post | null>(null)
  const [flashPostId, setFlashPostId] = useState<string | null>(null)
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 2600)
    return () => window.clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 30_000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), INITIAL_LOAD_MS)
    return () => window.clearTimeout(timer)
  }, [])

  const activeFiltersKey = f.join(',')

  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFiltersKey, sort, query, tag, cat, role, adminFilter])

  const updateParams = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setSearchParams(next, { replace: true })
  }

  const toggleFilter = (id: FeedFilter) => {
    const next = f.includes(id) ? f.filter((item) => item !== id) : [...f, id]
    updateParams({ f: next.length ? next.join(',') : null })
  }

  const toggleSingle = (key: 'role' | 'admin', value: string) => {
    updateParams({ [key]: searchParams.get(key) === value ? null : value })
  }

  const clearAll = () => setSearchParams({}, { replace: true })

  const hasActiveParams =
    f.length > 0 ||
    query !== '' ||
    tag !== '' ||
    cat !== '' ||
    role !== '' ||
    adminFilter !== '' ||
    sort !== 'newest'

  const refresh = () => {
    setLoading(true)
    setPosts(readPosts())
    setReports(reportStore.list())
    window.setTimeout(() => setLoading(false), 450)
  }

  const reportCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const report of reports) {
      if ((report.status ?? 'open') !== 'open') continue
      counts.set(report.postId, (counts.get(report.postId) ?? 0) + 1)
    }
    return counts
  }, [reports])

  /** Canon rule (shared matrix — `src/lib/visibility.ts`): deleted = admin "Deleted" lane; hidden = caller's own pref; archived = author+admin; audience = that role; private = author's role (+admin). */
  const canSee = (post: Post): boolean =>
    canSeePost(post, {
      user,
      isAdmin,
      hiddenIds,
      showHidden,
      adminFilter,
      viaDirectLink: post.id === deepLinkId,
    })

  /** §36 — search also matches visible comment bodies; hidden/deleted never leak in. */
  const commentMatches = useMemo(() => {
    const map = new Map<string, number>()
    if (!query) return map
    for (const comment of commentStore.list()) {
      if (isCommentDeleted(comment) || isCommentHidden(comment)) continue
      const plain = htmlToPlainText(comment.body).toLowerCase()
      if (plain.includes(query)) {
        map.set(comment.postId, (map.get(comment.postId) ?? 0) + 1)
      }
    }
    return map
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  /** §15/§17 Relevance — query-weighted rank: title > tag/category > author >
   *  body > comment match. Callers fall back to newest when there's no query. */
  const relevanceScore = (post: Post): number => {
    if (!query) return 0
    let score = 0
    const title = post.title.toLowerCase()
    if (title.startsWith(query)) score += 12
    else if (title.includes(query)) score += 8
    if ((post.tags ?? []).some((tag) => tag.toLowerCase().includes(query))) score += 6
    if ((post.category ?? '').toLowerCase().includes(query)) score += 5
    if (post.authorName.toLowerCase().includes(query)) score += 3
    if (htmlToPlainText(post.body).toLowerCase().includes(query)) score += 2
    if (commentMatches.get(post.id)) score += 1
    return score
  }

  const matchesFilters = (post: Post): boolean => {
    if (f.includes('mine') && post.authorId !== user?.id) return false
    if (f.includes('saved') && !savedIds.includes(post.id)) return false
    if (f.includes('pinned') && !post.isPinned) return false
    if (f.includes('featured') && !post.isFeatured) return false
    if (f.includes('unlisted') && post.visibility !== 'unlisted') return false
    if (f.includes('public') && post.visibility !== 'public') return false
    if (f.includes('private') && post.visibility !== 'private') return false
    if (f.includes('images') && !(post.imageUrls?.length)) return false
    if (f.includes('video') && !post.video) return false
    if (f.includes('attachments') && !(post.attachments?.length)) return false
    if (
      f.includes('announcements') &&
      post.category !== 'Announcements' &&
      !(post.tags ?? []).some((tag) => tag.trim().toLowerCase() === 'announcement')
    )
      return false
    if (tag && !(post.tags ?? []).includes(tag)) return false
    if (cat && post.category !== cat) return false
    if (isAdmin && role && post.authorRole !== role) return false
    if (isAdmin && adminFilter === 'reported' && !reportCounts.has(post.id))
      return false
    if (isAdmin && adminFilter === 'deleted' && !post.deletedAt) return false
    if (isAdmin && adminFilter === 'archived' && !post.isArchived) return false
    if (query) {
      const haystack = [
        post.title,
        post.body,
        post.authorName,
        post.category ?? '',
        ...(post.tags ?? []),
      ]
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(query) && (commentMatches.get(post.id) ?? 0) === 0)
        return false
    }
    return true
  }

  const ordered = useMemo(() => {
    if (!posts) return []
    const byNewest = (a: Post, b: Post) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    const matched = posts.filter((post) => canSee(post) && matchesFilters(post))
    matched.sort((a, b) => {
      switch (sort) {
        case 'oldest':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        case 'liked':
          return b.likeCount - a.likeCount || byNewest(a, b)
        case 'commented':
          return b.commentCount - a.commentCount || byNewest(a, b)
        case 'viewed':
          return (b.viewCount ?? 0) - (a.viewCount ?? 0) || byNewest(a, b)
        case 'relevance':
          if (!query) return byNewest(a, b)
          return relevanceScore(b) - relevanceScore(a) || byNewest(a, b)
        default:
          return byNewest(a, b)
      }
    })
    // Deleted posts never join the pin/feature lanes.
    const alive = matched.filter((post) => !post.deletedAt)
    const deleted = matched.filter((post) => post.deletedAt)
    const pinned = alive.filter((post) => post.isPinned)
    const featured = alive.filter((post) => !post.isPinned && post.isFeatured)
    const rest = alive.filter((post) => !post.isPinned && !post.isFeatured)
    const lanes = [...pinned, ...featured, ...rest, ...deleted]
    // Deep-link (?post=<id>): bring the target post to the top of the list so it
    // renders on page 1 regardless of pagination (spec §17/§33 shared-link rule).
    if (deepLinkId) {
      const idx = lanes.findIndex((post) => post.id === deepLinkId)
      if (idx > 0) {
        const [focused] = lanes.splice(idx, 1)
        return [focused, ...lanes]
      }
    }
    return lanes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posts, f, sort, query, tag, cat, role, adminFilter, savedIds, hiddenIds, showHidden, user, isAdmin, nowTick, deepLinkId, commentMatches])

  const visible = ordered.slice(0, visibleCount)
  const hasMore = visibleCount < ordered.length

  // §16 Search analytics — record one analytics row per (user, query, result set)
  useEffect(() => {
    if (!user || !query || query.length < 2) return
    recordSearch(user.id, query, ordered.length)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, query, ordered.length])

  // view counter — count unique views for rendered posts (first sight per
  // user per post). The re-read only happens when a new row was written.
  const visibleIdsKey = visible.map((post) => post.id).join(',')
  useEffect(() => {
    if (!user || visible.length === 0) return
    const changed = recordPostViews(
      visible.map((post) => post.id),
      user.id,
    )
    if (changed) setPosts(readPosts())
    // visibleIdsKey drives the effect (array identity churn alone should not)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleIdsKey, user?.id])

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || !hasMore) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !loadingMore) {
          setLoadingMore(true)
          window.setTimeout(() => {
            setVisibleCount((count) => count + PAGE_SIZE)
            setLoadingMore(false)
          }, LOAD_MORE_MS)
        }
      },
      { rootMargin: '240px' },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasMore, loadingMore, ordered.length])

  // Deep-link (?post=<id>) points at a post the caller can't currently see
  // (hidden / deleted / visibility) — say so instead of silently showing nothing.
  const deepLinkMissing =
    !!deepLinkId &&
    !loading &&
    !!posts &&
    !ordered.some((post) => post.id === deepLinkId)

  // §32 "Permission Denied" — audit unauthorized deep-links once per resolution.
  const loggedDenialRef = useRef<string | null>(null)
  useEffect(() => {
    if (!deepLinkId || loading || !posts) return
    if (!deepLinkMissing) return
    if (loggedDenialRef.current === deepLinkId) return
    loggedDenialRef.current = deepLinkId
    const target = posts.find((post) => post.id === deepLinkId)
    logSecurityEvent({
      action: 'visibility_denied',
      detail: `post=${deepLinkId} · visibility=${target?.visibility ?? 'unknown'}`,
      actorId: user?.id,
      actorName: user?.name ?? 'Unknown',
      tone: 'warning',
      targetId: deepLinkId,
      targetName: target?.title ?? deepLinkId,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deepLinkId, loading, posts, deepLinkMissing])

  const allTags = useMemo(
    () =>
      Array.from(
        new Set((posts ?? []).flatMap((post) => post.tags ?? [])),
      ).sort((a, b) => a.localeCompare(b, 'bn')),
    [posts],
  )

  const allCategories = useMemo(
    () =>
      Array.from(
        new Set((posts ?? []).map((post) => post.category).filter(Boolean)),
      )
        .filter((value): value is string => Boolean(value))
        .filter((value) => canAccessCategory(user?.role, value))
        .sort((a, b) => a.localeCompare(b, 'bn')),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [posts, user?.role],
  )

  useEffect(() => {
    if (!deepLinkId || loading || !posts) return
    const el = document.getElementById(`post-card-${deepLinkId}`)
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setFlashPostId(deepLinkId)
    const timer = window.setTimeout(() => setFlashPostId(null), 2600)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deepLinkId, loading, ordered.length])

  const postsRef = useRef<Post[] | null>(posts)
  useEffect(() => {
    postsRef.current = posts
  }, [posts])

  // §39 Live Updates (demo) — a reaction made in another tab flips this tab's
  // feed without a reload (storage event); returning to a visible tab also
  // re-reads (online-focus). Live = Supabase Realtime broadcast (v1.1).
  useEffect(() => {
    const sync = () => setPosts(readPosts())
    const onStorage = (event: StorageEvent) => {
      if (event.key === 'btl.posts' || event.key === null) sync()
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible') sync()
    }
    window.addEventListener('storage', onStorage)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('storage', onStorage)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  const applyPostMutation = (
    id: string,
    mutate: (post: Post) => Post,
  ) => {
    setPosts((current) => {
      if (!current) return current
      const next = current.map((post) => (post.id === id ? mutate(post) : post))
      postStore.save(next)
      return next
    })
  }

  const shareUrlFor = (post: Post) =>
    `${window.location.origin}/feed?post=${post.id}`

  const fallbackCopy = (text: string) => {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    try {
      document.execCommand('copy')
    } catch {
      // best effort — clipboard may be unavailable in headless/private contexts
    }
    document.body.removeChild(textarea)
  }

  const copyLink = useCallback((post: Post) => {
    const url = shareUrlFor(post)
    const done = () => setNotice('লিংক কপি হয়েছে')
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(done, () => {
        fallbackCopy(url)
        done()
      })
    } else {
      fallbackCopy(url)
      done()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openShare = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer,width=620,height=440')
  }

  const toggleSave = useCallback((postId: string) => {
    toggleSavedPost(postId, user ? { id: user.id, name: user.name } : undefined)
    setSavedIds(savedPostStore.list())
  }, [user])

  const handleCommentsChanged = useCallback(() => {
    setPosts(readPosts())
  }, [])

  /** Single stable dispatcher — lets memo(PostCard) skip re-rendering. */
  const handleCardAction = useCallback(
    (action: PostCardAction, postId: string, reaction?: ReactionKind | null) => {
      const current = postsRef.current
      if (!current) return
      const post = current.find((item) => item.id === postId)
      if (!post) return
      const isAdminUser = user?.role === 'admin'
      const log = (actionName: string, tone: 'info' | 'warning' = 'info') =>
        logSecurityEvent({
          action: actionName,
          detail: post.title,
          actorName: user?.name ?? 'Unknown',
          tone,
          targetId: post.id,
          targetName: post.title,
        })

      switch (action) {
        case 'like': {
          // Legacy shallow path — toggle (kept for compatibility).
          if (!user) return
          const nextKind = post.myReaction ? null : 'like'
          const result = setReaction(postId, nextKind, {
            id: user.id,
            name: user.name,
            role: user.role,
          })
          if (!result.ok) {
            setNotice(result.error)
            return
          }
          setPosts(readPosts())
          break
        }
        case 'react': {
          if (!user) return
          const result = setReaction(postId, reaction ?? null, {
            id: user.id,
            name: user.name,
            role: user.role,
          })
          if (!result.ok) {
            setNotice(result.error)
            return
          }
          setPosts(readPosts())
          break
        }
        case 'save':
          toggleSave(postId)
          break
        case 'report':
          if (post.authorId === user?.id || post.deletedAt) return
          setReportTarget(post)
          setReportReason('spam')
          setReportDetail('')
          break
        case 'edit':
          navigate(`/create?edit=${postId}`)
          break
        case 'duplicate':
          navigate(`/create?duplicate=${postId}`)
          break
        case 'delete':
          setConfirmDelete(post)
          break
        case 'pin':
          if (!isAdminUser || post.deletedAt) return
          applyPostMutation(postId, (item) => ({
            ...item,
            isPinned: !item.isPinned,
          }))
          setNotice(post.isPinned ? 'পিন সরানো হয়েছে' : 'পোস্ট পিন হয়েছে')
          log(post.isPinned ? 'unpin_post' : 'pin_post')
          break
        case 'feature':
          if (!isAdminUser || post.deletedAt) return
          applyPostMutation(postId, (item) => ({
            ...item,
            isFeatured: !item.isFeatured,
          }))
          setNotice(
            post.isFeatured ? 'Feature সরানো হয়েছে' : 'পোস্ট Feature হয়েছে',
          )
          log(post.isFeatured ? 'unfeature_post' : 'feature_post')
          break
        case 'archive':
          if (
            (!isAdminUser && post.authorId !== user?.id) ||
            post.deletedAt
          )
            return
          applyPostMutation(postId, (item) => ({
            ...item,
            isArchived: !item.isArchived,
          }))
          setNotice(
            post.isArchived ? 'Archive থেকে ফেরত' : 'পোস্ট Archive হয়েছে',
          )
          log(post.isArchived ? 'unarchive_post' : 'archive_post')
          break
        case 'hide': {
          const hiddenNow = toggleHiddenPost(postId)
          setHiddenIds(hiddenPostStore.list())
          setNotice(
            hiddenNow
              ? 'পোস্ট তোমার ফিড থেকে লুকানো হয়েছে'
              : 'পোস্ট আবার দেখা যাবে',
          )
          break
        }
        case 'share':
          if ((post.visibility !== 'public' && post.visibility !== 'unlisted') || post.deletedAt)
            return
          setShareTarget(post)
          break
        case 'copy':
          if ((post.visibility !== 'public' && post.visibility !== 'unlisted') || post.deletedAt)
            return
          copyLink(post)
          break
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user?.role, user?.name, user?.id, navigate],
  )

  const confirmDeleteAction = () => {
    if (!confirmDelete) return
    const target = confirmDelete
    applyPostMutation(target.id, (item) => ({
      ...item,
      deletedAt: item.deletedAt ? undefined : new Date().toISOString(),
    }))
    setNotice(
      target.deletedAt ? 'পোস্ট restore হয়েছে' : 'পোস্ট delete হয়েছে (soft delete)',
    )
    logSecurityEvent({
      action: target.deletedAt ? 'restore_post' : 'delete_post',
      detail: target.title,
      actorName: user?.name ?? 'User',
      tone: 'warning',
      targetId: target.id,
      targetName: target.title,
    })
    setConfirmDelete(null)
  }

  // Automatic refresh on window focus / reconnect (throttled) — spec §40 "background refresh".
  useEffect(() => {
    let last = 0
    const onFocusOrOnline = () => {
      if (document.visibilityState !== 'visible') return
      const now = Date.now()
      if (now - last < 800) return
      last = now
      setPosts(readPosts())
      setReports(reportStore.list())
    }
    window.addEventListener('focus', onFocusOrOnline)
    window.addEventListener('online', onFocusOrOnline)
    return () => {
      window.removeEventListener('focus', onFocusOrOnline)
      window.removeEventListener('online', onFocusOrOnline)
    }
  }, [])

  const aside = (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center gap-3">
            <Avatar name={user?.name ?? 'Guest'} src={user?.avatarUrl} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">
                {user?.name}
              </p>
              <p className="truncate text-xs text-ink-subtle">{user?.email}</p>
              <div className="mt-1.5">
                <Badge tone={isAdmin ? 'brand' : 'success'}>
                  {user ? ROLE_LABEL[user.role] : 'Guest'}
                </Badge>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line/70 pt-4 text-center">
            <div>
              <p className="text-lg font-bold text-ink">
                {(posts ?? []).filter((post) => post.authorId === user?.id).length}
              </p>
              <p className="text-[11px] text-ink-subtle">পোস্ট</p>
            </div>
            <div>
              <p className="text-lg font-bold text-ink">
                {(posts ?? []).filter((post) => post.myReaction != null).length}
              </p>
              <p className="text-[11px] text-ink-subtle">লাইক</p>
            </div>
            <div>
              <p className="text-lg font-bold text-ink">{savedIds.length}</p>
              <p className="text-[11px] text-ink-subtle">সেভড</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Flame className="size-4 text-warning" /> আজকের ফোকাস
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-3">
          <ul className="space-y-3 text-sm text-ink-muted">
            <li className="flex items-start gap-2.5">
              <Target className="mt-0.5 size-4 shrink-0 text-[#8ab4f8]" />
              প্রতিদিন অন্তত একটি প্ল্যান পোস্ট করো।
            </li>
            <li className="flex items-start gap-2.5">
              <CalendarDays className="mt-0.5 size-4 shrink-0 text-success" />
              সপ্তাহ শেষে নিজের প্রোগ্রেস রিভিউ করো।
            </li>
            <li className="flex items-start gap-2.5">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-warning" />
              অন্যের পোস্টে গঠনমূলক কমেন্ট করো।
            </li>
          </ul>
        </CardContent>
      </Card>

      {isAdmin ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <ShieldCheck className="size-4 text-[#8ab4f8]" /> অ্যাডমিন প্যানেল
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink-muted">রেজিস্ট্রেশন</span>
              <Badge tone={registrationOpen ? 'success' : 'danger'}>
                {registrationOpen ? 'খোলা' : 'বন্ধ'}
              </Badge>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink-muted">অপেক্ষমাণ আবেদন</span>
              <Badge tone={pendingCount > 0 ? 'warning' : 'neutral'}>
                {pendingCount}
              </Badge>
            </div>
            <Link
              to="/admin"
              className={buttonClasses({
                variant: 'secondary',
                size: 'sm',
                className: 'w-full',
              })}
            >
              প্যানেল খোলো
            </Link>
          </CardContent>
        </Card>
      ) : null}

      <p className="px-2 text-xs leading-relaxed text-ink-subtle">
        BTL Connect · Work Plan Feed v0.2 ·{' '}
        <Link to="/" className="hover:text-ink-muted">
          Project Info
        </Link>
      </p>
    </div>
  )

  return (
    <AppShell aside={aside}>
      <div className="mx-auto max-w-[900px] space-y-4">
        <div className="rounded-card border border-line/70 bg-surface p-4 shadow-card">
          <div className="flex items-center gap-3">
            <Avatar name={user?.name ?? 'Guest'} src={user?.avatarUrl} />
            <Link
              to="/create"
              className="flex h-10 flex-1 items-center rounded-full bg-surface-raised px-4 text-sm text-ink-subtle transition-colors hover:bg-surface-hover hover:text-ink-muted"
            >
              কী প্ল্যান করছো, {user?.name?.split(' ')[0]}?
            </Link>
          </div>
          <div className="mt-3 flex items-center gap-1 border-t border-line/70 pt-2">
            <Link
              to="/create"
              className="flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium text-ink-muted hover:bg-surface-hover"
            >
              <PenLine className="size-4 text-success" /> প্ল্যান লিখো
            </Link>
            <span className="flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium text-ink-subtle">
              <ImageIcon className="size-4 text-info" /> ছবি (শীঘ্রই)
            </span>
            <span className="flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium text-ink-subtle">
              <ClipboardList className="size-4 text-warning" /> প্রোগ্রেস (শীঘ্রই)
            </span>
          </div>
        </div>

        {deepLinkMissing && deepLinkId ? (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-card border border-warning/30 bg-warning-soft/10 px-4 py-2.5 text-xs text-[#ffd166]"
          >
            <span>
              {hiddenIds.includes(deepLinkId)
                ? 'এই পোস্ট তোমার ফিড থেকে লুকানো আছে।'
                : 'এই পোস্ট এখন দেখা যাচ্ছে না — মুছে ফেলা হয়েছে অথবা ভিজিবিলিটি নেই।'}
            </span>
            {hiddenIds.includes(deepLinkId) ? (
              <button
                type="button"
                onClick={() => setShowHidden(true)}
                className="shrink-0 cursor-pointer rounded-md bg-warning-soft/20 px-2 py-1 font-semibold hover:bg-warning-soft/40"
              >
                লুকানো পোস্ট দেখাও
              </button>
            ) : null}
          </div>
        ) : null}

        {notice ? (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-card border border-success/30 bg-success-soft/10 px-4 py-2.5 text-xs text-[#7ee2a0]"
          >
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="বার্তা মুছো"
              className="cursor-pointer rounded-md px-1.5 py-1 hover:bg-success-soft/30"
            >
              ✕
            </button>
          </div>
        ) : null}

        <div className="rounded-card border border-line/70 bg-surface p-1.5">
          <div className="scrollbar-none flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={clearAll}
              className={cn(
                'shrink-0 cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors',
                f.length === 0 && !hasActiveParams
                  ? 'bg-brand-soft text-[#8ab4f8]'
                  : 'text-ink-muted hover:bg-surface-hover hover:text-ink',
              )}
            >
              সব পোস্ট
            </button>
            {MEMBER_FILTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleFilter(item.id)}
                aria-pressed={f.includes(item.id)}
                className={cn(
                  'shrink-0 cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors',
                  f.includes(item.id)
                    ? 'bg-brand-soft text-[#8ab4f8]'
                    : 'text-ink-muted hover:bg-surface-hover hover:text-ink',
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-line/70 pt-2">
            <Select
              value={tag}
              onChange={(event) =>
                updateParams({ tag: event.target.value || null })
              }
              aria-label="ট্যাগ ফিল্টার"
              className="h-9 min-w-0 flex-1 text-xs sm:flex-none sm:min-w-[132px]"
            >
              <option value="">ট্যাগ: সব</option>
              {allTags.map((value) => (
                <option key={value} value={value}>
                  #{value}
                </option>
              ))}
            </Select>
            <Select
              value={cat}
              onChange={(event) =>
                updateParams({ cat: event.target.value || null })
              }
              aria-label="ক্যাটাগরি ফিল্টার"
              className="h-9 min-w-0 flex-1 text-xs sm:flex-none sm:min-w-[152px]"
            >
              <option value="">ক্যাটাগরি: সব</option>
              {allCategories.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </Select>
            <Select
              value={sort}
              onChange={(event) => {
                const value = event.target.value as SortKey
                updateParams({ sort: value === 'newest' ? null : value })
              }}
              aria-label="সাজানো"
              className="h-9 min-w-0 flex-1 text-xs sm:flex-none sm:min-w-[148px]"
            >
              <option value="newest">🆕 Newest</option>
              <option value="oldest">📜 Oldest</option>
              <option value="liked">👍 Most Liked</option>
              <option value="commented">💬 Most Commented</option>
              <option value="viewed">👁️ Most Viewed</option>
              <option value="relevance">🎯 Relevance</option>
            </Select>
            <button
              type="button"
              onClick={refresh}
              aria-label="রিফ্রেশ"
              title="রিফ্রেশ"
              className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
            >
              <RefreshCw size={16} />
            </button>
            {hiddenIds.length > 0 ? (
              <button
                type="button"
                onClick={() => setShowHidden((value) => !value)}
                aria-pressed={showHidden}
                className={cn(
                  'shrink-0 cursor-pointer rounded-lg px-3 py-2 text-[11px] font-semibold transition-colors',
                  showHidden
                    ? 'bg-brand-soft text-[#8ab4f8]'
                    : 'text-ink-muted hover:bg-surface-hover hover:text-ink',
                )}
              >
                {showHidden
                  ? `🙈 লুকানো ${hiddenIds.length} — বাদ দাও`
                  : `🙈 লুকানো ${hiddenIds.length} — দেখাও`}
              </button>
            ) : null}
            {hasActiveParams ? (
              <button
                type="button"
                onClick={clearAll}
                className="shrink-0 cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold text-[#ff9aa9] transition-colors hover:bg-danger-soft"
              >
                ফিল্টার মুছো
              </button>
            ) : null}
          </div>

          {isAdmin ? (
            <div className="scrollbar-none mt-1.5 flex gap-1.5 overflow-x-auto border-t border-line/70 pt-2">
              <span className="shrink-0 self-center px-1 text-[10px] font-bold uppercase tracking-wide text-ink-subtle">
                Admin
              </span>
              {ADMIN_ROLE_FILTERS.map((item) => (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => toggleSingle('role', item.role)}
                  aria-pressed={role === item.role}
                  className={cn(
                    'shrink-0 cursor-pointer rounded-lg px-3 py-2 text-[11px] font-semibold transition-colors',
                    role === item.role
                      ? 'bg-brand-soft text-[#8ab4f8]'
                      : 'text-ink-muted hover:bg-surface-hover hover:text-ink',
                  )}
                >
                  {item.label}
                </button>
              ))}
              {ADMIN_STATUS_FILTERS.map((item) => (
                <button
                  key={item.admin}
                  type="button"
                  onClick={() => toggleSingle('admin', item.admin)}
                  aria-pressed={adminFilter === item.admin}
                  className={cn(
                    'shrink-0 cursor-pointer rounded-lg px-3 py-2 text-[11px] font-semibold transition-colors',
                    adminFilter === item.admin
                      ? 'bg-brand-soft text-[#8ab4f8]'
                      : 'text-ink-muted hover:bg-surface-hover hover:text-ink',
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {query ? (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-2 rounded-card border border-line/70 bg-surface px-4 py-2.5 text-xs text-ink-muted"
          >
            <span>
              সার্চ: <span className="font-semibold text-ink">‘{query}’</span> —{' '}
              {ordered.length} টি ফলাফল
            </span>
            <button
              type="button"
              onClick={() => updateParams({ q: null })}
              className="font-semibold text-[#8ab4f8] hover:underline"
            >
              মুছো
            </button>
          </div>
        ) : null}

        {!loading && !hasActiveParams ? (
          <p className="px-1 text-[11px] text-ink-subtle">
            {ordered.length} টি পোস্ট — স্ক্রল করলে আরও লোড হবে
          </p>
        ) : null}

        {loading ? (
          <div className="space-y-4" aria-busy="true" aria-label="ফিড লোড হচ্ছে">
            {[0, 1, 2].map((index) => (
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
        ) : posts === null ? (
          <ErrorState
            code="500"
            title="ফিড লোড করা যায়নি"
            body="localStorage থেকে পোস্ট পড়তে সমস্যা হয়েছে। রিফ্রেশ করে আবার চেষ্টা করো।"
            action={
              <button
                type="button"
                onClick={refresh}
                className={buttonClasses({ size: 'sm', variant: 'outline' })}
              >
                আবার চেষ্টা করো
              </button>
            }
          />
        ) : visible.length === 0 ? (
          query ? (
            <EmptyState
              icon={ClipboardList}
              title={`‘${query}’ দিয়ে কোনো পোস্ট নেই`}
              body="বানান ঠিক করে আবার চেষ্টা করো, অথবা ফিল্টার/ট্যাগ পরিবর্তন করো।"
              action={
                <button
                  type="button"
                  onClick={clearAll}
                  className={buttonClasses({ size: 'sm', variant: 'outline' })}
                >
                  সব ফিল্টার মুছো
                </button>
              }
            />
          ) : (
            <EmptyState
              icon={ClipboardList}
              title="এই ফিল্টারে কোনো পোস্ট নেই"
              body="প্রথম প্ল্যানটা তুমিই লিখে ফেলো।"
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Link
                    to="/create"
                    className={buttonClasses({ size: 'sm' })}
                  >
                    নতুন পোস্ট
                  </Link>
                  {hasActiveParams ? (
                    <button
                      type="button"
                      onClick={clearAll}
                      className={buttonClasses({
                        size: 'sm',
                        variant: 'outline',
                      })}
                    >
                      ফিল্টার মুছো
                    </button>
                  ) : null}
                </div>
              }
            />
          )) : (
          <>
            {visible.map((post) => {
              const canManageOwn =
                post.authorId === user?.id || isAdmin
              const isDeleted = !!post.deletedAt
              return (
              <PostCard
                key={post.id}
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
                saved={savedIds.includes(post.id)}
                onAction={handleCardAction}
                onCommentsChanged={handleCommentsChanged}
                isPinned={post.isPinned}
                isFeatured={post.isFeatured}
                isArchived={post.isArchived}
                scheduledAt={post.scheduledAt}
                expiresAt={post.expiresAt}
                audienceUserIds={post.audienceUserIds}
                isDeleted={isDeleted}
                editedAt={post.editedAt}
                hidden={hiddenIds.includes(post.id)}
                flash={flashPostId === post.id}
                highlight={query}
                commentMatchCount={commentMatches.get(post.id)}
                canEdit={canManageOwn && !isDeleted}
                canDelete={canManageOwn}
                canAdmin={isAdmin && !isDeleted}
                canReport={post.authorId !== user?.id && !isDeleted}
                canCopy={(post.visibility === 'public' || post.visibility === 'unlisted') && !isDeleted}
                canShare={(post.visibility === 'public' || post.visibility === 'unlisted') && !isDeleted}
              />
              )
            })}

            <div ref={sentinelRef} className="flex items-center justify-center py-2">
              {loadingMore ? (
                <span role="status" className="flex items-center gap-2 text-xs text-ink-subtle">
                  <RefreshCw size={14} className="animate-spin" aria-hidden="true" /> আরও পোস্ট
                  লোড হচ্ছে…
                </span>
              ) : hasMore ? (
                <button
                  type="button"
                  onClick={() => {
                    setLoadingMore(true)
                    window.setTimeout(() => {
                      setVisibleCount((count) => count + PAGE_SIZE)
                      setLoadingMore(false)
                    }, LOAD_MORE_MS)
                  }}
                  className="cursor-pointer rounded-lg border border-line px-4 py-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
                >
                  আরও পোস্ট লোড করো
                </button>
              ) : (
                <span className="flex items-center gap-2 py-4 text-xs text-ink-subtle">
                  <CheckCircle2 className="size-4" /> তুমি সব পোস্ট দেখে
                  ফেলেছো
                </span>
              )}
            </div>
          </>
        )}
      </div>

      <Modal
        open={reportTarget !== null}
        onClose={() => setReportTarget(null)}
        title="পোস্ট রিপোর্ট করুন"
        description="অ্যাডমিন রিভিউ করবে — প্রয়োজনে পোস্ট সরানো বা লেখককে ব্যবস্থা দেওয়া হবে।"
        footer={
          <>
            <button
              type="button"
              onClick={() => setReportTarget(null)}
              className={buttonClasses({ variant: 'ghost', size: 'sm' })}
            >
              বাতিল
            </button>
            <button
              type="button"
              onClick={() => {
                if (!reportTarget || !user) return
                addReport(
                  reportTarget.id,
                  user.id,
                  reportReason,
                  reportDetail,
                )
                setNotice('রিপোর্ট জমা হয়েছে — অ্যাডমিন রিভিউ করবে।')
                setReports(reportStore.list())
                setReportTarget(null)
              }}
              className={buttonClasses({ size: 'sm' })}
            >
              রিপোর্ট জমা দিন
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-ink-muted">
              রিপোর্টের কারণ
            </legend>
            {REPORT_REASONS.map((reason) => (
              <label
                key={reason}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-line px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-surface-hover"
              >
                <input
                  type="radio"
                  name="report-reason"
                  value={reason}
                  checked={reportReason === reason}
                  onChange={() => setReportReason(reason)}
                  className="accent-[#8ab4f8]"
                />
                {REPORT_REASON_LABEL[reason]}
              </label>
            ))}
          </fieldset>
          <textarea
            value={reportDetail}
            onChange={(event) => setReportDetail(event.target.value)}
            placeholder="বিস্তারিত (ঐচ্ছিক, সর্বোচ্চ ৫০০ অক্ষর)"
            maxLength={500}
            rows={3}
            className="w-full rounded-control border border-line bg-surface-raised px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
          />
        </div>
      </Modal>

      <Modal
        open={confirmDelete !== null}
        onClose={() => setConfirmDelete(null)}
        title={confirmDelete?.deletedAt ? 'পোস্ট restore করবে?' : 'পোস্ট ডিলিট করবে?'}
        description={
          confirmDelete?.deletedAt
            ? 'Restore করলে পোস্ট আবার সবার ফিডে দেখা যাবে।'
            : 'এটি soft delete — পোস্ট আসলে মুছে যাবে না, ফিড থেকে সরবে। অ্যাডমিন যেকোনো সময় restore করতে পারবে।'
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmDelete(null)}
              className={buttonClasses({ variant: 'ghost', size: 'sm' })}
            >
              বাতিল
            </button>
            <button
              type="button"
              onClick={confirmDeleteAction}
              className={buttonClasses({
                size: 'sm',
                variant: confirmDelete?.deletedAt ? 'primary' : 'danger',
              })}
            >
              {confirmDelete?.deletedAt ? 'Restore করো' : 'Delete করো'}
            </button>
          </>
        }
      >
        <p className="line-clamp-3 rounded-control border border-line bg-surface-raised px-3.5 py-3 text-sm text-ink">
          {confirmDelete?.title}
        </p>
      </Modal>

      <Modal
        open={shareTarget !== null}
        onClose={() => setShareTarget(null)}
        title="পোস্ট শেয়ার করো"
        description="শুধু Public পোস্ট শেয়ার করা যায়। লিংক যে কেউ খুললে পোস্ট দেখতে পাবে।"
        footer={
          <button
            type="button"
            onClick={() => setShareTarget(null)}
            className={buttonClasses({ variant: 'ghost', size: 'sm' })}
          >
            বন্ধ করো
          </button>
        }
      >
        {shareTarget ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 rounded-control border border-line bg-surface-raised p-2">
              <input
                type="text"
                readOnly
                value={shareUrlFor(shareTarget)}
                aria-label="পোস্টের লিংক"
                onFocus={(event) => event.currentTarget.select()}
                className="h-9 min-w-0 flex-1 truncate rounded-md border-0 bg-transparent px-2 text-xs text-ink-muted focus:outline-none"
              />
              <button
                type="button"
                onClick={() => copyLink(shareTarget)}
                className="flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-brand px-3 text-xs font-semibold text-white transition-colors hover:bg-brand-soft"
              >
                কপি লিংক
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {[
                { label: '𝕏 (Twitter)', url: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrlFor(shareTarget))}&text=${encodeURIComponent(shareTarget.title)}` },
                { label: 'Facebook', url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrlFor(shareTarget))}` },
                { label: 'WhatsApp', url: `https://wa.me/?text=${encodeURIComponent(shareUrlFor(shareTarget))}` },
                { label: 'Telegram', url: `https://t.me/share/url?url=${encodeURIComponent(shareUrlFor(shareTarget))}` },
                { label: 'Email', url: `mailto:?subject=${encodeURIComponent(shareTarget.title)}&body=${encodeURIComponent(shareUrlFor(shareTarget))}` },
                { label: 'LinkedIn', url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrlFor(shareTarget))}` },
              ].map((target) => (
                <button
                  key={target.label}
                  type="button"
                  onClick={() => openShare(target.url)}
                  className="cursor-pointer rounded-lg border border-line bg-surface-raised px-3 py-2.5 text-xs font-semibold text-ink-muted transition-colors hover:border-brand hover:text-ink"
                >
                  {target.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </Modal>
    </AppShell>
  )
}

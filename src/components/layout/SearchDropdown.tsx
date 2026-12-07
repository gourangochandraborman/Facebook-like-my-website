/*
 * Global search (demo-level) — grouped results: Posts · Comments · Tags ·
 * Categories · Users · Notifications. Visibility-aware: results a viewer
 * cannot see never render. Keyboard: ArrowUp/Down + Enter + Escape.
 *
 * Renders two shells depending on `mode`:
 *   desktop → absolute dropdown under the Topbar search box
 *   mobile  → fixed full-screen overlay with its own input (autoFocus)
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  FileText,
  MessageSquare,
  Users,
  Bell,
  Clock,
  ArrowRight,
  GraduationCap,
  Hash,
  Folder,
  ArrowLeft,
  X,
  Loader2,
  RotateCcw,
  Search,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { publicMembers } from '@/lib/accounts'
import {
  PRIVACY_PREFERENCES_CHANGED_EVENT,
  isDiscoverable,
} from '@/lib/privacy-preferences'
import { Avatar } from '@/components/ui/avatar'
import { Highlighted } from '@/components/ui/Highlighted'
import { VisibilityBadge } from '@/components/feed/VisibilityBadge'
import { ROLE_LABEL, TEAM_ROLE_LABEL, type Post, type Comment, type Notification } from '@/types'
import { postStore, commentStore, notificationStore, NOTIFICATIONS_CHANGED_EVENT } from '@/lib/demo-store'
import {
  clearSearchHistory,
  normalizeQuery,
  readSearchHistory,
  removeSearchHistoryItem,
  searchCategories,
  searchComments,
  searchNotifications,
  searchPosts,
  searchTags,
  searchUsers,
  trendingSearches,
  writeSearchHistory,
} from '@/lib/search'
import { htmlToPlainText } from '@/lib/sanitize'
import { cn, formatRelativeTime } from '@/lib/utils'
import { canSeePost, type VisibilityContext } from '@/lib/visibility'

export interface SearchDropdownProps {
  query: string
  onQueryChange: (value: string) => void
  open: boolean
  onClose: () => void
  /** desktop → absolute dropdown; mobile → fixed full-screen overlay. */
  mode?: 'desktop' | 'mobile'
  /** Desktop combobox pattern: reports the active option's DOM id (or null)
   *  so the owning input can expose aria-activedescendant. */
  onActiveOptionChange?: (id: string | null) => void
}

const DEBOUNCE_MS = 150

export function SearchDropdown({
  query,
  onQueryChange,
  open,
  onClose,
  mode = 'desktop',
  onActiveOptionChange,
}: SearchDropdownProps) {
  const { user, accounts } = useAuth()
  const navigate = useNavigate()
  const [activeIndex, setActiveIndex] = useState(-1)
  const [debouncedQuery, setDebouncedQuery] = useState(query)
  const [retryTick, setRetryTick] = useState(0)
  const [resultFilter, setResultFilter] = useState<
    'all' | 'posts' | 'comments' | 'tags' | 'categories' | 'users' | 'notifications'
  >('all')
  // §20 User Search — role sub-filter shown alongside the user results.
  const [userRoleFilter, setUserRoleFilter] = useState<
    'all' | 'admin' | 'paid_student' | 'user'
  >('all')
  const [historyItems, setHistoryItems] = useState<string[]>([])
  // Rebuild member results when the user changes discoverability in Settings
  // (same tab) or another tab writes a privacy preference. Data revisions keep
  // an open dropdown in step with posts/comments/notifications changed in
  // another tab (Part 8 cross-module consistency).
  const [privacyRevision, setPrivacyRevision] = useState(0)
  const [dataRevision, setDataRevision] = useState(0)

  useEffect(() => {
    const refreshPrivacy = () => setPrivacyRevision((value) => value + 1)
    const refreshData = () => setDataRevision((value) => value + 1)
    const onStorage = (event: StorageEvent) => {
      if (event.key?.startsWith('btl.privacy-prefs-')) refreshPrivacy()
      if (
        !event.key ||
        event.key === 'btl.posts' ||
        event.key === 'btl.comments' ||
        event.key === 'btl.notifications' ||
        event.key === 'btl.accounts'
      ) {
        refreshData()
      }
    }
    window.addEventListener(PRIVACY_PREFERENCES_CHANGED_EVENT, refreshPrivacy)
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, refreshData)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(PRIVACY_PREFERENCES_CHANGED_EVENT, refreshPrivacy)
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, refreshData)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const visibilityCtx = useMemo<VisibilityContext>(
    () => ({ user: user ?? null, isAdmin: user?.role === 'admin' }),
    [user],
  )
  const isAdmin = user?.role === 'admin'
  // §20 — non-admins get the PII-free member projection; admins additionally
  // match + display emails (and only ever see them in the dropdown).
  const adminEmailById = useMemo(() => {
    const map = new Map<string, string>()
    if (isAdmin) {
      for (const account of accounts) map.set(account.id, account.email)
    }
    return map
  }, [accounts, isAdmin])
  const memberPool = useMemo(
    () => ({
      // Reading the revision keeps this member projection in sync with a
      // preference write without falling back to a fake search-frequency cache.
      revision: privacyRevision,
      members: publicMembers()
        .filter(
          (member) =>
            isAdmin ||
            member.id === user?.id ||
            isDiscoverable(member.id),
        )
        .map((member) => ({
          id: member.id,
          name: member.name,
          role: member.role,
          email: isAdmin ? adminEmailById.get(member.id) : undefined,
          avatarUrl: member.avatarUrl ?? undefined,
          status: member.status,
          searchExtra: [member.batchName, member.teamRole ? TEAM_ROLE_LABEL[member.teamRole] : '']
            .filter(Boolean)
            .join(' '),
        })),
    }),
    [adminEmailById, isAdmin, privacyRevision, user?.id],
  ).members

  // Debounce the expensive scan so typing stays cheap; the UI shows a real
  // loading state while the settled query lags the input.
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [query, retryTick])

  const searching = query.trim() !== debouncedQuery.trim()
  const normalized = normalizeQuery(debouncedQuery)
  // §10 validation: 1 character is below the minimum — show a hint, not results.
  const tooShort = query.trim().length === 1

  // Refresh the private history snapshot whenever the search opens.
  useEffect(() => {
    if (open) setHistoryItems(readSearchHistory(user?.id))
  }, [open, user?.id])

  // One visibility-filtered snapshot shared by search, suggestions and
  // trending. `dataRevision` re-reads it after another tab changes posts.
  const visiblePosts = useMemo(
    () => postStore.list().filter((post) => canSeePost(post, visibilityCtx)),
    [visibilityCtx, dataRevision],
  )
  const visiblePostIds = useMemo(
    () => new Set(visiblePosts.map((post) => post.id)),
    [visiblePosts],
  )
  const visiblePostById = useMemo(
    () => new Map(visiblePosts.map((post) => [post.id, post])),
    [visiblePosts],
  )

  // Single try/catch around the whole scan — anything throwing renders the
  // error panel with a working retry instead of a blank dropdown.
  const scan = useMemo(() => {
    try {
      const empty = {
        posts: [] as Post[],
        comments: [] as Comment[],
        users: [] as Array<{ id: string; name: string; role: 'admin' | 'paid_student' | 'user'; email?: string; avatarUrl?: string }>,
        notifications: [] as Notification[],
        tags: [] as string[],
        categories: [] as string[],
        error: null as string | null,
      }
      if (!normalized) return empty
      return {
        posts: searchPosts(visiblePosts, normalized, visibilityCtx, 5),
        comments: searchComments(commentStore.list(), normalized, visiblePostIds, 5),
        users: searchUsers(
          memberPool.filter((member) => member.status === 'approved'),
          normalized,
          { isAdmin },
          5,
        ),
        notifications: searchNotifications(
          notificationStore.list(),
          normalized,
          user?.id,
          visiblePostIds,
          5,
        ),
        tags: searchTags(visiblePosts, normalized, 4),
        categories: searchCategories(visiblePosts, normalized, 4),
        error: null,
      }
    } catch (error) {
      console.error('[global-search] scan failed', error)
      return {
        posts: [] as Post[],
        comments: [] as Comment[],
        users: [],
        notifications: [] as Notification[],
        tags: [],
        categories: [],
        error: 'সার্চ চালাতে সমস্যা হয়েছে',
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    normalized,
    visibilityCtx,
    visiblePosts,
    visiblePostIds,
    memberPool,
    isAdmin,
    user?.id,
    retryTick,
  ])

  const { posts, comments, users, notifications, tags, categories } = scan

  const roleFilteredUsers = useMemo(
    () =>
      userRoleFilter === 'all'
        ? users
        : users.filter((account) => account.role === userRoleFilter),
    [users, userRoleFilter],
  )

  const userRoleCounts = useMemo(() => {
    const counts: Record<'admin' | 'paid_student' | 'user', number> = {
      admin: 0,
      paid_student: 0,
      user: 0,
    }
    for (const account of users) counts[account.role] += 1
    return counts
  }, [users])

  // Latest visible posts for the empty-query suggestion panel (§12).
  const recentPosts = useMemo(
    () =>
      visiblePosts
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 3),
    [visiblePosts],
  )

  // §38 Trending — ranked by visible-post counts per tag/category (§33/34 share
  // the feed machinery). No fabricated search-frequency counters in the demo.
  const trending = useMemo(() => trendingSearches(visiblePosts, 6), [visiblePosts])

  type SectionItem =
    | { kind: 'post'; post: Post }
    | { kind: 'comment'; comment: Comment }
    | { kind: 'tag'; tag: string }
    | { kind: 'category'; category: string }
    | { kind: 'user'; account: { id: string; name: string; role: 'admin' | 'paid_student' | 'user'; email?: string; avatarUrl?: string } }
    | { kind: 'notification'; notification: Notification }

  type Section = {
    id: 'posts' | 'comments' | 'tags' | 'categories' | 'users' | 'notifications'
    title: string
    icon: typeof FileText
    items: SectionItem[]
  }

  // All six sections, used both for the filter chips (counts) and the list.
  const allSections = useMemo(() => {
    const all: Section[] = [
      { id: 'posts', title: 'পোস্ট', icon: FileText, items: posts.map((post) => ({ kind: 'post' as const, post })) },
      { id: 'comments', title: 'মন্তব্য', icon: MessageSquare, items: comments.map((comment) => ({ kind: 'comment' as const, comment })) },
      { id: 'tags', title: 'ট্যাগ', icon: Hash, items: tags.map((tag) => ({ kind: 'tag' as const, tag })) },
      { id: 'categories', title: 'ক্যাটাগরি', icon: Folder, items: categories.map((category) => ({ kind: 'category' as const, category })) },
      { id: 'users', title: 'সদস্য', icon: Users, items: roleFilteredUsers.map((account) => ({ kind: 'user' as const, account })) },
      { id: 'notifications', title: 'নোটিফিকেশন', icon: Bell, items: notifications.map((notification) => ({ kind: 'notification' as const, notification })) },
    ]
    return all
  }, [posts, comments, tags, categories, roleFilteredUsers, notifications])

  const sections = useMemo(
    () =>
      allSections.filter(
        (section) =>
          (resultFilter === 'all' || section.id === resultFilter) &&
          section.items.length > 0,
      ),
    [allSections, resultFilter],
  )

  const flatItems = useMemo(() => sections.flatMap((section) => section.items), [sections])

  const flatIndex = new Map<string, number>()
  flatItems.forEach((item, index) => flatIndex.set(idOf(item), index))

  function idOf(item: SectionItem): string {
    switch (item.kind) {
      case 'post':
        return `post-${item.post.id}`
      case 'comment':
        return `comment-${item.comment.id}`
      case 'tag':
        return `tag-${item.tag}`
      case 'category':
        return `category-${item.category}`
      case 'user':
        return `user-${item.account.id}`
      case 'notification':
        return `notif-${item.notification.id}`
    }
  }

  // Desktop combobox pattern: the input borrows the active option's DOM id
  // for aria-activedescendant. Mobile is a dialog, not a combobox.
  const activeOptionId =
    mode === 'desktop' && activeIndex >= 0 && flatItems[activeIndex]
      ? `gsropt-${idOf(flatItems[activeIndex])}`
      : null
  useEffect(() => {
    onActiveOptionChange?.(activeOptionId)
    return () => onActiveOptionChange?.(null)
  }, [activeOptionId, onActiveOptionChange])

  useEffect(() => {
    setActiveIndex(-1)
  }, [normalized, resultFilter])

  // Role sub-filter only makes sense while its query is on screen.
  useEffect(() => {
    setUserRoleFilter('all')
  }, [normalized])

  const activate = (item: SectionItem) => {
    writeSearchHistory(user?.id, debouncedQuery)
    if (item.kind === 'post') {
      // Video posts are lessons in the existing Course Player; non-video posts
      // keep the existing Feed deep link. This avoids a second lesson route or
      // a parallel course feature.
      navigate(item.post.video ? `/lesson/${item.post.id}` : `/feed?post=${item.post.id}`)
    } else if (item.kind === 'comment') {
      const parent = visiblePostById.get(item.comment.postId)
      navigate(parent?.video ? `/lesson/${parent.id}` : `/feed?post=${item.comment.postId}`)
    } else if (item.kind === 'tag') {
      navigate(`/feed?tag=${encodeURIComponent(item.tag)}`)
    } else if (item.kind === 'category') {
      navigate(`/feed?cat=${encodeURIComponent(item.category)}`)
    } else if (item.kind === 'user') {
      // Profile has no ?user= param — feed search matches authorName instead.
      navigate(`/feed?q=${encodeURIComponent(item.account.name)}`)
    } else {
      navigate(`/notifications?n=${encodeURIComponent(item.notification.id)}`)
    }
    onClose()
  }

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setActiveIndex((current) => Math.min(flatItems.length - 1, current + 1))
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        setActiveIndex((current) => Math.max(0, current - 1))
      } else if (event.key === 'Home') {
        if (flatItems.length > 0) {
          event.preventDefault()
          setActiveIndex(0)
        }
      } else if (event.key === 'End') {
        if (flatItems.length > 0) {
          event.preventDefault()
          setActiveIndex(flatItems.length - 1)
        }
      } else if (event.key === 'Enter') {
        if (activeIndex >= 0 && flatItems[activeIndex]) {
          event.preventDefault()
          activate(flatItems[activeIndex])
        }
      } else if (event.key === 'Escape') {
        onClose()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, flatItems, activeIndex])

  // Lock body scroll while the mobile full-screen overlay is up.
  useEffect(() => {
    if (!open || mode !== 'mobile') return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [open, mode])

  if (!open) return null

  const showHistory = normalized.length === 0 && !tooShort
  const empty = normalized.length > 0 && !tooShort && flatItems.length === 0 && !scan.error

  // §14 filter chips — counts stay visible so the taxonomy is honest.
  const filterChips: Array<{ id: typeof resultFilter; label: string; count: number }> = [
    {
      id: 'all',
      label: 'সব',
      count: allSections.reduce((sum, section) => sum + section.items.length, 0),
    },
    ...allSections.map((section) => ({
      id: section.id as typeof resultFilter,
      label: section.title,
      count: section.items.length,
    })),
  ]
  const showFilterChips = !scan.error && normalized.length > 0 && !tooShort
  const feedResultCount = posts.length + comments.length + tags.length + categories.length
  const showSeeAll =
    !scan.error &&
    !tooShort &&
    !searching &&
    feedResultCount > 0 &&
    (resultFilter === 'all' ||
      resultFilter === 'posts' ||
      resultFilter === 'comments' ||
      resultFilter === 'tags' ||
      resultFilter === 'categories')

  const resultsBody = (
    <>
      <p role="status" aria-live="polite" className="sr-only" data-testid="global-search-count">
        {flatItems.length} ফলাফল পাওয়া গেছে
      </p>
      {searching ? (
        <p className="flex items-center gap-2 px-4 py-2 text-[11px] text-ink-subtle">
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          খুঁজছে…
        </p>
      ) : null}
      {showFilterChips ? (
        <div
          role="group"
          aria-label="ফলাফল ফিল্টার"
          data-testid="global-search-filter"
          className="flex gap-1.5 overflow-x-auto border-b border-line/50 px-2 py-1.5"
        >
          {filterChips.map((chip) => {
            const active = resultFilter === chip.id
            const disabled = chip.count === 0 && chip.id !== 'all'
            return (
              <button
                key={chip.id}
                type="button"
                data-testid={`global-search-filter-${chip.id}`}
                aria-pressed={active}
                aria-disabled={disabled}
                disabled={disabled}
                onClick={() => setResultFilter(chip.id)}
                className={cn(
                  'inline-flex min-h-7 shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors',
                  active
                    ? 'border-brand bg-brand text-white'
                    : 'border-line bg-surface text-ink-muted hover:border-brand/50 hover:text-ink',
                  disabled && 'cursor-not-allowed opacity-40 hover:border-line hover:text-ink-muted',
                )}
              >
                {chip.label}
                <span className="tabular-nums text-[10px] opacity-80">{chip.count}</span>
              </button>
            )
          })}
        </div>
      ) : null}

      {showFilterChips && users.length > 0 ? (
        <div
          role="group"
          aria-label="সদস্য রোল ফিল্টার"
          data-testid="global-search-user-role-filter"
          className="flex gap-1.5 overflow-x-auto border-b border-line/50 px-2 py-1.5"
        >
          {([
            { id: 'all', label: 'সব সদস্য', count: users.length },
            { id: 'admin', label: ROLE_LABEL.admin, count: userRoleCounts.admin },
            { id: 'paid_student', label: ROLE_LABEL.paid_student, count: userRoleCounts.paid_student },
            { id: 'user', label: ROLE_LABEL.user, count: userRoleCounts.user },
          ] as Array<{ id: typeof userRoleFilter; label: string; count: number }>).map((chip) => {
            const active = userRoleFilter === chip.id
            const disabled = chip.count === 0 && chip.id !== 'all'
            return (
              <button
                key={chip.id}
                type="button"
                data-testid={`global-search-user-role-${chip.id}`}
                aria-pressed={active}
                aria-disabled={disabled}
                disabled={disabled}
                onClick={() => setUserRoleFilter(chip.id)}
                className={cn(
                  'inline-flex min-h-6 shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors',
                  active
                    ? 'border-brand/60 bg-brand-soft text-[#8ab4f8]'
                    : 'border-line bg-surface text-ink-muted hover:border-brand/50 hover:text-ink',
                  disabled && 'cursor-not-allowed opacity-40',
                )}
              >
                {chip.label}
                <span className="tabular-nums text-[9px] opacity-80">{chip.count}</span>
              </button>
            )
          })}
        </div>
      ) : null}

      {scan.error ? (
        <div className="space-y-2 p-4 text-center" role="alert">
          <p className="text-xs font-semibold text-ink">{scan.error}</p>
          <p className="text-[11px] text-ink-subtle">একটু পরে আবার চেষ্টা করো।</p>
          <button
            type="button"
            onClick={() => {
              setRetryTick((tick) => tick + 1)
            }}
            className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full bg-brand px-3 text-xs font-semibold text-white transition-colors hover:brightness-110"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            আবার চেষ্টা করো
          </button>
        </div>
      ) : tooShort ? (
        <div className="space-y-1.5 p-6 text-center" data-testid="global-search-hint">
          <Search className="mx-auto size-6 text-ink-subtle" aria-hidden="true" />
          <p className="text-xs font-semibold text-ink">আরও একটা অক্ষর লিখুন</p>
          <p className="text-[11px] leading-relaxed text-ink-subtle">
            সার্চ অন্তত ২ অক্ষর থেকে কাজ করে — স্লো কমানো যায় টাইপিং কমিয়ে।
          </p>
        </div>
      ) : showHistory ? (
        <EmptyQueryPanel
          history={historyItems}
          recentPosts={recentPosts}
          trending={trending}
          onClear={() => {
            clearSearchHistory(user?.id)
            setHistoryItems([])
            onClose()
          }}
          onRemove={(entry) =>
            setHistoryItems(removeSearchHistoryItem(user?.id, entry))
          }
          onPick={(value) => {
            navigate(`/feed?q=${encodeURIComponent(value)}`, { replace: true })
            onClose()
          }}
          onOpenPost={(post) => {
            navigate(post.video ? `/lesson/${post.id}` : `/feed?post=${post.id}`)
            onClose()
          }}
          onPickTrending={(item) => {
            writeSearchHistory(user?.id, item.label)
            navigate(
              item.kind === 'tag'
                ? `/feed?tag=${encodeURIComponent(item.label)}`
                : `/feed?cat=${encodeURIComponent(item.label)}`,
            )
            onClose()
          }}
        />
      ) : empty ? (
        <div className="space-y-2 p-5 text-center">
          <Search className="mx-auto size-7 text-ink-subtle" aria-hidden="true" />
          <p className="text-xs font-semibold text-ink">
            ‘{debouncedQuery}’ নিয়ে কোনো ফলাফল নেই
          </p>
          <p className="text-[11px] leading-relaxed text-ink-muted">
            বানান ঠিক করে আবার চেষ্টা করো, অথবা নিচের সাজেশন ট্রাই করো।
          </p>
          {resultFilter !== 'all' || userRoleFilter !== 'all' ? (
            <button
              type="button"
              data-testid="global-search-clear-filters"
              onClick={() => {
                setResultFilter('all')
                setUserRoleFilter('all')
              }}
              className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full border border-line bg-surface px-3 text-xs font-medium text-ink-muted transition-colors hover:border-brand/50 hover:text-ink"
            >
              ফিল্টার মুছো
            </button>
          ) : null}
          <div className="flex flex-wrap justify-center gap-1.5 pt-1">
            {['React', 'স্টাডি প্ল্যান', 'কমিউনিটি'].map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => {
                  navigate(`/feed?q=${encodeURIComponent(suggestion)}`, { replace: true })
                  onClose()
                }}
                className="inline-flex min-h-7 cursor-pointer items-center rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-muted transition-colors hover:border-brand/50 hover:text-ink"
              >
                {suggestion}
              </button>
            ))}
          </div>
          <Link
            to={`/feed?q=${encodeURIComponent(debouncedQuery)}`}
            onClick={onClose}
            className="inline-flex min-h-8 items-center gap-1 rounded-full bg-brand px-3 text-xs font-semibold text-white transition-colors hover:brightness-110"
          >
            ফিডে দেখো <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="max-h-96 overflow-y-auto py-1">
          {sections.map((section) => {
            const Icon = section.icon
            const headingId = `gsd-heading-${section.id}`
            return (
              <section key={section.id} role="group" aria-labelledby={headingId}>
                <h3
                  id={headingId}
                  className="flex items-center gap-1.5 px-3 pb-0.5 pt-2 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle"
                >
                  <Icon className="size-3" aria-hidden="true" />
                  {section.title}
                </h3>
                <ul>
                  {section.items.map((entry) => {
                    const key = idOf(entry)
                    const idx = flatIndex.get(key) ?? -1
                    const isActive = idx === activeIndex
                    if (entry.kind === 'post') {
                      const post = entry.post
                      return (
                        <li key={key}>
                          <ResultRow
                            title={
                              <Highlighted text={post.title} query={normalized} />
                            }
                            subtitle={
                              <Highlighted
                                text={htmlToPlainText(post.body).trim().slice(0, 90)}
                                query={normalized}
                              />
                            }
                            badges={
                              <>
                                {post.video ? (
                                  <span
                                    data-testid="global-search-lesson-badge"
                                    className="inline-flex items-center gap-1 rounded-full border border-brand/40 bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-[#8ab4f8]"
                                  >
                                    <GraduationCap className="size-3" aria-hidden="true" />
                                    লেসন
                                  </span>
                                ) : null}
                                <VisibilityBadge visibility={post.visibility} />
                                {post.category ? (
                                  <span className="inline-flex items-center rounded-full border border-line bg-surface px-2 py-0.5 text-[10px] font-medium text-ink-subtle">
                                    {post.category}
                                  </span>
                                ) : null}
                              </>
                            }
                            kindLabel={post.video ? 'লেসন' : 'পোস্ট'}
                            active={isActive}
                            optionId={mode === 'desktop' ? `gsropt-${key}` : undefined}
                            onActivate={() => activate(entry)}
                          />
                        </li>
                      )
                    }
                    if (entry.kind === 'comment') {
                      const comment = entry.comment
                      return (
                        <li key={key}>
                          <ResultRow
                            title={
                              <Highlighted
                                text={htmlToPlainText(comment.body).trim().slice(0, 140)}
                                query={normalized}
                              />
                            }
                            subtitle={
                              <>
                                মন্তব্য —{' '}
                                <Highlighted text={comment.authorName} query={normalized} />
                              </>
                            }
                            meta={formatRelativeTime(comment.createdAt)}
                            kindLabel="কমেন্ট"
                            active={isActive}
                            optionId={mode === 'desktop' ? `gsropt-${key}` : undefined}
                            onActivate={() => activate(entry)}
                          />
                        </li>
                      )
                    }
                    if (entry.kind === 'tag' || entry.kind === 'category') {
                      const value = entry.kind === 'tag' ? entry.tag : entry.category
                      return (
                        <li key={key}>
                          <ResultRow
                            title={
                              <>
                                {entry.kind === 'tag' ? (
                                  <Hash className="inline size-3.5 text-ink-subtle" aria-hidden="true" />
                                ) : (
                                  <Folder className="inline size-3.5 text-ink-subtle" aria-hidden="true" />
                                )}{' '}
                                <Highlighted text={value} query={normalized} />
                              </>
                            }
                            subtitle={entry.kind === 'tag' ? 'এই ট্যাগের পোস্ট দেখো' : 'এই ক্যাটাগরির পোস্ট দেখো'}
                            kindLabel={entry.kind === 'tag' ? 'ট্যাগ' : 'ক্যাটাগরি'}
                            active={isActive}
                            optionId={mode === 'desktop' ? `gsropt-${key}` : undefined}
                            onActivate={() => activate(entry)}
                          />
                        </li>
                      )
                    }
                    if (entry.kind === 'user') {
                      const account = entry.account
                      return (
                        <li key={key}>
                          <ResultRow
                            title={<Highlighted text={account.name} query={normalized} />}
                            subtitle={
                              isAdmin && account.email
                                ? `${ROLE_LABEL[account.role]} · ${account.email}`
                                : ROLE_LABEL[account.role]
                            }
                            avatar={{ name: account.name, src: account.avatarUrl }}
                            kindLabel="সদস্য"
                            active={isActive}
                            optionId={mode === 'desktop' ? `gsropt-${key}` : undefined}
                            onActivate={() => activate(entry)}
                          />
                        </li>
                      )
                    }
                    const notification = entry.notification
                    return (
                      <li key={key}>
                        <ResultRow
                          title={<Highlighted text={notification.title} query={normalized} />}
                          subtitle={
                            notification.body ? (
                              <Highlighted text={notification.body} query={normalized} />
                            ) : (
                              ''
                            )
                          }
                          meta={formatRelativeTime(notification.createdAt)}
                          kindLabel="নোটিফিকেশন"
                          active={isActive}
                          optionId={mode === 'desktop' ? `gsropt-${key}` : undefined}
                          onActivate={() => activate(entry)}
                        />
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })}
          {showSeeAll ? (
            <div className="border-t border-line/50 px-2 py-2">
              <Link
                to={`/feed?q=${encodeURIComponent(debouncedQuery.trim())}`}
                onClick={onClose}
                data-testid="global-search-see-all"
                className="flex min-h-8 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold text-[#8ab4f8] transition-colors hover:bg-brand-soft/40"
              >
                ফিডে সব ফলাফল দেখো
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : null}
        </div>
      )}
    </>
  )

  if (mode === 'mobile') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="গ্লোবাল সার্চ"
        data-testid="global-search-overlay"
        className="fixed inset-0 z-50 flex flex-col bg-canvas"
      >
        <div className="sticky top-0 z-10 flex items-center gap-1.5 border-b border-line/70 bg-surface/95 px-2 py-2 backdrop-blur">
          <button
            type="button"
            onClick={onClose}
            aria-label="ফিরে যান"
            className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <ArrowLeft className="size-5" aria-hidden="true" />
          </button>
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <input
              autoFocus
              type="search"
              maxLength={100}
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.preventDefault()
                  onClose()
                }
              }}
              placeholder="পোস্ট, লেসন, সদস্য বা ট্যাগ খুঁজুন…"
              aria-label="গ্লোবাল সার্চ"
              className="h-11 w-full rounded-full border border-transparent bg-surface-raised pl-9 pr-10 text-base text-ink placeholder:text-ink-subtle focus:border-brand focus:bg-canvas focus:outline-none"
            />
            {query ? (
              <button
                type="button"
                onClick={() => onQueryChange('')}
                aria-label="সার্চ মুছো"
                className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-ink-subtle transition-colors hover:bg-surface-hover hover:text-ink"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto pb-8">{resultsBody}</div>
      </div>
    )
  }

  return (
    <div
      role="listbox"
      id="global-search-listbox"
      aria-label="গ্লোবাল সার্চ ফলাফল"
      data-testid="global-search-dropdown"
      className="absolute left-0 top-full z-40 mt-2 w-full overflow-hidden rounded-2xl border border-line bg-surface-raised shadow-pop animate-slide-up"
    >
      {resultsBody}
    </div>
  )
}

function ResultRow({
  title,
  subtitle,
  meta,
  kindLabel,
  active,
  onActivate,
  avatar,
  badges,
  optionId,
}: {
  title: ReactNode
  subtitle: ReactNode
  meta?: string
  kindLabel: string
  active: boolean
  onActivate: () => void
  avatar?: { name: string; src?: string }
  badges?: ReactNode
  /** Desktop only — marks the row as aria's option in the listbox. */
  optionId?: string
}) {
  return (
    <button
      type="button"
      id={optionId}
      role={optionId ? 'option' : undefined}
      aria-selected={optionId ? active : undefined}
      onClick={onActivate}
      data-testid="global-search-result"
      data-active={active ? 'true' : 'false'}
      className={cn(
        'flex w-full cursor-pointer items-start gap-2.5 px-3 py-2 text-left transition-colors',
        active ? 'bg-brand-soft/40' : 'hover:bg-surface-hover',
      )}
    >
      {avatar ? (
        <Avatar name={avatar.name} src={avatar.src} size="sm" className="shrink-0" />
      ) : (
        <span
          aria-hidden="true"
          className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-surface-hover text-[10px] font-bold text-ink-muted"
        >
          {kindLabel.charAt(0)}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="line-clamp-1 text-[13px] font-medium leading-snug text-ink">
          {title}
        </span>
        <span className="mt-0.5 block truncate text-[11px] text-ink-subtle">
          {subtitle}
        </span>
        {badges ? <span className="mt-1 flex flex-wrap items-center gap-1.5">{badges}</span> : null}
      </span>
      {meta ? (
        <time className="shrink-0 text-[10px] tabular-nums text-ink-subtle">
          {meta}
        </time>
      ) : null}
    </button>
  )
}

interface EmptyQueryPanelProps {
  history: string[]
  recentPosts: Post[]
  trending: Array<{ kind: 'tag' | 'category'; label: string; count: number }>
  onClear: () => void
  onRemove: (entry: string) => void
  onPick: (value: string) => void
  onOpenPost: (post: Post) => void
  onPickTrending: (item: { kind: 'tag' | 'category'; label: string }) => void
}

/** Empty-query state: private recent keywords (with individual delete) +
 *  three latest visible posts as suggestions + trending tags/categories (§38). */
function EmptyQueryPanel({
  history,
  recentPosts,
  trending,
  onClear,
  onRemove,
  onPick,
  onOpenPost,
  onPickTrending,
}: EmptyQueryPanelProps) {
  const nothing = history.length === 0 && recentPosts.length === 0 && trending.length === 0
  if (nothing) {
    return (
      <div className="space-y-1 p-3 text-center">
        <Search className="mx-auto size-5 text-ink-subtle" aria-hidden="true" />
        <p className="text-xs font-semibold text-ink-muted">
          অনুসন্ধান শুরু করো
        </p>
        <p className="text-[11px] text-ink-subtle">
          পোস্ট, কমেন্ট, সদস্য এবং নোটিফিকেশনে এক সাথে খোঁজো
        </p>
      </div>
    )
  }
  return (
    <div className="max-h-96 overflow-y-auto p-2">
      {history.length > 0 ? (
        <>
          <div className="flex items-center justify-between px-1 pb-1 pt-1">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
              সাম্প্রতিক অনুসন্ধান
            </span>
            <button
              type="button"
              onClick={onClear}
              className="cursor-pointer text-[10px] font-medium text-ink-subtle transition-colors hover:text-ink"
            >
              ইতিহাস মুছো
            </button>
          </div>
          <ul className="flex flex-wrap gap-1.5 px-1 pb-1">
            {history.map((entry) => (
              <li
                key={entry}
                className="inline-flex min-h-7 items-center gap-1 rounded-full border border-line bg-surface pl-2.5 pr-1 text-[11px] font-medium text-ink-muted"
              >
                <button
                  type="button"
                  onClick={() => onPick(entry)}
                  className="inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:text-ink"
                >
                  <Clock className="size-3" aria-hidden="true" />
                  {entry}
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(entry)}
                  aria-label={`মুছুন: ${entry}`}
                  data-testid={`history-delete-${entry}`}
                  className="grid size-5 cursor-pointer place-items-center rounded-full text-ink-subtle transition-colors hover:bg-surface-hover hover:text-ink"
                >
                  <X className="size-3" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {trending.length > 0 ? (
        <>
          <p
            className="px-1 pb-0.5 pt-2 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle"
            title="দেখা পোস্টের মধ্যে সবচেয়ে বেশি ব্যবহৃত"
          >
            ট্রেন্ডিং
          </p>
          <div
            className="flex flex-wrap gap-1.5 px-1 pb-1"
            data-testid="global-search-trending"
            role="group"
            aria-label="ট্রেন্ডিং ট্যাগ ও ক্যাটাগরি"
          >
            {trending.map((item) => (
              <button
                key={`${item.kind}-${item.label}`}
                type="button"
                onClick={() => onPickTrending(item)}
                data-testid={`trending-${item.kind}`}
                title={
                  item.kind === 'tag'
                    ? `#${item.label} — ${item.count}টি দৃশ্যমান পোস্টে`
                    : `${item.label} — ${item.count}টি দৃশ্যমান পোস্টে`
                }
                className="inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full border border-brand/30 bg-brand-soft/20 px-2.5 text-[11px] font-medium text-[#8ab4f8] transition-colors hover:border-brand/60 hover:bg-brand-soft/40 hover:text-white"
              >
                {item.kind === 'tag' ? (
                  <Hash className="size-3" aria-hidden="true" />
                ) : (
                  <Folder className="size-3" aria-hidden="true" />
                )}
                {item.label}
                <span className="tabular-nums text-[9px] opacity-70">{item.count}</span>
              </button>
            ))}
          </div>
        </>
      ) : null}
      {recentPosts.length > 0 ? (
        <>
          <p className="px-1 pb-0.5 pt-2 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
            সাম্প্রতিক পোস্ট
          </p>
          <ul>
            {recentPosts.map((post) => (
              <li key={post.id}>
                <button
                  type="button"
                  onClick={() => onOpenPost(post)}
                  data-testid="recent-post"
                  className="flex w-full cursor-pointer items-start gap-2 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-surface-hover"
                >
                  <FileText className="mt-0.5 size-4 shrink-0 text-ink-subtle" aria-hidden="true" />
                  <span className="line-clamp-2 text-[12px] font-medium leading-snug text-ink">
                    {post.title}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  )
}

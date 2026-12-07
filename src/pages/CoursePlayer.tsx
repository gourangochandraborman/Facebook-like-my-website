/*
 * §17 addendum — Course Player (lesson page). The whole lesson experience
 * on one full-screen surface, BTL-native end-to-end:
 *   ← Dashboard | COURSE PLAYER | batch | Progress bar
 *   Player (BTL-skinned — no platform chrome, ever)
 *   Title + Lesson pill + like/dislike/share/bookmark + Mark Complete
 *   Lesson tools (Notes | My Notes | Bookmarks | Copyright Warning | Resources |
 *          AI Assistant | Quiz | Discussion) — the shared VideoLessonPanel
 *   Course Content sidebar (admin-toggleable)
 *
 * Every element below the player is admin-configurable from
 * ADMIN CMS → Lesson Player (settings.lesson* keys).
 * The feed chrome (AppShell navbar/sidebar) never renders here —
 * opening a video from the feed shows only the video + lesson layout.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Award,
  Bell,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  GraduationCap,
  LayoutDashboard,
  LifeBuoy,
  Link2,
  LogOut,
  Search,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  UserRound,
  Play,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useSettings } from '@/context/SettingsContext'
import { EmptyState } from '@/components/ui/state'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { embedUrlFor } from '@/lib/video-links'
import { canPlatformEmbed } from '@/lib/video-policy'
import { useAuth as useAuthCtx } from '@/context/AuthContext'
import {
  postStore,
  savedPostStore,
  setReaction,
  toggleSavedPost,
  unreadNotificationCountFor,
} from '@/lib/demo-store'
import { Avatar } from '@/components/ui/avatar'
import {
  isLessonCompleted,
  setLessonCompleted,
} from '@/lib/lesson-completions'
import { courseOutline } from '@/lib/course-store'
import { OwnPlayer, YouTubeOwnPlayer, youtubeIdFor } from '@/components/feed/VideoEmbed'
import { VideoLessonPanel } from '@/components/feed/VideoLessonPanel'

const FALLBACK_BATCH = 'BTL Connect'
const DISLIKE_KEY = 'btl.lesson-dislikes'

function readDislikes(): string[] {
  try {
    const raw = window.localStorage.getItem(DISLIKE_KEY)
    const parsed = raw ? (JSON.parse(raw) as string[]) : []
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : []
  } catch {
    return []
  }
}

function writeDislikes(ids: string[]) {
  try {
    window.localStorage.setItem(DISLIKE_KEY, JSON.stringify([...new Set(ids)]))
  } catch {
    /* quota */
  }
}

function mmss(totalSeconds: number | null | undefined): string {
  if (totalSeconds == null || !Number.isFinite(totalSeconds)) return '—'
  const s = Math.max(0, Math.floor(totalSeconds))
  if (s >= 3600) {
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    const sec = s % 60
    return `${h}h ${String(m).padStart(2, '0')}m ${String(sec).padStart(2, '0')}s`
  }
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${m}:${String(sec).padStart(2, '0')}`
}

/**
 * Top navbar of the Course Player experience — target look:
 * brand · nav links (Dashboard / My Courses / Certificates / Support) ·
 * notification bell with live unread badge · user chip with menu.
 */
const NAV_ICONS = {
  dashboard: LayoutDashboard,
  courses: GraduationCap,
  certificates: Award,
  support: LifeBuoy,
} as const

function CoursePlayerNavbar() {
  const { user, logout } = useAuth()
  const { platformName, platformDescription, logoUrl, coursePlayerNavbar } = useSettings()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [unread, setUnread] = useState(() => unreadNotificationCountFor(user?.id))
  // Admins + paid students get the "paid" set; general users only get links the admin enabled for them.
  const isPaidAudience = user?.role === 'admin' || user?.role === 'paid_student'
  const homeHref = isPaidAudience ? '/feed' : '/'

  useEffect(() => {
    // Lazy initializer already read the current count; only re-check on
    // storage events and a slow poll from here on.
    const compute = () => setUnread(unreadNotificationCountFor(user?.id))
    const onStorage = () => compute()
    window.addEventListener('storage', onStorage)
    const timer = window.setInterval(compute, 15000)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.clearInterval(timer)
    }
  }, [user?.id])

  // Close the user menu on route change (render-time state adjustment) and on Escape.
  const [lastPath, setLastPath] = useState(location.pathname)
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname)
    setMenuOpen(false)
  }
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  const navItem =
    'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[12px] font-semibold transition-colors'

  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-[#07070f]/92 backdrop-blur-md">
      {/* Thin gradient accent on the far-left edge — target detail */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 h-full w-[3px] bg-gradient-to-b from-[#8b5cf6] via-[#d946ef] to-[#22d3ee]"
      />
      <div className="mx-auto flex h-14 max-w-[1760px] items-center gap-3 px-3 sm:gap-5 sm:px-5 lg:px-6">
        {/* Brand */}
        <Link to={homeHref} className="flex min-w-0 shrink-0 items-center gap-2.5" aria-label={`${platformName} — হোম`}>
          {logoUrl ? (
            <img src={logoUrl} alt={platformName} className="size-9 rounded-xl object-cover" />
          ) : (
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#8b5cf6] via-[#a78bfa] to-[#22d3ee] text-lg font-black text-white shadow-[0_0_18px_rgba(139,92,246,0.5)]">
              {(platformName.trim()[0] ?? 'B').toUpperCase()}
            </span>
          )}
          <span className="hidden min-w-0 leading-tight min-[420px]:block">
            <span className="block truncate text-[14px] font-extrabold tracking-tight text-white">
              {platformName}
            </span>
            <span className="mt-0.5 block truncate text-[8.5px] font-semibold uppercase tracking-[0.16em] text-white/35">
              {platformDescription}
            </span>
          </span>
        </Link>

        {/* Nav — admin-configured links, filtered by audience */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="প্রধান নেভিগেশন">
          {(['dashboard', 'courses', 'certificates', 'support'] as const).map((id) => {
            const cfg = coursePlayerNavbar[id]
            const visible = isPaidAudience ? cfg.showForPaid : cfg.showForFree
            if (!visible) return null
            const Icon = NAV_ICONS[id]
            const label = cfg.label.trim() || id
            const url = cfg.url.trim()
            const isExternal = url !== '' && !url.startsWith('/')
            const isActive = id === 'courses'
            const tone = isActive
              ? 'border border-[#8b5cf6]/50 bg-gradient-to-r from-[#7c3aed]/80 to-[#8b5cf6]/60 text-[#e9d5ff] shadow-[0_0_18px_-4px_rgba(139,92,246,0.6)]'
              : 'text-white/60 hover:bg-white/5 hover:text-white'
            if (url === '') {
              return (
                <span
                  key={id}
                  role="link"
                  aria-disabled="true"
                  title="অ্যাডমিন লিংক সেট করলে সক্রিয় হবে"
                  data-testid={`nav-${id}`}
                  className={cn(navItem, 'cursor-not-allowed text-white/35')}
                >
                  <Icon className="size-4" aria-hidden="true" /> {label}
                </span>
              )
            }
            const content = (
              <>
                <Icon className="size-4" aria-hidden="true" /> {label}
              </>
            )
            const className = cn(navItem, tone)
            return isExternal ? (
              <a
                key={id}
                href={url}
                {...(url.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noreferrer' })}
                className={className}
                data-testid={`nav-${id}`}
                {...(isActive ? { 'aria-current': 'page' } : {})}
              >
                {content}
              </a>
            ) : (
              <Link
                key={id}
                to={url}
                className={className}
                data-testid={`nav-${id}`}
                {...(isActive ? { 'aria-current': 'page' } : {})}
              >
                {content}
              </Link>
            )
          })}
        </nav>

        {/* Right side — bell + user */}
        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => navigate('/notifications')}
            aria-label={unread > 0 ? `নোটিফিকেশন (${Math.min(99, unread)} নতুন)` : 'নোটিফিকেশন'}
            className="relative grid size-10 cursor-pointer place-items-center rounded-full border border-white/10 text-white/70 transition-colors hover:border-[#8b5cf6]/50 hover:text-white"
          >
            <Bell className="size-5" aria-hidden="true" />
            {unread > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 grid size-5 place-items-center rounded-full bg-[#ef4444] text-[9px] font-bold tabular-nums text-white ring-2 ring-[#07070f]">
                {unread > 99 ? '99+' : unread}
              </span>
            ) : null}
          </button>
          <span aria-hidden="true" className="hidden h-6 w-px bg-white/10 min-[480px]:block" />
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((value) => !value)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="flex cursor-pointer items-center gap-2 rounded-full py-1 pl-1 pr-1.5 transition-colors hover:bg-white/5"
            >
              <Avatar name={user?.name ?? 'User'} size="sm" className="ring-[#8b5cf6]/40" />
              <span className="hidden max-w-32 truncate text-[12px] font-semibold text-white/85 min-[480px]:block">
                {user?.name ?? 'User'}
              </span>
              <ChevronDown
                className={cn('size-4 text-white/40 transition-transform duration-200', menuOpen && 'rotate-180')}
                aria-hidden="true"
              />
            </button>
            {menuOpen ? (
              <>
                <button
                  type="button"
                  aria-hidden="true"
                  tabIndex={-1}
                  className="fixed inset-0 z-40 cursor-default bg-transparent"
                  onClick={() => setMenuOpen(false)}
                />
                <div
                  role="menu"
                  className="absolute right-0 z-50 mt-2 w-52 overflow-hidden rounded-xl border border-white/10 bg-[#101018] py-1.5 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)]"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false)
                      navigate('/profile')
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 px-3.5 py-2.5 text-left text-[12px] font-medium text-white/80 transition-colors hover:bg-white/5 hover:text-white"
                  >
                    <UserRound className="size-4 text-white/45" aria-hidden="true" /> প্রোফাইল দেখুন
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false)
                      void logout()
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 px-3.5 py-2.5 text-left text-[12px] font-medium text-[#fca5a5] transition-colors hover:bg-[#ef4444]/10"
                  >
                    <LogOut className="size-4 text-[#fca5a5]/70" aria-hidden="true" /> লগআউট
                  </button>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  )
}

/** Platform video (non-YouTube, admin opted in) — plays inline via the official embed frame; poster until clicked. */
function PlatformLesson({ video }: { video: import('@/types').PostVideo }) {
  const { user } = useAuthCtx()
  const [started, setStarted] = useState(false)
  const allowed = canPlatformEmbed(user)
  const embedUrl = embedUrlFor(video)
  const name = video.providerName ?? video.provider ?? 'video'

  if (!allowed || !embedUrl) {
    // Embed off (default) or no legal frame — honest prompt instead of broken frame
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-[#8b5cf6]/30 bg-[#0b0b16]">
        {video.thumbnailUrl ? (
          <img src={video.thumbnailUrl} alt={video.title ?? 'Video thumbnail'} className="absolute inset-0 size-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#0b0b14] to-[#1b1430]" />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/45" />
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center">
          <p className="rounded-full border border-warning/40 bg-black/70 px-4 py-1.5 text-[11px] font-semibold text-[#ffd166] backdrop-blur-sm">
            {!allowed ? 'অতৃতীয়-পক্ষ এমবেড বন্ধ — Admin খুলতে পারেন' : 'এই প্ল্যাটফর্মের কোনো আইনি ফ্রেম নেই'}
          </p>
          <p className="max-w-md text-[10px] leading-relaxed text-white/75">
            BTL নিজস্ব প্লেয়ারে দেখাতে Creator সরাসরি .mp4/.webm লিংকে রূপান্তর করলেই চলবে — তা না হলে {name}-এ দেখুন।
          </p>
        </div>
      </div>
    )
  }

  if (started) {
    return (
      <iframe
        src={embedUrl}
        title={video.title ?? 'lesson video'}
        className="aspect-video w-full rounded-2xl border border-[#8b5cf6]/30 bg-black"
        allow="accelerometer; autoplay; fullscreen; picture-in-picture; encrypted-media; gyroscope"
        allowFullScreen
      />
    )
  }

  return (
    <button
      type="button"
      onClick={() => setStarted(true)}
      aria-label={video.title ?? 'Play lesson video'}
      className="group relative block aspect-video w-full cursor-pointer overflow-hidden rounded-2xl border border-[#8b5cf6]/30 text-left"
    >
      {video.thumbnailUrl ? (
        <img src={video.thumbnailUrl} alt={video.title ?? 'Video thumbnail'} className="absolute inset-0 size-full object-cover" referrerPolicy="no-referrer" />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#0b0b14] to-[#1b1430]" />
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/45" />
      <div className="pointer-events-none absolute left-3 top-3 rounded-full bg-red-600/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
        {name}
      </div>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="grid size-20 place-items-center rounded-full bg-gradient-to-br from-[#8b5cf6] via-[#a855f7] to-[#d946ef] text-white shadow-[0_0_45px_rgba(168,85,247,0.6)] ring-4 ring-[#a855f7]/25 transition-transform duration-200 group-hover:scale-110">
          <Play className="ml-1 size-9 fill-white" />
        </span>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 to-transparent p-3.5">
        <p className="line-clamp-2 max-w-3xl text-sm font-semibold text-white">{video.title ?? 'লেসন'}</p>
        <p className="mt-1 text-[10px] text-white/70">Official embed frame · ভিডিও {name}-এর সম্পত্তি</p>
      </div>
    </button>
  )
}

export default function CoursePlayerPage() {
  const { postId } = useParams<{ postId: string }>()
  const { user } = useAuth()
  const settings = useSettings()
  const navigate = useNavigate()
  const [, bump] = useState(0)
  const [search, setSearch] = useState('')
  const [theater, setTheater] = useState(false)
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({})
  const [showCourseContent, setShowCourseContent] = useState(true)
  const [saved, setSaved] = useState(() => (postId ? savedPostStore.list().includes(postId) : false))
  const [dislikes, setDislikes] = useState<string[]>(() => readDislikes())
  const [shareCopied, setShareCopied] = useState(false)
  const shareTimer = useRef<number | null>(null)
  const [outlineVersion, setOutlineVersion] = useState(0)
  const outline = useMemo(() => courseOutline(user), [user, outlineVersion])
  const flatLessonPosts = useMemo(
    () => [
      ...outline.parts.flatMap((part) =>
        part.milestones.flatMap((milestone) =>
          milestone.modules.flatMap((module) => module.lessons.map((lesson) => lesson.post)),
        ),
      ),
      ...outline.unassigned.map((lesson) => lesson.post),
    ],
    [outline],
  )
  const post = useMemo(
    () => (postId ? postStore.list().find((item) => item.id === postId) ?? null : null),
    [postId],
  )
  const completed = post && user ? isLessonCompleted(user.id, post.id) : false
  const progress = useMemo(
    () => ({
      completed: outline.done,
      total: outline.total,
      percent: outline.total > 0 ? Math.round((outline.done / outline.total) * 100) : 0,
    }),
    [outline],
  )
  const currentIndex = flatLessonPosts.findIndex((lesson) => lesson.id === post?.id)

  /** Current location in the hierarchy (part → milestone → module) + open-state defaults. */
  const currentPath = useMemo(() => {
    if (!post) return { partId: null as string | null, milestoneId: null as string | null, moduleId: null as string | null }
    for (const part of outline.parts) {
      for (const milestone of part.milestones) {
        for (const module of milestone.modules) {
          if (module.lessons.some((lesson) => lesson.post.id === post.id)) {
            return { partId: part.id, milestoneId: milestone.id, moduleId: module.id }
          }
        }
      }
    }
    return { partId: null, milestoneId: null, moduleId: null }
  }, [outline, post])
  const currentModule = useMemo(() => {
    for (const part of outline.parts) {
      for (const milestone of part.milestones) {
        const found = milestone.modules.find((module) => module.id === currentPath.moduleId)
        if (found) return found
      }
    }
    return null
  }, [outline, currentPath.moduleId])
  const moduleLessonIndex = currentModule && post
    ? currentModule.lessons.findIndex((lesson) => lesson.post.id === post.id) + 1
    : 0
  const moduleDone = currentModule?.doneCount ?? 0
  const moduleTotal = currentModule?.lessons.length ?? 0

  const query = search.trim().toLowerCase()
  const filteredParts = useMemo(() => {
    if (!query) return outline.parts
    const match = (title: string) => title.toLowerCase().includes(query)
    return outline.parts
      .map((part) => ({
        ...part,
        milestones: part.milestones
          .map((milestone) => ({
            ...milestone,
            modules: milestone.modules
              .map((module) => ({
                ...module,
                lessons: module.lessons.filter(
                  (lesson) => match(lesson.title) || match(module.title) || match(milestone.title) || match(part.title),
                ),
              }))
              .filter((module) => module.lessons.length > 0),
          }))
          .filter((milestone) => milestone.modules.length > 0),
      }))
      .filter((part) => part.milestones.length > 0)
  }, [outline, query])
  const isOpen = (id: string) =>
    openGroups[id] ?? (currentPath.partId === id || currentPath.milestoneId === id || currentPath.moduleId === id)

  const totalCourseSeconds = outline.totalSeconds
  const batchName = user?.batchName?.trim() || FALLBACK_BATCH

  // The group containing the current lesson defaults to open in the render pass
  // (`openGroups[key] ?? key === groupKey`), so no initialization effect is needed.

  useEffect(
    () => () => {
      if (shareTimer.current) window.clearTimeout(shareTimer.current)
    },
    [],
  )

  // Previous / Next lesson navigation + "Auto-next lesson" preference
  const prevLesson = currentIndex > 0 ? flatLessonPosts[currentIndex - 1] : null
  const nextLesson =
    currentIndex >= 0 && currentIndex < flatLessonPosts.length - 1 ? flatLessonPosts[currentIndex + 1] : null
  const [autoNext, setAutoNext] = useState(() => {
    try {
      return window.localStorage.getItem('btl.auto-next-lesson') === '1'
    } catch {
      return false
    }
  })
  const toggleAutoNext = () => {
    setAutoNext((value) => {
      try {
        window.localStorage.setItem('btl.auto-next-lesson', value ? '0' : '1')
      } catch {
        /* quota */
      }
      return !value
    })
  }
  const handleVideoEnded = () => {
    if (autoNext && nextLesson) navigate(`/lesson/${nextLesson.id}`)
  }

  if (!post || !post.video) {
    return (
      <div className="relative min-h-dvh overflow-x-clip bg-[#07070f] text-ink">
        <CoursePlayerNavbar />
        <div className="grid min-h-[calc(100dvh-3.5rem)] place-items-center px-4 text-ink">
          <EmptyState
            icon={GraduationCap}
            title="লেসন পাওয়া যায়নি"
            body="এই ভিডিওটি নেই বা মুছে ফেলা হয়েছে।"
            action={<Link to="/feed"><Button>ফিডে ফিরুন</Button></Link>}
          />
        </div>
      </div>
    )
  }

  const video = post.video
  // Route ANY recognizable YouTube URL to the chrome-free player — even if the
  // post was stored with a different/missing provider (legacy rows, pasted aliases).
  const isYouTubeVideo = Boolean(youtubeIdFor(video))
  const myReaction = (post.myReaction ?? null) as 'like' | 'love' | 'haha' | 'wow' | 'sad' | 'angry' | null
  const isLiked = myReaction === 'like'
  const isDisliked = dislikes.includes(post.id)
  const completedLabel = completed ? '✓ Completed' : 'Mark Complete'
  const showSidebar = settings.coursePlayerSidebar

  const toggleLike = () => {
    if (!user) return
    setReaction(post.id, isLiked ? null : 'like', { id: user.id, name: user.name, role: user.role })
    bump((v) => v + 1)
  }
  const toggleDislike = () => {
    setDislikes((current) => {
      const next = current.includes(post.id) ? current.filter((id) => id !== post.id) : [...current, post.id]
      writeDislikes(next)
      return next
    })
  }
  const copyLessonLink = async () => {
    const url = `${window.location.origin}/lesson/${post.id}`
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = url
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      try {
        document.execCommand('copy')
      } catch {
        /* clipboard unavailable */
      }
      textarea.remove()
    }
    setShareCopied(true)
    if (shareTimer.current) window.clearTimeout(shareTimer.current)
    shareTimer.current = window.setTimeout(() => setShareCopied(false), 2000)
  }
  const toggleSave = () => {
    setSaved(
      toggleSavedPost(post.id, user ? { id: user.id, name: user.name } : undefined),
    )
  }
  const toggleComplete = () => {
    if (!user) return
    setLessonCompleted(user.id, post.id, !completed)
    bump((v) => v + 1)
    setOutlineVersion((v) => v + 1)
  }

  const iconCircle =
    'grid size-9 cursor-pointer place-items-center rounded-full border border-white/12 text-white/65 transition-all duration-200 hover:border-[#8b5cf6]/60 hover:bg-[#8b5cf6]/10 hover:text-white'

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-[#07070f] text-ink">
      {/* Ambient glows — deep violet left, faint cyan right */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-44 top-[-10%] size-[36rem] rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.32),transparent_70%)] blur-3xl" />
        <div className="absolute -right-44 bottom-[-15%] size-[38rem] rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.16),transparent_70%)] blur-3xl" />
        <div className="absolute left-1/2 top-1/2 size-[46rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.06),transparent_70%)] blur-3xl" />
      </div>

      <CoursePlayerNavbar />

      <div className="relative mx-auto max-w-[1760px] px-3 pb-14 pt-2 sm:px-5">
        {/* ─── Header: ← Dashboard | COURSE PLAYER | batch ...... Progress ─── */}
        <header className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2">
          <button
            type="button"
            onClick={() => navigate(`/feed?post=${post.id}`)}
            className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 text-[12px] font-medium text-white/55 transition-colors hover:text-white"
            aria-label="ড্যাশবোর্ডে ফিরুন (ভিডিও হাইলাইট থাকবে)"
            title="ড্যাশবোর্ডে ফিরুন — ভিডিওটি হাইলাইট থাকবে"
          >
            <ArrowLeft className="size-4" aria-hidden="true" /> Dashboard
          </button>
          <div className="min-w-0 leading-tight">
            <p className="text-[9px] font-extrabold uppercase tracking-[0.22em] text-[#f472b6]">Course Player</p>
            <p className="mt-0.5 max-w-56 truncate bg-gradient-to-r from-[#c4b5fd] via-[#a78bfa] to-[#f0abfc] bg-clip-text text-[14px] font-extrabold text-transparent sm:max-w-none sm:text-base">
              {batchName}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2 sm:min-w-44" aria-label="Progress">
            <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-white/40">Progress</span>
            <div className="h-1.5 w-28 overflow-hidden rounded-full bg-white/10 sm:w-40" role="progressbar" aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100} aria-label="কোর্সের মোট অগ্রগতি">
              <div className="h-full rounded-full bg-gradient-to-r from-[#8b5cf6] via-[#a855f7] to-[#d946ef] shadow-[0_0_10px_rgba(168,85,247,0.8)] transition-all duration-500" style={{ width: `${Math.max(progress.percent, 1.5)}%` }} />
            </div>
            <span className="text-[11px] font-bold tabular-nums text-white/80">{progress.percent}%</span>
          </div>
        </header>

        <div className={cn('mt-2 grid gap-5', !theater && showSidebar ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)] 2xl:grid-cols-[minmax(0,1fr)_384px]' : 'grid-cols-1')}>
          {/* ─── Player column ─── */}
          <section className={cn('min-w-0', (!showSidebar || theater) && 'mx-auto w-full max-w-[1060px]')}>
            <div className="relative">
              {/* Protected pill over the player */}
              <span className="pointer-events-none absolute left-3 top-3 z-40 inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#0b0b16]/85 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-[#e2e8f0] backdrop-blur-sm">
                <ShieldCheck className="size-3 text-[#ffd166]" aria-hidden="true" /> Protected
              </span>
              {isYouTubeVideo ? (
                <YouTubeOwnPlayer video={video} autoplay onEnded={handleVideoEnded} theater={theater} onToggleTheater={() => setTheater((value) => !value)} />
              ) : video.provider === 'direct' || video.kind === 'upload' ? (
                <OwnPlayer src={video.url} poster={video.thumbnailUrl} autoplay onEnded={handleVideoEnded} theater={theater} onToggleTheater={() => setTheater((value) => !value)} />
              ) : (
                <PlatformLesson video={video} />
              )}
            </div>

            {/* ─── Lesson info card (title / meta / actions / tools) ─── */}
            {settings.lessonShowTitle || settings.lessonShowLessonMeta || settings.lessonShowMarkComplete || settings.lessonShowTools ? (
              <div className="mt-4 rounded-2xl border border-white/5 bg-[#0e0e18]/95 p-4 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.8)] backdrop-blur sm:p-5">
                {settings.lessonShowTitle ? (
                  <h1 className="min-w-0 break-words text-lg font-extrabold leading-snug tracking-tight text-[#f8fafc] sm:text-2xl">
                    {post.title}
                  </h1>
                ) : null}
                {settings.lessonShowLessonMeta ? (
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#a1a1aa]">
                      Lesson
                    </span>
                    <p className="text-[11px] tabular-nums text-white/40">
                      {post.authorName} · {currentIndex >= 0 ? `Lesson ${currentIndex + 1}/${flatLessonPosts.length}` : 'Lesson'}{video.durationSeconds ? ` · ${mmss(video.durationSeconds)}` : ''}
                    </p>
                  </div>
                ) : null}

                {/* Actions row */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleLike}
                    aria-pressed={isLiked}
                    aria-label="Like"
                    title="Like"
                    className={cn(iconCircle, isLiked && 'border-[#3b82f6]/60 bg-[#3b82f6]/15 text-[#60a5fa]')}
                  >
                    <ThumbsUp className={cn('size-4', isLiked && 'fill-[#3b82f6] text-[#60a5fa]')} />
                  </button>
                  <button
                    type="button"
                    onClick={toggleDislike}
                    aria-pressed={isDisliked}
                    aria-label="Dislike"
                    title="Dislike"
                    className={cn(iconCircle, isDisliked && 'border-[#f87171]/60 bg-[#f87171]/10 text-[#f87171]')}
                  >
                    <ThumbsDown className={cn('size-4', isDisliked && 'fill-[#f87171] text-[#f87171]')} />
                  </button>
                  <button
                    type="button"
                    onClick={copyLessonLink}
                    aria-label={shareCopied ? 'লিংক কপি হয়েছে' : 'লেসনের লিংক কপি করুন'}
                    title={shareCopied ? 'লিংক কপি হয়েছে ✓' : 'লেসনের লিংক কপি করুন'}
                    className={cn(iconCircle, shareCopied && 'border-emerald-400/50 bg-emerald-400/10 text-emerald-300')}
                  >
                    {shareCopied ? <Check className="size-4" /> : <Link2 className="size-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={toggleSave}
                    aria-pressed={saved}
                    aria-label="Bookmark"
                    title="Bookmark"
                    className={cn(iconCircle, saved && 'border-[#facc15]/50 bg-[#facc15]/10 text-[#facc15]')}
                  >
                    <Bookmark className={cn('size-4', saved && 'fill-[#facc15] text-[#facc15]')} />
                  </button>
                  {settings.lessonShowMarkComplete ? (
                    <button
                      type="button"
                      onClick={toggleComplete}
                      aria-pressed={completed}
                      className={cn(
                        'ml-auto inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-4 text-[12px] font-bold text-white transition-all duration-200',
                        completed
                          ? 'bg-gradient-to-r from-[#22c55e] to-[#16a34a] shadow-[0_10px_28px_-10px_rgba(34,197,94,0.55)] hover:from-[#16a34a] hover:to-[#15803d]'
                          : 'bg-gradient-to-r from-[#8b5cf6] via-[#7c3aed] to-[#22d3ee] shadow-[0_10px_28px_-10px_rgba(139,92,246,0.6)] hover:brightness-110',
                      )}
                    >
                      {completed ? <Check className="size-4" aria-hidden="true" /> : null}
                      {completedLabel}
                    </button>
                  ) : null}
                </div>

                {/* Lesson tools (shared panel) */}
                {settings.lessonShowTools ? (
                  <div className="mt-4">
                    <VideoLessonPanel
                      postId={post.id}
                      title={post.title}
                      body={post.body}
                      attachments={post.attachments}
                      visibility={post.visibility}
                      onCommentsChanged={() => bump((value) => value + 1)}
                      tabVisibility={{
                        notes: settings.lessonTabNotes,
                        'my-notes': settings.lessonTabMyNotes,
                        bookmarks: settings.lessonTabBookmarks,
                        copyright: settings.lessonTabCopyright,
                        resources: settings.lessonTabResources,
                        assistant: settings.lessonTabAssistant,
                        quiz: settings.lessonTabQuiz,
                      }}
                    />
                  </div>
                ) : null}

              </div>
            ) : null}

            {/* Previous / Next lesson + auto-next — always available */}
            <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-white/5 bg-[#0e0e18]/95 px-4 py-2.5 backdrop-blur">
              <button
                type="button"
                disabled={!prevLesson}
                onClick={() => prevLesson && navigate(`/lesson/${prevLesson.id}`)}
                className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-[#15151f] px-3 text-[11px] font-semibold text-white/70 transition-all duration-200 hover:border-[#8b5cf6]/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ChevronDown className="size-4 rotate-90" aria-hidden="true" /> Previous
              </button>
              <button
                type="button"
                role="checkbox"
                aria-checked={autoNext}
                onClick={toggleAutoNext}
                className="inline-flex cursor-pointer items-center gap-2 text-[11px] font-medium text-white/55 transition-colors hover:text-white/85"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'grid size-4 place-items-center rounded-[4px] border transition-colors duration-200',
                    autoNext ? 'border-[#d946ef]/70 bg-[#d946ef]' : 'border-white/20 bg-white/5',
                  )}
                >
                  {autoNext ? <Check className="size-3 text-white" strokeWidth={3.5} /> : null}
                </span>
                Auto-next lesson
              </button>
              <button
                type="button"
                disabled={!nextLesson}
                onClick={() => nextLesson && navigate(`/lesson/${nextLesson.id}`)}
                className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-[#15151f] px-3 text-[11px] font-semibold text-white/70 transition-all duration-200 hover:border-[#8b5cf6]/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
              >
                Next <ChevronDown className="size-4 -rotate-90" aria-hidden="true" />
              </button>
            </div>
          </section>

                    {/* ─── Sidebar: Running module / Course Content (admin-toggleable) ─── */}
          {!theater && showSidebar ? (
            <aside
              className="flex max-h-[62vh] flex-col overflow-hidden rounded-2xl border border-[#8b5cf6]/20 bg-[#0e0e18]/95 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.8)] backdrop-blur lg:order-none lg:max-h-[80vh]"
              aria-label="Course content"
            >
              <div className="border-b border-white/5 p-3.5">
                <div className="flex items-center gap-2">
                  <p className="shrink-0 text-[11px] font-extrabold tracking-wide text-[#67e8f9]">
                    Running Module <span className="text-[#f0f0f5]">: {moduleLessonIndex || '–'}</span>
                  </p>
                  <div
                    className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-white/8"
                    role="progressbar"
                    aria-valuenow={moduleDone}
                    aria-valuemin={0}
                    aria-valuemax={moduleTotal}
                    aria-label="এই মডিউলের অগ্রগতি"
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#d946ef] via-[#a855f7] to-[#8b5cf6] shadow-[0_0_10px_rgba(217,70,239,0.7)] transition-all duration-500"
                      style={{ width: `${moduleTotal ? Math.round((moduleDone / moduleTotal) * 100) : 0}%` }}
                    />
                  </div>
                  <span className="shrink-0 text-[10px] font-bold tabular-nums text-[#ff8ae2]">
                    {moduleDone}/{moduleTotal}
                  </span>
                </div>
                {currentModule ? (
                  <p className="mt-1 truncate text-[8.5px] font-semibold uppercase tracking-[0.14em] text-white/30">
                    {currentModule.title}
                  </p>
                ) : null}
                <label className="mt-2.5 flex h-8 items-center gap-2 rounded-lg border border-white/8 bg-[#15151f] px-2.5 transition-colors focus-within:border-[#8b5cf6]/60">
                  <Search className="size-4 shrink-0 text-white/35" aria-hidden="true" />
                  <input
                    type="text"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search lesson..."
                    aria-label="Search lesson"
                    className="h-full w-full bg-transparent text-[11px] text-white/85 outline-none placeholder:text-white/30"
                  />
                </label>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto p-2.5">
                <div className="flex items-center justify-between px-1.5 pb-1.5">
                  <p className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-white/35">Course Content</p>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] tabular-nums text-white/30">{mmss(totalCourseSeconds).replace(/^0:00$|^—$/, '0m')} · {progress.completed}/{progress.total}</span>
                    <button
                      type="button"
                      onClick={() => setShowCourseContent((value) => !value)}
                      aria-expanded={showCourseContent}
                      aria-label={showCourseContent ? 'Course Content লুকান' : 'Course Content দেখান'}
                      className="grid size-6 cursor-pointer place-items-center rounded-full border border-white/10 text-white/45 transition-colors hover:border-[#8b5cf6]/50 hover:text-white"
                    >
                      {showCourseContent ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
                    </button>
                  </div>
                </div>
                {showCourseContent ? (
                  <>
                {filteredParts.map((part) => {
                  const openPart = isOpen(part.id)
                  const partLessons = part.milestones.flatMap((milestone) =>
                    milestone.modules.flatMap((module) => module.lessons),
                  )
                  const partDone = partLessons.filter((lesson) => lesson.done).length
                  return (
                    <div key={part.id} className="mb-1.5 overflow-hidden rounded-xl border border-white/6 bg-[#10101a]">
                      {/* ─── PART ─── */}
                      <button
                        type="button"
                        aria-expanded={openPart}
                        onClick={() => setOpenGroups((current) => ({ ...current, [part.id]: !openPart }))}
                        className="flex w-full cursor-pointer items-center gap-2 px-2 py-2 text-left transition-colors hover:bg-white/[0.03]"
                      >
                        {openPart ? <ChevronDown className="size-3.5 shrink-0 text-white/40" /> : <ChevronRight className="size-3.5 shrink-0 text-white/40" />}
                        <span className="shrink-0 rounded-md bg-[#d946ef]/20 px-1.5 py-0.5 text-[8px] font-extrabold uppercase tracking-widest text-[#ff8ae2]">Part</span>
                        <span className="min-w-0 flex-1 truncate text-[10.5px] font-bold text-white/85">{part.title}</span>
                        <span className="shrink-0 text-[8.5px] tabular-nums text-white/30">{partDone}/{partLessons.length}</span>
                      </button>
                      {openPart ? (
                        <div className="border-t border-white/5 p-1.5">
                          {part.milestones.map((milestone) => {
                            const openMilestone = isOpen(milestone.id)
                            const milestoneLessons = milestone.modules.flatMap((module) => module.lessons)
                            const milestoneDone = milestoneLessons.filter((lesson) => lesson.done).length
                            return (
                              <div key={milestone.id} className="mb-1 last:mb-0">
                                {/* ─── MILESTONE ─── */}
                                <button
                                  type="button"
                                  aria-expanded={openMilestone}
                                  onClick={() => setOpenGroups((current) => ({ ...current, [milestone.id]: !openMilestone }))}
                                  className="flex w-full cursor-pointer items-center gap-2 rounded-md px-1.5 py-1.5 text-left transition-colors hover:bg-white/[0.03]"
                                >
                                  {openMilestone ? <ChevronDown className="size-3 shrink-0 text-white/35" /> : <ChevronRight className="size-3 shrink-0 text-white/35" />}
                                  <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-gradient-to-br from-[#8b5cf6] to-[#d946ef]" />
                                  <span className="min-w-0 flex-1 truncate text-[9px] font-bold uppercase tracking-[0.16em] text-[#c4b5fd]/85">
                                    {milestone.title}
                                  </span>
                                  <span className="shrink-0 text-[8px] tabular-nums text-white/30">{milestoneDone}/{milestoneLessons.length}</span>
                                </button>
                                {openMilestone ? (
                                  <div className="pl-3.5">
                                    {milestone.modules.map((module) => {
                                      const openModule = isOpen(module.id)
                                      const moduleLessons = module.lessons
                                      const moduleSecs = moduleLessons.reduce((sum, lesson) => sum + (lesson.durationSeconds ?? 0), 0)
                                      return (
                                        <div key={module.id} className="mb-1 last:mb-0">
                                          {/* ─── MODULE ─── */}
                                          <button
                                            type="button"
                                            aria-expanded={openModule}
                                            onClick={() => setOpenGroups((current) => ({ ...current, [module.id]: !openModule }))}
                                            className="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-white/5 bg-[#12121c] px-2 py-1.5 text-left transition-colors hover:border-white/10 hover:bg-white/[0.03]"
                                          >
                                            {openModule ? <ChevronDown className="size-3.5 shrink-0 text-white/40" /> : <ChevronRight className="size-3.5 shrink-0 text-white/40" />}
                                            <span className="min-w-0 flex-1">
                                              <span className="block truncate text-[10px] font-bold text-white/80">{module.title}</span>
                                              <span className="mt-0.5 block text-[8px] tabular-nums text-white/30">
                                                {mmss(moduleSecs).replace(/^0:00$|^—$/, '0m')} · {module.doneCount}/{moduleLessons.length} complete
                                              </span>
                                            </span>
                                          </button>
                                          {openModule ? (
                                            <ul className="p-1">
                                              {moduleLessons.map((lesson) => {
                                                const done = lesson.done
                                                const active = lesson.post.id === post?.id
                                                return (
                                                  <li key={lesson.id}>
                                                    <button
                                                      type="button"
                                                      onClick={() => navigate(`/lesson/${lesson.post.id}`)}
                                                      aria-current={active ? 'true' : undefined}
                                                      className={cn(
                                                        'flex w-full cursor-pointer items-start gap-2 rounded-lg border px-2 py-1.5 text-left transition-all duration-200',
                                                        active
                                                          ? 'border-[#8b5cf6]/70 bg-gradient-to-r from-[#8b5cf6]/30 via-[#a855f7]/22 to-[#d946ef]/18 shadow-[0_0_22px_-6px_rgba(139,92,246,0.55)]'
                                                          : 'border-transparent hover:bg-white/[0.03]',
                                                      )}
                                                    >
                                                      <span
                                                        className={cn(
                                                          'mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border',
                                                          done ? 'border-emerald-500/70 bg-emerald-500' : 'border-white/20',
                                                        )}
                                                        aria-hidden="true"
                                                      >
                                                        {done ? <Check className="size-2.5 text-[#052e16]" strokeWidth={3.5} /> : null}
                                                      </span>
                                                      <span className="min-w-0 flex-1">
                                                        <span className={cn('line-clamp-2 text-[10px] font-semibold leading-snug', active ? 'text-[#f3e8ff]' : 'text-white/60')}>
                                                          {lesson.title || '(Untitled lesson)'}
                                                        </span>
                                                        <span className="mt-0.5 block text-[8px] tabular-nums text-white/30">
                                                          {mmss(lesson.durationSeconds)}
                                                        </span>
                                                      </span>
                                                    </button>
                                                  </li>
                                                )
                                              })}
                                            </ul>
                                          ) : null}
                                        </div>
                                      )
                                    })}
                                  </div>
                                ) : null}
                              </div>
                            )
                          })}
                        </div>
                      ) : null}
                    </div>
                  )
                })}
                {/* ─── Unsorted visible lessons (not yet placed in a module) ─── */}
                {outline.unassigned.length > 0 && !query ? (
                  <div className="mb-1.5 overflow-hidden rounded-xl border border-dashed border-white/10 p-1.5">
                    <p className="px-2 pb-1 pt-1 text-[9px] font-extrabold uppercase tracking-[0.18em] text-white/35">
                      Unsorted · {outline.unassigned.length}
                    </p>
                    <ul>
                      {outline.unassigned.map((lesson) => {
                        const done = lesson.done
                        const active = lesson.post.id === post?.id
                        return (
                          <li key={lesson.id}>
                            <button
                              type="button"
                              onClick={() => navigate(`/lesson/${lesson.post.id}`)}
                              aria-current={active ? 'true' : undefined}
                              className={cn(
                                'flex w-full cursor-pointer items-start gap-2 rounded-lg border px-2 py-1.5 text-left transition-all duration-200',
                                active
                                  ? 'border-[#8b5cf6]/70 bg-gradient-to-r from-[#8b5cf6]/30 via-[#a855f7]/22 to-[#d946ef]/18'
                                  : 'border-transparent hover:bg-white/[0.03]',
                              )}
                            >
                              <span
                                className={cn(
                                  'mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border',
                                  done ? 'border-emerald-500/70 bg-emerald-500' : 'border-white/20',
                                )}
                                aria-hidden="true"
                              >
                                {done ? <Check className="size-2.5 text-[#052e16]" strokeWidth={3.5} /> : null}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className={cn('line-clamp-2 text-[10px] font-semibold leading-snug', active ? 'text-[#f3e8ff]' : 'text-white/60')}>
                                  {lesson.title || '(Untitled lesson)'}
                                </span>
                                <span className="mt-0.5 block text-[8px] tabular-nums text-white/30">
                                  {mmss(lesson.durationSeconds)}
                                </span>
                              </span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                ) : null}
                {filteredParts.length === 0 && outline.unassigned.length === 0 ? (
                  <p className="px-3 py-8 text-center text-[11px] text-white/35">কোনো লেসন পাওয়া যায়নি।</p>
                ) : null}
                  </>
                ) : null}
              </div>

              <div className="border-t border-white/5 p-3">
                <p className="text-center text-[10px] tabular-nums text-white/40">
                  {progress.completed}/{progress.total} lessons complete
                </p>
              </div>
            </aside>
          ) : null}
        </div>
      </div>
    </div>
  )
}

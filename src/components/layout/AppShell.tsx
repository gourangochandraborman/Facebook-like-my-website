import type { ReactNode } from 'react'
import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Archive,
  BarChart3,
  Bell,
  Bookmark,
  ChevronDown,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  FileText,
  Fingerprint,
  Flag,
  Folder,
  Globe,
  Hash,
  Heart,
  HardDrive,
  HeartPulse,
  History,
  KeyRound,
  Plug,
  Wrench,
  Boxes,
  ClipboardCheck,
  Home,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PlusSquare,
  Search,
  Settings2,
  Shield,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { ComingSoonPill } from '@/components/ui/coming-soon'
import { deliverDueNotifications } from '@/lib/scheduled-notifications'
import { enforceWindow } from '@/lib/scheduled-maintenance'
import { maybeAutoBackup } from '@/lib/auto-backup'
import { useAuth } from '@/context/AuthContext'
import { getPlatformSettings } from '@/lib/demo-store'
import { logSecurityEvent } from '@/lib/demo-store'
import {
  NOTIFICATIONS_CHANGED_EVENT,
  openReportCount,
  unreadNotificationCountFor,
} from '@/lib/demo-store'
import { writeSearchHistory } from '@/lib/search'
import { SearchDropdown } from '@/components/layout/SearchDropdown'
import { myDraftCount } from '@/lib/drafts'
import { useSettings } from '@/context/SettingsContext'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/feed', label: 'Feed', icon: Home },
  { to: '/my-posts', label: 'My Posts', icon: FileText },
  { to: '/members', label: 'Members', icon: Users },
  { to: '/create', label: 'Create Post', icon: PlusSquare },
  { to: '/saved', label: 'Saved', icon: Bookmark },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/activity', label: 'Activity', icon: History },
  { to: '/profile', label: 'Profile', icon: UserRound },
  { to: '/settings', label: 'Settings', icon: Settings2 },
]

function Brand() {
  const { platformName, platformDescription, logoUrl } = useSettings()
  const initial = (platformName.trim()[0] ?? 'B').toUpperCase()
  return (
    <Link to="/feed" className="flex items-center gap-2.5">
      {logoUrl ? (
        <img
          src={logoUrl}
          alt={platformName}
          className="size-10 rounded-xl object-cover"
        />
      ) : (
        <span className="grid size-10 place-items-center rounded-xl bg-brand text-lg font-bold text-white shadow-sm">
          {initial}
        </span>
      )}
      <span className="hidden leading-tight sm:block">
        <span className="block text-sm font-bold tracking-tight text-ink">
          {platformName}
        </span>
        <span className="block text-[11px] font-medium text-ink-subtle">
          {platformDescription}
        </span>
      </span>
    </Link>
  )
}

const SearchBox = ({
  className,
  searchValue,
  setSearchValue,
  dropdownOpen,
  setDropdownOpen,
  onSubmit: onSubmitProp,
  mode,
}: {
  className?: string
  searchValue: string
  setSearchValue: (v: string) => void
  dropdownOpen: boolean
  setDropdownOpen: (v: boolean) => void
  onSubmit: () => void
  mode: 'desktop' | 'mobile'
}) => {
  const boxRef = useRef<HTMLDivElement>(null)
  // Only the desktop input pairs with the listbox (mobile uses a dialog).
  const [activeOptionId, setActiveOptionId] = useState<string | null>(null)
  const handleActiveOption = useCallback(
    (id: string | null) => setActiveOptionId(id),
    [],
  )

  // Close the suggestions dropdown on outside click (same pattern as the
  // account menu). Inside clicks — input, clear button, dropdown rows —
  // keep it open; the mobile overlay renders inside this wrapper so it is
  // never treated as "outside" either.
  useEffect(() => {
    if (!dropdownOpen) return
    const onMouseDown = (event: MouseEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setDropdownOpen(false)
    }
    document.addEventListener('mousedown', onMouseDown)
    return () => document.removeEventListener('mousedown', onMouseDown)
  }, [dropdownOpen, setDropdownOpen])

  return (
  <div ref={boxRef} data-testid={mode === 'desktop' ? 'search-form-desktop' : 'search-form-mobile'} className={cn('relative', className)}>
    <form
      role="search"
      className="relative"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmitProp()
      }}
    >
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" />
      <input
        type="search"
        maxLength={100}
        value={searchValue}
        onChange={(event) => setSearchValue(event.target.value)}
        onFocus={() => setDropdownOpen(true)}
        role={mode === 'desktop' ? 'combobox' : undefined}
        aria-expanded={mode === 'desktop' ? dropdownOpen : undefined}
        aria-controls={mode === 'desktop' ? 'global-search-listbox' : undefined}
        aria-autocomplete={mode === 'desktop' ? 'list' : undefined}
        aria-activedescendant={
          mode === 'desktop' && dropdownOpen ? activeOptionId ?? undefined : undefined
        }
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setSearchValue('')
            setDropdownOpen(false)
          }
        }}
        placeholder="পোস্ট, লেসন, সদস্য বা ট্যাগ খুঁজুন (/)…"
        aria-label="গ্লোবাল সার্চ"
        className="h-10 w-full rounded-full border border-transparent bg-surface-raised pl-9 pr-9 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:bg-canvas focus:outline-none"
      />
      {searchValue ? (
        <button
          type="button"
          onClick={() => {
            setSearchValue('')
            setDropdownOpen(true)
          }}
          aria-label="সার্চ মুছো"
          title="সার্চ মুছো"
          className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-ink-subtle transition-colors hover:bg-surface-hover hover:text-ink"
        >
          <X className="size-4" />
        </button>
      ) : null}
    </form>
    <SearchDropdown
      query={searchValue}
      onQueryChange={setSearchValue}
      open={dropdownOpen}
      onClose={() => setDropdownOpen(false)}
      mode={mode}
      onActiveOptionChange={handleActiveOption}
    />
  </div>
  )
}

/** True-once-mounted media query hook (search is exclusive desktop/mobile). */
function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => setMatches(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [query])
  return matches
}

export function Topbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { user, logout } = useAuth()
  const { registrationOpen } = useSettings()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const [searchValue, setSearchValue] = useState(query)
  const [unreadBadge, setUnreadBadge] = useState(0)
  // Only ONE search UI is mounted at a time — desktop bar or mobile bar —
  // so dropdown state (filter, history snapshot, keyboard nav) never splits.
  const isDesktopSearch = useMediaQuery('(min-width: 768px)')

  const [toast, setToast] = useState<{ title: string; body: string } | null>(null)

  useEffect(() => {
    const compute = () => {
      const incoming = unreadNotificationCountFor(user?.id)
      setUnreadBadge(incoming)
    }
    compute()
    // Re-check on visibility change (cross-tab feed → back) + storage events.
    const onStorage = (event: StorageEvent) => {
      if (event.key !== 'notifications') {
        compute()
        return
      }
      const next = unreadNotificationCountFor(user?.id)
      setUnreadBadge((current) => {
        if (next > current) {
          const all = JSON.parse(event.newValue ?? '[]') as Array<{
            id: string
            userId?: string
            read: boolean
            deletedAt?: string
            title: string
            body: string
          }>
          const fresh = all.find((n) =>
            !n.read &&
            !n.deletedAt &&
            (!n.userId || n.userId === user?.id || n.userId === 'all'),
          )
          if (fresh) {
            setToast({ title: fresh.title, body: fresh.body })
            window.setTimeout(() => setToast(null), 4500)
          }
        }
        return next
      })
    }
    window.addEventListener('storage', onStorage)
    window.addEventListener('visibilitychange', compute)
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, compute)
    document.addEventListener('visibilitychange', compute)
    const timer = window.setInterval(compute, 30_000)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('visibilitychange', compute)
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, compute)
      document.removeEventListener('visibilitychange', compute)
      window.clearInterval(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  // Force-logout broadcast: any tab writing btl.force-logout logs out every
  // open tab on this origin (demo stand-in for Supabase session revocation).
  useEffect(() => {
    if (!user) return
    const onForced = (event: StorageEvent) => {
      if (
        event.key === 'btl.force-logout' &&
        event.newValue &&
        event.oldValue !== event.newValue
      ) {
        logout()
      }
    }
    window.addEventListener('storage', onForced)
    return () => window.removeEventListener('storage', onForced)
  }, [user, logout])

  useEffect(() => {
    setSearchValue(query)
  }, [query])

  useEffect(() => {
    const q = searchValue.trim()
    const current = searchParams.get('q') ?? ''
    if (q === current) return
    const timer = window.setTimeout(() => {
      navigate(q ? `/feed?q=${encodeURIComponent(q)}` : '/feed', {
        replace: true,
      })
    }, 250)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchValue])

  const [dropdownOpen, setDropdownOpen] = useState(false)
  const location = useLocation()
  const isAdminArea = location.pathname.startsWith('/admin')
  const quickRef = useRef<HTMLDivElement>(null)
  const [quickOpen, setQuickOpen] = useState(false)
  const openReportsTop = openReportCount()
  const crumb = useMemo(() => {
    const p = location.pathname
    if (p === '/admin' || p === '/admin/') return 'Dashboard'
    if (p.startsWith('/admin/analytics')) return 'Analytics'
    if (p.startsWith('/admin/reports')) return 'Reports'
    if (p.startsWith('/admin/media')) return 'Media Library'
    if (p.startsWith('/admin/profiles')) return 'Profiles'
    if (p.startsWith('/admin/users')) return 'Users'
    if (p.startsWith('/admin/roles')) return 'Roles'
    if (p.startsWith('/admin/posts')) return 'Posts'
    if (p.startsWith('/admin/comments')) return 'Comments'
    if (p.startsWith('/admin/notifications')) return 'Notifications'
    if (p.startsWith('/admin/search')) return 'Search'
    if (p.startsWith('/admin/reactions')) return 'Reactions'
    if (p.startsWith('/admin/cms')) return 'CMS & Settings'
    if (p.startsWith('/admin/users')) return 'User Audit'
    if (p.startsWith('/admin/health')) return 'System Health'
    if (p.startsWith('/admin/auth-settings')) return 'Authentication'
    if (p.startsWith('/admin/general-settings')) return 'General Settings'
    if (p.startsWith('/admin/config')) return 'System Configuration'
    if (p.startsWith('/admin/maintenance')) return 'Maintenance'
    if (p.startsWith('/admin/api')) return 'API & Integrations'
    if (p.startsWith('/admin/finalization')) return 'Finalization'
    if (p.startsWith('/admin/backups')) return 'Backups'
    if (p.startsWith('/admin/storage')) return 'Storage'
    if (p.startsWith('/admin/security')) {
      return p.includes('/audit') ? 'Activity Logs' : 'Security Center'
    }
    return 'Admin'
  }, [location.pathname])
  useEffect(() => {
    if (!quickOpen) return
    const onClick = (event: MouseEvent) => {
      if (!quickRef.current?.contains(event.target as Node)) setQuickOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setQuickOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [quickOpen])

  // / opens the global search dropdown from anywhere (Ctrl+K is reserved
  // by browsers and can't be reliably intercepted with preventDefault).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const isTextField =
        event.target instanceof HTMLElement &&
        (event.target.tagName === 'INPUT' ||
          event.target.tagName === 'TEXTAREA' ||
          event.target.isContentEditable)
      if (!isTextField && event.key === '/') {
        event.preventDefault()
        // Two search boxes render in the Topbar (desktop above, mobile below).
        // Only the visible one accepts focus.
        const input = [...document.querySelectorAll<HTMLInputElement>('input[aria-label="গ্লোবাল সার্চ"]')]
          .find((el) => el.offsetParent !== null)
        input?.focus()
        setDropdownOpen(true)
      } else if (event.key === 'Escape') {
        setDropdownOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const onClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [menuOpen])

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center gap-3 px-2 sm:px-4">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label="মেনু খুলুন"
          onClick={onOpenMenu}
        >
          <Menu className="size-5" />
        </Button>

        <Brand />

        {isDesktopSearch ? (
          <SearchBox
            className="ml-2 hidden min-w-0 flex-1 md:block md:max-w-md"
            mode="desktop"
            searchValue={searchValue}
            setSearchValue={setSearchValue}
            dropdownOpen={dropdownOpen}
            setDropdownOpen={setDropdownOpen}
            onSubmit={() => {
              const q = searchValue.trim()
              navigate(q ? `/feed?q=${encodeURIComponent(q)}` : '/feed', {
                replace: true,
              })
              writeSearchHistory(user?.id, q)
            }}
          />
        ) : null}

        <div className="ml-auto flex items-center gap-1.5">
          {isAdminArea ? (
            <>
              {/* Part 1 §07 — Theme/Language toggles are spec-Future: visible, but disabled */}
              <button
                type="button"
                disabled
                aria-label="থিম টগল (Coming Soon)"
                title="Coming Soon — থিম টগল এখনো আসেনি"
                className="hidden cursor-not-allowed place-items-center rounded-lg p-2 text-ink-subtle/60 opacity-60 sm:grid"
              >
                <Moon className="size-5" />
              </button>
              <button
                type="button"
                disabled
                aria-label="ভাষা (Coming Soon)"
                title="Coming Soon — language switcher এখনো আসেনি"
                className="hidden cursor-not-allowed place-items-center rounded-lg p-2 text-ink-subtle/60 opacity-60 sm:grid"
              >
                <Globe className="size-5" />
              </button>
              {/* Part 1 §07 — Quick Actions */}
              <div className="relative hidden sm:block" ref={quickRef}>
                <button
                  type="button"
                  onClick={() => setQuickOpen((open) => !open)}
                  aria-haspopup="menu"
                  aria-expanded={quickOpen}
                  aria-label="কুইক অ্যাকশন"
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-control border border-line bg-surface px-2.5 text-xs font-semibold text-ink-muted transition-colors hover:border-brand/50 hover:text-ink"
                >
                  <Zap className="size-4 text-[#8ab4f8]" aria-hidden="true" />
                  <span className="hidden md:inline">কুইক অ্যাকশন</span>
                </button>
                {quickOpen ? (
                  <div
                    role="menu"
                    aria-label="কুইক অ্যাকশন"
                    className="absolute right-0 top-12 z-40 w-64 animate-slide-up overflow-hidden rounded-xl border border-line bg-surface-raised shadow-pop"
                  >
                    <p className="border-b border-line/70 px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
                      কুইক অ্যাকশন
                    </p>
                    <div className="p-1.5">
                      <Link
                        to="/create"
                        role="menuitem"
                        onClick={() => setQuickOpen(false)}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
                      >
                        <PlusSquare className="size-4 text-[#8ab4f8]" aria-hidden="true" /> পোস্ট তৈরি
                      </Link>
                      <Link
                        to="/admin/reports"
                        role="menuitem"
                        onClick={() => setQuickOpen(false)}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
                      >
                        <Flag className="size-4 text-[#ffd166]" aria-hidden="true" /> রিপোর্ট কিউ
                        {openReportsTop > 0 ? (
                          <span className="ml-auto rounded-full bg-danger px-1.5 text-[10px] font-bold text-white">
                            {openReportsTop}
                          </span>
                        ) : null}
                      </Link>
                      <Link
                        to="/admin/media"
                        role="menuitem"
                        onClick={() => setQuickOpen(false)}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
                      >
                        <Images className="size-4 text-[#8ab4f8]" aria-hidden="true" /> Media Library
                      </Link>
                      <Link
                        to="/admin/cms"
                        role="menuitem"
                        onClick={() => setQuickOpen(false)}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
                      >
                        <Settings2 className="size-4 text-[#8ab4f8]" aria-hidden="true" /> Settings
                      </Link>
                      <span
                        role="menuitem"
                        aria-disabled="true"
                        title="Coming Soon — ইউজার তৈরির ফ্লো এখনো আসেনি"
                        className="flex w-full cursor-not-allowed items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-subtle/70"
                      >
                        <UserRound className="size-4" aria-hidden="true" /> ইউজার তৈরি
                        <ComingSoonPill className="ml-auto" />
                      </span>
                      <span
                        role="menuitem"
                        aria-disabled="true"
                        title="Coming Soon — অ্যাডমিন ব্রডকাস্ট এখনো আসেনি"
                        className="flex w-full cursor-not-allowed items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-subtle/70"
                      >
                        <Bell className="size-4" aria-hidden="true" /> নোটিফিকেশন পাঠান
                        <ComingSoonPill className="ml-auto" />
                      </span>
                    </div>
                  </div>
                ) : null}
              </div>
            </>
          ) : null}
          {!registrationOpen ? (
            <Badge tone="warning" className="hidden sm:inline-flex">
              🔒 Registration Locked
            </Badge>
          ) : null}

          <Button
            variant="ghost"
            size="icon"
            aria-label={unreadBadge > 0 ? `নোটিফিকেশন (${Math.min(99, unreadBadge)}${unreadBadge > 99 ? '+' : ''} নতুন)` : 'নোটিফিকেশন'}
            className="relative"
            onClick={() => navigate('/notifications')}
          >
            <Bell className="size-5" />
            {unreadBadge > 0 ? (
              <span className="absolute right-0.5 top-0.5 grid min-w-4 place-items-center rounded-full bg-danger px-0.5 text-[10px] font-bold leading-4 text-white">
                {unreadBadge > 99 ? '99+' : unreadBadge}
              </span>
            ) : null}
          </Button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="flex cursor-pointer items-center gap-2 rounded-full p-1 pr-2 transition-colors hover:bg-surface-hover"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label={`অ্যাকাউন্ট মেনু — ${user?.name ?? 'Guest'}`}
            >
              <Avatar name={user?.name ?? 'Guest'} src={user?.avatarUrl} size="sm" />
              <ChevronDown className="size-4 text-ink-muted" />
            </button>

            {menuOpen ? (
              <div
                role="menu"
                className="absolute right-0 top-12 w-64 animate-slide-up overflow-hidden rounded-xl border border-line bg-surface-raised shadow-pop"
              >
                <div className="border-b border-line/70 p-4">
                  <p className="truncate text-sm font-semibold text-ink">
                    {user?.name}
                  </p>
                  <p className="truncate text-xs text-ink-subtle">
                    {user?.email}
                  </p>
                </div>
                <div className="p-1.5">
                  <Link
                    to="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-muted hover:bg-surface-hover hover:text-ink"
                  >
                    <UserRound className="size-4" /> প্রোফাইল
                  </Link>
                  <Link
                    to="/settings"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-muted hover:bg-surface-hover hover:text-ink"
                  >
                    <Settings2 className="size-4" /> Account Settings
                  </Link>
                  {user?.role === 'admin' ? (
                    <>
                      <Link
                        to="/admin/security"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-muted hover:bg-surface-hover hover:text-ink"
                      >
                        <Fingerprint className="size-4" /> Security Center
                      </Link>
                      <Link
                        to="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-muted hover:bg-surface-hover hover:text-ink"
                      >
                        <Shield className="size-4" /> Admin Panel
                      </Link>
                    </>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      logout()
                      setMenuOpen(false)
                      navigate('/')
                    }}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-[#ff9aa9] hover:bg-danger-soft"
                  >
                    <LogOut className="size-4" /> লগআউট
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
      {/* Part 1 §07 — Breadcrumb (admin area only) */}
      {isAdminArea ? (
        <div className="border-t border-line/50">
          <div className="mx-auto flex h-9 w-full max-w-[1280px] items-center gap-1.5 px-3 text-[11px] text-ink-subtle sm:px-4">
            <Link
              to="/admin"
              className="flex items-center gap-1.5 rounded px-1 py-1 transition-colors hover:text-ink"
            >
              <LayoutDashboard className="size-3.5" aria-hidden="true" /> Admin
            </Link>
            <ChevronRight className="size-3.5" aria-hidden="true" />
            <span className="font-medium text-ink" aria-current="page">
              {crumb}
            </span>
            <span className="ml-auto inline-flex items-center gap-1 rounded-full border border-warning/40 bg-warning-soft/40 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#ffd166]">
              <Shield className="size-3" aria-hidden="true" /> Admin Only
            </span>
          </div>
        </div>
      ) : null}
      {!isDesktopSearch ? (
        <div className="border-t border-line/50 md:hidden">
          <div className="mx-auto flex h-12 w-full max-w-[1280px] items-center px-3 sm:px-4">
            <SearchBox
              className="w-full"
              mode="mobile"
              searchValue={searchValue}
              setSearchValue={setSearchValue}
              dropdownOpen={dropdownOpen}
              setDropdownOpen={setDropdownOpen}
              onSubmit={() => {
                const q = searchValue.trim()
                navigate(q ? `/feed?q=${encodeURIComponent(q)}` : '/feed', {
                  replace: true,
                })
                writeSearchHistory(user?.id, q)
              }}
            />
          </div>
        </div>
      ) : null}
      {toast ? (
        <div
          role="status"
          data-testid="notification-toast"
          aria-live="polite"
          className="pointer-events-none fixed bottom-4 right-4 z-50 max-w-xs animate-fade-in rounded-card border border-brand/40 bg-surface-raised p-3 text-sm shadow-pop"
        >
          <p className="font-semibold text-ink">{toast.title}</p>
          <p className="mt-1 text-xs leading-snug text-ink-muted">{toast.body}</p>
        </div>
      ) : null}
    </header>
  )
}

interface AdminItem {
  to?: string
  label: string
  icon: LucideIcon
  badge?: number
  comingSoon?: boolean
}

/** 14_Admin_CMS.md Part 1 §06 — the full CMS navigation map. Items whose
 *  implementation doesn't exist yet render as explicit “Coming Soon” rows
 *  (never silently dropped, never faked). */
const ADMIN_ITEMS: AdminItem[] = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/roles', label: 'Roles', icon: ShieldCheck },
  { to: '/admin/profiles', label: 'Profiles', icon: UserRound },
  { to: '/admin/posts', label: 'Posts', icon: FileText },
  { to: '/admin/comments', label: 'Comments', icon: MessageSquare },
  { to: '/admin/reactions', label: 'Likes', icon: Heart },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/search', label: 'Search', icon: Search },
  { to: '/admin/media', label: 'Media Library', icon: Images },
  { to: '/admin/cms', label: 'Categories', icon: Folder },
  { to: '/admin/cms', label: 'Tags', icon: Hash },
  { to: '/admin/reports', label: 'Reports', icon: Flag },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/security-center', label: 'Security Center', icon: ShieldCheck },
  { to: '/admin/security/audit', label: 'Activity Logs', icon: History },
  { to: '/admin/health', label: 'Health', icon: HeartPulse },
  { to: '/admin/storage', label: 'Storage', icon: HardDrive },
  { to: '/admin/general-settings', label: 'General Settings', icon: Settings2 },
  { to: '/admin/auth-settings', label: 'Authentication', icon: KeyRound },
  { to: '/admin/config', label: 'System Config', icon: Boxes },
  { to: '/admin/maintenance', label: 'Maintenance', icon: Wrench },
  { to: '/admin/api', label: 'API & Integrations', icon: Plug },
  { to: '/admin/backups', label: 'Backups', icon: Archive },
  { to: '/admin/finalization', label: 'Finalization', icon: ClipboardCheck },
  { label: 'Future AI', icon: Sparkles, comingSoon: true },
]

export function SidebarNav({
  onNavigate,
  collapsed = false,
  onToggleCollapse,
}: {
  onNavigate?: () => void
  collapsed?: boolean
  onToggleCollapse?: () => void
}) {
  const { user, isAdmin } = useAuth()
  const [unreadSidebar, setUnreadSidebar] = useState(() => unreadNotificationCountFor(user?.id))
  const openReports = useMemo(() => (isAdmin ? openReportCount() : 0), [isAdmin])
  useEffect(() => {
    const compute = () => setUnreadSidebar(unreadNotificationCountFor(user?.id))
    compute()
    window.addEventListener('storage', compute)
    window.addEventListener('visibilitychange', compute)
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, compute)
    document.addEventListener('visibilitychange', compute)
    const timer = window.setInterval(compute, 30_000)
    return () => {
      window.removeEventListener('storage', compute)
      window.removeEventListener('visibilitychange', compute)
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, compute)
      document.removeEventListener('visibilitychange', compute)
      window.clearInterval(timer)
    }
  }, [user?.id])
  const myDrafts = useMemo(
    () => (user ? myDraftCount(user.id) : 0),
    [user],
  )
  const [filter, setFilter] = useState('')
  const [adminOpen, setAdminOpen] = useState(() => {
    try {
      return window.localStorage.getItem('btl.admin-nav-open') !== '0'
    } catch {
      return true
    }
  })
  useEffect(() => {
    try {
      window.localStorage.setItem('btl.admin-nav-open', adminOpen ? '1' : '0')
    } catch {
      /* storage unavailable */
    }
  }, [adminOpen])

  const needle = filter.trim().toLowerCase()
  const matches = (label: string) => !needle || label.toLowerCase().includes(needle)
  // While filtering, always render the expanded form (icons-only would lie).
  const collapsedNow = collapsed && !needle
  const adminItems = ADMIN_ITEMS
    .map((item) =>
      item.to === '/admin/reports' ? { ...item, badge: openReports } : item,
    )
    .filter((item) => matches(item.label))
  const visibleNav = navItems.filter(({ label }) => matches(label))
  const nothingFound =
    needle !== '' && visibleNav.length === 0 && (user?.role !== 'admin' || adminItems.length === 0)

  const adminLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex items-center gap-3 rounded-control px-3 py-2.5 text-sm font-medium transition-colors',
      collapsedNow && 'justify-center px-2',
      isActive
        ? 'bg-brand-soft font-semibold text-[#8ab4f8]'
        : 'text-ink-muted hover:bg-surface-hover hover:text-ink',
    )
  const memberLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex items-center gap-3 rounded-control px-3 py-2.5 text-sm font-medium transition-colors',
      collapsedNow && 'justify-center px-2',
      isActive
        ? 'bg-brand-soft font-semibold text-[#8ab4f8]'
        : 'text-ink-muted hover:bg-surface-hover hover:text-ink',
    )

  return (
    <div className="space-y-2">
      {/* Sidebar tools — §06 "Search Navigation" + "Collapsible Mode" */}
      <div className="flex items-center gap-1.5 px-0.5">
        {!collapsedNow ? (
          <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-control border border-line/70 bg-surface px-2 py-1.5">
            <Search className="size-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
            <input
              data-testid="sidebar-nav-filter"
              type="text"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="নেভিগেশন খোঁজো…"
              aria-label="নেভিগেশন খুঁজুন"
              className="w-full min-w-0 bg-transparent text-[11px] text-ink outline-none placeholder:text-ink-subtle"
            />
            {filter ? (
              <button
                type="button"
                data-testid="sidebar-nav-filter-clear"
                onClick={() => setFilter('')}
                aria-label="মুছুন"
                className="shrink-0 cursor-pointer rounded text-ink-subtle hover:text-ink"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>
        ) : null}
        {onToggleCollapse ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-pressed={collapsed}
            aria-label={collapsed ? 'সাইডবার খুলুন' : 'সাইডবার গুটিয়ে নিন'}
            title={collapsed ? 'সাইডবার খুলুন' : 'সাইডবার গুটিয়ে নিন'}
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-control border border-line/70 text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
          >
            {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
          </button>
        ) : null}
      </div>

      <nav className="space-y-1" aria-label="প্রধান মেনু">
        {visibleNav.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            title={collapsedNow ? label : undefined}
            className={memberLinkClass}
          >
            <Icon className="size-5 shrink-0" />
            {!collapsedNow ? <span className="flex-1">{label}</span> : null}
            {!collapsedNow && to === '/notifications' && unreadSidebar > 0 ? (
              <span className="rounded-full bg-danger px-1.5 text-[10px] font-bold text-white">
                {unreadSidebar > 99 ? '99+' : unreadSidebar}
              </span>
            ) : null}
            {!collapsedNow && to === '/create' && myDrafts > 0 ? (
              <span className="rounded-full bg-brand px-1.5 text-[10px] font-bold text-white">
                {myDrafts}
              </span>
            ) : null}
          </NavLink>
        ))}

        {user?.role === 'admin' ? (
          <div className="pt-3">
            {!collapsedNow ? (
              <button
                type="button"
                onClick={() => setAdminOpen((open) => !open)}
                aria-expanded={adminOpen}
                className="mb-1 flex w-full cursor-pointer items-center gap-1.5 rounded-control px-3 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle transition-colors hover:text-ink"
              >
                <ChevronDown
                  className={cn('size-3 transition-transform', !adminOpen && '-rotate-90')}
                  aria-hidden="true"
                />
                Admin CMS
              </button>
            ) : null}
            {(adminOpen || collapsedNow) &&
              adminItems.map((item) => {
                const Icon = item.icon
                if (item.comingSoon) {
                  return (
                    <span
                      key={item.label}
                      aria-disabled="true"
                      title="Coming Soon — এই module-এর implementation এখনো হয়নি"
                      className={cn(
                        'flex cursor-not-allowed select-none items-center gap-3 rounded-control px-3 py-2 text-sm font-medium text-ink-subtle/60',
                        collapsedNow && 'justify-center px-2 py-2.5',
                      )}
                    >
                      <Icon className="size-4 shrink-0" />
                      {!collapsedNow ? (
                        <>
                          <span className="flex-1">{item.label}</span>
                          <ComingSoonPill />
                        </>
                      ) : null}
                    </span>
                  )
                }
                return (
                  <NavLink
                    key={item.label}
                    to={item.to!}
                    end={item.to === '/admin'}
                    onClick={onNavigate}
                    title={collapsedNow ? item.label : undefined}
                    className={adminLinkClass}
                  >
                    <Icon className="size-5 shrink-0" />
                    {!collapsedNow ? <span className="flex-1">{item.label}</span> : null}
                    {!collapsedNow && item.badge ? (
                      <span className="rounded-full bg-danger px-1.5 text-[10px] font-bold text-white">
                        {item.badge}
                      </span>
                    ) : null}
                  </NavLink>
                )
              })}
          </div>
        ) : null}

        {nothingFound ? (
          <p className="px-3 py-4 text-center text-[11px] text-ink-subtle">কোনো আইটেম মেলেনি</p>
        ) : null}
      </nav>
    </div>
  )
}

export function AppShell({
  children,
  aside,
}: {
  children: ReactNode
  aside?: ReactNode
}) {
  const { platformName, platformDescription, contactEmail, websiteUrl, instagramUrl, supportUrl, setFields } = useSettings()
  const { user } = useAuth()
  // Deliver due scheduled notifications (on mount + every 30s)
  // + auto-enforce scheduled maintenance windows (§31)
  const applyWindow = (enabled: boolean, reason: string) => {
    setFields({
      maintenanceEnabled: enabled,
      maintenanceEnabledAt: enabled ? new Date().toISOString() : null,
    })
    logSecurityEvent({
      action: enabled ? 'maintenance_scheduled_on' : 'maintenance_scheduled_off',
      detail: `Scheduled window applied (${reason})`,
      actorId: undefined,
      actorName: 'system',
      tone: 'warning',
    })
  }
  const applyWindowRef = useRef(applyWindow)
  applyWindowRef.current = applyWindow
  useEffect(() => {
    deliverDueNotifications()
    try {
      enforceWindow(getPlatformSettings().maintenanceEnabled, (enabled, reason) =>
        applyWindowRef.current(enabled, reason),
      )
    } catch {
      /* ignore */
    }
    try {
      maybeAutoBackup(user?.id, user?.name)
    } catch {
      /* ignore */
    }
    const timer = window.setInterval(() => {
      try {
        enforceWindow(getPlatformSettings().maintenanceEnabled, (enabled, reason) =>
          applyWindowRef.current(enabled, reason),
        )
      } catch {
        /* ignore */
      }
      deliverDueNotifications()
    }, 30_000)
    return () => window.clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [drawerOpen, setDrawerOpen] = useState(false)
  const location = useLocation()
  // Admin area (14_Admin_CMS.md) gets a slim breadcrumb row under the topbar,
  // so the desktop sidebar sticks below it.
  const isAdminArea = location.pathname.startsWith('/admin')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem('btl.sidebar-collapsed') === '1'
    } catch {
      return false
    }
  })
  const toggleSidebar = () =>
    setSidebarCollapsed((current) => {
      try {
        window.localStorage.setItem('btl.sidebar-collapsed', current ? '0' : '1')
      } catch {
        /* storage unavailable */
      }
      return !current
    })

  return (
    <div className="min-h-dvh">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        মূল কন্টেন্টে যান
      </a>
      <Topbar onOpenMenu={() => setDrawerOpen(true)} />

      <div className="mx-auto flex w-full max-w-[1280px] gap-5 px-2 py-4 sm:px-4 sm:py-6">
        <aside
          aria-label="প্রধান নেভিগেশন"
          className={cn(
            'sticky hidden h-[calc(100dvh-104px)] shrink-0 overflow-y-auto pb-4 transition-[width] duration-200 lg:block',
            isAdminArea ? 'top-[124px]' : 'top-[88px]',
            sidebarCollapsed ? 'w-[68px]' : 'w-60',
          )}
        >
          <SidebarNav collapsed={sidebarCollapsed} onToggleCollapse={toggleSidebar} />
          {!sidebarCollapsed ? (
            <div className="mt-6 rounded-card border border-line/70 bg-surface p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                Backend
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                Demo mode চলছে — Supabase key দিলেই লাইভ হবে।
              </p>
            </div>
          ) : null}
        </aside>

        <main id="main-content" className="min-w-0 flex-1 pb-20 lg:pb-0">{children}</main>

        {aside ? (
          <aside
            aria-label="সাইডবার"
            className="sticky top-[88px] hidden h-[calc(100dvh-104px)] w-72 shrink-0 overflow-y-auto pb-4 xl:block"
          >
            {aside}
          </aside>
        ) : null}
      </div>

      <footer className="border-t border-line/60 bg-surface/40">
        <div className="mx-auto flex w-full max-w-[1280px] flex-wrap items-center justify-center gap-x-4 gap-y-1 px-3 py-3 text-[10px] text-ink-subtle">
          <span className="font-semibold text-ink-muted">{platformName}</span>
          {contactEmail ? (
            <a href={`mailto:${contactEmail}`} className="transition-colors hover:text-ink">
              {contactEmail}
            </a>
          ) : null}
          {websiteUrl ? (
            <a href={websiteUrl} className="transition-colors hover:text-ink" rel="noopener noreferrer">
              Website
            </a>
          ) : null}
          {instagramUrl ? (
            <a href={instagramUrl} className="transition-colors hover:text-ink" rel="noopener noreferrer">
              Instagram
            </a>
          ) : null}
          {supportUrl ? (
            <a href={supportUrl} className="transition-colors hover:text-ink" rel="noopener noreferrer">
              Support
            </a>
          ) : null}
          <Link to="/privacy" className="transition-colors hover:text-ink">
            Privacy
          </Link>
          <Link to="/terms" className="transition-colors hover:text-ink">
            Terms
          </Link>
          <span className="text-[9px] text-ink-subtle/70">{platformDescription}</span>
        </div>
      </footer>

      {drawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 animate-fade-in bg-black/70"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full w-72 animate-slide-up overflow-y-auto border-r border-line bg-surface p-4">
            <div className="mb-4 flex items-center justify-between">
              <Brand />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDrawerOpen(false)}
              >
                বন্ধ
              </Button>
            </div>
            <SidebarNav onNavigate={() => setDrawerOpen(false)} />
          </div>
        </div>
      ) : null}

      {/* Mobile bottom navigation (lg and up uses the sidebar) */}
      <nav
        aria-label="মোবাইল নিচের নেভিগেশন"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line/70 bg-surface/95 backdrop-blur lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 pb-[env(safe-area-inset-bottom)]">
          {[
            { to: '/feed', label: 'Feed', icon: Home },
            { to: '/create', label: 'Create', icon: PlusSquare },
            { to: '/notifications', label: 'Alerts', icon: Bell },
            { to: '/profile', label: 'Profile', icon: UserRound },
            { to: '/settings', label: 'Settings', icon: Settings2 },
          ].map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/feed'}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition-colors',
                  isActive
                    ? 'font-semibold text-[#8ab4f8]'
                    : 'text-ink-subtle hover:text-ink',
                )
              }
            >
              <Icon className="size-5" />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}

import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useSettings } from '@/context/SettingsContext'
import { logSecurityEvent } from '@/lib/demo-store'
import { Skeleton } from '@/components/ui/skeleton'
import { Wrench, RefreshCw, Mail, ShieldOff, LogOut } from 'lucide-react'

/** §35 — full-page "account suspended" notice (admin-moderated gate). */
function SuspendedAccountNotice() {
  const { user, logout } = useAuth()
  useEffect(() => {
    if (!user) return
    logSecurityEvent({
      action: 'access_blocked_suspended',
      detail: `Suspended account "${user.email}" attempted to access the app`,
      actorId: user.id,
      actorName: user.name,
      targetId: user.id,
      targetName: user.email,
      tone: 'warning',
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  if (!user) return null
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-4" role="status">
      <div className="w-full max-w-md rounded-2xl border border-danger/40 bg-surface p-8 text-center shadow-card">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-danger-soft text-[#ff9aa9]">
          <ShieldOff className="size-7" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-xl font-bold tracking-tight text-ink">
          আপনার অ্যাকাউন্ট সাসপেন্ড আছে
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          একটি মডারেশন অ্যাকশনের কারণে এই অ্যাকাউন্ট সাময়িকভাবে স্থগিত করা হয়েছে।
          সমাধান চাইতে সাপোর্টে যোগাযোগ করুন — কারণ ও জরিমানা জানিয়ে দেওয়া হবে।
        </p>
        <p className="mt-4 text-xs text-ink-subtle">
          Account: <span className="font-semibold text-ink">{user.email}</span>
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={logout}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-control border border-line bg-surface-raised px-4 text-xs font-semibold text-ink transition-colors hover:border-brand/50"
          >
            <LogOut className="size-4" aria-hidden="true" /> Sign Out
          </button>
          <a
            href="mailto:support@besttimelearn.com"
            className="inline-flex h-10 items-center gap-2 rounded-control border border-line px-4 text-xs font-semibold text-ink-muted transition-colors hover:border-brand/50 hover:text-ink"
          >
            <Mail className="size-4" aria-hidden="true" /> Support-এ লিখুন
          </a>
        </div>
      </div>
    </div>
  )
}

/** §31 — full-page maintenance screen (non-admin users see this when enabled). */
function MaintenancePage() {
  const { maintenanceMessage, maintenanceEta, contactEmail, supportUrl, platformName } =
    useSettings()
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-4" role="status" aria-live="polite">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-warning-soft text-[#ffd166]">
          <Wrench className="size-7" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-xl font-bold tracking-tight text-ink">
          {platformName} maintenance চলছে
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          {maintenanceMessage}
        </p>
        <p className="mt-4 text-xs text-ink-subtle">
          আনুমানিক সময়: <span className="font-semibold text-ink">{maintenanceEta}</span>
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-control border border-line bg-surface-raised px-4 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-ink"
          >
            <RefreshCw className="size-4" aria-hidden="true" /> Refresh
          </button>
          {contactEmail ? (
            <a
              href={`mailto:${contactEmail}`}
              className="inline-flex h-10 items-center gap-2 rounded-control border border-line px-4 text-xs font-semibold text-ink-muted transition-colors hover:border-brand/50 hover:text-ink"
            >
              <Mail className="size-4" aria-hidden="true" /> Support-এ লিখুন
            </a>
          ) : null}
        </div>
        {supportUrl ? (
          <p className="mt-4 text-[11px] text-ink-subtle">
            <a href={supportUrl} className="font-medium text-[#8ab4f8] hover:underline">
              {supportUrl}
            </a>
          </p>
        ) : null}
      </div>
    </div>
  )
}

export function RequireAuth({
  children,
  adminOnly = false,
}: {
  children: ReactNode
  adminOnly?: boolean
}) {
  const { user, isReady } = useAuth()
  const maintenance = useSettings()
  const location = useLocation()

  if (!isReady) {
    return (
      <div className="grid min-h-dvh place-items-center bg-canvas px-4">
        <div className="flex w-full max-w-xs flex-col items-center gap-4">
          <span className="grid size-12 place-items-center rounded-2xl bg-brand text-xl font-bold text-white shadow-card">
            B
          </span>
          <span className="text-center">
            <span className="block text-sm font-bold tracking-tight text-ink">
              BTL Connect
            </span>
            <span className="mt-0.5 block text-[11px] font-medium text-ink-subtle">
              Connect • Learn • Share • Grow
            </span>
          </span>
          <div className="w-full space-y-2 pt-2" role="status" aria-label="লোড হচ্ছে">
            <Skeleton className="h-8 w-4/5" />
            <Skeleton className="h-8 w-3/5" />
            <Skeleton className="h-8 w-2/5" />
          </div>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (adminOnly && user.role !== 'admin') {
    return <Navigate to="/feed" replace />
  }

  if (user && user.status === 'suspended' && user.role !== 'admin') {
    return <SuspendedAccountNotice />
  }

  if (maintenance.maintenanceEnabled && user.role !== 'admin') {
    return <MaintenancePage />
  }

  return <>{children}</>
}

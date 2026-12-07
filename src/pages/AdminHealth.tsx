/*
 * 14_Admin_CMS.md §23 — System Health (demo-grade).
 * Honest health surface: signals that exist in this demo are derived from
 * real localStorage data (storage quota, audit-event rate, queue sizes);
 * everything that needs a live backend (API, DB probes, realtime, CPU)
 * is an explicit Coming Soon / "not live" row — never a fake green light.
 */
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Database,
  FileText,
  HardDrive,
  HeartPulse,
  Info,
  Lock,
  MessagesSquare,
  MinusCircle,
  Search,
  Server,
  ShieldCheck,
  WifiOff,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { StatCard } from '@/components/security/StatCard'
import { EmptyState } from '@/components/ui/state'
import { accountStore, openCommentReportCount, openReportCount, securityEventStore } from '@/lib/demo-store'
import { formatBytes, localStorageUsageBytes } from '@/lib/media'
import { cn, formatRelativeTime } from '@/lib/utils'
import { ComingSoonCard, ComingSoonPill } from '@/components/ui/coming-soon'
import { actionLabelFor } from '@/lib/activity-labels'
import { localSignals } from '@/lib/health-probes'
import { isSupabaseConfigured } from '@/lib/supabase'
import type { LucideIcon } from 'lucide-react'

const DEMO_QUOTA_BYTES = 4.2 * 1024 * 1024

type HealthLevel = 'healthy' | 'warning' | 'offline'

const LEVEL_META: Record<HealthLevel, { label: string; tone: 'success' | 'warning' | 'neutral'; dot: string }> = {
  healthy: { label: 'Healthy (demo)', tone: 'success', dot: 'bg-[#4ade80]' },
  warning: { label: 'Warning', tone: 'warning', dot: 'bg-[#ffd166]' },
  offline: { label: 'Offline / not live', tone: 'neutral', dot: 'bg-[#8a8d91]' },
}

function ModuleCard({
  icon: Icon,
  name,
  level,
  detail,
  linkTo,
}: {
  icon: LucideIcon
  name: string
  level: HealthLevel
  detail: string
  linkTo?: string
}) {
  const meta = LEVEL_META[level]
  const body = (
    <div className="flex h-full flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <p className="flex min-w-0 items-center gap-2 text-xs font-semibold text-ink">
          <Icon className="size-4 shrink-0 text-[#8ab4f8]" aria-hidden="true" />
          <span className="truncate">{name}</span>
        </p>
        <Badge tone={meta.tone} className="shrink-0">
          <span aria-hidden="true" className={cn('mr-1 inline-block size-1.5 rounded-full', meta.dot)} />
          {meta.label}
        </Badge>
      </div>
      <p className="flex-1 text-[11px] leading-relaxed text-ink-muted">{detail}</p>
    </div>
  )
  return linkTo ? (
    <Link
      to={linkTo}
      className="rounded-card border border-line/70 bg-surface p-4 transition-colors hover:border-brand/50"
    >
      {body}
    </Link>
  ) : (
    <div className="rounded-card border border-line/70 bg-surface p-4">{body}</div>
  )
}

export default function AdminHealthPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const data = useMemo(() => {
    const events = securityEventStore.list()
    const danger = events.filter((event) => event.tone === 'danger').length
    const warningEvents = events.filter((event) => event.tone === 'warning').length
    const total = events.length
    const errorRate = total > 0 ? Math.round(((danger + warningEvents) / total) * 100) : 0
    const recentCritical = events
      .filter((event) => event.tone === 'danger')
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5)
    const storageBytes = localStorageUsageBytes()
    const quotaPercent = Math.min(
      100,
      Math.round((storageBytes / DEMO_QUOTA_BYTES) * 100),
    )
    const storageLevel: HealthLevel = quotaPercent > 80 ? 'warning' : 'healthy'
    const pendingRegistrations = accountStore
      .list()
      .filter((account) => account.status === 'pending').length
    const openReports = openReportCount() + openCommentReportCount()
    return {
      events,
      danger,
      warningEvents,
      total,
      errorRate,
      recentCritical,
      storageBytes,
      quotaPercent,
      storageLevel,
      pendingRegistrations,
      openReports,
    }
  }, [])

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
            <HeartPulse className="size-5 text-[#ff9aa9]" aria-hidden="true" />
            সিস্টেম হেলথ
          </h1>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-ink-subtle">
            এই ডেমো-তে যে সিগন্যালগুলো সত্যিকারে মাপা যায় (localStorage quota, audit-event ঝুঁকি,
            অপেক্ষমাণ queue) সেগুলো নিচের কার্ডে দেখা যাচ্ছে। API / DB / Realtime live probe-এর জন্য
            backend লাগে — সেগুলো Coming Soon / “not live” হিসেবে দেখানো হয়েছে, কখনো সবুজ দেখানো
            হয় না।
          </p>
        </div>

        {/* Module status grid — real signals (health-probes.ts) */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {localSignals().map((signal) => (
            <ModuleCard
              key={signal.label}
              icon={signal.label === 'Authentication' ? Lock : signal.label === 'Storage' ? HardDrive : signal.label === 'Search' ? Search : signal.label === 'Supabase' ? Server : signal.label === 'Feed Data' ? FileText : signal.label === 'Comments' ? MessagesSquare : signal.label === 'Notifications' ? Bell : ShieldCheck}
              name={`${signal.label} Status`}
              level={signal.level === 'operational' ? 'healthy' : signal.level === 'degraded' ? 'warning' : 'offline'}
              detail={signal.detail}
            />
          ))}
          <ModuleCard
            icon={Database}
            name="Database Status"
            level={isSupabaseConfigured ? 'healthy' : 'offline'}
            detail={isSupabaseConfigured
              ? 'Project configured — see Supabase card below for live probe'
              : 'RLS migration written & verified but unapplied — not live'}
          />
          <ModuleCard
            icon={WifiOff}
            name="Realtime Status"
            level="offline"
            detail="Supabase Realtime closed — updates flow via storage events (cross-tab) + 30s polling"
            />
          <ModuleCard
            icon={Server}
            name="Server-Side API"
            level="offline"
            detail="No backend API in this build — demo is local-first; Edge Functions are v1.1"
          />
        </div>

        {/* Metrics — §23 Metrics (real ones only) */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="Storage Usage"
            value={`${data.quotaPercent}%`}
            hint={`${formatBytes(data.storageBytes)} / 4.2 MB demo quota`}
            icon={Database}
            tone={data.quotaPercent > 80 ? 'danger' : 'success'}
          />
          <StatCard
            label="Audit Events"
            value={data.total}
            hint="মোট log-করা security/activity events"
            icon={Activity}
            tone="info"
          />
          <StatCard
            label="Error Rate (audit)"
            value={`${data.errorRate}%`}
            hint="(critical + warning) / মোট events — demo signal"
            icon={AlertTriangle}
            tone={data.errorRate > 20 ? 'warning' : 'success'}
          />
          <StatCard
            label="Open Moderation Items"
            value={data.openReports + data.pendingRegistrations}
            hint={`${data.openReports} reports + ${data.pendingRegistrations} pending registrations`}
            icon={Info}
            tone={data.openReports + data.pendingRegistrations > 0 ? 'warning' : 'success'}
          />
        </div>

        {/* Alerts — §23 Alerts (derived from real demo signals) */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <AlertTriangle className="size-4 text-[#ffd166]" aria-hidden="true" />
              সক্রিয় Alerts (demo signals)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3">
            {(() => {
              const alerts: Array<{ tone: 'warning' | 'danger' | 'info'; text: string; to?: string }> = []
              if (data.quotaPercent > 80)
                alerts.push({ tone: 'danger', text: `localStorage quota ${data.quotaPercent}% — media prune করুন`, to: '/admin/storage' })
              alerts.push(...(data.openReports > 0 ? [{ tone: 'warning' as const, text: `${data.openReports} open report (post/comment) — review queue দেখুন`, to: '/admin/reports' }] : []))
              alerts.push(...(data.pendingRegistrations > 0 ? [{ tone: 'info' as const, text: `${data.pendingRegistrations} pending registration — verification queue`, to: '/admin/security/verification' }] : []))
              if (alerts.length === 0)
                return (
                  <EmptyState
                    icon={CheckCircle2}
                    title="কোনো সক্রিয় alert নেই"
                    body="Storage, reports, verification — সব শান্ত। Live alerting (pager/webhook) production-এ v1.1-এ।"
                    className="py-4"
                  />
                )
              return (
                <ul className="divide-y divide-line/60">
                  {alerts.map((alert) => (
                    <li key={alert.text}>
                      {alert.to ? (
                        <Link to={alert.to} className="flex items-center gap-2 py-2 text-xs text-ink-muted transition-colors hover:text-ink">
                          <span aria-hidden="true" className={cn('size-1.5 shrink-0 rounded-full', alert.tone === 'danger' ? 'bg-[#ff9aa9]' : alert.tone === 'warning' ? 'bg-[#ffd166]' : 'bg-[#8ab4f8]')} />
                          <span className="min-w-0 flex-1">{alert.text}</span>
                          <span aria-hidden="true">→</span>
                        </Link>
                      ) : (
                        <span className="flex items-center gap-2 py-2 text-xs text-ink-muted">
                          <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-[#ffd166]" />
                          {alert.text}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )
            })()}
          </CardContent>
        </Card>

        {/* Recent critical audit events — §23 Security Alerts */}
        {data.recentCritical.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <MinusCircle className="size-4 text-[#ff9aa9]" aria-hidden="true" />
                শেষ ৫টি Critical Audit Event
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-line/60 pt-3">
              {data.recentCritical.map((event) => (
                <div key={event.id} className="flex flex-wrap items-center gap-2 py-2 text-xs">
                  <span className="font-semibold text-[#ff9aa9]">{actionLabelFor(event.action)}</span>
                  <span className="min-w-0 flex-1 truncate text-ink-subtle" title={event.detail}>
                    {event.detail}
                  </span>
                  <span className="shrink-0 text-[10px] tabular-nums text-ink-subtle">
                    {formatRelativeTime(event.createdAt)}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}

        {/* §23 Future / not-live items — Coming Soon, never faked */}
        <div>
          <p className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
            <ComingSoonPill /> §23-এর এই অংশগুলো live backend ছাড়া বানানো যাবে না — planned, not faked
          </p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <ComingSoonCard title="CPU / Memory Usage" body="Runtime process metrics — demo-তে server নেই; v1.1 observability (Supabase + platform metrics)।" />
            <ComingSoonCard title="DB Connections & Response Time" body="Connection pool utilization, p50/p95 latency — live DB unapplied।" />
            <ComingSoonCard title="Realtime Connections & Queue" body="Realtime channel count + queue depth — Supabase Realtime বন্ধ আছে।" />
            <ComingSoonCard title="Maintenance / Auto Recovery" body="Maintenance window toggle + auto-restart recipes — owner decision (spec Part 4 §31)।" />
            <ComingSoonCard title="Predictive Monitoring & AI Health Assistant" body="Spec-Future — failure prediction + AI diagnosis।" />
            <ComingSoonCard title="Cache Performance" body="Permission-aware cache hit/miss + TTL telemetry — wired cache নেই।" />
          </div>
        </div>

        <p className="flex flex-wrap items-center justify-center gap-2 text-[10px] text-ink-subtle">
          {isAdmin ? (
            <>
              Live health probes + alerting আসলে v1.1-এ; এই পেজের সব হচ্ছে demo signal। Audit trail দেখুন{' '}
              <Link to="/admin/security/audit" className="font-semibold text-[#8ab4f8] hover:underline">
                Activity Log
              </Link>
              ।
            </>
          ) : null}
        </p>
      </div>
    </AppShell>
  )
}

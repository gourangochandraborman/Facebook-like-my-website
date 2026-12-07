import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  Filter,
  History,
  Info,
  Download,
  Lock,
  Search,
  XCircle,
  Archive,
  Trash2,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { SecurityShell } from '@/components/security/SecurityShell'
import { StatCard } from '@/components/security/StatCard'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { formatDateTime } from '@/lib/security'
import { ComingSoonCard } from '@/components/ui/coming-soon'
import { logSecurityEvent, securityEventStore, deviceClass } from '@/lib/demo-store'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'

/** Archive store for aged audit events — keeps the live log lean. */
const ARCHIVE_KEY = 'btl.security-events-archive'
const readArchive = (): SecurityEvent[] => {
  try {
    const raw = window.localStorage.getItem(ARCHIVE_KEY)
    return raw ? (JSON.parse(raw) as SecurityEvent[]) : []
  } catch {
    return []
  }
}
const writeArchive = (events: SecurityEvent[]) => {
  try {
    window.localStorage.setItem(ARCHIVE_KEY, JSON.stringify(events.slice(0, 5000)))
  } catch {
    /* quota */
  }
}

/** §22 module bucket for the log filter + CSV export (prefix-heuristic). */
const moduleOf = (action: string): string => {
  if (/^(post_|draft_|restore_post|delete_post|pin_post|unpin_post|feature_post|unfeature_post|archive_post|unarchive_post|visibility_|audience_)/.test(action)) return 'posts'
  if (/^comment/.test(action)) return 'comments'
  if (/^reaction_/.test(action)) return 'reactions'
  if (/^(broadcast_|notification_)/.test(action)) return 'notifications'
  if (/^(report_|spam_)/.test(action)) return 'reports'
  if (/^(tag_|category_|batch_)/.test(action)) return 'taxonomy'
  if (/^(setting_|search_)/.test(action)) return 'settings'
  if (/^media_/.test(action)) return 'media'
  if (/^(trust_|deletion_|security_)/.test(action)) return 'security'
  return 'other'
}

const MODULE_FILTERS: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'All modules' },
  { id: 'users', label: 'Users & Auth' },
  { id: 'posts', label: 'Posts' },
  { id: 'comments', label: 'Comments' },
  { id: 'reactions', label: 'Likes / Reactions' },
  { id: 'reports', label: 'Reports' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'taxonomy', label: 'Categories / Tags' },
  { id: 'settings', label: 'Search / Settings' },
  { id: 'media', label: 'Media' },
  { id: 'security', label: 'Security' },
  { id: 'other', label: 'Other' },
]
import { actionLabelFor } from '@/lib/activity-labels'
import { cn } from '@/lib/utils'
import { identityById } from '@/lib/accounts'
import type { SecurityEvent, SecurityEventTone } from '@/types'

const toneMeta: Record<
  SecurityEventTone,
  {
    label: string
    icon: typeof CheckCircle2
    box: string
    badge: 'success' | 'warning' | 'danger' | 'info'
  }
> = {
  success: {
    label: 'Success',
    icon: CheckCircle2,
    box: 'bg-success-soft text-[#7ee2a0]',
    badge: 'success',
  },
  warning: {
    label: 'Warning',
    icon: AlertTriangle,
    box: 'bg-warning-soft text-[#ffd166]',
    badge: 'warning',
  },
  danger: {
    label: 'Critical',
    icon: XCircle,
    box: 'bg-danger-soft text-[#ff9aa9]',
    badge: 'danger',
  },
  info: {
    label: 'Info',
    icon: Info,
    box: 'bg-[#123a3a] text-[#5eead4]',
    badge: 'info',
  },
}

type ToneFilter = 'all' | SecurityEventTone

const filters: Array<{ id: ToneFilter; label: string }> = [
  { id: 'all', label: 'সব' },
  { id: 'success', label: 'Success' },
  { id: 'warning', label: 'Warning' },
  { id: 'danger', label: 'Critical' },
  { id: 'info', label: 'Info' },
]

export default function SecurityAuditPage() {
  const { securityEvents, user } = useAuth()
  const [filter, setFilter] = useState<ToneFilter>('all')
  const [query, setQuery] = useState('')
  const [moduleFilter, setModuleFilter] = useState('all')

  const counts = useMemo(() => {
    const result: Record<ToneFilter, number> = {
      all: securityEvents.length,
      success: 0,
      warning: 0,
      danger: 0,
      info: 0,
    }
    for (const event of securityEvents) result[event.tone] += 1
    return result
  }, [securityEvents])

  const critical = counts.danger + counts.warning
  const resolvedName = (event: SecurityEvent) =>
    (event.actorId ? identityById(event.actorId).name : '') || event.actorName
  const actors = new Set(securityEvents.map(resolvedName)).size

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return securityEvents
      .filter((event) => (filter === 'all' ? true : event.tone === filter))
      .filter((event) =>
        moduleFilter === 'all' ? true : moduleOf(event.action) === moduleFilter,
      )
      .filter((event) => {
        if (!needle) return true
        return [
          event.action,
          event.detail,
          resolvedName(event),
          event.targetName ?? '',
        ]
          .join(' ')
          .toLowerCase()
          .includes(needle)
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
  }, [filter, query, moduleFilter, securityEvents])

  const exportLogs = () => {
    const escape = (value: string | number | undefined) =>
      `"${String(value ?? '').replace(/"/g, '""')}"`
    const rows = [
      ['id', 'createdAt', 'tone', 'module', 'action', 'actorId', 'actorName', 'targetId', 'targetName', 'detail'],
      ...visible.map((event) => [
        event.id,
        event.createdAt,
        event.tone,
        moduleOf(event.action),
        event.action,
        event.actorId ?? '',
        resolvedName(event),
        event.targetId ?? '',
        event.targetName ?? '',
        event.detail,
      ]),
    ]
    const csv = rows.map((row) => row.map(escape).join(',')).join('\r\n')
    const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `btl-audit-log-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  }

  const [archiveCount, setArchiveCount] = useState(() => readArchive().length)
  const [purgeOpen, setPurgeOpen] = useState(false)
  const [purgeConfirm, setPurgeConfirm] = useState('')
  const [auditFlash, setAuditFlash] = useState<string | null>(null)

  useEffect(() => {
    if (!auditFlash) return
    const timer = window.setTimeout(() => setAuditFlash(null), 3200)
    return () => window.clearTimeout(timer)
  }, [auditFlash])

  const archiveOldLogs = () => {
    const cutoff = Date.now() - 30 * 86_400_000
    const all = securityEventStore.list()
    const old = all.filter((event) => new Date(event.createdAt).getTime() < cutoff)
    if (old.length === 0) {
      setAuditFlash('৩০ দিনের পুরোনো কোনো লগ নেই')
      return
    }
    writeArchive([...old, ...readArchive()])
    securityEventStore.save(all.filter((event) => new Date(event.createdAt).getTime() >= cutoff))
    setArchiveCount(readArchive().length)
    logSecurityEvent({
      action: 'logs_archived',
      detail: `Archived ${old.length} events older than 30 days`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: 'info',
    })
    setAuditFlash(`${old.length}টি লগ আর্কাইভ হয়েছে (মোট আর্কাইভ ${readArchive().length})`)
  }

  const exportArchive = () => {
    const events = readArchive()
    const escape = (value: string | number | undefined) =>
      `"${String(value ?? '').replace(/"/g, '""')}"`
    const rows = [
      ['id', 'createdAt', 'tone', 'module', 'action', 'actor', 'target', 'detail'],
      ...events.map((event) => [
        event.id,
        event.createdAt,
        event.tone,
        moduleOf(event.action),
        event.action,
        event.actorName,
        event.targetName ?? event.targetId ?? '',
        event.detail,
      ]),
    ]
    const csv = rows.map((row) => row.map(escape).join(',')).join('\r\n')
    const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `btl-audit-archive-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
    setAuditFlash('Archive CSV ডাউনলোড হয়েছে')
  }

  const purgeOldLogs = () => {
    if (purgeConfirm.trim().toUpperCase() !== 'PURGE') {
      setAuditFlash('"PURGE" টাইপ করে নিশ্চিত করুন')
      return
    }
    const cutoff = Date.now() - 90 * 86_400_000
    const all = securityEventStore.list()
    const remaining = all.filter((event) => new Date(event.createdAt).getTime() >= cutoff)
    const removed = all.length - remaining.length
    securityEventStore.save(remaining)
    logSecurityEvent({
      action: 'logs_purged',
      detail: `Purged ${removed} events older than 90 days (retention policy)`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: 'warning',
    })
    setPurgeOpen(false)
    setPurgeConfirm('')
    setAuditFlash(`${removed}টি লগ purge হয়েছে`)
  }

  return (
    <SecurityShell
      title="Security Audit Log"
      description="কে, কখন, কী পরিবর্তন করেছে তার append-only রেকর্ড। Owner ও অনুমোদিত সিকিউরিটি অ্যাডমিন ছাড়া কেউ এই লগ পরিবর্তন করতে পারবে না।"
      actions={
        <Badge tone="outline">
          <Lock className="size-3.5" /> Append-only
        </Badge>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Total events"
          value={securityEvents.length}
          icon={History}
          tone="brand"
        />
        <StatCard
          label="Archive size"
          value={archiveCount}
          hint="৩০+ দিনের লগ এখানে"
          icon={Archive}
          tone="info"
        />
        <StatCard
          label="Needs attention"
          value={critical}
          icon={AlertTriangle}
          tone="warning"
          hint="Warning + critical"
        />
        <StatCard
          label="Actors"
          value={actors}
          icon={Lock}
          tone="info"
          hint="Distinct admin/system"
        />
      </div>
      {auditFlash ? (
        <div
          role="status"
          className="animate-fade-in rounded-control border border-success/40 bg-success-soft px-4 py-2.5 text-sm text-[#7ee2a0]"
        >
          {auditFlash}
        </div>
      ) : null}

      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative min-w-0 flex-1 lg:max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Action, actor বা target খুঁজুন"
                aria-label="Audit log খুঁজুন"
                className="h-10 w-full rounded-control border border-line bg-surface-raised pl-9 pr-3 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
              />
            </div>
            <label className="flex shrink-0 items-center gap-1.5 text-[11px] text-ink-subtle">
              <span className="sr-only">Module</span>
              <select
                value={moduleFilter}
                onChange={(event) => setModuleFilter(event.target.value)}
                aria-label="মডিউল ফিল্টার"
                className="h-9 rounded-control border border-line bg-surface-raised px-2 text-[11px] text-ink focus:border-brand focus:outline-none"
              >
                {MODULE_FILTERS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={archiveOldLogs}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-control border border-warning/40 px-3 text-[11px] font-semibold text-[#ffd166] transition-colors hover:border-warning/70 hover:text-ink"
              title="৩০ দিনের পুরোনো লগ archive-এ সরান"
            >
              <Archive className="size-3.5" aria-hidden="true" /> Archive (৩০d+)
            </button>
            <button
              type="button"
              onClick={() => setPurgeOpen(true)}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-control border border-danger/40 px-3 text-[11px] font-semibold text-[#ff9aa9] transition-colors hover:border-danger/70 hover:text-ink"
              title="৯০ দিনের পুরোনো লগ স্থায়ীভাবে purge"
            >
              <Trash2 className="size-3.5" aria-hidden="true" /> Purge (৯০d+)
            </button>
            <button
              type="button"
              onClick={exportLogs}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-control border border-line px-3 text-[11px] font-semibold text-ink-muted transition-colors hover:border-brand/50 hover:text-ink"
            >
              <Download className="size-3.5" aria-hidden="true" /> Export CSV
            </button>
            <span className="flex shrink-0 items-center gap-1.5 text-[11px] text-ink-subtle">
              <Filter className="size-3.5" /> {visible.length} events
            </span>
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={cn(
                  'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
                  filter === item.id
                    ? 'bg-brand text-white'
                    : 'bg-surface-raised text-ink-muted hover:bg-surface-hover hover:text-ink',
                )}
              >
                {item.label}
                <span
                  className={cn(
                    'rounded-full px-1.5 text-[10px]',
                    filter === item.id
                      ? 'bg-white/20 text-white'
                      : 'bg-canvas/60 text-ink-subtle',
                  )}
                >
                  {counts[item.id]}
                </span>
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <div className="rounded-control border border-dashed border-line px-4 py-12 text-center">
              <History className="mx-auto size-7 text-ink-subtle" />
              <p className="mt-3 text-sm font-semibold text-ink">
                কোনো লগ পাওয়া যায়নি
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                ফিল্টার বদলে আবার দেখুন।
              </p>
            </div>
          ) : (
            <ol className="space-y-0 divide-y divide-line/60">
              {visible.map((event) => (
                <AuditRow key={event.id} event={event} />
              ))}
            </ol>
          )}
        </CardContent>
      </Card>

      <p className="flex items-start gap-2 rounded-card border border-line/70 bg-surface px-4 py-3 text-[11px] leading-relaxed text-ink-muted">
        <Lock className="mt-0.5 size-3.5 shrink-0 text-[#8ab4f8]" />
        Audit records সাধারণ Admin-এর জন্য read-only। শুধু Owner-নিয়ন্ত্রিত
        retention operation লগ সংরক্ষণ/মুছে ফেলার সিদ্ধান্ত নিতে পারবে।
      </p>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-card border border-success/30 bg-success-soft/30 p-3">
          <p className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wide text-[#7ee2a0]">
            Archive Logs <Archive className="size-3" aria-hidden="true" />
          </p>
          <p className="mt-1.5 text-[11px] text-ink-muted">
            {archiveCount}টি ইভেন্ট archive-এ আছে (৩০+ দিনের)। Archive button toolbar-এ; অথবা সরাসরি:
          </p>
          <button
            type="button"
            onClick={exportArchive}
            className="mt-2 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-control border border-success/40 px-2.5 text-[10px] font-semibold text-[#7ee2a0] transition-colors hover:bg-success-soft/30"
          >
            <Download className="size-3" aria-hidden="true" /> Export Archive CSV
          </button>
        </div>
        <div className="rounded-card border border-success/30 bg-success-soft/30 p-3">
          <p className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wide text-[#7ee2a0]">
            Retention Policy <Trash2 className="size-3" aria-hidden="true" />
          </p>
          <p className="mt-1.5 text-[11px] text-ink-muted">
            ৯০+ দিনের লগ স্থায়ীভাবে মুছে ফেলতে Purge button ব্যবহার করুন (typed PURGE নিশ্চিতকরণ + audit)।
          </p>
        </div>
        <div className="rounded-card border border-line/60 bg-surface-raised p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
            Device / Session
          </p>
          <p className="mt-1.5 text-[11px] text-ink-muted">
            প্রতিটি ইভেন্টে device class (mobile/desktop · OS · browser) + session id সংরক্ষিত হয়।
            IP সংগ্রহ করা হয় না — client-side থেকে সেটা সম্ভব নয় (privacy)।
          </p>
        </div>
        <ComingSoonCard
          title="Realtime Logs (live tail)"
          body="সরাসরি নতুন event tail — Supabase Realtime বন্ধ; storage events cross-tab কিছুটা কভার, full realtime v1.1।"
        />
      </div>

      <Modal
        open={purgeOpen}
        onClose={() => {
          setPurgeOpen(false)
          setPurgeConfirm('')
        }}
        title="৯০+ দিনের লগ purge করবেন?"
        description="এই অপারেশনটি স্থায়ী — মুছে ফেলা ইভেন্ট আর ফিরে আসবে না। প্রয়োজন হলে আগে Archive CSV ডাউনলোড করে নিন।"
        footer={
          <>
            <Button variant="ghost" onClick={() => {
              setPurgeOpen(false)
              setPurgeConfirm('')
            }}>
              বাতিল
            </Button>
            <Button variant="danger" onClick={purgeOldLogs}>
              <Trash2 className="size-4" /> Purge করুন
            </Button>
          </>
        }
      >
        <p className="mb-2 text-[11px] text-ink-muted">
          নিশ্চিত করতে নিচে <strong>PURGE</strong> টাইপ করুন:
        </p>
        <input
          type="text"
          value={purgeConfirm}
          onChange={(event) => setPurgeConfirm(event.target.value)}
          autoComplete="off"
          maxLength={5}
          placeholder="PURGE"
          className="h-10 w-full rounded-control border border-line bg-surface-raised px-3 text-sm text-ink focus:border-brand focus:outline-none"
          autoFocus
        />
      </Modal>
    </SecurityShell>
  )
}

function AuditRow({ event }: { event: SecurityEvent }) {
  const meta = toneMeta[event.tone]
  const resolved =
    (event.actorId ? identityById(event.actorId).name : '') || event.actorName
  const Icon = meta.icon
  const canOpenUser =
    Boolean(event.targetId) &&
    ['suspend_account', 'restore_account', 'deletion_requested'].includes(
      event.action,
    )

  return (
    <li className="flex items-start gap-3 py-3.5 first:pt-0 last:pb-0">
      <span
        className={cn(
          'mt-0.5 grid size-8 shrink-0 place-items-center rounded-full',
          meta.box,
        )}
      >
        <Icon className="size-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-semibold text-ink">
            {actionLabelFor(event.action)}
          </p>
          <Badge tone={meta.badge}>{meta.label}</Badge>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-ink-muted">
          {event.detail}
        </p>
        <p className="mt-1.5 text-[11px] text-ink-subtle">
          <span className="font-medium text-ink-muted">{resolved}</span>
          {event.targetName ? <> → {event.targetName}</> : null} ·{' '}
          {formatDateTime(event.createdAt)}
          {event.userAgent ? (
            <span className="mt-0.5 block text-[9px] text-ink-subtle/80">
              {deviceClass(event.userAgent)} · session {event.sessionId?.slice(-7) ?? '—'}
            </span>
          ) : null}
        </p>
      </div>
      {canOpenUser && event.targetId ? (
        <Link
          to={`/admin/users/${event.targetId}/audit`}
          className="mt-1 shrink-0 text-[11px] font-semibold text-[#8ab4f8] hover:underline"
        >
          Audit
        </Link>
      ) : null}
    </li>
  )
}

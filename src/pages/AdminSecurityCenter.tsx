/*
 * 14_Admin_CMS.md §28 — Security Center (demo-grade).
 * Signals from the demo really exist: audit events (securityEventStore),
 * open reports, pending registrations, failed logins (member-tools),
 * blocked emails (security-local), storage-quota pressure.
 * Actions that need a backend (IP block, Supabase session revoke,
 * AI/anomaly scoring) stay honest Coming Soon rows.
 */
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  Ban,
  Bell,
  Download,
  FileWarning,
  HeartPulse,
  KeyRound,
  Lock,
  LogOut,
  MinusCircle,
  ShieldCheck,
  ShieldHalf,
  ShieldX,
  UserX,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { StatCard } from '@/components/security/StatCard'
import { securityEventStore, openReportCount, openCommentReportCount, accountStore } from '@/lib/demo-store'
import { readLoginHistory } from '@/lib/member-tools'
import {
  blockEmail,
  readBlockedEmails,
  unblockEmail,
} from '@/lib/security-local'
import { actionLabelFor } from '@/lib/activity-labels'
import { formatRelativeTime } from '@/lib/utils'
import { ComingSoonCard, ComingSoonPill } from '@/components/ui/coming-soon'

const MODULES: Array<{ name: string; status: 'ok' | 'soon' | 'info'; note: string }> = [
  { name: 'Authentication Security', status: 'ok', note: 'PBKDF2 demo login + lock flow কার্যকর' },
  { name: 'Authorization (RLS/roles)', status: 'info', note: 'Client-side role guards; Postgres RLS migration লেখা আছে, unapplied (v1.1)' },
  { name: 'API Security', status: 'soon', note: 'Rate limiting শুধু client-side; server middleware v1.1' },
  { name: 'Database Security', status: 'soon', note: 'RLS + definer/search_path audit passes; live enforcement v1.1' },
  { name: 'Storage Security', status: 'ok', note: 'MIME + extension whitelist + magic-byte sniff (compressImage path)' },
  { name: 'File Upload Security', status: 'ok', note: 'Validation + sniffing in create-post pipeline; virus scan = Future' },
  { name: 'Search Security', status: 'ok', note: 'plainto_tsquery (no raw tsquery) + validation; analytics unapplied' },
  { name: 'Notification Security', status: 'ok', note: 'Owner-scoped + admin broadcast; prefill of targeted private rows never listed' },
  { name: 'XSS / Injection', status: 'ok', note: 'SafeHtml + inline-style whitelist; sanitize on write (forum/feed)' },
  { name: 'Threat Monitoring', status: 'ok', note: 'Audit-based counters below + 7d failed logins; AI/anomaly scoring stays v1.1' },
]

function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export default function AdminSecurityCenterPage() {
  const { user, recordSecurityEvent } = useAuth()
  const [blockedEmails, setBlockedEmails] = useState<string[]>(() => readBlockedEmails())
  const [blockEmailInput, setBlockEmailInput] = useState('')

  const handleBlock = () => {
    const email = blockEmailInput.trim().toLowerCase()
    if (!email || !email.includes('@')) return
    blockEmail(email)
    setBlockedEmails(readBlockedEmails())
    setBlockEmailInput('')
    recordSecurityEvent({
      action: 'user_blocked',
      detail: `Blocked: ${email}`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      targetName: email,
      tone: 'danger',
    })
  }

  const handleUnblock = (email: string) => {
    unblockEmail(email)
    setBlockedEmails(readBlockedEmails())
    recordSecurityEvent({
      action: 'user_unblocked',
      detail: `Unblocked: ${email}`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      targetName: email,
      tone: 'warning',
    })
  }

  const handleForceLogout = () => {
    try {
      window.localStorage.setItem('btl.force-logout', new Date().toISOString())
    } catch {
      /* ignore quota */
    }
    recordSecurityEvent({
      action: 'force_logout_all',
      detail: 'All open sessions signalled via btl.force-logout storage event',
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: 'warning',
    })
  }

  const data = useMemo(() => {
    const events = securityEventStore.list()
    const danger = events.filter((event) => event.tone === 'danger')
    const warning = events.filter((event) => event.tone === 'warning')
    const blockedActions = events.filter((event) =>
      /blocked/.test(event.action),
    ).length
    const suspicious = events.filter((event) =>
      /spam|blocked|denied|violation/i.test(event.action),
    ).length
    const openReports = openReportCount() + openCommentReportCount()
    const pendingRegs = accountStore.list().filter((account) => account.status === 'pending').length
    const score = Math.max(
      35,
      Math.min(100, 100 - danger.length * 6 - warning.length * 2 - openReports * 4 - pendingRegs * 2),
    )
    const risk = score >= 85 ? 'Low' : score >= 65 ? 'Medium' : 'High'
    const recentIncidents = events
      .filter((event) => event.tone === 'danger' || event.tone === 'warning')
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5)
    const cutoff = Date.now() - 7 * 86_400_000
    const failedLogins7d = readLoginHistory(500).filter(
      (log) => log.kind === 'failed' && new Date(log.at).getTime() >= cutoff,
    ).length
    return { events, danger, warning, blockedActions, suspicious, openReports, pendingRegs, score, risk, recentIncidents, failedLogins7d }
  }, [])

  const riskTone = data.risk === 'Low' ? 'success' : data.risk === 'Medium' ? 'warning' : 'danger'

  const generateReport = () => {
    downloadJson(`btl-security-report-${new Date().toISOString().slice(0, 10)}.json`, {
      generatedAt: new Date().toISOString(),
      generatedBy: user?.name ?? 'Admin',
      summary: {
        securityScore: data.score,
        riskLevel: data.risk,
        totalEvents: data.events.length,
        criticalEvents: data.danger.length,
        warningEvents: data.warning.length,
        blockedActions: data.blockedActions,
        suspiciousActions: data.suspicious,
        openReports: data.openReports,
        pendingRegistrations: data.pendingRegs,
      },
      note: 'Demo-grade summary computed from localStorage audit trail. Not a guarantee of security.',
      events: data.events.map((event) => ({
        id: event.id,
        createdAt: event.createdAt,
        tone: event.tone,
        action: event.action,
        actor: event.actorName,
        detail: event.detail,
      })),
    })
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
              <ShieldHalf className="size-5 text-[#8ab4f8]" aria-hidden="true" />
              Security Center
            </h1>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-subtle">
              Threat monitoring + incident visibility এই demo-র audit trail-এর উপর built।
              Score = heuristic (labeled), risk level = score-derived।
              Registration gate ও verification queue পুরনো `/admin/security`-তে আছে।
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={generateReport}>
              <Download className="size-4" /> Generate Security Report
            </Button>
            <Link to="/admin/security/registration">
              <Button size="sm" variant="outline">
                <KeyRound className="size-4" /> Registration Control
              </Button>
            </Link>
          </div>
        </div>

        {/* Score overview cards */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="Security Score (heuristic)"
            value={`${data.score}`}
            hint="100 − danger*6 − warning*2 − reports*4 − pending*2"
            icon={ShieldCheck}
            tone={data.score >= 85 ? 'success' : data.score >= 65 ? 'warning' : 'danger'}
          />
          <StatCard
            label="Active Threats (danger)"
            value={data.danger.length}
            hint="এই demo-র audit log-এ সব সময় window"
            icon={ShieldX}
            tone={data.danger.length > 0 ? 'danger' : 'success'}
          />
          <StatCard
            label="Blocked Requests"
            value={data.blockedActions}
            hint="reaction_blocked + assign_role_blocked + visibility_denied"
            icon={Ban}
            tone={data.blockedActions > 0 ? 'warning' : 'neutral'}
          />
          <StatCard
            label="Risk Level"
            value={data.risk}
            hint="score-derived (Low ≥85 · Medium ≥65 · High <65)"
            icon={HeartPulse}
            tone={riskTone}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Open Moderation Items" value={data.openReports} hint="reports post/comment" icon={FileWarning} tone={data.openReports > 0 ? 'warning' : 'success'} />
          <StatCard label="Suspicious Actions" value={data.suspicious} hint="spam/blocked/denied/violation" icon={AlertTriangle} tone={data.suspicious > 0 ? 'warning' : 'neutral'} />
          <StatCard label="Failed Login Attempts (7d)" value={data.failedLogins7d} hint="login history — last 7 days" icon={Lock} tone={data.failedLogins7d > 5 ? 'warning' : 'neutral'} />
          <StatCard label="Warning Events" value={data.warning.length} hint="audit trail: warning tone" icon={Activity} tone="info" />
          <StatCard label="Total Audit Events" value={data.events.length} hint="immutable log" icon={Lock} tone="neutral" />
        </div>

        {/* Modules — §28 Security Modules */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Lock className="size-4 text-[#8ab4f8]" aria-hidden="true" />
              Security Modules
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 pt-3 sm:grid-cols-2">
            {MODULES.map((mod) => (
              <div
                key={mod.name}
                className="flex items-start gap-2 rounded-control border border-line/60 bg-surface-raised px-3 py-2"
              >
                {mod.status === 'ok' ? (
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#7ee2a0]" aria-hidden="true" />
                ) : mod.status === 'info' ? (
                  <Activity className="mt-0.5 size-4 shrink-0 text-[#8ab4f8]" aria-hidden="true" />
                ) : (
                  <MinusCircle className="mt-0.5 size-4 shrink-0 text-[#ffd166]" aria-hidden="true" />
                )}
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-ink">
                    {mod.name}
                    {mod.status === 'soon' ? (
                      <span className="ml-1 align-middle"><ComingSoonPill /></span>
                    ) : null}
                  </p>
                  <p className="mt-0.5 text-[10px] leading-snug text-ink-subtle">{mod.note}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Recent incidents — §28 Security Dashboard (Recent Incidents) */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <FileWarning className="size-4 text-[#ffd166]" aria-hidden="true" />
              Recent Incidents (danger/warning)
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-line/60 pt-3">
            {data.recentIncidents.length === 0 ? (
              <p className="py-3 text-center text-xs text-ink-muted">কোনো recent incident নেই — সব শান্ত।</p>
            ) : (
              data.recentIncidents.map((event) => (
                <div key={event.id} className="flex flex-wrap items-center gap-2 py-2 text-xs">
                  <Badge tone={event.tone === 'danger' ? 'danger' : 'warning'} className="shrink-0">
                    {event.tone === 'danger' ? 'CRITICAL' : 'WARN'}
                  </Badge>
                  <span className="font-semibold text-ink-muted">{actionLabelFor(event.action)}</span>
                  <span className="min-w-0 flex-1 truncate text-ink-subtle" title={event.detail}>
                    {event.detail}
                  </span>
                  <span className="shrink-0 text-[10px] tabular-nums text-ink-subtle">
                    {formatRelativeTime(event.createdAt)}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Quick actions */}
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/users">
            <Button variant="outline" size="sm">
              <UserX className="size-4" /> Suspend User
            </Button>
          </Link>
          <Link to="/admin/reports">
            <Button variant="outline" size="sm">
              <AlertTriangle className="size-4" /> Reports Queue
            </Button>
          </Link>
          <Link to="/admin/security/audit">
            <Button variant="outline" size="sm">
              <Activity className="size-4" /> Activity Log
            </Button>
          </Link>
          <Link to="/admin/auth-settings">
            <Button variant="outline" size="sm">
              <Bell className="size-4" /> Auth / Session Settings
            </Button>
          </Link>
        </div>

        {/* §28 spec map — what is live vs what is not */}
        <div>
          <p className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
            <ComingSoonPill /> §28 — limited by physics (client-only demo)
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {/* Block user — real */}
            <div className="rounded-card border border-line/70 bg-surface-raised p-4 text-xs">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#ffb3c1]">Block User (real)</p>
                <span className="text-[10px] tabular-nums text-ink-subtle">{blockedEmails.length} blocked</span>
              </div>
              <div className="mb-2 flex gap-2">
                <input
                  type="email"
                  value={blockEmailInput}
                  onChange={(event) => setBlockEmailInput(event.target.value)}
                  placeholder="email@example.com"
                  aria-label="Block email"
                  className="h-9 min-w-0 flex-1 rounded-control border border-line bg-surface px-2 text-[11px] text-ink outline-none placeholder:text-ink-subtle focus:border-brand"
                />
                <Button size="sm" variant="danger" onClick={handleBlock} disabled={blockEmailInput.trim().length === 0}>Block</Button>
              </div>
              {blockedEmails.length === 0 ? (
                <p className="text-[10px] text-ink-subtle">কেউ ব্লক নেই। ব্লক করা হলে ঐ email দিয়ে login আর হবে না (audit-logged)।</p>
              ) : (
                <ul className="max-h-28 space-y-1 overflow-y-auto">
                  {blockedEmails.map((email) => (
                    <li key={email} className="flex items-center justify-between gap-2 rounded border border-line/60 px-2 py-1 text-[10px]">
                      <span className="truncate font-mono">{email}</span>
                      <button type="button" onClick={() => handleUnblock(email)} className="cursor-pointer text-[#7ee2a0] hover:underline">Unblock</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Force logout all tabs — real via storage event */}
            <div className="rounded-card border border-line/70 bg-surface-raised p-4 text-xs">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8ab4f8]">Force Logout All Open Sessions (real)</p>
              <p className="mb-2 mt-1 leading-relaxed text-ink-muted">
                সব open tab/window একসাথে লগআউট হবে (সেই origin-এর সবাই)। Production-এ Supabase session revoke-এ বদলাবে।
              </p>
              <Button size="sm" variant="outline" onClick={handleForceLogout}>
                <LogOut className="size-4" /> Force Logout Now
              </Button>
            </div>

            {/* Reset credentials — real path exists via Users */}
            <div className="rounded-card border border-success/30 bg-success-soft/30 p-4 text-[11px] leading-relaxed text-ink-muted">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#7ee2a0]">Reset Credentials (real)</p>
              <p>Temporary password issuance exists — `/admin/users` → account → <strong>Reset Password</strong>। Original credential email/Supabase Auth delivery লাগলে password-link issuance v1.1।</p>
              <Link to="/admin/users" className="mt-1.5 inline-block text-[#8ab4f8] hover:underline">Users → Reset Password →</Link>
            </div>

            {/* AI threat detection — genuinely not here */}
            <ComingSoonCard title="AI Threat Detection / Anomaly Detection" body="Spec-Future — baseline model + anomaly scoring। এই build-এ নেই, মিথ্যে সবুজ লাইট ছাড়া যাবে না।" />
          </div>
        </div>

      </div>
    </AppShell>
  )
}

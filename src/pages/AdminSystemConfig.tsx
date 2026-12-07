/*
 * 14_Admin_CMS.md §30 — System Configuration (demo-grade).
 * Read-only, honest inventory of what this demo actually runs +
 * where the real config lives (and where it would live). Export
 * Configuration Snapshot is real (settings + policy + meta as JSON).
 */
import {
  Boxes,
  CheckCircle2,
  Download,
  GitBranch,
  Layers,
  MinusCircle,
  Search,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { logSecurityEvent } from '@/lib/demo-store'
import { getPlatformSettings } from '@/lib/demo-store'
import { ComingSoonCard, ComingSoonPill } from '@/components/ui/coming-soon'

const MODULES: Array<{ name: string; value: string; ok: boolean | null; note: string }> = [
  { name: 'Application', value: 'btl-connect 0.1.0 (Phase 1 MVP)', ok: true, note: 'React 19 · TypeScript · Vite · Tailwind CSS v4 · react-router-dom v7' },
  { name: 'Database', value: 'NOT LIVE', ok: false, note: 'Schema + RLS migration লেখা আছে ও PGlite-তে verified — live project-এ unapplied। Demo = localStorage।' },
  { name: 'Storage', value: 'localStorage (demo)', ok: true, note: 'base64 data-URIs + quota gauge (/admin/storage); Supabase Storage = v1.1।' },
  { name: 'Realtime', value: 'OFF (demo)', ok: false, note: 'Supabase Realtime বন্ধ; cross-tab sync via storage events + 30s polling।' },
  { name: 'Notification', value: 'In-app (demo)', ok: true, note: 'Announcement/system broadcast + single-user fan-out; Email/Push/SMS = Future।' },
  { name: 'Search', value: 'Client-side (demo)', ok: true, note: 'Feed ?q= filter + dropdown; FTS/GIN + search_logs = Part 4 SQL, unapplied।' },
  { name: 'Analytics', value: 'Aggregate-only', ok: true, note: 'In-browser computation; no event pipeline / no telemetry।' },
  { name: 'AI Configuration', value: 'None', ok: null, note: 'Spec-Future — সব AI অংশ Coming Soon।' },
]

const ENVIRONMENTS = [
  { name: 'Development', live: true, note: 'এই build ডিফল্ট — demo localStorage' },
  { name: 'Staging', live: false, note: 'আলাদা deployment target নেই — v1.1' },
  { name: 'Production', live: false, note: 'v1.1-এ — domain + Supabase project + RLS apply।' },
  { name: 'Testing', live: false, note: 'Vitest/Playwright config নেই — scripts/smoke-*.mjs হচ্ছে smoke harness।' },
]

export default function AdminSystemConfigPage() {
  const { user } = useAuth()

  const exportSnapshot = () => {
    const settings = getPlatformSettings()
    let policy: unknown = null
    try {
      policy = window.localStorage.getItem('btl.security-policy')
        ? JSON.parse(window.localStorage.getItem('btl.security-policy')!)
        : null
    } catch {
      policy = null
    }
    const snapshot = {
      exportedAt: new Date().toISOString(),
      exportedBy: user?.name ?? 'Admin',
      app: { name: 'btl-connect', version: '0.1.0', mode: 'demo' },
      settings,
      securityPolicy: policy,
      note: 'Demo configuration snapshot. Server-side config would live in platform env vars + secrets (v1.1).',
    }
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `btl-config-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
    logSecurityEvent({
      action: 'settings_exported',
      detail: 'Configuration snapshot exported',
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: 'info',
    })
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
              <Boxes className="size-5 text-[#8ab4f8]" aria-hidden="true" />
              System Configuration
            </h1>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-subtle">
              পুরো platform-এর core configuration — ডিমো-তে যা আছে তার সত্য inventory।
              Server-side env/secrets v1.1-এ (এখানে password/key কখনও নেই)।
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={exportSnapshot}>
            <Download className="size-4" /> Export Configuration
          </Button>
        </div>

        {/* Modules — §30 Configuration Modules */}
        <div className="grid gap-2 sm:grid-cols-2">
          {MODULES.map((mod) => (
            <Card key={mod.name}>
              <CardContent className="flex h-full flex-col gap-1.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-ink">
                    <Layers className="size-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                    <span className="truncate">{mod.name}</span>
                  </p>
                  {mod.ok === true ? (
                    <CheckCircle2 className="size-4 shrink-0 text-[#7ee2a0]" aria-hidden="true" />
                  ) : mod.ok === false ? (
                    <MinusCircle className="size-4 shrink-0 text-[#ffd166]" aria-hidden="true" />
                  ) : (
                    <ComingSoonPill />
                  )}
                </div>
                <p className="text-xs font-semibold text-ink-muted">{mod.value}</p>
                <p className="text-[10px] leading-snug text-ink-subtle">{mod.note}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Environment */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <GitBranch className="size-4 text-[#8ab4f8]" aria-hidden="true" />
              Environment
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-line/60 pt-3">
            {ENVIRONMENTS.map((env) => (
              <div key={env.name} className="flex flex-wrap items-center gap-3 py-2 text-xs">
                <Badge tone={env.live ? 'success' : 'neutral'} className="w-24 shrink-0 justify-center">
                  {env.name}
                </Badge>
                <span className="min-w-0 flex-1 text-ink-muted">{env.note}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* §30 Rules — honest */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Search className="size-4 text-[#5eead4]" aria-hidden="true" />
              Configuration Rules
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3 text-[11px] leading-relaxed text-ink-muted">
            <ul className="list-disc space-y-1.5 pl-5">
              <li><strong className="text-ink">Environment Isolation</strong> — demo: একটাই environment; staging/prod split v1.1।</li>
              <li><strong className="text-ink">Secure Variables</strong> — কোনো secret/API key client-side-এ নেই (এবং থাকা উচিতও না)।</li>
              <li><strong className="text-ink">Configuration Versioning</strong> — btl.settings unversioned; export timestamp embeds করবে। Version field + migrations v1.1।</li>
              <li><strong className="text-ink">Rollback Support</strong> — Backup &amp; Restore পেজে pre-restore snapshot সহ সত্যি restore আছে।</li>
              <li><strong className="text-ink">Audit Logging</strong> — settings/policy পরিবর্তন সব `btl.security-events`-এ যায়।</li>
            </ul>
          </CardContent>
        </Card>

        <div className="grid gap-2 sm:grid-cols-2">
          <ComingSoonCard title="Realtime Configuration" body="WS channel auth, RLS-over-realtime, presence — v1.1।" />
          <ComingSoonCard title="Analytics Configuration" body="Event allow-list, sampling, retention — v1.1 pipeline।" />
          <ComingSoonCard title="Future AI Configuration" body="Model provider keys + routing — Future।" />
          <ComingSoonCard title="Notification Configuration" body="SMTP / SMS / push providers — Future।" />
        </div>
      </div>
    </AppShell>
  )
}

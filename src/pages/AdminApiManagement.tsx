/*
 * 14_Admin_CMS.md §32 — API & Integration Management (demo-grade).
 * Internal API inventory = real routes/RPCs this demo actually has.
 * Enable/Disable toggles are PERSISTED + audit-logged and enforced on the
 * real mutating client surfaces via src/lib/api-flags.ts:
 *   Posts API -> CreatePost publish, Comments API -> CommentSection submit,
 *   Notifications API -> admin broadcast composer.
 * Everything else (read-only RPCs, keys, external providers) = Coming Soon (honest).
 * Keys operations + all external integrations = Coming Soon (honest).
 */
import { useEffect, useState } from 'react'
import {
  Activity,
  Ban,
  Cloud,
  Database,
  KeyRound,
  ListChecks,
  Plug,
  Rocket,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { logSecurityEvent } from '@/lib/demo-store'
import { ComingSoonCard, ComingSoonPill } from '@/components/ui/coming-soon'


const TOGGLES_KEY = 'btl.api-toggles'

const INTERNAL_APIS: Array<{ name: string; route: string; version: string }> = [
  { name: 'Authentication API', route: '/login · /register · /application-status', version: 'demo' },
  { name: 'Users API', route: '/admin/users · /members · publicMembers()', version: 'demo' },
  { name: 'Posts API', route: '/feed · postStore · addPost()', version: 'demo' },
  { name: 'Comments API', route: 'CommentSection · commentStore · addComment()', version: 'demo' },
  { name: 'Likes API', route: 'ReactionControl · setReaction()', version: 'demo' },
  { name: 'Notifications API', route: '/admin/notifications · notificationStore · broadcast', version: 'demo' },
  { name: 'Search API', route: 'search_* RPCs (unapplied) · client demo filter', version: 'v0 (demo)' },
  { name: 'Analytics API', route: '/admin/analytics · aggregate-only local compute', version: 'demo' },
  { name: 'Settings API', route: 'btl.settings · getPlatformSettings()', version: 'demo' },
]

/** Toggles with real runtime enforcement in this demo. */
const ENFORCED_APIS = new Set(['Posts API', 'Comments API', 'Notifications API'])

const EXTERNAL: Array<{ name: string; category: string }> = [
  { name: 'Google OAuth', category: 'Identity' },
  { name: 'GitHub OAuth', category: 'Identity' },
  { name: 'Facebook Login', category: 'Identity' },
  { name: 'Stripe', category: 'Payments' },
  { name: 'SSLCommerz', category: 'Payments' },
  { name: 'PayPal', category: 'Payments' },
  { name: 'Email Provider (SMTP)', category: 'Messaging' },
  { name: 'SMS Gateway', category: 'Messaging' },
  { name: 'Cloud Storage (S3/Wasabi)', category: 'Storage' },
  { name: 'AI Services (OpenAI/Gemini)', category: 'AI' },
]

const SECURITY_NOTES = [
  ['Authentication Required', 'সব admin routes RequireAuth + adminOnly-এ।'],
  ['Authorization Required', 'Role guards (adminOnly, owner-only registration gate)।'],
  ['Rate Limiting', 'Demo login/compose-এর জন্য client-side rate-limit (src/lib/rate-limit.ts); search_global server-side 60/min/user (v1.1)।'],
  ['API Versioning', 'Demo: unversioned. v1.1-এ /v1 prefix।'],
  ['Secure Headers / HTTPS Only', 'Static SPA Host-dependent; demo-তে নেই (deployment v1.1)।'],
  ['Audit Logging', 'প্রতিটি admin API mutation audit-logged (btl.security-events)।'],
]

function readToggles(): Record<string, boolean> {
  try {
    return JSON.parse(window.localStorage.getItem(TOGGLES_KEY) ?? '{}') as Record<string, boolean>
  } catch {
    return {}
  }
}

export default function AdminApiManagementPage() {
  const { user } = useAuth()
  const [toggles, setToggles] = useState<Record<string, boolean>>(() => readToggles())
  const [flash, setFlash] = useState<string | null>(null)

  useEffect(() => {
    if (!flash) return
    const timer = window.setTimeout(() => setFlash(null), 2600)
    return () => window.clearTimeout(timer)
  }, [flash])

  const toggleApi = (name: string, value: boolean) => {
    setToggles((current) => {
      const next = { ...current, [name]: value }
      try {
        window.localStorage.setItem(TOGGLES_KEY, JSON.stringify(next))
      } catch {
        /* quota */
      }
      return next
    })
    logSecurityEvent({
      action: value ? 'api_enabled' : 'api_disabled',
      detail: `${name} ${value ? 'enabled' : 'disabled'} ${ENFORCED_APIS.has(name) ? '(enforced on mutating client surface)' : '(inventory hint)'}`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: value ? 'success' : 'warning',
    })
    setFlash(`${name} ${value ? 'ON' : 'OFF'} (audit-logged; ${ENFORCED_APIS.has(name) ? 'enforced on mutating client surface' : 'inventory hint'})`)
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
            <Plug className="size-5 text-[#8ab4f8]" aria-hidden="true" />
            API &amp; Integrations
          </h1>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-subtle">
            Internal API inventory + integration surface। Toggle-এ রাখা state persist + audit হয়;
            runtime enforcement ও external providers v1.1/Future-এ।
          </p>
        </div>

        {flash ? (
          <div
            role="status"
            className="animate-fade-in rounded-control border border-success/40 bg-success-soft px-4 py-2.5 text-sm text-[#7ee2a0]"
          >
            {flash}
          </div>
        ) : null}

        {/* Internal APIs — §32 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <ListChecks className="size-4 text-[#8ab4f8]" aria-hidden="true" />
              Internal APIs
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-line/60 pt-3">
            {INTERNAL_APIS.map((api) => (
              <div key={api.name} className="flex flex-wrap items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-ink">{api.name}</p>
                  <p className="mt-0.5 truncate text-[10px] text-ink-subtle" title={api.route}>
                    {api.route}
                  </p>
                </div>
                <Badge tone="outline" className="shrink-0">{api.version}</Badge>
                <Switch
                  checked={toggles[api.name] ?? true}
                  onCheckedChange={(value) => toggleApi(api.name, value)}
                  label={api.name}
                />
              </div>
            ))}
            <p className="pt-2 text-[10px] leading-relaxed text-ink-subtle">
              Toggle = persisted intent + audit entry; enforcement (deny at API boundary) v1.1।
            </p>
          </CardContent>
        </Card>

        {/* API Security — §32 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <ShieldCheck className="size-4 text-success" aria-hidden="true" />
              API Security
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 pt-3 sm:grid-cols-2">
            {SECURITY_NOTES.map(([title, note]) => (
              <div key={title} className="rounded-control border border-line/60 bg-surface-raised px-3 py-2">
                <p className="text-[11px] font-semibold text-ink">{title}</p>
                <p className="mt-0.5 text-[10px] leading-snug text-ink-subtle">{note}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* API Operations — §32 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Activity className="size-4 text-[#ffd166]" aria-hidden="true" />
              API Operations
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 pt-3 sm:grid-cols-3">
            <ComingSoonCard title="Generate / Rotate API Keys" body="এই demo-তে server-side API key নেই — Supabase service_role env-এ থাকবে (v1.1)।" />
            <ComingSoonCard title="Revoke API Keys" body="v1.1 — key lifecycle management।" />
            <ComingSoonCard title="Monitor API Usage" body="Per-endpoint latency/error counters — server telemetry v1.1।" />
            <div className="rounded-card border border-success/30 bg-success-soft/30 p-3 text-[11px] leading-relaxed text-ink-muted">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#7ee2a0]">কাজ করে</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                <li>Enable/Disable toggle (persist + audit)</li>
                <li>Export API Logs → Activity Log → Export CSV</li>
                <li>Inventory of real routes/RPCs</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* External integrations — all Future */}
        <div>
          <p className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
            <ComingSoonPill /> External Integrations (spec-Future) — v1.1+
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {EXTERNAL.map((integration) => (
              <div
                key={integration.name}
                className="flex flex-col items-center gap-1 rounded-card border border-dashed border-warning/30 bg-surface p-3 text-center"
              >
                <Cloud className="size-5 text-ink-subtle" aria-hidden="true" />
                <p className="text-[11px] font-semibold text-ink">{integration.name}</p>
                <p className="text-[9px] text-ink-subtle">{integration.category}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Integration principles — §32 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <KeyRound className="size-4 text-[#5eead4]" aria-hidden="true" />
              Integration Principles (§32)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3 text-[11px] leading-relaxed text-ink-muted">
            <p>
              Loose coupling · Modular design · Scalable architecture · Secure communication ·
              Future expandable — প্রতিটি internal API switch-on/off করা যায়, কোনো API-এর উপর
              hard dependency নেই (desktop login + feed independently কাজ করে)।
            </p>
            <p className="mt-2 flex items-center gap-2 text-[10px] text-ink-subtle">
              <Database className="size-3.5" aria-hidden="true" />
              Integration boundaries: client stores (demo) → RPC layer (v1.1) → external providers (Future)।
            </p>
            <p className="mt-2 flex items-center gap-2 text-[10px] text-ink-subtle">
              <Rocket className="size-3.5" aria-hidden="true" />
              API rollout order: Authentication → Users → Posts → Comments → Reactions → Notifications → Search → Analytics → Settings
            </p>
            <p className="mt-2 flex items-center gap-2 text-[10px] text-ink-subtle">
              <Ban className="size-3.5" aria-hidden="true" />
              No API key is stored client-side — ever।
            </p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}

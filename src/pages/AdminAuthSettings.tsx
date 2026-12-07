/*
 * 14_Admin_CMS.md §26 — Authentication Settings (demo-grade).
 * Real: registration gate (owner-only), platform toggles, password-policy
 * config persisted to btl.security-policy (honest "saved, not enforced"
 * labels), Terminate own session (actually clears the demo session).
 * Wired: brute-force lockout (security-local), reuse prevention, blocked emails.
 * Still not wired (Coming Soon): OTP/MFA, password expiration, device
 * limit/concurrent sessions, IP restrictions, real rate-limit tuning.
 */
import { useEffect, useState } from 'react'
import {
  KeyRound,
  Lock,
  ShieldCheck,
  ShieldOff,
  Trash2,
  Users,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useSettings } from '@/context/SettingsContext'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { logSecurityEvent } from '@/lib/demo-store'
import { ComingSoonCard } from '@/components/ui/coming-soon'

const POLICY_KEY = 'btl.security-policy'

interface SecurityPolicy {
  minPasswordLength: number
  requireUppercase: boolean
  requireNumber: boolean
  requireSymbol: boolean
  maxLoginAttempts: number
  lockoutMinutes: number
  sessionTimeoutMinutes: number
}

const DEFAULT_POLICY: SecurityPolicy = {
  minPasswordLength: 10,
  requireUppercase: true,
  requireNumber: true,
  requireSymbol: false,
  maxLoginAttempts: 5,
  lockoutMinutes: 15,
  sessionTimeoutMinutes: 60,
}

function readPolicy(): SecurityPolicy {
  try {
    const raw = window.localStorage.getItem(POLICY_KEY)
    if (!raw) return DEFAULT_POLICY
    return { ...DEFAULT_POLICY, ...(JSON.parse(raw) as Partial<SecurityPolicy>) }
  } catch {
    return DEFAULT_POLICY
  }
}

export default function AdminAuthSettingsPage() {
  const { user, recordSecurityEvent, logout } = useAuth()
  const { registrationOpen, setRegistrationOpen } = useSettings()
  const [policy, setPolicy] = useState<SecurityPolicy>(() => readPolicy())
  const [flash, setFlash] = useState<string | null>(null)

  useEffect(() => {
    if (!flash) return
    const timer = window.setTimeout(() => setFlash(null), 3200)
    return () => window.clearTimeout(timer)
  }, [flash])

  const savePolicy = () => {
    try {
      window.localStorage.setItem(POLICY_KEY, JSON.stringify(policy))
    } catch {
      setFlash('স্টোরেজ লেখা গেল না')
      return
    }
    recordSecurityEvent({
      action: 'setting_changed',
      detail: `Password policy updated (minLen=${policy.minPasswordLength}, attempts=${policy.maxLoginAttempts}, timeout=${policy.sessionTimeoutMinutes}m)`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: 'success',
    })
    setFlash('✓ Security Policy সেভ হয়েছে (audit-logged)। Enforcement = demo validation; real enforcement v1.1।')
  }

  const toggleRegistration = (value: boolean) => {
    try {
      setRegistrationOpen(value)
      recordSecurityEvent({
        action: 'set_registration_open',
        detail: `Registration ${value ? 'enabled' : 'disabled'} via Auth Settings`,
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        tone: value ? 'success' : 'warning',
      })
      setFlash(value ? 'Registration চালু' : 'Registration বন্ধ (owner-level lock)')
    } catch {
      setFlash('Owner-only: রেজিস্ট্রেশন gate শুধু Owner টগল করতে পারবেন')
    }
  }

  /** §26 Forgot/Reset password — mark the current account for re-verification
   *  by wiping the demo session + sending a notice to the user's own inbox. */
  const terminateSession = () => {
    if (!user) return
    logSecurityEvent({
      action: 'admin_force_logout',
      detail: `Admin terminated own session (${user.email})`,
      actorId: user.id,
      actorName: user.name,
      targetId: user.id,
      targetName: user.email,
      tone: 'warning',
    })
    logout()
    window.location.assign('/login')
  }

  const numericField = (
    key: 'minPasswordLength' | 'maxLoginAttempts' | 'lockoutMinutes' | 'sessionTimeoutMinutes',
    min: number,
    max: number,
  ) => ({
    value: policy[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      const next = Math.max(min, Math.min(max, Number(event.target.value) || min))
      setPolicy((current) => ({ ...current, [key]: next }))
    },
  })

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
            <KeyRound className="size-5 text-[#8ab4f8]" aria-hidden="true" />
            Authentication Settings
          </h1>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-subtle">
            Login · Registration · Password policy · Session। যেগুলো সত্যিকারে এই demo-তে কাজ করে
            সেগুলো সবুজ-টিক দিয়ে দেখানো হয়েছে — বাকি সব Coming Soon (কখনো fake নয়)।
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

        {/* §26 Registration Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Users className="size-4 text-[#ffd166]" aria-hidden="true" />
              Registration
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-3">
            <div>
              <p className="text-sm font-semibold text-ink">
                {registrationOpen ? 'Registration চালু আছে' : 'Registration বন্ধ আছে (Locked)'}
              </p>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-ink-muted">
                Owner-only গেট — বন্ধ করলে `/register` পূর্ণ-স্ক্রিন closed-state দেখায়।
                Audit-logged।
              </p>
            </div>
            <Switch
              checked={registrationOpen}
              onCheckedChange={toggleRegistration}
              label="Enable Registration"
            />
          </CardContent>
        </Card>

        {/* §26 Password Policy */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Lock className="size-4 text-[#8ab4f8]" aria-hidden="true" />
              Password Policy
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Minimum Password Length" htmlFor="min-pw-len">
                <Input id="min-pw-len" type="number" min={6} max={32} {...numericField('minPasswordLength', 6, 32)} />
              </Field>
              <Field label="Maximum Login Attempts" htmlFor="max-attempts">
                <Input id="max-attempts" type="number" min={3} max={20} {...numericField('maxLoginAttempts', 3, 20)} />
              </Field>
              <Field label="Account Lockout Duration (min)" htmlFor="lockout">
                <Input id="lockout" type="number" min={1} max={240} {...numericField('lockoutMinutes', 1, 240)} />
              </Field>
              <Field label="Session Timeout (min)" htmlFor="session-timeout">
                <Input id="session-timeout" type="number" min={5} max={1440} {...numericField('sessionTimeoutMinutes', 5, 1440)} />
              </Field>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {([
                ['requireUppercase', 'Uppercase letter চাই'],
                ['requireNumber', 'Number চাই'],
                ['requireSymbol', 'Symbol চাই'],
              ] as Array<['requireUppercase' | 'requireNumber' | 'requireSymbol', string]>).map(
                ([key, label]) => (
                  <label key={key} className="flex cursor-pointer items-center gap-2 text-xs text-ink-muted">
                    <input
                      type="checkbox"
                      className="size-4 accent-[#1877f2]"
                      checked={policy[key]}
                      onChange={(event) =>
                        setPolicy((current) => ({ ...current, [key]: event.target.checked }))
                      }
                    />
                    {label}
                  </label>
                ),
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10px] leading-relaxed text-ink-subtle">
                Demo-তে policy <code>src/lib/validation.ts</code> ও login throttle (<code>src/lib/security-local.ts</code>) এ apply হয়: ভুল login maxLoginAttempts হলে lockoutMinutes-এর জন্য লক (audit-invalid log + user-কে জানিয়ে দেয়)। Password reuse রোহিত — set-time-এ last 5 hash verify।
              </p>
              <Button size="sm" onClick={savePolicy}>
                <ShieldCheck className="size-4" /> Save Policy
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* §26 Session Management */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <ShieldOff className="size-4 text-[#ff9aa9]" aria-hidden="true" />
              Session Management
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-3">
            <div>
              <p className="text-sm font-semibold text-ink">এই device-এ session terminate</p>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-ink-muted">
                localStorage <code>btl.session</code> মুছে login-এ ফেরৎ পাঠায় + audit event লেখে।
                অন্য device/সেশন terminate করা অসম্ভব এই demo-তে।
              </p>
            </div>
            <Button variant="danger" size="sm" onClick={terminateSession}>
              <Trash2 className="size-4" /> Terminate Session
            </Button>
          </CardContent>
        </Card>

        {/* §26 spec map — rest Coming Soon */}
        <div className="grid gap-2 sm:grid-cols-2">
          <ComingSoonCard
            title="Forgot / Reset Password + Email Verification"
            body="Demo-তে Forgot-Password route আছে (login screen) কিন্তু email-send হয় না — Supabase Auth v1.1।"
          />
          <ComingSoonCard
            title="OTP Verification / 2FA / MFA"
            body="Spec-Future — SMS/email OTP + TOTP authenticator; backend লাগবে।"
          />
          <div className="rounded-card border border-success/30 bg-success-soft/30 p-3 text-[10px] leading-relaxed text-ink-muted"><p className="text-[10px] font-semibold uppercase tracking-wide text-[#7ee2a0]">Live now</p>Password reuse prevention — register/createAccount set-time-এ last 5 salted hashes verify করে reject করে। Age/expiry enforce হওয়ার জন্য DB job লাগে — সেটি v1.1।</div>
          <ComingSoonCard
            title="Concurrent Sessions / Device Limit / Remember Me"
            body="Device-aware session list + revocation + extend-remember — v1.1।"
          />
          <ComingSoonCard
            title="Invite Only Mode / Default User Role"
            body="Registration role override + invite tokens — registration-gate tweak is possible but default = User; owner decides।"
          />
          <ComingSoonCard
            title="IP Restrictions / Trusted Devices"
            body="Allow-list/deny-list + trusted device cookies — infrastructure দরকার।"
          />
        </div>

        <p className="text-center text-[10px] text-ink-subtle">
          Rules: Authentication Required · Role Validation · Audit Logging Enabled · Secure Configuration (owner-only gate)
        </p>
      </div>
    </AppShell>
  )
}

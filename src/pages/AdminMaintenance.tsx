/*
 * 14_Admin_CMS.md §31 — Maintenance Mode (demo-grade).
 * REAL toggle: when enabled, every non-admin route in RequireAuth renders
 * the MaintenancePage (message + ETA + support). Admins always keep access.
 * Every toggle + message change writes an audit event.
 * Scheduled-maintenance (cron window) is spec'd but not built — Coming Soon.
 */
import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  Mail,
  RefreshCw,
  TriangleAlert,
  Wrench,
  CalendarClock,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useSettings } from '@/context/SettingsContext'
import { AppShell } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, Input, Textarea } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { Switch } from '@/components/ui/switch'
import { logSecurityEvent } from '@/lib/demo-store'
import { readWindow, saveWindow, clearWindow, auditWindow } from '@/lib/scheduled-maintenance'
import { cn } from '@/lib/utils'
import { ComingSoonCard, ComingSoonPill } from '@/components/ui/coming-soon'

export default function AdminMaintenancePage() {
  const { user } = useAuth()
  const { setFields, maintenanceEnabled, maintenanceMessage, maintenanceEta, maintenanceEnabledAt, platformName, contactEmail, supportUrl } = useSettings()
  const [message, setMessage] = useState(maintenanceMessage)
  const [eta, setEta] = useState(maintenanceEta)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [flash, setFlash] = useState<string | null>(null)
  const [winStart, setWinStart] = useState('')
  const [winEnd, setWinEnd] = useState('')
  const [activeWindow, setActiveWindow] = useState(() => readWindow())

  const saveScript = () => {
    if (!winStart) {
      setFlash('শুরুর সময় বেছে নিন')
      return
    }
    const start = new Date(winStart)
    if (!Number.isFinite(start.getTime()) || start.getTime() <= Date.now()) {
      setFlash('ভবিষ্যতের সময় বেছে নিন')
      return
    }
    if (winEnd) {
      const end = new Date(winEnd)
      if (end.getTime() <= start.getTime()) {
        setFlash('শেষ সময় শুরুর পর হতে হবে')
        return
      }
    }
    saveWindow({
      start: start.toISOString(),
      end: winEnd ? new Date(winEnd).toISOString() : undefined,
      createdBy: user?.id ?? 'admin',
      createdAt: new Date().toISOString(),
    })
    setActiveWindow(readWindow())
    auditWindow('maintenance_window_set', user?.id, user?.name)
    setFlash('Scheduled window সেভ হয়েছে — নির্ধারিত সময়ে নিজে থেকেই on/off হবে')
  }

  const removeWindow = () => {
    clearWindow()
    setActiveWindow(null)
    setWinStart('')
    setWinEnd('')
    auditWindow('maintenance_window_cleared', user?.id, user?.name)
    setFlash('Scheduled window বাতিল হয়েছে')
  }

  useEffect(() => {
    if (!flash) return
    const timer = window.setTimeout(() => setFlash(null), 3200)
    return () => window.clearTimeout(timer)
  }, [flash])

  const saveMessage = () => {
    setFields({ maintenanceMessage: message.trim() || 'শীঘ্রই ফিরে আসছি।', maintenanceEta: eta.trim() || 'শীঘ্রই' })
    logSecurityEvent({
      action: 'setting_changed',
      detail: 'Maintenance message/ETA updated',
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: 'info',
    })
    setFlash('মেসেজ সেভ হয়েছে।')
  }

  const toggleMaintenance = (value: boolean) => {
    setFields({
      maintenanceEnabled: value,
      maintenanceEnabledAt: value ? new Date().toISOString() : null,
    })
    logSecurityEvent({
      action: value ? 'maintenance_enabled' : 'maintenance_disabled',
      detail: value
        ? `Maintenance ON (eta=${maintenanceEta})`
        : 'Maintenance OFF',
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: value ? 'warning' : 'success',
    })
    setConfirmOpen(false)
    setFlash(
      value
        ? 'Maintenance ON — non-admin users এখন maintenance page দেখবে'
        : 'Maintenance OFF — platform সবাই open',
    )
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
            <Wrench className="size-5 text-[#ffd166]" aria-hidden="true" />
            Maintenance Mode
          </h1>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-subtle">
            ON করলে Admin ছাড়া সবার route-এ maintenance page render হয় (real, localStorage-based
            gate)। Admin access সবসময় থাকে।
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

        {/* Status card */}
        <Card className={cn(maintenanceEnabled && 'border-warning/40')}>
          <CardHeader>
            <CardTitle className="flex items-center justify-between gap-2 text-sm">
              <span className="flex items-center gap-2">
                <Wrench className="size-4 text-[#ffd166]" aria-hidden="true" />
                Maintenance Status
              </span>
              <Badge tone={maintenanceEnabled ? 'warning' : 'success'}>
                {maintenanceEnabled ? 'ON' : 'OFF'}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">
                {maintenanceEnabled
                  ? `চালু আছে${maintenanceEnabledAt ? ` — ${new Date(maintenanceEnabledAt).toLocaleString('bn-BD')} থেকে` : ''}`
                  : 'প্ল্যাটফর্ম বর্তমানে সবাই open'}
              </p>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-ink-muted">
                {maintenanceEnabled
                  ? 'Members maintenance page দেখছে। Admin ছাড়া কোনো route খোলা নেই (client gate)।'
                  : 'Toggle ON করতে confirm লাগবে; admin routes unaffected।'}
              </p>
            </div>
            <Switch
              checked={maintenanceEnabled}
              onCheckedChange={(value) =>
                value ? setConfirmOpen(true) : toggleMaintenance(false)
              }
              label="Enable Maintenance Mode"
            />
          </CardContent>
        </Card>

        {/* Message + ETA editing */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Mail className="size-4 text-[#8ab4f8]" aria-hidden="true" />
              Message &amp; ETA
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-3">
            <Field label="Visitor Message" htmlFor="maintenance-message">
              <Textarea
                id="maintenance-message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                maxLength={200}
                className="min-h-20"
              />
            </Field>
            <Field label="Estimated Completion Time" htmlFor="maintenance-eta">
              <Input
                id="maintenance-eta"
                value={eta}
                onChange={(event) => setEta(event.target.value)}
                maxLength={60}
                placeholder="~30 মিনিট"
              />
            </Field>
            <div className="flex justify-end">
              <Button variant="outline" size="sm" onClick={saveMessage}>
                Save Message
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* §31 Scheduled window — auto on/off */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between gap-2 text-sm">
              <span className="flex items-center gap-2">
                <CalendarClock className="size-4 text-[#8ab4f8]" aria-hidden="true" />
                Scheduled Maintenance Window
              </span>
              <Badge tone={activeWindow ? 'warning' : 'neutral'}>
                {activeWindow ? 'Scheduled' : 'Off'}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-3">
            <p className="text-[11px] leading-relaxed text-ink-muted">
              নির্দিষ্ট সময়ে maintenance নিজে থেকেই on/off হবে। সব কিছু window start হওয়ার সাথে সাথে snapshot নেয়া যায় (Backup পেজে pre-deploy snapshot)।
            </p>
            {activeWindow ? (
              <div className="rounded-control border border-warning/30 bg-warning-soft/20 px-3 py-2 text-[11px] text-[#ffd166]">
                <p className="font-semibold">Window set:</p>
                <p className="mt-0.5">শুরুর সময়: {new Date(activeWindow.start).toLocaleString('bn-BD')}</p>
                {activeWindow.end ? (
                  <p>শেষ সময়: {new Date(activeWindow.end).toLocaleString('bn-BD')}</p>
                ) : (
                  <p>শেষ সময়: স্থায়ী until manually off করা হয়</p>
                )}
                <Button variant="outline" size="sm" onClick={removeWindow} className="mt-2">
                  <Wrench className="size-4" /> Cancel window
                </Button>
              </div>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Start (date + time)" htmlFor="win-start">
                    <Input
                      id="win-start"
                      type="datetime-local"
                      value={winStart}
                      onChange={(event) => setWinStart(event.target.value)}
                      className="h-10 text-xs"
                    />
                  </Field>
                  <Field label="End (optional)" htmlFor="win-end">
                    <Input
                      id="win-end"
                      type="datetime-local"
                      value={winEnd}
                      onChange={(event) => setWinEnd(event.target.value)}
                      className="h-10 text-xs"
                    />
                  </Field>
                </div>
                <Button size="sm" onClick={saveScript}>
                  <CalendarClock className="size-4" /> Schedule Window
                </Button>
              </>
            )}
          </CardContent>
        </Card>

        {/* Live preview of what visitors see */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <TriangleAlert className="size-4 text-[#5eead4]" aria-hidden="true" />
              Visitor Preview
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3">
            <div className="overflow-hidden rounded-xl border border-line bg-canvas p-6 text-center">
              <span className="mx-auto grid size-10 place-items-center rounded-xl bg-warning-soft text-[#ffd166]">
                <Wrench className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-bold text-ink">{platformName} maintenance চলছে</p>
              <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-ink-muted">
                {message}
              </p>
              <p className="mt-2 text-[10px] text-ink-subtle">আনুমানিক সময়: {eta}</p>
              <div className="mt-3 flex items-center justify-center gap-2">
                <span className="inline-flex h-8 items-center gap-1.5 rounded-control border border-line bg-surface-raised px-3 text-[10px] font-semibold text-ink-muted">
                  <RefreshCw className="size-3.5" aria-hidden="true" /> Refresh
                </span>
                {contactEmail ? (
                  <span className="inline-flex h-8 items-center gap-1.5 rounded-control border border-line px-3 text-[10px] font-semibold text-ink-subtle">
                    {contactEmail}
                  </span>
                ) : null}
              </div>
              {supportUrl ? (
                <p className="mt-2 text-[9px] text-ink-subtle">{supportUrl}</p>
              ) : null}
            </div>
            <p className="mt-2 text-[10px] text-ink-subtle">
              Admin এখনো সব routes দেখবেন (bypass role check)। এই gate শুধু demo client — server-side enforcement v1.1।
            </p>
          </CardContent>
        </Card>

        {/* Not built */}
        <div className="grid gap-2 sm:grid-cols-2">
          <ComingSoonCard
            title="Scheduled Maintenance (cron window)"
            body="Date + start/end + auto-enable/disable — v1.1 scheduler।"
          />
          <ComingSoonCard
            title="Emergency Maintenance (one-click kill switch)"
            body="Emergency flow একই toggle — সবসময় কাজ করে; dedicated red-button UI + pager = v1.1।"
          />
          <ComingSoonCard
            title="Maintenance Whitelist (non-admin IPs)"
            body="Admin ছাড়া trusted tester whitelist — IP layer দরকার, v1.1।"
          />
          <ComingSoonCard
            title="Live Status Page / Progress"
            body="Visitors-এর জন্য live progress bar + status.io integration — Future।"
          />
        </div>

        <p className="flex flex-wrap items-center justify-center gap-2 text-center text-[10px] text-ink-subtle">
          <ComingSoonPill /> Rules পূরণ: Admin Access Always Available ✓ Activity Logging ✓ Safe Recovery (pre-restore ছাড়াই toggle OFF restore-safe) ✓
        </p>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Maintenance ON করতে চান?"
        description="ON করার মুহূর্ত থেকে সাইট non-admin visitor/member সবার জন্য maintenance page render হবে। আপনি logout বা rotate না হওয়া পর্যন্ত সব কিছু চালু থাকবে; toggle OFF করলেই platform ফিরে আসবে। সবচেয়ে আগে message ও ETA ঠিক করে নিন।"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
              এখন নয়
            </Button>
            <Button variant="danger" onClick={() => toggleMaintenance(true)}>
              <Wrench className="size-4" /> Maintenance ON
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-2 rounded-control border border-warning/40 bg-warning-soft/30 px-3 py-2 text-xs leading-relaxed text-[#ffd166]">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Admin session চালু থাকবে — আপনি নিজে ফিরে আসতে হলে শুধু toggle OFF করুন।
        </div>
      </Modal>
    </AppShell>
  )
}

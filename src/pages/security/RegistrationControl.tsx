import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Archive,
  ArrowRight,
  CheckCircle2,
  Clock,
  History,
  LockKeyhole,
  LockOpen,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserRoundX,
  Users,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useSettings } from '@/context/SettingsContext'
import { SecurityShell } from '@/components/security/SecurityShell'
import { StatCard } from '@/components/security/StatCard'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Modal } from '@/components/ui/modal'
import { Switch } from '@/components/ui/switch'
import { formatDateTime, reviewStateOf } from '@/lib/security'
import { formatRelativeTime as relative } from '@/lib/utils'
import { identityById } from '@/lib/accounts'

export default function RegistrationControlPage() {
  const {
    user,
    isOwner,
    accounts,
    requests,
    deletionRequests,
    securityEvents,
    recordSecurityEvent,
  } = useAuth()
  const { registrationOpen, setRegistrationOpen } = useSettings()
  const [confirmOpen, setConfirmOpen] = useState(false)

  const approved = accounts.filter((item) => item.status === 'approved').length
  const pending = requests.filter(
    (item) => reviewStateOf(item) === 'pending',
  ).length
  const rejected = requests.filter(
    (item) => reviewStateOf(item) === 'rejected',
  ).length
  const suspended = accounts.filter((item) => item.status === 'suspended').length
  const pendingDeletions = deletionRequests.filter(
    (item) => item.status === 'pending',
  ).length

  const gateHistory = useMemo(
    () =>
      securityEvents
        .filter((event) => event.action === 'set_registration_open')
        .slice(0, 4),
    [securityEvents],
  )
  const lastGateChange = gateHistory[0]

  const applyGate = (open: boolean) => {
    if (!isOwner) return
    try {
      setRegistrationOpen(open)
    } catch {
      return
    }
    recordSecurityEvent({
      action: 'set_registration_open',
      detail: open
        ? 'Registration gate opened for public applications.'
        : 'Registration gate closed; existing members keep access.',
      actorId: user?.id,
      actorName: user?.name ?? 'Owner',
      tone: open ? 'success' : 'warning',
    })
    setConfirmOpen(false)
  }

  return (
    <SecurityShell
      title="Registration Control Center"
      description="মূল দরজার চাবি শুধু Owner-এর কাছে। এখান থেকে নতুন অ্যাকাউন্টের আবেদন চালু বা বন্ধ করা যায় — পুরোনো সদস্যদের লগইন অক্ষত থাকে।"
      actions={
        <Badge tone={registrationOpen ? 'success' : 'danger'}>
          {registrationOpen ? (
            <>
              <LockOpen className="size-3.5" /> OPEN
            </>
          ) : (
            <>
              <LockKeyhole className="size-3.5" /> CLOSED
            </>
          )}
        </Badge>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Approved users"
          value={approved}
          icon={UserCheck}
          tone="success"
          hint="কমিউনিটি অ্যাক্সেস আছে"
        />
        <StatCard
          label="Pending applications"
          value={pending}
          icon={Clock}
          tone="warning"
          hint="ম্যানুয়াল রিভিউয়ের অপেক্ষায়"
        />
        <StatCard
          label="Rejected applications"
          value={rejected}
          icon={UserRoundX}
          tone="danger"
          hint="কারণসহ জানানো হয়েছে"
        />
        <StatCard
          label="Suspended accounts"
          value={suspended}
          icon={ShieldAlert}
          tone="info"
          hint="কমিউনিটি অ্যাক্সেস বন্ধ"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
        <Card className="overflow-hidden">
          <div
            className={
              registrationOpen
                ? 'h-1.5 bg-gradient-to-r from-success/80 to-[#2dd4bf]'
                : 'h-1.5 bg-gradient-to-r from-danger/80 to-warning/80'
            }
          />
          <CardContent className="space-y-5 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span
                  className={
                    registrationOpen
                      ? 'grid size-12 place-items-center rounded-xl bg-success-soft text-[#7ee2a0]'
                      : 'grid size-12 place-items-center rounded-xl bg-danger-soft text-[#ff9aa9]'
                  }
                >
                  {registrationOpen ? (
                    <LockOpen className="size-5" />
                  ) : (
                    <LockKeyhole className="size-5" />
                  )}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold tracking-tight text-ink">
                      Public Registration
                    </h2>
                    <Badge tone={registrationOpen ? 'success' : 'danger'}>
                      {registrationOpen ? 'OPEN' : 'CLOSED'}
                    </Badge>
                  </div>
                  <p className="mt-1 max-w-md text-sm leading-relaxed text-ink-muted">
                    {registrationOpen
                      ? 'যে কেউ আবেদন করতে পারবে, তবে Owner/Admin ম্যানুয়ালি অনুমোদন না দিলে ফিডে ঢুকতে পারবে না।'
                      : 'নতুন আবেদন বন্ধ। পুরোনো অপেক্ষমাণ আবেদন ও অনুমোদিত সদস্যদের অ্যাক্সেস অপরিবর্তিত থাকবে।'}
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-end gap-2">
                <Switch
                  checked={registrationOpen}
                  disabled={!isOwner}
                  onCheckedChange={() => setConfirmOpen(true)}
                  label="রেজিস্ট্রেশন চালু/বন্ধ"
                />
                <span className="text-[11px] font-medium text-ink-subtle">
                  {isOwner ? 'Owner control' : 'Owner-only'}
                </span>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {[
                {
                  label: 'New applications',
                  value: registrationOpen ? 'গ্রহণ করা হচ্ছে' : 'বন্ধ আছে',
                  ok: registrationOpen,
                },
                {
                  label: 'Existing members',
                  value: 'লগইন করতে পারবে',
                  ok: true,
                },
                {
                  label: 'Pending applications',
                  value: 'হারাবে না',
                  ok: true,
                },
                {
                  label: 'Admin panel',
                  value: 'সবসময় খোলা',
                  ok: true,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 rounded-control bg-surface-raised px-3.5 py-2.5"
                >
                  <span className="text-xs text-ink-muted">{item.label}</span>
                  <span
                    className={
                      item.ok
                        ? 'flex items-center gap-1 text-xs font-semibold text-[#7ee2a0]'
                        : 'flex items-center gap-1 text-xs font-semibold text-[#ff9aa9]'
                    }
                  >
                    <CheckCircle2 className="size-3.5" />
                    {item.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="rounded-control border border-warning/25 bg-warning-soft/60 px-4 py-3 text-xs leading-relaxed text-[#ffd166]">
              <p className="flex items-start gap-2">
                <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                Owner ছাড়া অন্য কোনো Admin এই সুইচ বদলাতে পারবে না। Backend
                policy যোগ হলে এই নিয়মটি সার্ভারেও enforce হবে।
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <History className="size-4 text-[#8ab4f8]" />
                Last changed
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-2">
              {lastGateChange ? (
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-ink">
                    {lastGateChange.detail.includes('closed')
                      ? 'Gate closed'
                      : 'Gate opened'}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {(lastGateChange.actorId ? identityById(lastGateChange.actorId).name : '') || lastGateChange.actorName} ·{' '}
                    {relative(lastGateChange.createdAt)}
                  </p>
                  <p className="text-[11px] text-ink-subtle">
                    {formatDateTime(lastGateChange.createdAt)}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-ink-muted">
                  এখনো কোনো পরিবর্তন লগ হয়নি।
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <LockKeyhole className="size-4 text-[#ffd166]" />
                Closed-state message
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-2">
              <p className="rounded-control bg-canvas/60 px-3 py-3 text-xs leading-relaxed text-ink-muted">
                “নতুন অ্যাকাউন্ট তৈরি সাময়িকভাবে বন্ধ। অনুগ্রহ করে পরে আবার
                চেষ্টা করুন। অনুমোদিত সদস্যরা স্বাভাবিকভাবে লগইন করতে পারবেন।”
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <History className="size-4 text-[#8ab4f8]" />
              Registration change history
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-3">
            {gateHistory.length === 0 ? (
              <p className="rounded-control border border-dashed border-line px-4 py-6 text-center text-sm text-ink-muted">
                এখনো কোনো gate change নেই।
              </p>
            ) : (
              gateHistory.map((event) => (
                <div key={event.id} className="flex items-start gap-3">
                  <span className="mt-1 size-2 shrink-0 rounded-full bg-brand" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-ink">
                      {event.detail}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-subtle">
                      {(event.actorId ? identityById(event.actorId).name : '') || event.actorName} · {formatDateTime(event.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <ShieldCheck className="size-4 text-[#7ee2a0]" />
              Verification queue
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 pt-3 sm:grid-cols-2">
            {[
              {
                to: '/admin/security/verification',
                label: 'Pending applications',
                value: pending,
                icon: Clock,
                tone: 'text-[#ffd166]',
              },
              {
                to: '/admin/security/verification?filter=approved',
                label: 'Approved users',
                value: approved,
                icon: Users,
                tone: 'text-[#7ee2a0]',
              },
              {
                to: '/admin/security/trust-vault',
                label: 'Deletion requests',
                value: pendingDeletions,
                icon: Archive,
                tone: 'text-[#5eead4]',
              },
              {
                to: '/admin/security/audit',
                label: 'Audit events',
                value: securityEvents.length,
                icon: History,
                tone: 'text-[#8ab4f8]',
              },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="group flex items-center justify-between gap-3 rounded-control border border-line/60 bg-surface-raised px-3.5 py-3 transition-colors hover:border-brand/40 hover:bg-surface-hover"
              >
                <span className="flex items-center gap-2.5 text-xs font-medium text-ink">
                  <item.icon className={`size-4 ${item.tone}`} />
                  {item.label}
                </span>
                <span className="flex items-center gap-1.5 text-sm font-bold text-ink">
                  {item.value}
                  <ArrowRight className="size-3.5 text-ink-subtle transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={
          registrationOpen
            ? 'রেজিস্ট্রেশন বন্ধ করবে?'
            : 'রেজিস্ট্রেশন আবার চালু করবে?'
        }
        description={
          registrationOpen
            ? 'নতুন কোনো Public User আর আবেদন করতে পারবে না। পুরোনো সদস্য ও অপেক্ষমাণ আবেদন অক্ষত থাকবে।'
            : 'নতুন Public User আবার আবেদন করতে পারবে। তবে অনুমোদন ছাড়া কেউ ফিডে ঢুকতে পারবে না।'
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
              ফিরে যাও
            </Button>
            <Button
              variant={registrationOpen ? 'danger' : 'success'}
              onClick={() => applyGate(!registrationOpen)}
            >
              {registrationOpen ? (
                <>
                  <LockKeyhole className="size-4" /> তালা লাগাও
                </>
              ) : (
                <>
                  <LockOpen className="size-4" /> চালু করো
                </>
              )}
            </Button>
          </>
        }
      >
        <div className="rounded-control border border-line/70 bg-surface-raised px-4 py-3 text-xs leading-relaxed text-ink-muted">
          এই পরিবর্তন Owner হিসেবে{' '}
          <span className="font-semibold text-ink">{user?.name}</span>-এর নামে
          Security Audit Log-এ রেকর্ড হবে।
        </div>
      </Modal>
    </SecurityShell>
  )
}

/*
 * 14_Admin_CMS.md §15 — Notification Management (demo-grade).
 * Admin broadcasts (announcement/system), targeted single-user fan-out,
 * grouped broadcast history with resend/delete, own inbox peek.
 *
 * Privacy honesty: user-targeted private notifications are never listed
 * here — the history shows only the system/announcement broadcasts this
 * build fans out, deduplicated per campaign.
 */
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bell,
  Clock,
  CheckCheck,
  Info,
  Megaphone,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/state'
import { Modal } from '@/components/ui/modal'
import { Select } from '@/components/ui/select'
import { Input, Textarea } from '@/components/ui/input'
import {
  notificationStore,
  logSecurityEvent,
  markAllNotificationsRead,
  unreadNotificationCountFor,
} from '@/lib/demo-store'
import { enqueueScheduled, listScheduled, removeScheduled } from '@/lib/scheduled-notifications'
import { apiEnabled } from '@/lib/api-flags'
import { cn, formatRelativeTime } from '@/lib/utils'
import {
  NOTIFICATION_PRIORITY_LABEL,
  NOTIFICATION_KIND_LABEL,
  type Notification,
  type NotificationKind,
  type NotificationPriority,
} from '@/types'

interface BroadcastGroup {
  id: string
  kind: NotificationKind
  title: string
  body: string
  priority: NotificationPriority
  count: number
  createdAt: string
  ids: string[]
}

const GROUP_KEY = (item: Notification) =>
  `${item.type}::${item.priority ?? 'normal'}::${item.title}::${item.body}`

export default function AdminNotificationsPage() {
  const { user, accounts } = useAuth()
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [kind, setKind] = useState<'announcement' | 'system'>('announcement')
  const [priority, setPriority] = useState<NotificationPriority>('normal')
  const [target, setTarget] = useState<string>('all')
  const [flash, setFlash] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<BroadcastGroup | null>(null)
  const [tick, setTick] = useState(0)
  const [deliverAt, setDeliverAt] = useState('')

  const scheduled = useMemo(() => {
    void tick
    return listScheduled()
  }, [tick])

  const approved = useMemo(
    () => accounts.filter((account) => account.status === 'approved'),
    [accounts],
  )
  const unreadAdmin = useMemo(
    () => (user ? unreadNotificationCountFor(user.id) : 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user?.id, tick],
  )

  // Group per-recipient rows of the same campaign into one entry.
  const broadcasts = useMemo(() => {
    void tick
    const buckets = new Map<string, BroadcastGroup>()
    for (const item of notificationStore.list()) {
      if (item.type !== 'announcement' && item.type !== 'system') continue
      const key = GROUP_KEY(item)
      const existing = buckets.get(key)
      if (existing) {
        existing.ids.push(item.id)
        existing.count += 1
      } else {
        buckets.set(key, {
          id: item.id,
          kind: item.type,
          title: item.title,
          body: item.body,
          priority: item.priority ?? 'normal',
          count: 1,
          createdAt: item.createdAt,
          ids: [item.id],
        })
      }
    }
    return [...buckets.values()].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick])

  const ownInbox = useMemo(() => {
    void tick
    return notificationStore
      .list()
      .filter(
        (item) =>
          !item.deletedAt &&
          (!item.userId || item.userId === user?.id || item.userId === 'all'),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, user?.id])

  const notify = (message: string) => {
    setFlash(message)
    window.setTimeout(() => setFlash(null), 3200)
  }

  const sendBroadcast = () => {
    if (!apiEnabled('Notifications API')) {
      notify('Admin Notifications API is disabled — broadcast cannot be sent.')
      return
    }
    const trimmedTitle = title.trim()
    const trimmedBody = body.trim()
    if (trimmedTitle.length < 3 || trimmedBody.length < 3) {
      notify('শিরোনাম ও বার্তা অন্তত ৩ অক্ষর লিখুন।')
      return
    }
    if (deliverAt) {
      const when = new Date(deliverAt)
      if (!Number.isFinite(when.getTime()) || when.getTime() <= Date.now()) {
        notify('ভবিষ্যতে সময় বেছে নিন')
        return
      }
      enqueueScheduled({
        id: `sch-${crypto.randomUUID()}`,
        title: trimmedTitle,
        body: trimmedBody,
        kind,
        priority,
        target,
        deliverAt: when.toISOString(),
        createdAt: new Date().toISOString(),
        createdBy: user?.id ?? 'admin',
        actorName: user?.name ?? 'Admin',
      })
      logSecurityEvent({
        action: 'notification_scheduled',
        detail: `Scheduled ${kind} for ${when.toLocaleString('bn-BD')}`,
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        tone: 'info',
      })
      setTitle('')
      setBody('')
      setDeliverAt('')
      setTick((value) => value + 1)
      notify(`Scheduled for ${when.toLocaleString('bn-BD')}`)
      return
    }
    const targets = target === 'all' ? approved : approved.filter((a) => a.id === target)
    if (targets.length === 0) {
      notify('কোনো approved সদস্য পাওয়া যায়নি।')
      return
    }
    const now = new Date().toISOString()
    const fresh = targets.map((account) => ({
      id: `ntf-${crypto.randomUUID()}`,
      userId: account.id,
      title: trimmedTitle,
      body: trimmedBody,
      type: kind,
      priority,
      tone: 'info' as const,
      createdAt: now,
      read: false,
    }))
    notificationStore.save([...fresh, ...notificationStore.list()])
    logSecurityEvent({
      action: 'broadcast_sent',
      detail: `${kind} · ${priority} · ${fresh.length} টি প্রাপক · “${trimmedTitle}”`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      targetId: fresh[0]?.id,
      tone: 'info',
    })
    setTitle('')
    setBody('')
    setTick((value) => value + 1)
    notify(`${fresh.length} জনকে “${trimmedTitle}” পাঠানো হলো।`)
  }

  const resend = (group: BroadcastGroup) => {
    const now = new Date().toISOString()
    const fresh = approved.map((account) => ({
      id: `ntf-${crypto.randomUUID()}`,
      userId: account.id,
      title: group.title,
      body: group.body,
      type: group.kind,
      priority: group.priority,
      tone: 'info' as const,
      createdAt: now,
      read: false,
    }))
    notificationStore.save([...fresh, ...notificationStore.list()])
    logSecurityEvent({
      action: 'broadcast_resent',
      detail: `পুনরায় পাঠানো · ${group.count}→${fresh.length} · “${group.title}”`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      targetId: fresh[0]?.id,
      tone: 'info',
    })
    setTick((value) => value + 1)
    notify(`“${group.title}” আবার ${fresh.length} জনকে পাঠানো হলো।`)
  }

  const confirmDelete = () => {
    if (!deleteTarget) return
    const drop = new Set(deleteTarget.ids)
    notificationStore.save(notificationStore.list().filter((item) => !drop.has(item.id)))
    logSecurityEvent({
      action: 'broadcast_deleted',
      detail: `ব্রডকাস্ট মুছে ফেলা · ${deleteTarget.ids.length} টি কপি · “${deleteTarget.title}”`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      targetId: deleteTarget.id,
      tone: 'warning',
    })
    setTick((value) => value + 1)
    setDeleteTarget(null)
    notify('ব্রডকাস্ট সব কপি থেকে মুছে ফেলা হলো।')
  }

  const markAllRead = () => {
    if (!user) return
    markAllNotificationsRead(user.id)
    setTick((value) => value + 1)
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
            <Megaphone className="size-5 text-[#8ab4f8]" aria-hidden="true" />
            নোটিফিকেশন ম্যানেজমেন্ট
          </h1>
          <p className="mt-1 text-xs text-ink-subtle">
            ব্রডকাস্ট পাঠান (সব approved সদস্য / একজন) · হিস্ট্রি দেখুন · পুনরায় পাঠান · মুছুন।
            ইউজারদের private নোটিফিকেশন এখানে দেখা যায় না — শুধু system/announcement ব্রডকাস্ট।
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

        {/* Composer */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Bell className="size-4 text-[#8ab4f8]" aria-hidden="true" /> নতুন ব্রডকাস্ট
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-2">
            <div>
              <label htmlFor="broadcast-title" className="text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">
                শিরোনাম
              </label>
              <Input
                id="broadcast-title"
                data-testid="broadcast-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="যেমন: আগামী সপ্তাহের টার্গেট"
                maxLength={120}
                className="mt-1 h-10 text-xs"
                aria-label="শিরোনাম"
              />
            </div>
            <div>
              <label htmlFor="broadcast-body" className="text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">
                বার্তা
              </label>
              <Textarea
                id="broadcast-body"
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder="সদস্যদের কাছে কী পৌঁছাবে?"
                maxLength={500}
                rows={3}
                className="mt-1"
                aria-label="বার্তা"
              />
              <p className="mt-1 text-right text-[10px] tabular-nums text-ink-subtle">
                {body.length}/500
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-4">
              <Select
                value={kind}
                onChange={(event) => setKind(event.target.value as 'announcement' | 'system')}
                aria-label="টাইপ"
                className="h-9 text-xs"
              >
                <option value="announcement">{NOTIFICATION_KIND_LABEL.announcement} (ঘোষণা)</option>
                <option value="system">{NOTIFICATION_KIND_LABEL.system} (সিস্টেম)</option>
              </Select>
              <Select
                value={priority}
                onChange={(event) => setPriority(event.target.value as NotificationPriority)}
                aria-label="প্রায়োরিটি"
                className="h-9 text-xs"
              >
                {(Object.keys(NOTIFICATION_PRIORITY_LABEL) as NotificationPriority[]).map(
                  (value) => (
                    <option key={value} value={value}>
                      {NOTIFICATION_PRIORITY_LABEL[value]}
                    </option>
                  ),
                )}
              </Select>
              <Select
                value={target}
                onChange={(event) => setTarget(event.target.value)}
                aria-label="প্রাপক"
                className="h-9 text-xs"
              >
                <option value="all">সবাই ({approved.length} জন)</option>
                {approved.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </Select>
              <label className="block">
                <span className="sr-only">Schedule for</span>
                <input
                  type="datetime-local"
                  value={deliverAt}
                  onChange={(event) => setDeliverAt(event.target.value)}
                  aria-label="Schedule for"
                  title="Schedule for (empty = send now)"
                  className="h-9 w-full rounded-control border border-line bg-surface-raised px-2 text-[11px] text-ink focus:border-brand focus:outline-none"
                />
              </label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1 text-[10px] text-ink-subtle">
                <Info className="size-3" aria-hidden="true" /> Critical/High সবার কাছে যায় — preference override;
                অন্য ক্যাটাগরির জন্য ব্যক্তিগত preference মানা হয়।
              </p>
              <Button onClick={sendBroadcast} className="min-w-28">
                <Megaphone className="size-4" />  {deliverAt ? 'Schedule' : 'Send now'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Scheduled queue */}
        {scheduled.length > 0 ? (
          <div>
            <p className="mb-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
              Scheduled notifications ({scheduled.length})
            </p>
            <ul className="space-y-2">
              {scheduled.map((item) => (
                <li key={item.id}>
                  <div className="flex items-center gap-3 rounded-control border border-line bg-surface p-3">
                    <Clock className="size-4 shrink-0 text-[#8ab4f8]" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-ink">{item.title}</p>
                      <p className="mt-0.5 text-[10px] text-ink-subtle">
                        {item.target === 'all' ? `Everyone (${approved.length} recipients)` : 'Single recipient'} · {new Date(item.deliverAt).toLocaleString('bn-BD')} · {item.priority} · {item.kind}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        removeScheduled(item.id)
                        setTick((value) => value + 1)
                        notify('Scheduled notification cancelled')
                      }}
                      aria-label="Cancel schedule"
                      title="Cancel schedule"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {/* Broadcast history */}
        <div>
          <p className="mb-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
            ব্রডকাস্ট হিস্ট্রি ({broadcasts.length})
          </p>
          {broadcasts.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title="কোনো ব্রডকাস্ট নেই"
              body="প্রথম ঘোষণা পাঠিয়ে দেখো — সবাই inbox-এ পাবে, সাথে audit লগও।"
              className="py-8"
            />
          ) : (
            <ul className="space-y-2">
              {broadcasts.map((group) => (
                <li key={group.id}>
                  <Card>
                    <CardContent className="flex flex-wrap items-start gap-3 p-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-[#8ab4f8]">
                        <Megaphone className="size-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-xs font-semibold text-ink">{group.title}</p>
                          <Badge tone={group.kind === 'system' ? 'neutral' : 'brand'}>
                            {group.kind === 'system' ? 'সিস্টেম' : 'ঘোষণা'}
                          </Badge>
                          <Badge
                            tone={
                              group.priority === 'critical'
                                ? 'danger'
                                : group.priority === 'high'
                                  ? 'warning'
                                  : 'neutral'
                            }
                          >
                            {NOTIFICATION_PRIORITY_LABEL[group.priority]}
                          </Badge>
                          <span className="text-[10px] tabular-nums text-ink-subtle">
                            {group.count} প্রাপক
                          </span>
                          <span className="text-[10px] text-ink-subtle">
                            · {formatRelativeTime(group.createdAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-ink-muted">
                          {group.body}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => resend(group)}
                          title="আবার পাঠান"
                          aria-label="পুনরায় পাঠান"
                        >
                          <RotateCcw className="size-4" aria-hidden="true" />
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          data-testid="broadcast-delete"
                          onClick={() => setDeleteTarget(group)}
                          title="মুছে ফেলুন (সব কপি)"
                          aria-label="ব্রডকাস্ট মুছে ফেলুন"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Own inbox peek */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
              আপনার ইনবক্স · {unreadAdmin} অপঠিত
            </p>
            <Button variant="ghost" size="sm" onClick={markAllRead} disabled={unreadAdmin === 0}>
            <CheckCheck className="size-4" /> Mark all read
            </Button>
          </div>
          {ownInbox.length === 0 ? (
            <p className="rounded-control border border-dashed border-line px-4 py-4 text-center text-xs text-ink-subtle">
              আপনার ইনবক্স খালি।
            </p>
          ) : (
            <ul className="divide-y divide-line/60 overflow-hidden rounded-card border border-line/70">
              {ownInbox.map((item) => (
                <li key={item.id} className="flex items-center gap-2 bg-surface px-3 py-2">
                  <span
                    className={cn('size-1.5 shrink-0 rounded-full', item.read ? 'bg-line' : 'bg-brand')}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1 truncate text-[11px] text-ink-muted">
                    {item.title}
                  </span>
                  <time className="shrink-0 text-[10px] tabular-nums text-ink-subtle">
                    {formatRelativeTime(item.createdAt)}
                  </time>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-2 text-right">
            <Link to="/notifications" className="text-[11px] font-semibold text-[#8ab4f8] hover:underline">
              পুরোনো ইনবক্স →
            </Link>
          </div>
        </div>

        <p className="flex flex-wrap items-center justify-center gap-2 text-center text-[10px] text-ink-subtle">
          Scheduling ✓ delivered on app load + 30s tick · Resend/Delete/Broadcast all audit-logged · per-campaign analytics: coming soon (needs delivery telemetry)
        </p>
      </div>

      {/* Delete-broadcast confirm */}
      <Modal
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="ব্রডকাস্ট মুছে ফেলবেন?"
        description={deleteTarget ? `“${deleteTarget.title}” — ${deleteTarget.ids.length} টি কপি মুছে যাবে` : undefined}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
            <X className="size-4" /> Cancel
          </Button>
          <Button variant="danger" onClick={confirmDelete}>
            <Trash2 className="size-4" /> Delete
          </Button>
        </div>
      </Modal>
    </AppShell>
  )
}

/**
 * §15 Notification Management — scheduled broadcast delivery (spec-compliant).
 * Scheduled items live in `btl.scheduled-notifications`; the dispatcher fires on
 * app start + every 30s via `deliverDueNotifications()` (registered in AppShell).
 * Delivery is a per-recipient fan-out identical to immediate broadcasts.
 */
import {
  accountStore,
  notificationStore,
  notificationPreferencesStore,
  logSecurityEvent,
} from '@/lib/demo-store'
import type { Notification, NotificationPriority } from '@/types'

export interface ScheduledNotification {
  id: string
  title: string
  body: string
  kind: 'announcement' | 'system'
  priority: NotificationPriority
  /** `all` fans out to every approved account with the announcement pref on;
   *  otherwise a single user id. */
  target: 'all' | string
  deliverAt: string
  createdAt: string
  createdBy: string
  actorName: string
}

const KEY = 'btl.scheduled-notifications'

const read = (): ScheduledNotification[] => {
  try {
    const raw = window.localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as ScheduledNotification[]) : []
  } catch {
    return []
  }
}
const write = (items: ScheduledNotification[]) => {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(items))
  } catch {
    /* quota */
  }
}

export function enqueueScheduled(item: ScheduledNotification): void {
  write([item, ...read()])
}

export function listScheduled(): ScheduledNotification[] {
  return read().slice().sort((a, b) => a.deliverAt.localeCompare(b.deliverAt))
}

export function removeScheduled(id: string): void {
  write(read().filter((item) => item.id !== id))
}

export function isDue(item: ScheduledNotification, now = Date.now()): boolean {
  const t = new Date(item.deliverAt).getTime()
  return Number.isFinite(t) && t <= now
}

/** Fan out every due scheduled notification; returns the number delivered. */
export function deliverDueNotifications(now = Date.now()): number {
  const all = read()
  const due = all.filter((item) => isDue(item, now))
  if (due.length === 0) return 0
  const approved = accountStore
    .list()
    .filter(
      (account) =>
        account.status === 'approved' &&
        notificationPreferencesStore.list(account.id).announcement,
    )
  const rows: Notification[] = [...notificationStore.list()]
  const createdAt = new Date().toISOString()
  for (const item of due) {
    const recipients =
      item.target === 'all'
        ? approved.map((account) => account.id)
        : [item.target]
    for (const recipientId of recipients) {
      rows.push({
        id: `ntf-${crypto.randomUUID()}`,
        title: item.title,
        body: item.body,
        createdAt,
        read: false,
        tone: 'info',
        userId: recipientId,
        type: item.kind,
        priority: item.priority,
      })
    }
    logSecurityEvent({
      action: 'notification_scheduled_delivered',
      detail: `Scheduled ${item.kind} "${item.title}" delivered to ${recipients.length} recipient(s)`,
      actorId: item.createdBy,
      actorName: item.actorName,
      tone: 'info',
      targetId: item.id,
    })
  }
  notificationStore.save(rows)
  write(all.filter((item) => !due.includes(item)))
  return due.length
}

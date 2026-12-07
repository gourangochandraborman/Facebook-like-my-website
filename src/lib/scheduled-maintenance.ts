/**
 * §31 Maintenance Mode — scheduled windows (auto-enable + auto-disable).
 * A window means: maintenance turns itself ON at `start` and OFF at `end`.
 * Checked on app start + every 30s (same cadence as scheduled notifications).
 * All transitions are audit-logged.
 */
import { logSecurityEvent } from '@/lib/demo-store'

export interface MaintenanceWindow {
  start: string
  end?: string
  createdBy: string
  createdAt: string
}

const KEY = 'btl.maintenance-window'

export function readWindow(): MaintenanceWindow | null {
  try {
    const raw = window.localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as MaintenanceWindow) : null
  } catch {
    return null
  }
}

export function saveWindow(win: MaintenanceWindow): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(win))
  } catch {
    /* quota */
  }
}

export function clearWindow(): void {
  try {
    window.localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}

/** Called by the AppShell timer — toggles maintenance if the window says so. */
export function enforceWindow(
  currentlyEnabled: boolean,
  apply: (enabled: boolean, reason: string) => void,
): void {
  const win = readWindow()
  if (!win) return
  const now = Date.now()
  const start = new Date(win.start).getTime()
  const end = win.end ? new Date(win.end).getTime() : null
  if (Number.isFinite(start) && now >= start && !currentlyEnabled) {
    apply(true, 'scheduled window started')
  } else if (end && Number.isFinite(end) && now >= end && currentlyEnabled) {
    apply(false, 'scheduled window ended')
  }
}

export function auditWindow(event: string, actorId: string | undefined, actorName: string | undefined): void {
  logSecurityEvent({
    action: event,
    detail: `Scheduled maintenance window: ${event.replace('_', ' ')}`,
    actorId,
    actorName: actorName ?? 'Admin',
    tone: 'warning',
  })
}

/**
 * §29 Backup & Restore — automatic scheduled backups with a local ring.
 * Enabled from /admin/backups; checked on app start + every 30s.
 * Snapshots are plain btl.* + notifications JSON (unencrypted — labeled).
 */
import { logSecurityEvent } from '@/lib/demo-store'

export interface AutoBackupSettings {
  enabled: boolean
  keep: number
  lastRun?: string
}

export interface AutoBackupSnapshot {
  id: string
  createdAt: string
  createdBy: string
  actorName: string
  keys: Record<string, unknown>
  bytes: number
}

const SETTINGS_KEY = 'btl.auto-backup'
const RING_KEY = 'btl.auto-backups'
const AUTO_INTERVAL_MS = 6 * 24 * 60 * 60 * 1000 // ~weekly
const BACKUP_KEY_PREFIXES = ['btl.', 'notifications']

export const DEFAULT_AUTO_SETTINGS: AutoBackupSettings = { enabled: false, keep: 5 }

export function readAutoSettings(): AutoBackupSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY)
    return raw
      ? { ...DEFAULT_AUTO_SETTINGS, ...(JSON.parse(raw) as Partial<AutoBackupSettings>) }
      : DEFAULT_AUTO_SETTINGS
  } catch {
    return DEFAULT_AUTO_SETTINGS
  }
}

export function writeAutoSettings(settings: AutoBackupSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    /* quota */
  }
}

function collectKeys(): Record<string, unknown> {
  const keys: Record<string, unknown> = {}
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (!BACKUP_KEY_PREFIXES.some((prefix) => key.startsWith(prefix))) continue
      const raw = window.localStorage.getItem(key)
      try {
        keys[key] = JSON.parse(raw ?? 'null')
      } catch {
        keys[key] = raw
      }
    }
  } catch {
    /* storage unavailable */
  }
  return keys
}

export function listAutoBackups(): AutoBackupSnapshot[] {
  try {
    const raw = window.localStorage.getItem(RING_KEY)
    return raw ? (JSON.parse(raw) as AutoBackupSnapshot[]) : []
  } catch {
    return []
  }
}

function writeRing(items: AutoBackupSnapshot[]): void {
  try {
    window.localStorage.setItem(RING_KEY, JSON.stringify(items.slice(0, 20)))
  } catch {
    /* quota */
  }
}

/** Create and store a snapshot now; trims the ring to `keep`. Returns the snapshot. */
export function runAutoBackup(actorId: string | undefined, actorName: string | undefined): AutoBackupSnapshot {
  const keys = collectKeys()
  const snapshot: AutoBackupSnapshot = {
    id: `bk-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
    createdAt: new Date().toISOString(),
    createdBy: actorId ?? 'system',
    actorName: actorName ?? 'Auto Backup',
    keys,
    bytes: JSON.stringify(keys).length,
  }
  const settings = readAutoSettings()
  const ring = [snapshot, ...listAutoBackups()].slice(0, settings.keep)
  writeRing(ring)
  writeAutoSettings({ ...settings, lastRun: snapshot.createdAt })
  logSecurityEvent({
    action: 'auto_backup_created',
    detail: `Auto backup snapshot: ${Object.keys(keys).length} keys · ~${Math.round(snapshot.bytes / 1024)} KB`,
    actorId,
    actorName: actorName ?? 'system',
    tone: 'info',
  })
  return snapshot
}

export function removeAutoBackup(id: string): void {
  writeRing(listAutoBackups().filter((item) => item.id !== id))
}

export function clearAutoBackups(): void {
  try {
    window.localStorage.removeItem(RING_KEY)
  } catch {
    /* ignore */
  }
}

/** Called on app start + timer. Creates a snapshot when due (weekly cadence). */
export function maybeAutoBackup(actorId: string | undefined, actorName: string | undefined): boolean {
  const settings = readAutoSettings()
  if (!settings.enabled) return false
  if (settings.lastRun) {
    const last = Date.parse(settings.lastRun)
    if (Number.isFinite(last) && Date.now() - last < AUTO_INTERVAL_MS) return false
  }
  runAutoBackup(actorId, actorName)
  return true
}

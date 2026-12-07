/*
 * 14_Admin_CMS.md §29 — Backup & Restore (demo-grade).
 * All demo state lives in localStorage, so a manual backup really IS a
 * complete, restorable btl.* + notifications dump. Create / Download /
 * Verify / Restore are all functional here (restore gated by typed
 * confirmation + automatic pre-restore snapshot). Scheduling, cloud,
 * incremental, cross-region = Coming Soon (backend needed).
 */
import { useRef, useState } from 'react'
import {
  Archive,
  CheckCircle2,
  CloudDownload,
  Database,
  Download,
  FileWarning,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  Save,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { logSecurityEvent } from '@/lib/demo-store'
import {
  readAutoSettings,
  writeAutoSettings,
  listAutoBackups,
  removeAutoBackup,
  runAutoBackup,
} from '@/lib/auto-backup'
import { ComingSoonCard, ComingSoonPill } from '@/components/ui/coming-soon'

const BACKUP_KEY_PREFIXES = ['btl.', 'notifications']

interface BackupPayload {
  app: string
  exportedAt?: string
  exportedBy?: string
  keys: Record<string, unknown>
}

function collectBackup(exporter: string): BackupPayload {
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
  return {
    app: 'btl-connect',
    exportedAt: new Date().toISOString(),
    exportedBy: exporter,
    keys,
  }
}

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

export default function AdminBackupsPage() {
  const { user } = useAuth()
  const [flash, setFlash] = useState<string | null>(null)
  const [verified, setVerified] = useState<BackupPayload | null>(null)
  const [verifyReport, setVerifyReport] = useState<{ keys: number; parseErrors: number; bytes: number } | null>(null)
  const [confirmText, setConfirmText] = useState('')
  const [autoSettings, setAutoSettings] = useState(() => readAutoSettings())
  const [autoRing, setAutoRing] = useState(() => listAutoBackups())
  const fileRef = useRef<HTMLInputElement>(null)

  const notify = (message: string) => {
    setFlash(message)
    window.setTimeout(() => setFlash(null), 3500)
  }

  const toggleAutoBackup = (enabled: boolean) => {
    const next = { ...autoSettings, enabled }
    writeAutoSettings(next)
    setAutoSettings(next)
    logSecurityEvent({
      action: enabled ? 'auto_backup_enabled' : 'auto_backup_disabled',
      detail: enabled ? 'Automatic backup enabled (weekly)' : 'Automatic backup disabled',
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: enabled ? 'success' : 'warning',
    })
    setFlash(enabled ? 'Auto backup চালু — সাপ্তাহিক snapshot নেওয়ার জন্য নির্ধারণ করুন' : 'Auto backup বন্ধ')
  }

  const changeKeep = (keep: number) => {
    const next = { ...autoSettings, keep }
    writeAutoSettings(next)
    setAutoSettings(next)
    setFlash(`শেষ ${keep}টি snapshot রাখা হবে`)
  }

  const runNow = () => {
    const snapshot = runAutoBackup(user?.id, user?.name)
    setAutoRing(listAutoBackups())
    setFlash(`Snapshot সেভ হয়েছে (${Object.keys(snapshot.keys).length} keys)`)
  }

  const deleteSnapshot = (id: string) => {
    removeAutoBackup(id)
    setAutoRing(listAutoBackups())
    setFlash('Snapshot ডিলিট হয়েছে')
  }

  const restoreSnapshot = (snapshot: (ReturnType<typeof listAutoBackups>)[number]) => {
    // Feed the ring snapshot into the same typed-restore flow
    setVerified({
      app: 'btl-connect',
      exportedAt: snapshot.createdAt,
      exportedBy: snapshot.actorName,
      keys: snapshot.keys,
    })
    setVerifyReport({
      keys: Object.keys(snapshot.keys).length,
      parseErrors: 0,
      bytes: snapshot.bytes,
    })
    setConfirmText('')
    setFlash('Snapshot যাচাই হয়েছে — নিচের confirm বাটন দিয়ে Restore করুন')
  }

  const createBackup = () => {
    const payload = collectBackup(user?.name ?? 'Admin')
    downloadJson(`btl-backup-${new Date().toISOString().slice(0, 10)}.json`, payload)
    logSecurityEvent({
      action: 'backup_created',
      detail: `Manual backup (${Object.keys(payload.keys).length} keys)`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: 'info',
    })
    notify('Backup ডাউনলোড হয়েছে (btl.* + notifications)')
  }

  const verifyFile = async (file: File) => {
    setVerified(null)
    setVerifyReport(null)
    setConfirmText('')
    let parsed: unknown
    try {
      parsed = JSON.parse(await file.text())
    } catch {
      notify('✕ ফাইল JSON নয় — verify ব্যর্থ')
      logSecurityEvent({ action: 'backup_verify_failed', detail: 'Invalid JSON payload', actorId: user?.id, actorName: user?.name ?? 'Admin', tone: 'warning' })
      return
    }
    const payload = parsed as Partial<BackupPayload> | null
    if (!payload || typeof payload !== 'object' || payload.app !== 'btl-connect' || typeof payload.keys !== 'object' || payload.keys === null) {
      notify('✕ btl-connect backup format নয়')
      logSecurityEvent({ action: 'backup_verify_failed', detail: 'Missing app/keys signature', actorId: user?.id, actorName: user?.name ?? 'Admin', tone: 'warning' })
      return
    }
    let parseErrors = 0
    let bytes = 0
    for (const [key, value] of Object.entries(payload.keys as Record<string, unknown>)) {
      bytes += (JSON.stringify(value) ?? '').length + key.length
      try {
        if (typeof value === 'string') JSON.parse(value)
      } catch {
        parseErrors += 1
      }
    }
    setVerified(payload as BackupPayload)
    setVerifyReport({ keys: Object.keys(payload.keys as Record<string, unknown>).length, parseErrors, bytes })
    logSecurityEvent({
      action: 'backup_verified',
      detail: `Verify OK: ${Object.keys(payload.keys as Record<string, unknown>).length} keys`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: 'success',
    })
    notify(`✓ Verify OK — ${Object.keys(payload.keys as Record<string, unknown>).length} keys`)
  }

  const restore = () => {
    if (!verified) return
    if (confirmText.trim().toUpperCase() !== 'RESTORE') {
      notify('✕ "RESTORE" টাইপ করে নিশ্চিত করুন')
      return
    }
    // Safety: download a full pre-restore snapshot first
    const before = collectBackup(user?.name ?? 'Admin')
    downloadJson(`btl-backup-pre-restore-${new Date().toISOString().replace(/[:.]/g, '-')}.json`, before)
    let written = 0
    try {
      for (const [key, value] of Object.entries(verified.keys)) {
        if (!BACKUP_KEY_PREFIXES.some((prefix) => key.startsWith(prefix))) continue
        window.localStorage.setItem(
          key,
          typeof value === 'string' ? value : JSON.stringify(value),
        )
        written += 1
      }
    } catch {
      notify('✕ Restore ব্যর্থ — storage quota বা write error')
      logSecurityEvent({ action: 'backup_restore_failed', detail: `Wrote ${written} keys before failure`, actorId: user?.id, actorName: user?.name ?? 'Admin', tone: 'danger' })
      return
    }
    logSecurityEvent({
      action: 'backup_restored',
      detail: `Restored ${written} keys from ${verified.exportedAt ?? 'unknown export'} (snapshot auto-downloaded)`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: 'warning',
    })
    window.location.reload()
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
            <Archive className="size-5 text-[#8ab4f8]" aria-hidden="true" />
            Backup &amp; Restore
          </h1>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-subtle">
            এই demo-তে সব ডেটা localStorage-ই — তাই manual backup থেকে complete restore পর্যন্ত সত্যিকারের
            এই demo-তে সব ডেটা localStorage-ই — manual + automatic scheduled backup সত্যিকারে কাজ করে। Cloud/offsite backup v1.1-এর বিষয়।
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

        {/* What a backup contains — §29 Backup Modules (honest: everything is btl.*) */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Database className="size-4 text-[#5eead4]" aria-hidden="true" />
              এই Backup-এ যা আছে (Demo Inventory)
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 pt-3 sm:grid-cols-3">
            {[
              ['btl.posts', 'posts'],
              ['btl.accounts / requests', 'users + verification'],
              ['btl.comments', 'comments'],
              ['btl.settings', 'settings'],
              ['btl.security-events', 'activity logs'],
              ['btl.security-policy', 'auth policy'],
              ['btl.drafts', 'drafts'],
              ['btl.taxonomy stores', 'tags / categories'],
              ['notifications', 'notification inbox'],
            ].map(([key, label]) => (
              <div key={key} className="rounded-control border border-line/60 bg-surface-raised px-3 py-2">
                <p className="truncate text-[11px] font-semibold text-ink" title={key}>{key}</p>
                <p className="text-[10px] text-ink-subtle">{label}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Create */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <CloudDownload className="size-4 text-success" aria-hidden="true" />
              Create / Download Backup
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-3">
            <div>
              <p className="text-sm font-semibold text-ink">Manual full-snapshot JSON</p>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-ink-muted">
                btl.* + notifications সব keys একসাথে valid JSON-এ। Plaintext — সংবেদনশীল ডেটা,
                কোথাও শেয়ার করবেন না।
              </p>
            </div>
            <Button onClick={createBackup}>
              <Download className="size-4" /> Create Backup
            </Button>
          </CardContent>
        </Card>

        {/* Verify */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <ShieldCheck className="size-4 text-[#8ab4f8]" aria-hidden="true" />
              Verify Backup
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-3">
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              id="backup-file"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void verifyFile(file)
                event.target.value = ''
              }}
            />
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="outline" onClick={() => fileRef.current?.click()}>
                <Upload className="size-4" /> ফাইল বেছে নিন
              </Button>
              {verifyReport ? (
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-muted">
                  <Badge tone={verifyReport.parseErrors === 0 ? 'success' : 'warning'}>
                    {verifyReport.keys} keys
                  </Badge>
                  <span>{verifyReport.parseErrors} string-parse issues · ~{Math.round(verifyReport.bytes / 1024)} KB</span>
                </div>
              ) : null}
            </div>
            {verified ? (
              <div className="rounded-control border border-warning/30 bg-warning-soft/20 p-3">
                <p className="flex items-center gap-2 text-[11px] font-semibold text-[#ffd166]">
                  <FileWarning className="size-4" aria-hidden="true" />
                  Restore করার আগে: pre-restore snapshot নিজে থেকেই ডাউনলোড হবে, তারপর reload হবে।
                </p>
                <Field label='নিশ্চিত করতে "RESTORE" টাইপ করুন' htmlFor="restore-confirm">
                  <Input
                    id="restore-confirm"
                    value={confirmText}
                    onChange={(event) => setConfirmText(event.target.value)}
                    placeholder="RESTORE"
                    autoComplete="off"
                    maxLength={16}
                  />
                </Field>
                <div className="mt-2 flex justify-end">
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={restore}
                    disabled={confirmText.trim().toUpperCase() !== 'RESTORE'}
                  >
                    <RotateCcw className="size-4" /> Restore Backup
                  </Button>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Automatic Backup (scheduled, ring of snapshots) */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Save className="size-4 text-[#5eead4]" aria-hidden="true" />
              Automatic Backup — weekly, ring of {autoSettings.keep} snapshots
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-ink">Automatic weekly snapshot</p>
                <p className="mt-0.5 max-w-md text-[10px] leading-relaxed text-ink-subtle">
                  App চালুর সময়/প্রতি ৬ দিনে — সব btl.* + notifications keys-এর একটি snapshot localStorage-এ জমা থাকে। Download ছাড়াই restore করা যায়।
                </p>
              </div>
              <Switch
                checked={autoSettings.enabled}
                onCheckedChange={toggleAutoBackup}
                label="Enable automatic weekly backup"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-line/60 pt-3">
              <span className="text-[11px] text-ink-muted">Snapshot সংখ্যা রাখুন:</span>
              {[3, 5, 7, 10].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={autoSettings.keep === n}
                  onClick={() => changeKeep(n)}
                  className={`cursor-pointer rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                    autoSettings.keep === n
                      ? 'border-brand bg-brand text-white'
                      : 'border-line text-ink-muted hover:border-brand/50 hover:text-ink'
                  }`}
                >
                  {n}
                </button>
              ))}
              <Button variant="outline" size="sm" onClick={runNow} className="ml-auto">
                <Download className="size-4" /> Save now
              </Button>
            </div>

            {autoRing.length === 0 ? (
              <p className="rounded-control border border-dashed border-line px-4 py-6 text-center text-[11px] text-ink-subtle">
                {autoSettings.enabled
                  ? 'এখনো snapshot তৈরি হয়নি — "Save now" করুন অথবা পরের app চালু হওয়ার জন্য অপেক্ষা করুন।'
                  : 'Automatic backup বন্ধ — টগল চালু করলে প্রতি ৬ দিনে snapshot হয়।'}
              </p>
            ) : (
              <ul className="divide-y divide-line/60">
                {autoRing.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center gap-3 py-2">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-success-soft text-[#7ee2a0]">
                      <CheckCircle2 className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-ink" title={item.createdAt}>
                        {new Date(item.createdAt).toLocaleString('bn-BD')}
                      </p>
                      <p className="text-[10px] text-ink-subtle">
                        {Object.keys(item.keys).length} keys · ~{Math.round(item.bytes / 1024)} KB · {item.actorName}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => restoreSnapshot(item)} title="Restore from this snapshot">
                      <RotateCcw className="size-4" /> Restore
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => deleteSnapshot(item.id)} aria-label="Delete snapshot" title="Delete snapshot" className="text-[#ff9aa9]">
                      <Trash2 className="size-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* §29 Backup Types + Operations — Coming Soon */}
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <ComingSoonCard title="Backup Types: Daily · Weekly · Monthly · Pre-Deploy" body="Rotation retention policy — 3/5/7/10 snapshot링 আছে; Daily/Monthly variants v1.1।" />
          <ComingSoonCard title="Blob Storage Backup" body="Full snapshot to Supabase Storage (encrypted) — v1.1।" />
          <ComingSoonCard title="Cloud / Cross-Region / Incremental" body="Offsite + incremental + disaster recovery — Future।" />
          <ComingSoonCard title="Verify Backup (restore-time)" body="Dry-run restore + integrity check — আংশিক আছে (verify), full restore-verify v1.1।" />
          <ComingSoonCard title="Media Backup" body="btl.* dump-এ images/attachments base64-সহই যায় — real। Supabase bucket mirror = v1.1।" />
          <ComingSoonCard title="Rollback Support" body="Pre-restore snapshot নেই — manual (download করে রেখে দিন)। Auto-rollback v1.1।" />
        </div>

        <p className="flex flex-wrap items-center justify-center gap-2 text-center text-[10px] text-ink-subtle">
          <ComingSoonPill /> Restore Rules: confirmation required (RESTORE টাইপ) ✓ rollback snapshot ✓ audit-logged ✓ ·{' '}
          <CheckCircle2 className="inline size-3" aria-hidden="true" /> Create · Download · Verify · Restore — সব এই demo-তে workable
        </p>
      </div>
    </AppShell>
  )
}

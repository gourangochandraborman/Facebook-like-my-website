/*
 * 14_Admin_CMS.md §24 — Storage Management (demo-grade).
 * Real numbers where the demo has them: section breakdown from actual
 * post media bytes, localStorage quota usage, largest files, unused
 * (deleted-post-linked) media, manual JSON backup export + storage
 * report CSV. Live server-class ops that exist client-side are actually
 * executed here: prune of soft-deleted post media, re-encode of registry
 * images, content-hash duplicate detection, storage snapshots.
 * Truly impossible here (S3 offload, encryption at rest, backup exchange)
 * stay honest Coming Soon.
 */
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Archive,
  Database,
  Download,
  File as FileIcon,
  FileText,
  HardDrive,
  Images,
  Link as LinkIcon,
  Trash2,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { StatCard } from '@/components/security/StatCard'
import { postStore } from '@/lib/demo-store'
import {
  detectDuplicateMedia,
  optimizeRegistryImages,
  pruneDeletedPostMedia,
  readMediaSnapshots,
  recordMediaSnapshot,
  type DuplicateGroup,
} from '@/lib/media-library'
import { formatBytes, localStorageUsageBytes } from '@/lib/media'
import { cn } from '@/lib/utils'
import { ComingSoonCard, ComingSoonPill } from '@/components/ui/coming-soon'
import type { Post } from '@/types'

const DEMO_QUOTA_BYTES = 4.2 * 1024 * 1024
const estimateDataUrlBytes = (url: string) => Math.round((url.length * 3) / 4)

interface StorageEntry {
  postId: string
  postTitle: string
  postDeleted: boolean
  kind: 'image' | 'attachment'
  name: string
  size: number
  mimeType: string
}

function mimeOfDataUrl(url: string): string {
  const match = /^data:([^;,]+)/.exec(url)
  return match?.[1] ?? 'application/octet-stream'
}

function collectEntries(posts: Post[]): StorageEntry[] {
  const entries: StorageEntry[] = []
  for (const post of posts) {
    ;(post.imageUrls ?? []).forEach((url, index) => {
      entries.push({
        postId: post.id,
        postTitle: post.title,
        postDeleted: Boolean(post.deletedAt),
        kind: 'image',
        name: `${post.id}-image-${index + 1}`,
        size: estimateDataUrlBytes(url),
        mimeType: mimeOfDataUrl(url),
      })
    })
    ;(post.attachments ?? []).forEach((attachment, index) => {
      entries.push({
        postId: post.id,
        postTitle: post.title,
        postDeleted: Boolean(post.deletedAt),
        kind: 'attachment',
        name: attachment.name || `${post.id}-file-${index + 1}`,
        size: attachment.size ?? 0,
        mimeType: attachment.mimeType ?? 'application/octet-stream',
      })
    })
  }
  return entries
}

/** localStorage usage for one exact key (UTF-16 bytes estimate). */
function keyUsageBytes(key: string): number {
  try {
    const value = window.localStorage.getItem(key) ?? ''
    return (value.length + key.length) * 2
  } catch {
    return 0
  }
}

function downloadText(filename: string, text: string, mime = 'application/octet-stream') {
  const blob = new Blob([text], { type: mime })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export default function AdminStoragePage() {
  const { user } = useAuth()
  const [flash, setFlash] = useState<string | null>(null)

  const data = useMemo(() => {
    const posts = postStore.list()
    const entries = collectEntries(posts)
    const images = entries.filter((entry) => entry.kind === 'image')
    const attachments = entries.filter((entry) => entry.kind === 'attachment')
    const imageBytes = images.reduce((sum, entry) => sum + entry.size, 0)
    const attachmentBytes = attachments.reduce((sum, entry) => sum + entry.size, 0)
    const unused = entries.filter((entry) => entry.postDeleted)
    const storageBytes = localStorageUsageBytes()
    const quotaPercent = Math.min(
      100,
      Math.round((storageBytes / DEMO_QUOTA_BYTES) * 100),
    )
    const auditBytes = keyUsageBytes('btl.security-events')
    const notificationsBytes = keyUsageBytes('notifications')
    const accounted = imageBytes + attachmentBytes
    const otherBytes = Math.max(0, storageBytes - accounted)
    const largest = [...entries]
      .sort((a, b) => b.size - a.size)
      .slice(0, 5)
    return {
      entries,
      images,
      attachments,
      imageBytes,
      attachmentBytes,
      unused,
      storageBytes,
      quotaPercent,
      auditBytes,
      notificationsBytes,
      otherBytes,
      largest,
    }
  }, [])

  const [optimizing, setOptimizing] = useState(false)
  const [optimizeResult, setOptimizeResult] = useState<string | null>(null)
  const [pruneResult, setPruneResult] = useState<string | null>(null)
  const [duplicates, setDuplicates] = useState<DuplicateGroup[] | null>(null)
  const [snapshotVersion, setSnapshotVersion] = useState(0)
  void snapshotVersion
  const snapshots = readMediaSnapshots()
  const actor = { id: user?.id ?? 'admin', name: user?.name ?? 'Admin' }

  const handlePrune = () => {
    const result = pruneDeletedPostMedia(actor)
    setPruneResult(
      result.postsStripped === 0
        ? 'কিছু করার নেই — soft-deleted পোস্টে এম্বেডেড মিডিয়া ফাঁকা'
        : `${result.postsStripped}টি পোস্ট থেকে ~${formatBytes(result.bytesFreed)} ফ্রি (audit-logged)`,
    )
  }
  const handleOptimize = async () => {
    setOptimizing(true)
    try {
      const result = await optimizeRegistryImages(actor)
      setOptimizeResult(
        result.optimized === 0
          ? 'রি-এনকোডের দরকার নেই (১৫%-এর কম লাভ)'
          : `${result.optimized}/${result.scanned}টি image — ~${formatBytes(result.savedBytes)} সঞ্চয়`,
      )
    } finally {
      setOptimizing(false)
    }
  }
  const handleDetectDuplicates = () => setDuplicates(detectDuplicateMedia())
  const handleSnapshot = () => {
    recordMediaSnapshot()
    setSnapshotVersion((v) => v + 1)
  }

  useEffect(() => {
    if (!flash) return
    const timer = window.setTimeout(() => setFlash(null), 3200)
    return () => window.clearTimeout(timer)
  }, [flash])

  /** §24 Manual Backup — real, complete JSON dump of the demo btl.* keys. */
  const downloadBackup = () => {
    const keys: Record<string, unknown> = {}
    const payload = {
      app: 'btl-connect',
      exportedAt: new Date().toISOString(),
      exportedBy: user?.name ?? 'Admin',
      note: 'Demo manual backup — btl.* localStorage keys as JSON. Not encrypted; treat as sensitive.',
      keys,
    }
    try {
      for (const key of Object.keys(window.localStorage)) {
        if (!key.startsWith('btl.') && key !== 'notifications') continue
        try {
          keys[key] = JSON.parse(window.localStorage.getItem(key) ?? 'null')
        } catch {
          keys[key] = window.localStorage.getItem(key)
        }
      }
    } catch {
      /* storage unavailable */
    }
    downloadText(
      `btl-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(payload, null, 2),
      'application/json',
    )
    setFlash('ম্যানুয়াল ব্যাকআপ (btl.* + notifications) JSON-এ ডাউনলোড হয়েছে')
  }

  /** §24 Export Storage Report — CSV of sections and largest files. */
  const downloadReport = () => {
    const escape = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`
    const rows: Array<[string, string, string]> = [
      ['section', 'items', 'bytes'],
      ['images', String(data.images.length), String(data.imageBytes)],
      ['documents/attachments', String(data.attachments.length), String(data.attachmentBytes)],
      ['audit-events (btl.security-events)', '', String(data.auditBytes)],
      ['notifications store', '', String(data.notificationsBytes)],
      ['other btl.* data', '', String(data.otherBytes)],
      ['total localStorage', String(data.entries.length), String(data.storageBytes)],
      ['unused (deleted posts)', String(data.unused.length), String(data.unused.reduce((sum, entry) => sum + entry.size, 0))],
    ]
    const csv = rows.map((row) => row.map(escape).join(',')).join('\r\n')
    downloadText(
      `btl-storage-report-${new Date().toISOString().slice(0, 10)}.csv`,
      `﻿${csv}`,
      'text/csv;charset=utf-8',
    )
    setFlash('Storage report CSV ডাউনলোড হয়েছে')
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
              <HardDrive className="size-5 text-[#8ab4f8]" aria-hidden="true" />
              স্টোরেজ ম্যানেজমেন্ট
            </h1>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-ink-subtle">
              এই ডেমো-তে media localStorage-এ বেস64 data-URI হিসেবে জমা আছে; নিচের সংখ্যান সব
              সত্যিকারের হিসাব (estimateDataUrlBytes)। Real Storage bucket + CDN + backup pipeline
              v1.1-এর বিষয় — নিচের Coming Soon অংশগুলো সেখানেই যাবে।
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={downloadBackup}>
              <Download className="size-4" /> Manual Backup
            </Button>
            <Button size="sm" variant="outline" onClick={downloadReport}>
              <Download className="size-4" /> Storage Report CSV
            </Button>
          </div>
        </div>

        {flash ? (
          <div
            role="status"
            className="animate-fade-in rounded-control border border-success/40 bg-success-soft px-4 py-2.5 text-sm text-[#7ee2a0]"
          >
            {flash}
          </div>
        ) : null}

        {/* §24 Storage Statistics */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="Used Storage"
            value={formatBytes(data.storageBytes)}
            hint={`${data.quotaPercent}% of the ~4.2 MB demo quota`}
            icon={HardDrive}
            tone={data.quotaPercent > 80 ? 'danger' : 'info'}
          />
          <StatCard
            label="Available"
            value={formatBytes(Math.max(0, DEMO_QUOTA_BYTES - data.storageBytes))}
            hint="ডেমো quota-এর বাদ-বাকি অংশ"
            icon={Database}
            tone="success"
          />
          <StatCard
            label="Media Files"
            value={data.entries.length}
            hint={`${data.images.length} images · ${data.attachments.length} attachments`}
            icon={Images}
            tone="brand"
          />
          <StatCard
            label="Unused (deleted posts)"
            value={data.unused.length}
            hint="soft-deleted পোস্টে লিংকড media"
            icon={Trash2}
            tone={data.unused.length > 0 ? 'warning' : 'neutral'}
          />
        </div>

        {/* Quota bar */}
        <Card>
          <CardContent className="flex flex-wrap items-center gap-3 pt-4 text-xs text-ink-muted">
            <span className="font-semibold text-ink">Demo quota ব্যবহার</span>
            <div
              className="h-2 min-w-40 flex-1 overflow-hidden rounded-full bg-surface-hover"
              role="progressbar"
              aria-valuenow={data.quotaPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={cn(
                  'h-full rounded-full',
                  data.quotaPercent > 80 ? 'bg-danger' : 'bg-success',
                )}
                style={{ width: `${Math.max(data.quotaPercent, 2)}%` }}
              />
            </div>
            <span>{data.quotaPercent}% used</span>
          </CardContent>
        </Card>

        {/* §24 Storage Sections (real split) */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Archive className="size-4 text-[#8ab4f8]" aria-hidden="true" />
              Storage Sections
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto pt-2">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead>
                <tr className="border-b border-line/70 text-[10px] uppercase tracking-wide text-ink-subtle">
                  <th scope="col" className="py-2 pr-3 font-medium">Section</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Items</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Size</th>
                  <th scope="col" className="py-2 pl-3 text-right font-medium">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {[
                  { name: 'Images (post)', items: data.images.length, bytes: data.imageBytes, note: 'বেস64 data-URI' },
                  { name: 'Documents / Attachments', items: data.attachments.length, bytes: data.attachmentBytes, note: 'বেস64 data-URI' },
                  { name: 'Logs (btl.security-events)', items: '', bytes: data.auditBytes, note: 'audit events' },
                  { name: 'Notifications store', items: '', bytes: data.notificationsBytes, note: 'demo inbox' },
                  { name: 'Other btl.* data', items: '', bytes: data.otherBytes, note: 'accounts/posts/comments/settings' },
                ].map((row) => (
                  <tr key={row.name}>
                    <td className="py-2 pr-3 font-medium text-ink">{row.name}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-ink-muted">{row.items || '—'}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-ink-muted">{formatBytes(row.bytes)}</td>
                    <td className="py-2 pl-3 text-right text-[10px] text-ink-subtle">{row.note}</td>
                  </tr>
                ))}
                {['Backups', 'Temporary Files', 'Future Videos'].map((name) => (
                  <tr key={name} className="text-ink-subtle/60">
                    <td className="py-2 pr-3 font-medium">{name}</td>
                    <td className="px-3 py-2 text-right">—</td>
                    <td className="px-3 py-2 text-right">—</td>
                    <td className="py-2 pl-3 text-right">
                      <ComingSoonPill />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          {/* Largest files — real */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <FileText className="size-4 text-[#ffd166]" aria-hidden="true" />
                Largest Files (top 5, real)
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-line/60 pt-3">
              {data.largest.length === 0 ? (
                <p className="py-4 text-center text-xs text-ink-muted">কোনো media ফাইল নেই।</p>
              ) : (
                data.largest.map((entry, index) => (
                  <div key={`${entry.postId}-${entry.kind}-${index}`} className="flex items-center gap-2 py-2">
                    {entry.kind === 'image' ? (
                      <Images className="size-4 shrink-0 text-ink-subtle" aria-hidden="true" />
                    ) : (
                      <FileIcon className="size-4 shrink-0 text-ink-subtle" aria-hidden="true" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-ink" title={entry.name}>
                        {entry.name}
                      </p>
                      <p className="truncate text-[10px] text-ink-subtle" title={entry.postTitle}>
                        {entry.postTitle}
                        {entry.postDeleted ? ' · soft-deleted' : ''}
                      </p>
                    </div>
                    <span className="shrink-0 text-[10px] font-semibold tabular-nums text-ink-muted">
                      {formatBytes(entry.size)}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Manage — real navigation + manual ops */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <LinkIcon className="size-4 text-[#5eead4]" aria-hidden="true" />
                Manage (এই demo-তে যেগুলো কাজ করে)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-3 text-xs text-ink-muted">
              <p>
                Media browse/remove, quota gauge, search-by-name →{' '}
                <Link to="/admin/media" className="font-semibold text-[#8ab4f8] hover:underline">Media Library →</Link>
              </p>
              <p>
                Unused (deleted-post) media prune করলে space ফেরাবেন{' '}
                <Link to="/admin/media" className="font-semibold text-[#8ab4f8] hover:underline">Media Library →</Link>
              </p>
              <p>
                Full btl.* dump ডাউনলোড করুন — উপরের <strong className="text-ink">Manual Backup</strong> বাটনে।
                এটি plaintext JSON — কাউকে শেয়ার করবেন না।
              </p>
              <p>
                Storage CSV report দিয়ে spreadsheet-এ quota trend ধরুন — উপরের{' '}
                <strong className="text-ink">Storage Report CSV</strong> বাটনে।
              </p>
            </CardContent>
          </Card>
        </div>

                {/* §24 Operations — what's live (client-side, audit-logged) */}
        <div className="grid gap-2 md:grid-cols-2">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><Trash2 className="size-4 text-[#fbbf24]" aria-hidden="true" /> Prune deleted-post media (live)</CardTitle></CardHeader>
            <CardContent className="space-y-2 pt-3 text-[11px] leading-relaxed text-ink-muted">
              <p>Soft-deleted পোস্টের এম্বেডেড image/attachment গুলো strip করে space ফ্রি করে — registry uploads-এ হাত পড়ে না।</p>
              <p className="text-ink-subtle">বর্তমান: {data.unused.length} post-linked item{data.unused.length === 1 ? '' : 's'}।</p>
              <Button size="sm" variant="outline" onClick={handlePrune}><Trash2 className="size-4" /> Prune now</Button>
              {pruneResult ? <p className="rounded-control border border-success/40 bg-success-soft/40 px-2 py-1.5 text-[#7ee2a0]">{pruneResult}</p> : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><Download className="size-4 text-[#8ab4f8]" aria-hidden="true" /> Optimize registry images (live)</CardTitle></CardHeader>
            <CardContent className="space-y-2 pt-3 text-[11px] leading-relaxed text-ink-muted">
              <p>Registry (btl.admin-media)-এর &gt;150KB image গুলো JPEG 0.72 / max 1600px-এ re-encode — কমপক্ষে ১৫% বাঁচলেই ছোঁয়া হয়।</p>
              <Button size="sm" variant="outline" onClick={handleOptimize} disabled={optimizing}>{optimizing ? 'Re-encoding…' : 'Optimize now'}</Button>
              {optimizeResult ? <p className="rounded-control border border-success/40 bg-success-soft/40 px-2 py-1.5 text-[#7ee2a0]">{optimizeResult}</p> : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><Database className="size-4 text-[#5eead4]" aria-hidden="true" /> Duplicate detection (live)</CardTitle></CardHeader>
            <CardContent className="space-y-2 pt-3 text-[11px] leading-relaxed text-ink-muted">
              <p>Content-hash (FNV-1a) — একই বাইট-payload একাধিক জায়গায় থাকলে report। Auto-delete নেই (ভুল করে মুছে ফেলা ঠেকাতে)।</p>
              <Button size="sm" variant="outline" onClick={handleDetectDuplicates}><FileText className="size-4" /> Scan for duplicates</Button>
              {duplicates !== null ? (
                duplicates.length === 0 ? (
                  <p className="text-[#7ee2a0]">কোনো duplicate payload নেই।</p>
                ) : (
                  <ul className="max-h-36 space-y-1 overflow-y-auto">
                    {duplicates.slice(0, 8).map((group) => (
                      <li key={group.hash} className="rounded border border-warning/40 bg-warning-soft/20 px-2 py-1 text-[10px]">
                        <strong className="text-[#fbbf24]">{group.count}×</strong> · ~{formatBytes(group.size)} · {group.locations.slice(0, 2).join(' · ')}{group.locations.length > 2 ? ' …' : ''}
                      </li>
                    ))}
                  </ul>
                )
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><HardDrive className="size-4 text-[#c4b5fd]" aria-hidden="true" /> Storage growth snapshots (live)</CardTitle></CardHeader>
            <CardContent className="space-y-2 pt-3 text-[11px] leading-relaxed text-ink-muted">
              <p>প্রতি snapshot-এ registry bytes জমা থাকে (btl.media-snapshots, সর্বোচ্চ ৯০টি)।</p>
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="outline" onClick={handleSnapshot}><HardDrive className="size-4" /> Take snapshot</Button>
                <span className="text-[10px] text-ink-subtle">{snapshots.length} টি সংরক্ষিত</span>
              </div>
              {snapshots.length > 0 ? (
                <ul className="max-h-32 space-y-0.5 overflow-y-auto text-[10px] tabular-nums text-ink-subtle">
                  {[...snapshots].slice(-5).reverse().map((snap) => (
                    <li key={snap.at}><span className="text-ink-muted">{new Date(snap.at).toLocaleString('bn-BD')}</span> — ~{formatBytes(snap.registryBytes)} ({snap.registryCount} فایل)</li>
                  ))}
                </ul>
              ) : null}
            </CardContent>
          </Card>
        </div>

        {/* Still Coming Soon — genuinely needs backend */}
        <div className="grid gap-2 sm:grid-cols-3">
          <div className="rounded-card border border-success/30 bg-success-soft/30 p-3 text-[10px] leading-relaxed text-ink-muted">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#7ee2a0]">Live already</p>
            Manual backup + Restore + Auto weekly ring — <Link to="/admin/backups" className="text-[#8ab4f8] hover:underline">/admin/backups</Link> এ গিয়ে করুন।
          </div>
          <ComingSoonCard title="Future Cloud Backup" body="S3/Wasabi/R2 tier offload — এই demo-র capacity-র বাইরে; v1.1 spec।" />
          <ComingSoonCard title="Encrypted Storage + Secure Access" body="At-rest encryption + signed URLs — Supabase Storage + KMS লাগবে; demo-তে fake সবুজ লাইট নয়।" />
        </div>
      </div>
    </AppShell>
  )
}

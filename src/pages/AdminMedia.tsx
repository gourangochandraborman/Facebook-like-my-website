/*
 * 14_Admin_CMS.md §17 — Media Library (full asset manager, local-first).
 * Real operations: standalone uploads (validated + compressed + dimensioned),
 * folder moves, rename, replace, archive/restore, scan, bulk select/move/
 * download/scan/delete, storage-quota + largest-files + unused tracking.
 * Two sources merge here: registry uploads (btl.admin-media) and post assets.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CheckSquare,
  Copy,
  Download,
  File as FileIcon,
  FileArchive,
  FileText,
  FolderOpen,
  Images,
  Pencil,
  RefreshCcw,
  Search,
  ShieldCheck,
  Trash2,
  X,
  Archive,
  FolderInput,


} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Field, Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Modal } from '@/components/ui/modal'
import { EmptyState } from '@/components/ui/state'
import { postStore, removePostMediaItem } from '@/lib/demo-store'
import {
  buildCatalog,
  catalogFolderCounts,
  createUpload,
  replaceUpload,
  scanUpload,
  logScan,
  setOverride,
  type CatalogEntry,
  type MediaFolder,
} from '@/lib/media-library'
import { formatBytes, localStorageUsageBytes } from '@/lib/media'
import { cn, formatRelativeTime } from '@/lib/utils'
import { ComingSoonPill } from '@/components/ui/coming-soon'
import type { Post } from '@/types'

type Filter =
  | 'all' | 'image' | 'document' | 'large' | 'recent' | 'unused'
  | 'archived' | 'upload'
const FILTERS = [
  { id: 'all', label: 'All Files' },
  { id: 'image', label: 'Images' },
  { id: 'document', label: 'Documents' },
  { id: 'large', label: 'Large (>256KB)' },
  { id: 'recent', label: 'Recent (30d)' },
  { id: 'unused', label: 'Unused' },
  { id: 'archived', label: 'Archived' },
  { id: 'upload', label: 'Uploads' },
] as const

const FOLDERS: Array<{ id: MediaFolder; label: string }> = [
  { id: 'uploads', label: 'Uploads' },
  { id: 'avatars', label: 'Avatars' },
  { id: 'covers', label: 'Covers' },
  { id: 'documents', label: 'Documents' },
  { id: 'archive', label: 'Archive' },
]

const LARGE_FILE_BYTES = 256 * 1024
const RECENT_WINDOW_MS = 30 * 86_400_000
const DEMO_QUOTA_BYTES = 4.2 * 1024 * 1024

function attachmentIcon(name: string) {
  const ext = name.split('.').pop()?.toLowerCase() ?? ''
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return FileArchive
  if (['txt', 'md', 'csv', 'json', 'log', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'].includes(ext)) return FileText
  return FileIcon
}

export default function AdminMediaPage() {
  const { user } = useAuth()
  const [posts, setPosts] = useState<Post[]>(() => postStore.list())
  const [filter, setFilter] = useState<Filter>('all')
  const [folder, setFolder] = useState<MediaFolder | 'all'>('all')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [flash, setFlash] = useState<string | null>(null)
  const [scanStates, setScanStates] = useState<Record<string, 'clean' | 'suspicious' | 'scanning'>>({})

  const [renameTarget, setRenameTarget] = useState<CatalogEntry | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [moveTarget, setMoveTarget] = useState<CatalogEntry | null>(null)
  const [moveFolder, setMoveFolder] = useState<MediaFolder>('uploads')
  const [bulkMoveOpen, setBulkMoveOpen] = useState(false)
  const [bulkMoveFolder, setBulkMoveFolder] = useState<MediaFolder>('documents')
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<CatalogEntry | null>(null)

  const replaceRef = useRef<HTMLInputElement>(null)

  // Re-read after every mutation
  const [registryVersion, setRegistryVersion] = useState(0)
  const refresh = () => setRegistryVersion((v) => v + 1)

  useEffect(() => {
    if (!flash) return
    const t = window.setTimeout(() => setFlash(null), 3400)
    return () => window.clearTimeout(t)
  }, [flash])

  const catalog = useMemo(() => buildCatalog(posts), [posts, registryVersion])
  const folderCounts = useMemo(() => catalogFolderCounts(catalog), [catalog])
  const postUsedIds = useMemo(
    () => new Set(posts.filter((p) => !p.deletedAt).map((p) => p.id)),
    [posts],
  )

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return catalog.filter((entry) => {
      if (filter === 'image' && entry.kind !== 'image') return false
      if (filter === 'document' && entry.kind === 'image') return false
      if (filter === 'large' && entry.size < LARGE_FILE_BYTES) return false
      if (filter === 'recent' && Date.now() - new Date(entry.createdAt).getTime() > RECENT_WINDOW_MS) return false
      if (filter === 'unused') {
        const postDeleted = entry.postId ? !postUsedIds.has(entry.postId) : false
        if (!postDeleted) return false
      }
      if (filter === 'archived') {
        if (!entry.archivedAt) return false
      }
      if (filter === 'upload') {
        if (!entry.id.startsWith('upload:')) return false
      }
      if (folder !== 'all' && entry.folder !== folder) return false
      if (!needle) return true
      const hay = [entry.name, entry.postTitle ?? '', entry.mime, entry.kind, entry.folder]
        .join(' ')
        .toLowerCase()
      return hay.includes(needle)
    })
  }, [catalog, filter, folder, query, postUsedIds])

  const totals = useMemo(() => {
    const images = catalog.filter((e) => e.kind === 'image')
    const documents = catalog.filter((e) => e.kind !== 'image')
    const bytes = catalog.reduce((sum, e) => sum + e.size, 0)
    const registryBytes = catalog
      .filter((e) => e.id.startsWith('upload:'))
      .reduce((sum, e) => sum + e.size, 0)
    const quotaPercent = Math.min(100, Math.round((localStorageUsageBytes() / DEMO_QUOTA_BYTES) * 100))
    return {
      images: images.length,
      documents: documents.length,
      bytes,
      registryBytes,
      quotaPercent,
      archived: catalog.filter((e) => Boolean(e.archivedAt)).length,
    }
  }, [catalog, registryVersion])

  const toggleSelect = (id: string) =>
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  const toggleSelectAll = () => {
    setSelected((current) => {
      const all = visible.every((e) => current.has(e.id))
      const next = new Set(current)
      for (const e of visible) {
        if (all) next.delete(e.id); else next.add(e.id)
      }
      return next
    })
  }

  const downloadEntry = (entry: CatalogEntry) => {
    if (!entry.dataUrl) { setFlash('ডাউনলোড সম্ভব নয় — ডেটা URI অনুপস্থিত'); return }
    const anchor = document.createElement('a')
    anchor.href = entry.dataUrl
    anchor.download = entry.name
    anchor.click()
  }
  const downloadAllSelected = () => {
    const items = visible.filter((e) => selected.has(e.id))
    for (const item of items) downloadEntry(item)
    setFlash(`${items.length}টি ফাইল ডাউনলোড হয়েছে`)
    setSelected(new Set())
  }
  const copyUrl = async (entry: CatalogEntry) => {
    if (!entry.dataUrl) { setFlash('URL নেই'); return }
    try {
      await navigator.clipboard.writeText(entry.dataUrl)
      setFlash('URL কপি হয়েছে')
    } catch {
      setFlash('ক্লিপবোর্ডে কপি ব্যর্থ হয়েছে')
    }
  }
  const openRename = (entry: CatalogEntry) => {
    setRenameValue(entry.name)
    setRenameTarget(entry)
  }
  const saveRename = () => {
    if (!renameTarget || !renameValue.trim()) return
    setOverride(renameTarget.id, { name: renameValue.trim(), originalName: renameValue.trim() })
    setRenameTarget(null)
    refresh()
    setFlash('নাম পরিবর্তন হয়েছে (audit-logged)')
  }
  const saveMove = () => {
    if (!moveTarget) return
    setOverride(moveTarget.id, { folder: moveFolder })
    setMoveTarget(null)
    refresh()
    setFlash('ফোল্ডারে সরানো হয়েছে')
  }
  const toggleArchive = (entry: CatalogEntry) => {
    if (entry.archivedAt) {
      setOverride(entry.id, { archivedAt: undefined })
      setFlash('রিস্টোর হয়েছে')
    } else {
      setOverride(entry.id, { archivedAt: new Date().toISOString() })
      setFlash('আর্কাইভ হয়েছে')
    }
    refresh()
  }
  const deleteEntry = () => {
    if (!deleteTarget) return
    if (deleteTarget.id.startsWith('post:')) {
      const parts = deleteTarget.id.split(':')
      const ok = removePostMediaItem(parts[1], parts[2] as 'image' | 'attachment', Number(parts[3]), { id: user?.id ?? 'admin', name: user?.name ?? 'Admin' })
      if (!ok) setFlash('মুছতে ব্যর্থ হয়েছে')
    } else {
      // Registry delete — read-modify-write the store
      const raw = window.localStorage.getItem('btl.admin-media')
      const rows = raw ? (JSON.parse(raw) as Array<{ id: string }>) : []
      const filtered = rows.filter((r) => r.id !== deleteTarget.id)
      window.localStorage.setItem('btl.admin-media', JSON.stringify(filtered))
      refresh()
      setFlash('মিডিয়া মুছে ফেলা হয়েছে')
    }
    setPosts(postStore.list())
    setDeleteTarget(null)
  }
  const bulkDelete = () => {
    const ids = [...selected]
    const grouped = new Map<string, Array<{ id: string; kind: string; index: number }>>()
    for (const id of ids) {
      if (id.startsWith('post:')) {
        const parts = id.split(':')
        const bucket = grouped.get(`${parts[1]}::${parts[2]}`) ?? []
        bucket.push({ id, kind: parts[2], index: Number(parts[3]) })
        grouped.set(`${parts[1]}::${parts[2]}`, bucket)
      }
    }
    let removed = 0
    for (const bucket of grouped.values()) {
      for (const item of [...bucket].sort((a, b) => b.index - a.index)) {
        if (removePostMediaItem(item.id, item.kind as 'image' | 'attachment', item.index, { id: user?.id ?? 'admin', name: user?.name ?? 'Admin' })) removed += 1
      }
    }
    const remaining = ids.filter((id) => !id.startsWith('post:'))
    if (remaining.length) {
      const raw = window.localStorage.getItem('btl.admin-media')
      const rows = raw ? (JSON.parse(raw) as Array<{ id: string }>) : []
      window.localStorage.setItem('btl.admin-media', JSON.stringify(rows.filter((r) => !remaining.includes(r.id))))
      removed += remaining.length
    }
    setPosts(postStore.list())
    refresh()
    setSelected(new Set())
    setFlash(`${removed} items deleted`)
  }
  const bulkMove = () => {
    const ids = [...selected]
    for (const id of ids) setOverride(id, { folder: bulkMoveFolder })
    setBulkMoveOpen(false)
    refresh()
    setSelected(new Set())
    setFlash('ফোল্ডারে সরানো হয়েছে')
  }
  const bulkScan = async () => {
    const ids = [...selected]
    const next: typeof scanStates = { ...scanStates }
    for (const id of ids) {
      const entry = catalog.find((e) => e.id === id)
      if (!entry?.dataUrl) continue
      next[id] = 'scanning'
      setScanStates(next)
      try {
        const blob = await fetch(entry.dataUrl).then((r) => r.blob())
        const file = new File([blob], entry.name, { type: entry.mime })
        const result = await scanUpload(file)
        next[id] = result.ok ? (result as { status: 'clean' | 'suspicious' }).status : 'suspicious'
        if (user && result.ok) logScan(entry.name, result, { id: user.id, name: user.name })
      } catch {
        next[id] = 'suspicious'
      }
      setScanStates({ ...next })
    }
    setFlash('স্ক্যান সম্পন্ন (audit-logged)')
  }
  const exportRegistry = () => {
    const rows = catalog.filter((e) => e.id.startsWith('upload:')).map((entry) => ({
      id: entry.id, name: entry.name, mime: entry.mime, size: entry.size,
      width: entry.width, height: entry.height, folder: entry.folder,
      createdAt: entry.createdAt,
    }))
    const blob = new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `btl-media-registry-${new Date().toISOString().slice(0, 10)}.json`
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
    setFlash('Registry JSON এক্সপোর্ট হয়েছে')
  }
  const onFilePicked = async (file: File | undefined) => {
    if (!file || !user) return
    const result = await createUpload(file, 'uploads', { id: user.id, name: user.name })
    if (result.ok) {
      refresh()
      setFlash(`${result.entry.name} আপলোড হয়েছে`)
    } else setFlash(result.error)
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl space-y-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
            <Images className="size-5 text-[#8ab4f8]" /> মিডিয়া লাইব্রেরি
          </h1>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-ink-subtle">
            Standalone uploads (btl.admin-media) + posts-এ এম্বেডেড সব মিডিয়া — rename, folder move, archive/restore, replace, scan, bulk ops।
          </p>
        </div>

        {flash ? (
          <div role="status" className="animate-fade-in rounded-control border border-success/40 bg-success-soft px-4 py-2.5 text-sm text-[#7ee2a0]">
            {flash}
          </div>
        ) : null}

        {/* Stat strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
          {[
            { label: 'Total files', value: catalog.length },
            { label: 'Images', value: totals.images },
            { label: 'Documents', value: totals.documents },
            { label: 'Uploads', value: folderCounts.uploads },
            { label: 'Total size', value: formatBytes(totals.bytes) },
            { label: 'Archived', value: totals.archived },
          ].map((s) => (
            <div key={s.label} className="rounded-card border border-line/70 bg-surface p-4">
              <p className="text-2xl font-bold tabular-nums text-ink">{s.value}</p>
              <p className="mt-0.5 text-[10px] text-ink-subtle">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Quota bar */}
        <Card>
          <CardContent className="flex flex-wrap items-center gap-3 pt-4 text-xs text-ink-muted">
            <span className="font-semibold text-ink">localStorage quota</span>
            <div className="h-2 min-w-48 flex-1 overflow-hidden rounded-full bg-surface-hover">
              <div className={cn('h-full rounded-full', totals.quotaPercent > 80 ? 'bg-danger' : 'bg-success')} style={{ width: `${Math.max(totals.quotaPercent, 3)}%` }} />
            </div>
            <span>{totals.quotaPercent}% ব্যবহার (~4.2 MB)</span>
            <Button variant="ghost" size="sm" onClick={exportRegistry}><Download className="size-4" /> Registry JSON</Button>
            <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-control border border-brand/40 bg-brand-soft/20 px-3 text-[11px] font-semibold text-[#8ab4f8] transition-colors hover:border-brand">
              <FolderInput className="size-4" /> Upload
              <input type="file" accept="image/*,application/pdf,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.zip" className="hidden" onChange={(e) => onFilePicked(e.target.files?.[0])} />
            </label>
          </CardContent>
        </Card>

        {/* Filters + folder */}
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}
              className={cn('cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors',
                filter === id ? 'border-brand bg-brand text-white' : 'border-line text-ink-muted hover:border-brand/50 hover:text-ink')}>
              {label}
            </button>
          ))}
          <Select value={folder} onChange={(e) => setFolder(e.target.value as MediaFolder | 'all')} aria-label="Folder filter" className="h-8 min-w-[130px] text-[11px]">
            <option value="all">All folders</option>
            {FOLDERS.map((f) => <option key={f.id} value={f.id}>{f.label} ({folderCounts[f.id]})</option>)}
          </Select>
          {visible.length > 0 ? (
            <button
              type="button"
              onClick={toggleSelectAll}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-control border border-line px-3 text-[10px] font-semibold text-ink-muted transition-colors hover:border-brand/50 hover:text-ink"
              aria-pressed={visible.every((e) => selected.has(e.id))}
            >
              {visible.every((e) => selected.has(e.id)) ? 'Clear all' : `Select all (${visible.length})`}
            </button>
          ) : null}
          <div className="flex min-w-48 flex-1 items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1">
            <Search className="size-3.5 shrink-0 text-ink-subtle" />
            <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="নাম, MIME, পোস্ট…" aria-label="Search media" className="w-full bg-transparent text-[11px] text-ink outline-none placeholder:text-ink-subtle" />
            {query ? <button type="button" onClick={() => setQuery('')} aria-label="Clear"><X className="size-3.5 text-ink-subtle hover:text-ink" /></button> : null}
          </div>
        </div>

        {/* Bulk bar */}
        {selected.size > 0 ? (
          <div className="flex animate-fade-in flex-wrap items-center gap-2 rounded-control border border-brand/40 bg-brand-soft/10 px-3 py-2">
            <CheckSquare className="size-4 text-[#8ab4f8]" />
            <span className="text-xs font-semibold">{selected.size} selected</span>
            <div className="ml-auto flex flex-wrap gap-1.5">
              <Button variant="outline" size="sm" onClick={downloadAllSelected}><Download className="size-4" /> Download</Button>
              <Button variant="outline" size="sm" onClick={bulkScan}><ShieldCheck className="size-4" /> Scan</Button>
              <Button variant="outline" size="sm" onClick={() => setBulkMoveOpen(true)}><FolderInput className="size-4" /> Move</Button>
              <Button variant="danger" size="sm" onClick={bulkDelete}><Trash2 className="size-4" /> Delete</Button>
              <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())}>Clear</Button>
            </div>
          </div>
        ) : null}

        {/* Grid */}
        {visible.length === 0 ? (
          <EmptyState icon={Images} title="কোনো মিডিয়া নেই" body="এই ফিল্টারে কোনো ফাইল মেলেনি।" />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visible.map((entry) => {
              const Icon = attachmentIcon(entry.name)
              const isRegistry = entry.id.startsWith('upload:')
              const scanState = scanStates[entry.id]
              return (
                <li key={entry.id} className={cn('overflow-hidden rounded-card border border-line/70 bg-surface', entry.archivedAt && 'border-warning/40 opacity-80')}>
                  {entry.kind === 'image' && entry.dataUrl ? (
                    <img src={entry.dataUrl} alt={entry.name} loading="lazy" className="aspect-[4/3] w-full border-b border-line/70 bg-[#101012] object-contain" />
                  ) : (
                    <div className="flex aspect-[4/3] w-full items-center justify-center border-b border-line/70 bg-surface-raised">
                      <Icon className="size-12 text-ink-subtle" />
                    </div>
                  )}
                  <div className="space-y-1.5 p-3 text-xs">
                    <div className="flex items-start gap-2">
                      <input type="checkbox" className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[#1877f2]" aria-label={`Select ${entry.name}`} checked={selected.has(entry.id)} onChange={() => toggleSelect(entry.id)} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-ink" title={entry.name}>{entry.name}</p>
                        <p className="truncate text-[10px] text-ink-subtle" title={entry.postTitle ?? ''}>
                          {isRegistry ? 'Uploaded' : (entry.postTitle ?? 'Attached to post')} · {formatRelativeTime(entry.createdAt)}
                        </p>
                      </div>
                    </div>
                    <p className="text-[10px] tabular-nums text-ink-subtle">
                      {formatBytes(entry.size)}{entry.width ? ` · ${entry.width}×${entry.height}` : ''} · {entry.mime}
                    </p>
                    <div className="flex flex-wrap items-center gap-1">
                      <Badge tone={entry.kind === 'image' ? 'info' : 'neutral'}>{entry.kind === 'image' ? 'Image' : 'Doc'}</Badge>
                      <Badge tone="outline">{entry.folder}</Badge>
                      {isRegistry ? <Badge tone="info">Upload</Badge> : null}
                      {entry.archivedAt ? <Badge tone="warning">Archived</Badge> : null}
                      {scanState === 'clean' && <Badge tone="success">✓ Scan</Badge>}
                      {scanState === 'suspicious' && <Badge tone="danger">⚠ Scan</Badge>}
                    </div>
                    <div className="flex flex-wrap items-center gap-1 pt-1">
                      <Button variant="ghost" size="sm" title="Rename" onClick={() => openRename(entry)} aria-label="Rename"><Pencil className="size-4" /></Button>
                      <Button variant="ghost" size="sm" title="Move to folder" onClick={() => { setMoveFolder(entry.folder); setMoveTarget(entry) }} aria-label="Move"><FolderOpen className="size-4" /></Button>
                      <Button variant="ghost" size="sm" title={entry.archivedAt ? 'Restore' : 'Archive'} onClick={() => toggleArchive(entry)} aria-label={entry.archivedAt ? 'Restore' : 'Archive'}>{entry.archivedAt ? <RefreshCcw className="size-4" /> : <Archive className="size-4" />}</Button>
                      {isRegistry ? (
                        <>
                          <Button variant="ghost" size="sm" title="Replace file" onClick={() => { setReplaceTargetId(entry.id); replaceRef.current?.click() }} aria-label="Replace"><RefreshCcw className="size-4" /></Button>
                        </>
                      ) : null}
                      <Button variant="ghost" size="sm" title="Copy URL" onClick={() => copyUrl(entry)} aria-label="Copy URL"><Copy className="size-4" /></Button>
                      <Button variant="ghost" size="sm" title="Download" onClick={() => downloadEntry(entry)} aria-label="Download"><Download className="size-4" /></Button>
                      {entry.postId ? (
                        <a href={`/feed?post=${entry.postId}`} className="inline-flex h-8 items-center rounded-control border border-line px-2 text-[10px] font-semibold text-[#8ab4f8] hover:underline" title="Open post">
                          <FileText className="size-3" />
                        </a>
                      ) : null}
                      <Button variant="ghost" size="sm" title="Delete" onClick={() => setDeleteTarget(entry)} aria-label="Delete" className="text-[#ff9aa9]"><Trash2 className="size-4" /></Button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}

        {/* Footer note */}
        <p className="flex flex-wrap items-center justify-center gap-2 text-center text-[10px] text-ink-subtle">
          <ComingSoonPill /> Uploads capped by localStorage quota. Production: Supabase Storage + CDN + thumbnail pipeline.
        </p>
      </div>

      <input ref={replaceRef} type="file" accept="application/pdf,.pdf,image/*,*/*" className="hidden" onChange={async (e) => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file || !replaceTargetId || !user) return
        const result = await replaceUpload(replaceTargetId, file, { id: user.id, name: user.name })
        if (result.ok) { refresh(); setFlash('ফাইল রিপ্লেস হয়েছে') } else setFlash(result.error)
        setReplaceTargetId(null)
      }} />

      {/* Rename modal */}
      <Modal open={renameTarget !== null} onClose={() => setRenameTarget(null)} title="Rename" footer={<>
        <Button variant="ghost" onClick={() => setRenameTarget(null)}>Cancel</Button>
        <Button onClick={saveRename}>Save</Button>
      </>}>
        <Field label="Name" htmlFor="rename-media">
          <Input id="rename-media" value={renameValue} onChange={(e) => setRenameValue(e.target.value)} autoFocus maxLength={140} placeholder="নতুন নাম" />
        </Field>
      </Modal>

      {/* Move modal */}
      <Modal open={moveTarget !== null} onClose={() => setMoveTarget(null)} title="Move to folder" footer={<>
        <Button variant="ghost" onClick={() => setMoveTarget(null)}>Cancel</Button>
        <Button onClick={saveMove}>Move</Button>
      </>}>
        <div className="grid grid-cols-3 gap-2">
          {FOLDERS.map((f) => (
            <button key={f.id} type="button" aria-pressed={moveFolder === f.id} onClick={() => setMoveFolder(f.id)}
              className={cn('cursor-pointer rounded-control border px-3 py-3 text-xs font-semibold transition-colors', moveFolder === f.id ? 'border-brand bg-brand-soft/30 text-[#8ab4f8]' : 'border-line text-ink-muted hover:border-brand/50 hover:text-ink')}>
              <FolderOpen className="mx-auto mb-1 size-4" />{f.label}
            </button>
          ))}
        </div>
      </Modal>

      {/* Bulk move modal */}
      <Modal open={bulkMoveOpen} onClose={() => setBulkMoveOpen(false)} title="Move selected to folder" footer={<>
        <Button variant="ghost" onClick={() => setBulkMoveOpen(false)}>Cancel</Button>
        <Button onClick={bulkMove}>Move {selected.size}</Button>
      </>}>
        <div className="grid grid-cols-3 gap-2">
          {FOLDERS.map((f) => (
            <button key={f.id} type="button" aria-pressed={bulkMoveFolder === f.id} onClick={() => setBulkMoveFolder(f.id)}
              className={cn('cursor-pointer rounded-control border px-3 py-3 text-xs font-semibold transition-colors', bulkMoveFolder === f.id ? 'border-brand bg-brand-soft/30 text-[#8ab4f8]' : 'border-line text-ink-muted hover:border-brand/50 hover:text-ink')}>
              <FolderOpen className="mx-auto mb-1 size-4" />{f.label}
            </button>
          ))}
        </div>
      </Modal>

      {/* Delete target modal */}
      <Modal open={deleteTarget !== null} onClose={() => setDeleteTarget(null)} title="Delete media?" footer={<>
        <Button variant="ghost" onClick={() => setDeleteTarget(null)}>Cancel</Button>
        <Button variant="danger" onClick={deleteEntry}><Trash2 className="size-4" /> Delete</Button>
      </>} description={`সতর্কবার্তা: "${deleteTarget?.name ?? ''}" permanently মুছে যাবে — post-এর standalone রা হলে images/attachments মুছে যাবে।`}>
        <p className="text-xs leading-relaxed text-ink-muted">এই অপারেশনটি audit-logged এবং reversible নয়।</p>
      </Modal>
    </AppShell>
  )
}

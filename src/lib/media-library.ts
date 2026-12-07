/**
 * Admin Media Registry (spec §17) — real, client-side operations on the
 * media catalog: standalone uploads, overrides (rename / folder move /
 * archive), virus-scan via magic-byte sniffing.
 *
 * Two sources co-exist:
 *   - Derived entries from post attachments/images (sourceId = post:<id>:<kind>:<index>)
 *   - Registry uploads written to `btl.admin-media` (sourceId = upload:<uuid>)
 *
 * Overrides keyed by sourceId keep renames/moves/archives durable without
 * mutating post payloads. Bytes live either in the post (embedded) or in
 * the registry (standalone uploads).
 */
import { compressImage, sniffImageMagic, validateFile, extensionOf } from '@/lib/media'
import { postStore } from '@/lib/demo-store'
import { logSecurityEvent } from '@/lib/demo-store'
import type { Post } from '@/types'

export type MediaFolder = 'uploads' | 'avatars' | 'covers' | 'documents' | 'archive'

export interface MediaOverride {
  /** Item id: `upload:<uuid>` or `post:<postId>:<kind>:<index>` */
  id: string
  name?: string
  folder?: MediaFolder
  archivedAt?: string
  /** Original upload name, preserved for exports/restore */
  originalName?: string
}

interface RegistryRow extends MediaOverride {
  id: string
  kind: 'image' | 'document'
  name: string
  mime: string
  size: number
  dataUrl: string
  width: number
  height: number
  folder: MediaFolder
  createdAt: string
  uploadedBy: string
  /** If this replace-replaced an existing post-derived asset, link back. */
  replacesId?: string
}

const OVERRIDES_KEY = 'btl.media-overrides'
const REGISTRY_KEY = 'btl.admin-media'
const DEFAULT_FOLDER: MediaFolder = 'uploads'

function readOverridesList(): MediaOverride[] {
  try {
    const raw = window.localStorage.getItem(OVERRIDES_KEY)
    const parsed = raw ? (JSON.parse(raw) as MediaOverride[]) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function readRegistry(): RegistryRow[] {
  try {
    const raw = window.localStorage.getItem(REGISTRY_KEY)
    const parsed = raw ? (JSON.parse(raw) as RegistryRow[]) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveRegistry(rows: RegistryRow[]): void {
  try {
    window.localStorage.setItem(REGISTRY_KEY, JSON.stringify(rows))
  } catch {
    /* quota — surfaced to the caller via fewer bytes later */
    throw new Error('localStorage quota exceeded — remove some media or free space.')
  }
}

function saveOverrides(rows: MediaOverride[]): void {
  try {
    window.localStorage.setItem(OVERRIDES_KEY, JSON.stringify(rows))
  } catch {
    /* best effort */
  }
}

export function readRegistryItems(): RegistryRow[] {
  return readRegistry()
}

/** Upsert-merge one override (name/folder/archivedAt). */
export function setOverride(itemId: string, patch: Partial<MediaOverride>): void {
  const rows = readOverridesList()
  const existing = rows.find((row) => row.id === itemId)
  const next: MediaOverride = {
    ...existing,
    ...patch,
    id: itemId,
  }
  const out = existing
    ? rows.map((row) => (row.id === itemId ? next : row))
    : [...rows, next]
  saveOverrides(out)
}

const applyToStream = <T extends { id: string; name: string; folder?: MediaFolder; archivedAt?: string }>(
  item: T,
  overrides: MediaOverride[],
): T => {
  const o = overrides.find((r) => r.id === item.id)
  if (!o) return item
  return {
    ...item,
    name: o.name ?? item.name,
    folder: o.folder ?? item.folder ?? DEFAULT_FOLDER,
    archivedAt: o.archivedAt ?? item.archivedAt,
  }
}

export interface CatalogEntry {
  id: string
  sourceId: string
  kind: 'image' | 'document' | 'attachment'
  name: string
  mime: string
  size: number
  dataUrl?: string
  width?: number
  height?: number
  folder: MediaFolder
  archivedAt?: string
  postId?: string
  postTitle?: string
  createdAt: string
  uploadedBy?: string
}

export function buildCatalog(posts: Post[]): CatalogEntry[] {
  const overrides = readOverridesList()
  const catalog: CatalogEntry[] = []

  // 1) Registry uploads (source-of-truth entries)
  for (const row of readRegistry()) {
    catalog.push(
      applyToStream(
        {
          id: row.id,
          sourceId: row.id,
          kind: row.kind,
          name: row.name,
          mime: row.mime,
          size: row.size,
          dataUrl: row.dataUrl,
          width: row.width,
          height: row.height,
          folder: row.folder,
          createdAt: row.createdAt,
          uploadedBy: row.uploadedBy,
        },
        overrides,
      ),
    )
  }

  // 2) Derived from posts (images + attachments)
  for (const post of posts) {
    ;(post.imageUrls ?? []).forEach((url, index) => {
      const id = `post:${post.id}:image:${index}`
      catalog.push(
        applyToStream(
          {
            id,
            sourceId: id,
            kind: 'image',
            name: `${post.id}-image-${index + 1}.${(url.match(/image\/(\w+)/)?.[1] ?? 'jpeg')}`,
            mime: url.match(/^data:([^;,]+)/)?.[1] ?? 'image/jpeg',
            size: Math.round((url.length * 3) / 4),
            dataUrl: url,
            folder: 'uploads',
            postId: post.id,
            postTitle: post.title,
            createdAt: post.createdAt,
          },
          overrides,
        ),
      )
    })
    ;(post.attachments ?? []).forEach((att, index) => {
      const id = `post:${post.id}:attachment:${index}`
      catalog.push(
        applyToStream(
          {
            id,
            sourceId: id,
            kind: 'document' as const,
            name: att.name,
            mime: att.mimeType ?? 'application/octet-stream',
            size: att.size,
            dataUrl: att.dataUrl,
            folder: 'documents',
            postId: post.id,
            postTitle: post.title,
            createdAt: post.createdAt,
          },
          overrides,
        ),
      )
    })
  }
  return catalog.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function catalogFolderCounts(catalog: CatalogEntry[]): Record<MediaFolder, number> {
  const counts: Record<MediaFolder, number> = { uploads: 0, avatars: 0, covers: 0, documents: 0, archive: 0 }
  for (const item of catalog) counts[item.folder] += 1
  return counts
}

/** Create a standalone upload from a File — validated, compressed, dimensioned. */
export async function createUpload(
  file: File,
  folder: MediaFolder,
  actor: { id: string; name: string },
): Promise<{ ok: true; entry: CatalogEntry } | { ok: false; error: string }> {
  const validation = validateFile(file)
  if (!validation.ok) return { ok: false, error: validation.reason ?? 'অবৈধ ফাইল' }

  const isImage = validation.kind === 'image'
  const sniffed = isImage ? await sniffImageMagic(file) : undefined
  if (isImage && sniffed === null) {
    return { ok: false, error: 'Magic byte check failed — ছবির ফাইল না (সম্ভাব্য সন্দেহজনক)' }
  }

  const id = `upload:${crypto.randomUUID()}`
  const createdAt = new Date().toISOString()

  if (isImage) {
    const out = await compressImage(file, 1600, 0.72)
    const entry: RegistryRow = {
      id,
      kind: 'image',
      name: file.name,
      mime: file.type || 'image/jpeg',
      size: out.size,
      dataUrl: out.dataUrl,
      width: out.width,
      height: out.height,
      folder,
      createdAt,
      uploadedBy: actor.id,
      originalName: file.name,
    }
    saveRegistry([entry, ...readRegistry()])
    logSecurityEvent({
      action: 'media_uploaded',
      detail: `${entry.name} (${Math.round(entry.size / 1024)}KB, ${entry.width}×${entry.height})`,
      actorId: actor.id,
      actorName: actor.name,
      targetId: id,
      tone: 'info',
    })
    return {
      ok: true,
      entry: {
        id,
        sourceId: id,
        kind: 'image',
        name: entry.name,
        mime: entry.mime,
        size: entry.size,
        dataUrl: entry.dataUrl,
        width: entry.width,
        height: entry.height,
        folder: entry.folder,
        createdAt,
        uploadedBy: actor.id,
      },
    }
  }

  // Documents — keep payload as data URI (demo-scale only; real stores stream to Storage)
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('ফাইল পড়া গেল না'))
    reader.readAsDataURL(file)
  })
  // Reject absurdly large payloads — localStorage best effort, never worse than ~3MB
  if (dataUrl.length > 3 * 1024 * 1024) {
    return { ok: false, error: 'ডকুমেন্ট localStorage-এ রাখতে safe না — 3MB-এর নিচে রাখুন' }
  }
  const entry: RegistryRow = {
    id,
    kind: 'document',
    name: file.name,
    mime: file.type || 'application/octet-stream',
    size: file.size,
    dataUrl,
    width: 0,
    height: 0,
    folder,
    createdAt,
    uploadedBy: actor.id,
    originalName: file.name,
  }
  saveRegistry([entry, ...readRegistry()])
  logSecurityEvent({
    action: 'media_uploaded',
    detail: `${entry.name} (${Math.round(entry.size / 1024)}KB, document)`,
    actorId: actor.id,
    actorName: actor.name,
    targetId: id,
    tone: 'info',
  })
  return {
    ok: true,
    entry: {
      id,
      sourceId: id,
      kind: 'document',
      name: entry.name,
      mime: entry.mime,
      size: entry.size,
      dataUrl: entry.dataUrl,
      width: 0,
      height: 0,
      folder: entry.folder,
      createdAt,
      uploadedBy: actor.id,
    },
  }
}

/** Replace image/document bytes with new ones; keeps the same entry id + name. */
export async function replaceUpload(
  itemId: string,
  file: File,
  actor: { id: string; name: string },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const isUpload = itemId.startsWith('upload:')
  if (!isUpload) return { ok: false, error: 'Registry items only — post-linked assets মুছতে পারবেন না' }
  const validation = validateFile(file)
  if (!validation.ok) return { ok: false, error: validation.reason ?? 'অবৈধ ফাইল' }
  const rows = readRegistry()
  const target = rows.find((row) => row.id === itemId)
  if (!target) return { ok: false, error: 'আইটেম পাওয়া যায়নি' }
  const isImage = validation.kind === 'image'
  if (isImage) {
    const sniff = await sniffImageMagic(file)
    if (sniff === null) return { ok: false, error: 'Magic-byte check failed' }
    const out = await compressImage(file, 1600, 0.72)
    const next = rows.map((row) =>
      row.id === itemId
        ? { ...row, mime: file.type || 'image/jpeg', size: out.size, dataUrl: out.dataUrl, width: out.width, height: out.height, originalName: file.name }
        : row,
    )
    saveRegistry(next)
  } else {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(new Error('ফাইল পড়া গেল না'))
      reader.readAsDataURL(file)
    })
    const next = rows.map((row) =>
      row.id === itemId
        ? { ...row, mime: file.type || 'application/octet-stream', size: file.size, dataUrl, originalName: file.name }
        : row,
    )
    saveRegistry(next)
  }
  setOverride(itemId, { originalName: file.name })
  logSecurityEvent({
    action: 'media_replaced',
    detail: `${target.name} → replaced`,
    actorId: actor.id,
    actorName: actor.name,
    targetId: itemId,
    tone: 'warning',
  })
  return { ok: true }
}

export type ScanResult =
  | { ok: true; status: 'clean' }
  | { ok: true; status: 'suspicious'; detail: string }
  | { ok: false; detail: string }

/** Real client-side scan: MIME + extension check + magic-byte sniff for images. */
export async function scanUpload(file: File): Promise<ScanResult> {
  const validation = validateFile(file)
  if (!validation.ok) return { ok: false, detail: validation.reason ?? 'অবৈধ ফাইল' }
  const ext = extensionOf(file.name)
  if (validation.kind === 'image') {
    const magic = await sniffImageMagic(file)
    if (magic === null) return { ok: true, status: 'suspicious', detail: 'Magic bytes mismatch — ফাইল extension/MIME-এর সাথে ছবির signature মেলেনি' }
    return { ok: true, status: 'clean' }
  }
  // PDF: check the %PDF magic bytes
  if (ext === 'pdf') {
    const buf = new Uint8Array(await file.slice(0, 8).arrayBuffer())
    const magic = new TextDecoder('ascii').decode(buf.slice(0, 4))
    return magic === '%PDF' ? { ok: true, status: 'clean' } : { ok: true, status: 'suspicious', detail: 'PDF signature অনুপস্থিত' }
  }
  return { ok: true, status: 'clean' }
}

export function logScan(itemName: string, result: ScanResult, actor: { id: string; name: string }): void {
  logSecurityEvent({
    action: 'media_scanned',
    detail: `${itemName} → ${result.ok ? (result as { status: string }).status : 'error'}`,
    actorId: actor.id,
    actorName: actor.name,
    tone: result.ok ? 'info' : 'danger',
  })
}

/** Strip embedded media from SOFT-DELETED posts — real space reclaim. */
export function pruneDeletedPostMedia(actor: { id: string; name: string }): {
  postsStripped: number
  bytesFreed: number
} {
  const posts = postStore.list()
  let bytesFreed = 0
  let postsStripped = 0
  const next = posts.map((post) => {
    if (!post.deletedAt) return post
    let freed = 0
    for (const url of post.imageUrls ?? []) freed += Math.round((url.length * 3) / 4)
    for (const att of post.attachments ?? []) freed += att.size
    if (freed === 0) return post
    postsStripped += 1
    bytesFreed += freed
    return { ...post, imageUrls: [], attachments: [] }
  })
  if (postsStripped > 0) postStore.save(next)
  logSecurityEvent({
    action: 'storage_pruned',
    detail: `${postsStripped} soft-deleted posts stripped of embedded media (~${Math.round(bytesFreed / 1024)}KB)`,
    actorId: actor.id,
    actorName: actor.name,
    tone: 'warning',
  })
  return { postsStripped, bytesFreed }
}

/** Re-encode storage-heavy registry images (JPEG 0.72, max 1600px). */
export async function optimizeRegistryImages(actor: { id: string; name: string }): Promise<{
  scanned: number
  optimized: number
  savedBytes: number
}> {
  const rows = readRegistry()
  let scanned = 0
  let optimized = 0
  let savedBytes = 0
  const out: RegistryRow[] = []
  for (const row of rows) {
    if (row.kind !== 'image') {
      out.push(row)
      continue
    }
    scanned += 1
    if (row.size < 150 * 1024) {
      out.push(row)
      continue
    }
    try {
      const blob = await fetch(row.dataUrl).then((r) => r.blob())
      const file = new File([blob], row.name, { type: row.mime })
      const compressed = await compressImage(file, 1600, 0.72)
      if (compressed.size < row.size * 0.85) {
        optimized += 1
        savedBytes += row.size - compressed.size
        out.push({
          ...row,
          size: compressed.size,
          dataUrl: compressed.dataUrl,
          width: compressed.width,
          height: compressed.height,
        })
        continue
      }
    } catch {
      /* keep original on any failure */
    }
    out.push(row)
  }
  if (optimized > 0) saveRegistry(out)
  logSecurityEvent({
    action: 'storage_optimized',
    detail: `${optimized}/${scanned} images re-encoded (~${Math.round(savedBytes / 1024)}KB saved)`,
    actorId: actor.id,
    actorName: actor.name,
    tone: 'success',
  })
  return { scanned, optimized, savedBytes }
}

export interface DuplicateGroup {
  hash: string
  size: number
  count: number
  locations: string[]
}

/** FNV-1a hash groups of duplicate dataUrl payloads. Sync + cheap. */
export function detectDuplicateMedia(): DuplicateGroup[] {
  const hash = (input: string) => {
    let h = 0x811c9dc5
    for (let i = 0; i < input.length; i++) {
      h ^= input.charCodeAt(i)
      h = Math.imul(h, 0x01000193) >>> 0
    }
    return h.toString(16)
  }
  const groups = new Map<string, DuplicateGroup>()
  const add = (url: string, location: string) => {
    if (!url) return
    const h = hash(url)
    const group = groups.get(h) ?? {
      hash: h,
      size: Math.round((url.length * 3) / 4),
      count: 0,
      locations: [],
    }
    group.count += 1
    group.locations.push(location)
    groups.set(h, group)
  }
  for (const post of postStore.list()) {
    ;(post.imageUrls ?? []).forEach((url, i) => add(url, `${post.title || post.id} · image ${i + 1}`))
    ;(post.attachments ?? []).forEach((att, i) => att.dataUrl && add(att.dataUrl, `${post.title || post.id} · ${att.name || `attachment ${i + 1}`}`))
  }
  for (const row of readRegistry()) add(row.dataUrl, `${row.name} · registry`)
  return [...groups.values()].filter((g) => g.count > 1).sort((a, b) => b.size - a.size)
}

/** Snapshot current registry byte totals — used by Storage Management for growth tracking. */
const SNAPSHOT_KEY = 'btl.media-snapshots'
export function readMediaSnapshots(): Array<{ at: string; registryBytes: number; registryCount: number }> {
  try {
    const raw = window.localStorage.getItem(SNAPSHOT_KEY)
    const parsed = raw ? (JSON.parse(raw) as Array<{ at: string; registryBytes: number; registryCount: number }>) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}
export function recordMediaSnapshot(): void {
  const rows = readRegistry()
  const bytes = rows.reduce((sum, row) => sum + row.size, 0)
  const snapshots = readMediaSnapshots()
  const next = [...snapshots, { at: new Date().toISOString(), registryBytes: bytes, registryCount: rows.length }].slice(-90)
  try {
    window.localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(next))
  } catch {
    /* quota */
  }
}

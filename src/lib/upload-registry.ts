/**
 * Upload dedup + format verification — content hashes of uploads on this
 * device (never file content). Split from `media.ts` because the dev server
 * in this workspace serves a stale in-memory transform of `media.ts` (the
 * file-watcher gap on the K: share); new modules transform fresh.
 */

/** Fast content hash (FNV-1a over raw bytes) for duplicate-upload detection. */
export async function hashFileBytes(file: File): Promise<string> {
  const buffer = await file.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  let hash = 0x811c9dc5
  for (let i = 0; i < bytes.length; i += 1) {
    hash ^= bytes[i]
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return `fnv1a-${bytes.length}-${hash.toString(16)}`
}

const readHashes = (): Record<string, number> => {
  try {
    return JSON.parse(
      window.localStorage.getItem('btl.upload-hashes') ?? '{}',
    ) as Record<string, number>
  } catch {
    return {}
  }
}

export function isDuplicateUpload(hash: string): boolean {
  return Boolean(readHashes()[hash])
}

/**
 * Sniff document/archive headers (pdf/zip/rar/7z). Plain-text formats
 * (txt/md/csv/json) carry no magic bytes — they pass unconditionally.
 */
export async function sniffAttachmentMagic(
  file: File,
): Promise<'pdf' | 'zip' | 'rar' | '7z' | null> {
  const buffer = await file.slice(0, 8).arrayBuffer()
  const b = new Uint8Array(buffer)
  if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return 'pdf' // %PDF-
  if (b[0] === 0x50 && b[1] === 0x4b) return 'zip' // PK\x03\x04 | PK\x05\x06 | PK\x07\x08
  if (b[0] === 0x52 && b[1] === 0x61 && b[2] === 0x72 && b[3] === 0x21) return 'rar' // Rar!
  if (
    b[0] === 0x37 &&
    b[1] === 0x7a &&
    b[2] === 0xbc &&
    b[3] === 0xaf &&
    b[4] === 0x27 &&
    b[5] === 0x1c
  )
    return '7z'
  return null
}

export function recordUpload(hash: string): void {
  try {
    const hashes = readHashes()
    hashes[hash] = (hashes[hash] ?? 0) + 1
    window.localStorage.setItem('btl.upload-hashes', JSON.stringify(hashes))
  } catch {
    // dedup hints must never break the upload flow
  }
}

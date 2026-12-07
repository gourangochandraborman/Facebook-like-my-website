/**
 * Demo-mode media helpers: validation, rasterization + compression, thumbnails.
 * NOTE: localStorage (~5 MB per origin) is the demo store — real uploads would
 * go through Supabase Storage with the same validation pipeline (spec §17–22).
 */

export const MAX_IMAGES = 10
export const MAX_ATTACHMENTS = 5
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024

export const IMAGE_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
])
export const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'])
export const ATTACHMENT_EXTENSIONS = new Set([
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'txt',
  'csv',
  'zip',
  'rar',
  'json',
  'md',
])

export interface MediaValidation {
  ok: boolean
  reason?: string
  kind?: 'image' | 'attachment'
}

export function extensionOf(name: string): string {
  const idx = name.lastIndexOf('.')
  return idx === -1 ? '' : name.slice(idx + 1).toLowerCase()
}

export function validateFile(file: File): MediaValidation {
  const ext = extensionOf(file.name)
  const mime = file.type

  // image path — trusted by BOTH extension and magic bytes (sniffed later)
  if (IMAGE_EXTENSIONS.has(ext) || IMAGE_MIME.has(mime)) {
    if (file.size <= 0) return { ok: false, reason: 'ফাঁকা ফাইল ব্লক করা হয়েছে।' }
    if (file.size > MAX_IMAGE_BYTES)
      return { ok: false, reason: `ছবি ${(MAX_IMAGE_BYTES / 1024 / 1024).toFixed(0)}MB-এর বেশি বড়।` }
    if (file.size < 4)
      return { ok: false, reason: 'করাপ্টেড বা অস্বাভাবিক ছোট ফাইল।' }
    return { ok: true, kind: 'image' }
  }

  if (ATTACHMENT_EXTENSIONS.has(ext)) {
    if (file.size <= 0) return { ok: false, reason: 'ফাঁকা ফাইল ব্লক করা হয়েছে।' }
    if (file.size > MAX_ATTACHMENT_BYTES)
      return {
        ok: false,
        reason: `অ্যাটাচমেন্ট ${(MAX_ATTACHMENT_BYTES / 1024 / 1024).toFixed(0)}MB-এর বেশি বড়।`,
      }
    return { ok: true, kind: 'attachment' }
  }

  return {
    ok: false,
    reason: `"${ext || 'অজানা'}" format সাপোর্টেড নয় — শুধু ইমেজ বা নথি ফাইল।`,
  }
}

export async function sniffImageMagic(file: File): Promise<'jpeg' | 'png' | 'webp' | 'gif' | 'avif' | null> {
  const buffer = await file.slice(0, 16).arrayBuffer()
  const b = new Uint8Array(buffer)
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg'
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png'
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return 'gif'
  if (
    b[0] === 0x52 && // R
    b[1] === 0x49 && // I
    b[2] === 0x46 && // F
    b[3] === 0x46 && // F
    b[8] === 0x57 && // W
    b[9] === 0x45 && // E
    b[10] === 0x42 && // B
    b[11] === 0x50 // P
  )
    return 'webp'
  // ISO-BMFF (`ftyp` box at bytes 4–7) — but only trust it when the major
  // brand (bytes 8–11) is AVIF; otherwise a renamed MP4/HEIC would pass.
  if (
    b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70 &&
    ((b[8] === 0x61 && b[9] === 0x76 && b[10] === 0x69 && b[11] === 0x66) || // 'avif'
      (b[8] === 0x61 && b[9] === 0x76 && b[10] === 0x69 && b[11] === 0x73)) // 'avis'
  )
    return 'avif'
  return null
}

export async function compressImage(
  file: File,
  maxDim = 1600,
  quality = 0.72,
): Promise<{ dataUrl: string; width: number; height: number; size: number }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(new Error('ফাইল পড়া যায়নি।'))
    reader.readAsDataURL(file)
  })

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('ছবি ডিকোড করা যায়নি।'))
    image.src = dataUrl
  })

  const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
  const width = Math.max(1, Math.round(img.width * scale))
  const height = Math.max(1, Math.round(img.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(img, 0, 0, width, height)

  // GIFs stay uncompressed (animation); everything else → JPEG (smaller demo store)
  const isGif = file.type === 'image/gif' || extensionOf(file.name) === 'gif'
  const outType = isGif ? 'image/gif' : 'image/jpeg'
  const out = isGif ? dataUrl : canvas.toDataURL(outType, quality)
  return { dataUrl: out, width, height, size: Math.round((out.length * 3) / 4) }
}

export async function makeThumbnail(
  dataUrl: string,
  size = 320,
): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('থম্বনেইল তৈরি করা যায়নি।'))
    image.src = dataUrl
  })
  const scale = Math.min(1, size / Math.max(img.width, img.height))
  const w = Math.max(1, Math.round(img.width * scale))
  const h = Math.max(1, Math.round(img.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return dataUrl
  ctx.drawImage(img, 0, 0, w, h)
  return canvas.toDataURL('image/jpeg', 0.7)
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(new Error('ফাইল পড়া যায়নি।'))
    reader.readAsDataURL(file)
  })
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB']
  const i = Math.min(units.length - 1, Math.floor(Math.log2(bytes) / 10))
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`
}

export function localStorageUsageBytes(): number {
  let total = 0
  try {
    for (const key of Object.keys(window.localStorage)) {
      total += (window.localStorage.getItem(key)?.length ?? 0) + key.length
    }
  } catch {
    // best effort
  }
  return total * 2 // UTF-16 code units
}

/**
 * Custom (user-uploaded) emojis — demo-build storage in `localStorage`.
 * Images are downscaled to ≤64px (GIFs pass through untouched so animation
 * survives) and stored as data URLs under `btl.custom-emojis`.
 *
 * The picker inserts them as `<img class="btl-emoji" …>`; the sanitizer
 * (`sanitizeRichHtml`) allows `class="btl-*"` + `data:image/*` src, so the
 * tokens survive write-time AND render-time cleaning.
 */

export interface CustomEmoji {
  id: string
  /** slug used for `:name:` alt text — lowercase, url/word safe */
  name: string
  dataUrl: string
  createdAt: number
}

const STORAGE_KEY = 'btl.custom-emojis'
/** Hard caps so a handful of uploads can't blow the ~5MB localStorage budget. */
const MAX_ITEMS = 100
const MAX_SOURCE_BYTES = 4 * 1024 * 1024
const MAX_GIF_BYTES = 512 * 1024
const TARGET_PX = 64

const safeParse = (raw: string | null): CustomEmoji[] => {
  try {
    const parsed = JSON.parse(raw ?? '[]')
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is CustomEmoji =>
        !!item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.dataUrl === 'string' &&
        /^data:image\//.test(item.dataUrl),
    )
  } catch {
    return []
  }
}

export function listCustomEmojis(): CustomEmoji[] {
  if (typeof window === 'undefined') return []
  return safeParse(window.localStorage.getItem(STORAGE_KEY))
}

const persist = (list: CustomEmoji[]) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch {
    throw new Error('স্টোরেজ ভর্তি — কিছু কাস্টম ইমোজি মুছে আবার চেষ্টা করো।')
  }
}

const slugify = (fileName: string): string => {
  const base = fileName
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    // Bengali letters are full of combining marks — they are intentionally allowed.
    // eslint-disable-next-line no-misleading-character-class
    .replace(/[^a-z0-9\u09c0-\u09ff]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32)
  return base || 'emoji'
}

const readAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('ছবিটা পড়া যায়নি — আবার চেষ্টা করো।'))
    reader.readAsDataURL(file)
  })

const loadImage = (file: File): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('ছবিটা খোলা যায়নি — PNG/JPEG/WebP/GIF দিয়ে চেষ্টা করো।'))
    }
    img.src = url
  })

/**
 * Validate + normalize an uploaded file into a storable `CustomEmoji`.
 * Throws `Error` with a user-facing (Bengali) message on rejection.
 */
export async function addCustomEmoji(file: File): Promise<CustomEmoji> {
  if (!file.type.startsWith('image/')) {
    throw new Error('শুধু ছবি আপলোড করা যাবে (PNG/JPEG/WebP/GIF)।')
  }
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error('ছবি ৪MB-এর চেয়ে বড় — ছোট ফাইল দাও।')
  }
  const current = listCustomEmojis()
  if (current.length >= MAX_ITEMS) {
    throw new Error(`সর্বোচ্চ ${MAX_ITEMS}টি কাস্টম ইমোজি রাখা যায় — আগে কিছু মুছো।`)
  }

  let dataUrl: string
  if (file.type === 'image/gif') {
    // Canvas would flatten the animation — keep the GIF bytes as-is.
    if (file.size > MAX_GIF_BYTES) {
      throw new Error('অ্যানিমেটেড GIF অনেক বড় (৫১২KB) — ছোট GIF বা স্থির PNG দাও।')
    }
    dataUrl = await readAsDataUrl(file)
  } else {
    const img = await loadImage(file)
    const scale = Math.min(1, TARGET_PX / Math.max(img.naturalWidth || 1, img.naturalHeight || 1))
    const w = Math.max(1, Math.round((img.naturalWidth || TARGET_PX) * scale))
    const h = Math.max(1, Math.round((img.naturalHeight || TARGET_PX) * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('ছবিটা প্রসেস করা যায়নি।')
    ctx.drawImage(img, 0, 0, w, h)
    dataUrl = canvas.toDataURL('image/png')
  }

  const entry: CustomEmoji = {
    id:
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: slugify(file.name),
    dataUrl,
    createdAt: Date.now(),
  }
  persist([entry, ...current])
  return entry
}

export function deleteCustomEmoji(id: string): void {
  persist(listCustomEmojis().filter((item) => item.id !== id))
}

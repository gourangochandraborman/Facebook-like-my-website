/**
 * §17 addendum — video link & upload helpers.
 *
 * Direct media files (.mp4/.webm/…) → BTL's own skinned player (preferred).
 * Platform PAGE links (YouTube/Facebook/Vimeo/Dailymotion) → the ONLY legal
 * in-app playback is the platforms' official embed frame. BTL renders them
 * inside its own Theater modal (BTL chrome around the platform frame; the
 * platform itself is unavoidable and honestly labeled).
 *   → Gated behind the admin switch `modes.platformEmbed` (DEFAULT OFF).
 *   → Every poster is screenshot-style: oEmbed thumbnail when the network
 *     cooperates, or a canvas-generated BTL-styled poster otherwise.
 */
import type { PostVideo } from '@/types'

export type VideoProvider = NonNullable<PostVideo['provider']>

const DIRECT_EXT = /\.(mp4|webm|ogg|ogv|m4v|mov|mkv|avi|mpg|mpeg|3gp|ts|f4v|wmv)(\?|#|$)/i

export interface VideoDetection {
  provider: VideoProvider
  url: string
  id?: string
  domain: string
}

export function detectVideoUrl(raw: string): VideoDetection | null {
  let parsed: URL
  try {
    parsed = new URL(raw.trim())
  } catch {
    return null
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
  const host = parsed.hostname.toLowerCase().replace(/^(www\.|m\.|web\.)/, '')
  const path = parsed.pathname

  if (host === 'youtube.com' || host === 'youtube-nocookie.com' || host === 'music.youtube.com') {
    let id: string | null = null
    if (path === '/watch') id = parsed.searchParams.get('v')
    else {
      const match = /^\/(shorts|embed|live|v)\/([\w-]{6,})/.exec(path)
      if (match) id = match[2]
    }
    return { provider: 'youtube', id: id ?? undefined, url: id ? `https://www.youtube.com/watch?v=${id}` : parsed.toString(), domain: 'youtube.com' }
  }
  if (host === 'youtu.be') {
    const id = path.split('/').filter(Boolean)[0]
    return {
      provider: 'youtube',
      id: id && /^[\w-]{6,}$/.test(id) ? id : undefined,
      url: id ? `https://www.youtube.com/watch?v=${id}` : parsed.toString(),
      domain: 'youtube.com',
    }
  }
  if (host === 'fb.watch' || host === 'facebook.com' || host === 'fb.com') {
    return { provider: 'facebook', url: parsed.toString(), domain: 'facebook.com' }
  }
  if (host === 'vimeo.com') {
    return { provider: 'vimeo', url: parsed.toString(), domain: 'vimeo.com' }
  }
  if (host === 'dailymotion.com' || host === 'dai.ly') {
    return { provider: 'dailymotion', url: parsed.toString(), domain: 'dailymotion.com' }
  }
  if (DIRECT_EXT.test(path)) {
    return { provider: 'direct', url: parsed.toString(), domain: host }
  }
  return { provider: 'other', url: parsed.toString(), domain: host }
}

const PROVIDER_TAG: Record<string, string> = {
  upload: 'UPLOAD',
  youtube: 'YouTube',
  facebook: 'Facebook',
  vimeo: 'Vimeo',
  dailymotion: 'Dailymotion',
  direct: 'DIRECT VIDEO',
  other: 'WEBSITE',
}

export function providerLabel(provider: VideoProvider, domain?: string): string {
  if (provider === 'other') return (domain ?? 'SITE').toUpperCase()
  return PROVIDER_TAG[provider] ?? provider.toUpperCase()
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width <= maxWidth) {
      line = next
      continue
    }
    if (line) lines.push(line)
    line = word
    if (lines.length >= maxLines - 1) break
  }
  if (line) lines.push(line)
  const last = lines[lines.length - 1] ?? ''
  if (lines.join(' ').split(/\s+/).length < words.length && last.length > 1) {
    lines[lines.length - 1] = `${last.slice(0, Math.max(1, last.length - 1)).trimEnd()}…`
  }
  return lines.slice(0, maxLines)
}

/** Canvas "screenshot-style" poster — 16:9, BTL-styled, zero external dependencies. */
export function generateCanvasPoster(
  title: string,
  domain: string,
  tag: string,
): string {
  const canvas = document.createElement('canvas')
  canvas.width = 1280
  canvas.height = 720
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  const grad = ctx.createLinearGradient(0, 0, 1280, 720)
  grad.addColorStop(0, '#0b0b14')
  grad.addColorStop(0.55, '#131122')
  grad.addColorStop(1, '#1b1430')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 1280, 720)
  const glow = ctx.createRadialGradient(1024, 560, 40, 1024, 560, 460)
  glow.addColorStop(0, 'rgba(139, 92, 246, 0.42)')
  glow.addColorStop(1, 'rgba(139, 92, 246, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 1280, 720)
  const glow2 = ctx.createRadialGradient(180, 120, 20, 180, 120, 380)
  glow2.addColorStop(0, 'rgba(24, 119, 242, 0.35)')
  glow2.addColorStop(1, 'rgba(24, 119, 242, 0)')
  ctx.fillStyle = glow2
  ctx.fillRect(0, 0, 1280, 720)

  ctx.strokeStyle = 'rgba(255,255,255,0.08)'
  ctx.lineWidth = 2
  for (const y of [84, 636]) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(1280, y)
    ctx.stroke()
  }
  ctx.fillStyle = 'rgba(255,255,255,0.05)'
  ctx.fillRect(0, 84, 1280, 2)

  ctx.fillStyle = 'rgba(124, 92, 246, 0.9)'
  const pillText = tag.toUpperCase().slice(0, 18)
  ctx.font = '700 30px "Segoe UI", system-ui, sans-serif'
  const pillWidth = ctx.measureText(pillText).width + 56
  roundRect(ctx, 48, 116, pillWidth, 52, 26)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.fillText(pillText, 76, 152)

  const cx = 640, cy = 360
  ctx.beginPath()
  ctx.arc(cx, cy, 92, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(124, 92, 246, 0.92)'
  ctx.fill()
  ctx.beginPath()
  ctx.arc(cx, cy, 92, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'
  ctx.lineWidth = 6
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(cx - 24, cy - 36)
  ctx.lineTo(cx - 24, cy + 36)
  ctx.lineTo(cx + 44, cy)
  ctx.closePath()
  ctx.fillStyle = '#ffffff'
  ctx.fill()

  ctx.fillStyle = 'rgba(255,255,255,0.96)'
  ctx.font = '700 44px "Segoe UI", system-ui, sans-serif'
  for (const [index, line] of wrapLines(ctx, title, 1152, 2).entries()) {
    ctx.fillText(line, 48, 566 - 52 + index * 56)
  }

  ctx.fillStyle = 'rgba(255,255,255,0.75)'
  ctx.font = '600 24px "Segoe UI", system-ui, sans-serif'
  const domainText = domain.slice(0, 64)
  ctx.fillText(domainText, 1280 - 48 - ctx.measureText(domainText).width, 152)

  return canvas.toDataURL('image/jpeg', 0.82)
}

function fileNameFromUrl(url: string): string {
  try {
    const parsed = new URL(url)
    const tail = decodeURIComponent(parsed.pathname.split('/').filter(Boolean).pop() ?? 'video')
    return tail || 'video'
  } catch {
    return 'video'
  }
}

const NOEMBED_TIMEOUT_MS = 4500

/**
 * Resolve a pasted URL into a complete PostVideo. Never throws — failures
 * degrade to a generated canvas poster so the user can always post.
 * Platform page links require `allowPlatformEmbed` (admin switch, default OFF).
 */
export async function buildLinkPreview(
  raw: string,
  opts: { allowPlatformEmbed: boolean },
): Promise<
  | { ok: true; video: PostVideo }
  | { ok: false; reason: string }
> {
  const detected = detectVideoUrl(raw)
  if (!detected) return { ok: false, reason: 'সঠিক http(s) লিংক দিন (যেমন: https://…)' }

  const domain = detected.domain
  const tag = providerLabel(detected.provider, domain)
  const provider = detected.provider

  // Direct files — no platform anything
  if (provider === 'direct') {
    const title = fileNameFromUrl(detected.url)
    return {
      ok: true,
      video: {
        kind: 'link',
        url: detected.url,
        provider: 'direct',
        domain,
        title,
        thumbnailUrl: generateCanvasPoster(title, domain, tag),
        providerName: 'Direct video',
      },
    }
  }

  // Platform links — gated behind the admin switch
  if (!opts.allowPlatformEmbed) {
    return {
      ok: false,
      reason: `থার্ড-পার্টি এমবেড বন্ধ (Admin খুলতে পারেন: Admin — ভিডিও নিয়ন্ত্রণ / General Settings → তৃতীয়-পক্ষ embed)। সরাসরি media-file লিংক (….mp4) দিন — BTL-এর নিজস্ব প্লেয়ারে চলবে।`,
    }
  }

  const base: PostVideo = {
    kind: 'link',
    url: detected.url,
    provider,
    domain,
    title: fileNameFromUrl(detected.url),
    providerName: tag,
  }

  // YouTube thumbnails are deterministic — no network needed for the image
  if (provider === 'youtube' && detected.id) {
    base.thumbnailUrl = `https://i.ytimg.com/vi/${detected.id}/hqdefault.jpg`
    base.providerName = 'YouTube'
  }

  try {
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), NOEMBED_TIMEOUT_MS)
    const response = await fetch(
      `https://noembed.com/embed?url=${encodeURIComponent(detected.url)}`,
      { signal: controller.signal },
    )
    window.clearTimeout(timer)
    if (response.ok) {
      const data = (await response.json()) as {
        title?: string
        provider_name?: string
        thumbnail_url?: string
      }
      if (data.title) base.title = data.title
      if (data.provider_name) base.providerName = data.provider_name
      if (data.thumbnail_url && /^https?:\/\//i.test(data.thumbnail_url)) {
        base.thumbnailUrl = data.thumbnail_url
      }
    }
  } catch {
    /* network/CORS — fall through to canvas poster */
  }

  if (!base.thumbnailUrl) {
    base.thumbnailUrl = generateCanvasPoster(base.title ?? detected.url, domain, tag)
  }
  return { ok: true, video: base }
}

/** Official embed-frame URL for a platform page link (YouTube/FB/Vimeo/DM), else null. */
export function embedUrlFor(video: PostVideo): string | null {
  try {
    const parsed = new URL(video.url)
    const host = parsed.hostname.toLowerCase().replace(/^(www\.|m\.|web\.)/, '')
    if (video.provider === 'youtube') {
      const id =
        (parsed.pathname === '/watch' ? parsed.searchParams.get('v') : null) ??
        /^\/(shorts|embed|live|v)\/([\w-]{6,})/.exec(parsed.pathname)?.[2] ??
        (host === 'youtu.be' ? parsed.pathname.split('/').filter(Boolean)[0] : null)
      return id ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&controls=0&modestbranding=1&disablekb=1&fs=0&iv_load_policy=3&playsinline=1` : null
    }
    if (video.provider === 'facebook') {
      return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(video.url)}&show_text=false&width=1280`
    }
    if (video.provider === 'vimeo') {
      const id = parsed.pathname.split('/').filter(Boolean).find((seg) => /^\d+$/.test(seg))
      return id ? `https://player.vimeo.com/video/${id}?autoplay=1` : null
    }
    if (video.provider === 'dailymotion') {
      if (host === 'dai.ly') {
        const id = parsed.pathname.split('/').filter(Boolean)[0]
        return id ? `https://www.dailymotion.com/embed/video/${id}?autoplay=1` : null
      }
      const match = /video\/([a-z0-9]+)/i.exec(parsed.pathname)
      return match ? `https://www.dailymotion.com/embed/video/${match[1]}?autoplay=1` : null
    }
    return null
  } catch {
    return null
  }
}

/** Frame-capture for uploaded files — real "screenshot" thumbnail + duration. */
export function captureVideoFrame(file: File): Promise<{
  durationSeconds: number
  width: number
  height: number
  thumbDataUrl: string
}> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    video.preload = 'auto'
    video.src = objectUrl

    const cleanup = () => {
      video.pause()
      video.removeAttribute('src')
      URL.revokeObjectURL(objectUrl)
    }
    const fail = (message: string) => {
      cleanup()
      reject(new Error(message))
    }

    video.onerror = () => fail('ভিডিওটি পড়া যায়নি — সমর্থিত ফরম্যাট ব্যবহার করুন (mp4/webm/ogg)')
    video.onloadedmetadata = () => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) {
        video.currentTime = 0
        return
      }
      video.currentTime = Math.min(1, video.duration / 6)
    }
    video.onseeked = () => {
      try {
        const maxEdge = 1280
        const scale = Math.min(1, maxEdge / Math.max(1, video.videoWidth || 640))
        const width = Math.max(2, Math.round((video.videoWidth || 640) * scale))
        const height = Math.max(2, Math.round((video.videoHeight || 360) * scale))
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) return fail('Canvas unavailable')
        ctx.fillStyle = '#000'
        ctx.fillRect(0, 0, width, height)
        ctx.drawImage(video, 0, 0, width, height)
        const thumbDataUrl = canvas.toDataURL('image/jpeg', 0.78)
        resolve({
          durationSeconds: Number.isFinite(video.duration) ? Math.round(video.duration) : 0,
          width,
          height,
          thumbDataUrl,
        })
        cleanup()
      } catch (error) {
        cleanup()
        reject(error instanceof Error ? error : new Error('Frame capture failed'))
      }
    }
  })
}

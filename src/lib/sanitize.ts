/**
 * HTML / unsafe-content helpers (spec §36–§45 "HTML Output & Security").
 *
 * The demo build renders **sanitized** rich HTML — stored markup is always
 * passed through `sanitizeRichHtml()` (write-time AND render-time). The
 * whitelist below implements the spec's Part 4 contract:
 *
 *  - §37 Allowed tags  — unknown elements are unwrapped, active-content
 *    elements are dropped *with* their children.
 *  - §38 Allowed attrs — per-tag allowlist: link keeps safe `href` (+ forced
 *    `target`/`rel`); image keeps safe `src`/`alt`/`width`/`height`/forced
 *    `loading`; every allowed element may keep a minimal global subset
 *    (`class` app-namespaced tokens only, `id`, `title`, `lang`, `dir`) plus a
 *    strict inline-`style` whitelist. Everything else is stripped.
 *  - §39 Sanitization  — strip comments → strip nulls → clean → prune empty
 *    elements → validate structure (hard gate: re-parse, zero active content).
 *  - §40 Paste rules   — `stripFormattingHtml()` powers the "Remove
 *    Formatting" paste mode (block structure kept, inline formatting gone).
 *
 * Never trust stored or pasted HTML — sanitize on write AND on render.
 */

/** Matches markup-like sequences, e.g. `<b>`, `<script>`, `</p>`. */
export const containsHtmlLike = (s: string): boolean =>
  /<[a-zA-Z!/][^>]*>/.test(s)

/** Zero-width / invisible format characters frequently used to hide abuse. */
const ZWC = /[\u200B-\u200F\u2060\uFEFF\u202A-\u202E]/g
/** NUL bytes — must never survive into storage/rendering. */
// eslint-disable-next-line no-control-regex
const NUL = /\u0000/g

export const containsZeroWidthChars = (s: string): boolean => {
  ZWC.lastIndex = 0
  return ZWC.test(s)
}

export const stripZeroWidthChars = (s: string): string =>
  s.replace(ZWC, '')

/* ------------------------------------------------------------------ */
/* Rich HTML sanitizer (whitelist) — Part 4 hardens the Part 2 pass     */
/* ------------------------------------------------------------------ */

/** Elements allowed verbatim (attributes stripped unless allowlisted). */
const ALLOWED_ELEMENTS = new Set([
  'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
  'P', 'DIV', 'BR', 'HR',
  'STRONG', 'B', 'EM', 'I', 'U', 'S',
  'UL', 'OL', 'LI',
  'BLOCKQUOTE', 'PRE', 'CODE',
  'A',
  'SPAN',
  'IMG',
])

/** Elements dropped INCLUDING their children (active content). */
const DROP_WITH_CONTENT = new Set([
  'SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'FORM',
  'LINK', 'META', 'BASE', 'TEMPLATE', 'NOSCRIPT', 'TITLE',
  'SVG', 'MATH',
])

/** Void/media elements that must survive an "empty" prune. */
const PRUNE_KEEP = new Set(['BR', 'HR', 'IMG'])

/** Tags allowed to carry the inline-`style` whitelist. */
const STYLE_TAGS = new Set([
  'SPAN', 'P', 'DIV', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'PRE', 'CODE',
  'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
])

/** URL attributes allowed to survive — protocol checked. */
const SAFE_PROTOCOLS = /^(https?:|mailto:|tel:|#|\/)/i

const isSafeUrl = (raw: string): boolean => {
  // eslint-disable-next-line no-control-regex -- control chars are the point
  const trimmed = raw.trim().replace(/[\u0000-\u0020]+/g, '')
  if (!trimmed) return false
  const lower = trimmed.toLowerCase()
  // Block javascript:, data:, vbscript:, file: and relative-with-script schemes.
  if (/^(javascript|data|vbscript|file):/i.test(lower)) return false
  return SAFE_PROTOCOLS.test(trimmed)
}

/** Allowed CSS color value — hex, rgb/rgba, or a safe named allowlist. */
const CSS_COLOR =
  /^(#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|rgba?\s*\(\s*[0-9.]+\s*,\s*[0-9.]+\s*,\s*[0-9.]+\s*(?:,\s*(?:0|1|0?\.\d+)\s*)?\)|(?:black|white|red|green|blue|yellow|purple|pink|orange|gray|grey|cyan|teal|mint|lime|silver|maroon|navy|olive|aqua)|transparent)$/

/** Allowed `font-size` keywords emitted by the editor + safe px fallback. */
const CSS_FONT_SIZE =
  /^(xx-small|x-small|small|medium|large|x-large|xx-large|xxx-large|1[0-9]px|2[0-8]px)$/

/** Allowed `text-align` values. */
const CSS_TEXT_ALIGN = /^(left|right|center|justify)$/
/** `font-weight: bold` — rest of the weights stay unsupported by the editor. */
const CSS_FONT_WEIGHT = /^(bold|normal|600|700)$/

/** Safe `<img>` `src` — our pipeline emits `data:image/*`, prod uses https. */
const SAFE_IMG_SRC = /^(https?:\/\/[^\s"'<>]+|data:image\/(png|jpeg|gif|webp|avif)[;,][^\s"'<>]*)$/i

/* ---- §38 global attribute allowlist -------------------------------- */

/**
 * `class` is restricted to **app-namespaced** `btl-*` tokens. Arbitrary
 * utility classes (Tailwind `fixed`/`inset-0`/`z-50`…) pasted from the web
 * would otherwise allow UI-redress overlays inside the feed — a real
 * injection class even without script execution.
 */
const SAFE_CLASS_TOKEN = /^btl-[a-z0-9-]{1,48}$/
const MAX_CLASS_TOKENS = 8
const MAX_CLASS_ATTR = 256
/** Strict `id` — alphanumerics plus `_ - : .`, must start with a letter/_. */
const SAFE_ID = /^[A-Za-z_][A-Za-z0-9_:.-]{0,63}$/
const MAX_TITLE = 200
/** BCP-47-ish: `bn`, `en-US`, `zh-Hant-TW` … (letters/digits, ≤8 per part). */
const SAFE_LANG = /^[a-zA-Z]{1,8}(-[a-zA-Z0-9]{1,8})*$/
const SAFE_DIR = /^(ltr|rtl|auto)$/i
/** Control chars and DEL — stripped from free-text attributes (`title`). */
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u001F\u007F]/g

/** Sanitize a free-text attribute (`title`) — no control chars, capped. */
const sanitizeTitle = (raw: string): string =>
  raw.replace(CONTROL_CHARS, '').replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE)

/** Strip ALL attributes, then re-apply the §38 global subset. */
const keepGlobalAttrs = (element: Element): void => {
  const tag = element.tagName.toUpperCase()
  const cls = element.getAttribute('class')
  const id = element.getAttribute('id')
  const title = element.getAttribute('title')
  const lang = element.getAttribute('lang')
  const dir = element.getAttribute('dir')
  const styleAttr = element.getAttribute('style') ?? ''

  for (const attr of Array.from(element.attributes)) {
    element.removeAttribute(attr.name)
  }

  if (cls) {
    const kept = cls
      .split(/\s+/)
      .filter((token) => SAFE_CLASS_TOKEN.test(token))
      .slice(0, MAX_CLASS_TOKENS)
      .join(' ')
      .slice(0, MAX_CLASS_ATTR)
    if (kept) element.setAttribute('class', kept)
  }
  if (id && SAFE_ID.test(id)) element.setAttribute('id', id)
  if (title) {
    const clean = sanitizeTitle(title)
    if (clean) element.setAttribute('title', clean)
  }
  if (lang && SAFE_LANG.test(lang)) element.setAttribute('lang', lang)
  if (dir && SAFE_DIR.test(dir)) element.setAttribute('dir', dir.toLowerCase())

  if (styleAttr && STYLE_TAGS.has(tag)) {
    const kept = sanitizeInlineStyle(styleAttr)
    if (kept) element.setAttribute('style', kept)
  }
}

/** Integer pixel dimension 1–2000, else null. */
const parseDimension = (raw: string | null): number | null => {
  if (!raw) return null
  const match = /^(\d{1,4})$/.exec(raw.trim())
  if (!match) return null
  const value = parseInt(match[1], 10)
  return value >= 1 && value <= 2000 ? value : null
}

/**
 * Inline style whitelist per CSS property. Everything not listed is dropped.
 * Returns the sanitized style attribute (or '' to remove the attribute).
 */
const sanitizeInlineStyle = (style: string): string => {
  const out: string[] = []
  for (const raw of style.split(';')) {
    const match = /^\s*([a-z-]+)\s*:\s*(.+?)\s*$/i.exec(raw)
    if (!match) continue
    const prop = match[1].toLowerCase()
    const value = match[2].trim()
    if (
      (prop === 'color' || prop === 'background-color' || prop === 'background') &&
      CSS_COLOR.test(value)
    ) {
      // `background` is shorthand — keep it only when it holds a single colour.
      out.push(`${prop}: ${value}`)
      continue
    }
    if (prop === 'font-size' && CSS_FONT_SIZE.test(value)) {
      out.push(`font-size: ${value}`)
      continue
    }
    if (prop === 'text-align' && CSS_TEXT_ALIGN.test(value)) {
      out.push(`text-align: ${value}`)
      continue
    }
    if (prop === 'font-weight' && CSS_FONT_WEIGHT.test(value)) {
      out.push(`font-weight: ${value}`)
      continue
    }
  }
  return out.join('; ')
}

/** Clean an anchor's attributes: keep safe href (+ forced target/rel) + globals. */
const cleanAnchor = (element: Element): void => {
  const href = element.getAttribute('href') ?? ''
  const safeHref = isSafeUrl(href) ? href : ''
  keepGlobalAttrs(element)
  if (safeHref) {
    element.setAttribute('href', safeHref)
    element.setAttribute('target', '_blank')
    element.setAttribute('rel', 'noopener noreferrer')
  }
}

const cleanImage = (element: Element): void => {
  const src = element.getAttribute('src') ?? ''
  if (!SAFE_IMG_SRC.test(src)) {
    // Unsafe src → drop the element entirely (an empty <img> is broken UX)
    element.remove()
    return
  }
  const alt = sanitizeTitle(element.getAttribute('alt') ?? '')
  const width = parseDimension(element.getAttribute('width'))
  const height = parseDimension(element.getAttribute('height'))
  keepGlobalAttrs(element)
  element.setAttribute('src', src)
  // §35 Accessible Labels — every rendered <img> carries alt; '' marks a
  // decorative image (valid ARIA), a non-empty alt labels content images.
  element.setAttribute('alt', alt)
  if (width !== null) element.setAttribute('width', String(width))
  if (height !== null) element.setAttribute('height', String(height))
  element.setAttribute('loading', 'lazy')
  // §40 cleanup "tracking code" — a ≤2×2 pixel is never intentional content.
  if (width !== null && height !== null && width <= 2 && height <= 2) {
    element.remove()
  }
}

const cleanNode = (node: Node): void => {
  // First recurse children (snapshot first to tolerate removals).
  for (const child of Array.from(node.childNodes)) {
    cleanNode(child)
  }
  if (node.nodeType === Node.COMMENT_NODE) {
    // §39 "Clean: Broken HTML" — comments (incl. `<!--[if mso]>…`) never survive.
    node.parentNode?.removeChild(node)
    return
  }
  if (node.nodeType === Node.TEXT_NODE) {
    // §39 "Escape Dangerous Characters" — strip NUL bytes.
    if (node.nodeValue && node.nodeValue.includes('\u0000')) {
      node.nodeValue = node.nodeValue.replace(NUL, '')
    }
    return
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return
  const element = node as Element
  const tag = element.tagName.toUpperCase()

  if (DROP_WITH_CONTENT.has(tag)) {
    element.remove()
    return
  }
  if (!ALLOWED_ELEMENTS.has(tag)) {
    // Unwrap: keep the children, drop the wrapper.
    const parent = element.parentNode
    if (!parent) return
    while (element.firstChild) parent.insertBefore(element.firstChild, element)
    parent.removeChild(element)
    return
  }

  if (tag === 'A') {
    // Anchors keep ONLY safe href (+ forced target/rel) + global subset.
    cleanAnchor(element)
    return
  }

  if (tag === 'IMG') {
    cleanImage(element)
    return
  }

  keepGlobalAttrs(element)
}

/**
 * §39 "Clean: Unused Attributes / Empty Tags" — post-order prune of elements
 * with no element children and no visible text (whitespace/nbsp-only counts as
 * empty). Void elements (`br`/`hr`/`img`) and the wrapper root are kept.
 */
const pruneEmptyElements = (root: Element): void => {
  const visit = (element: Element, isRoot: boolean): void => {
    for (const child of Array.from(element.children)) {
      visit(child, false)
    }
    const tag = element.tagName.toUpperCase()
    if (isRoot || PRUNE_KEEP.has(tag)) return
    if (element.children.length > 0) return
    const text = (element.textContent ?? '').replace(/[\s ]+/g, '')
    if (!text) element.remove()
  }
  visit(root, true)
}

/**
 * Sanitize rich HTML coming from the composer (Part 2+). Whitelist-based:
 * unknown elements are unwrapped, active-content elements are dropped with
 * their children, every attribute is stripped except the §38-safe global
 * subset + per-tag allowlist. Safe to run both on write (store) and on
 * render (defense in depth).
 *
 * §39 pipeline: parse → strip comments/nulls/unsafe tags+attrs → prune
 * empties → **validate structure** (re-parse; any surviving active content
 * demotes the whole payload to text-only).
 */
export function sanitizeRichHtml(html: string): string {
  try {
    const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html')
    const root = doc.body.firstElementChild
    if (!root) return ''
    cleanNode(root)
    pruneEmptyElements(root)
    const cleaned = root.innerHTML.replace(NUL, '')

    // §39 "Validate Structure" — hard gate. Re-parse the serialized output;
    // if any active-content element survived, degrade to text-only.
    const check = new DOMParser().parseFromString(`<div>${cleaned}</div>`, 'text/html')
    const hostile = [
      'script', 'style', 'iframe', 'object', 'embed', 'form',
      'link', 'meta', 'base', 'template', 'noscript', 'svg', 'math',
    ].some((selector) => check.querySelector(selector) !== null)
    if (hostile) {
      return cleaned.replace(/<[^>]*>/g, '')
    }
    return cleaned
  } catch {
    // Hard fail → strip all tags, keep text only.
    return html.replace(/<[^>]*>/g, '')
  }
}

/**
 * §40 "Remove Formatting" paste mode — keep the block structure (paragraphs,
 * lists, headings, quotes, code blocks, images) but strip every inline
 * formatting element and all attributes/styles. Result is inserted via the
 * normal sanitized pipeline.
 */
export function stripFormattingHtml(html: string): string {
  const KEEP_BLOCKS = new Set([
    'P', 'DIV', 'BR', 'HR', 'UL', 'OL', 'LI',
    'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'PRE', 'IMG',
  ])
  try {
    const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html')
    const root = doc.body.firstElementChild
    if (!root) return html.replace(/<[^>]*>/g, ' ')

    const walk = (node: Node): void => {
      for (const child of Array.from(node.childNodes)) walk(child)
      if (node.nodeType === Node.COMMENT_NODE) {
        node.parentNode?.removeChild(node)
        return
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return
      const element = node as Element
      const tag = element.tagName.toUpperCase()

      if (DROP_WITH_CONTENT.has(tag)) {
        element.remove()
        return
      }
      if (KEEP_BLOCKS.has(tag)) {
        const src = tag === 'IMG' ? element.getAttribute('src') ?? '' : ''
        const alt = tag === 'IMG' ? sanitizeTitle(element.getAttribute('alt') ?? '') : ''
        for (const attr of Array.from(element.attributes)) {
          element.removeAttribute(attr.name)
        }
        if (tag === 'IMG') {
          if (!SAFE_IMG_SRC.test(src)) {
            element.remove()
            return
          }
          element.setAttribute('src', src)
          element.setAttribute('alt', alt)
          element.setAttribute('loading', 'lazy')
        }
        return
      }
      // Inline formatting (strong/em/u/s/a/code/span/font/…) → unwrap, keep text.
      const parent = element.parentNode
      if (!parent) return
      while (element.firstChild) parent.insertBefore(element.firstChild, element)
      parent.removeChild(element)
    }

    walk(root)
    pruneEmptyElements(root)
    return root.innerHTML.replace(NUL, '')
  } catch {
    return html.replace(/<[^>]*>/g, ' ')
  }
}

/**
 * §54 Word Counter — Paragraphs. Counts block-level elements in stored HTML
 * (`p`/headings/`li`/`blockquote`/`pre`); plain-text bodies fall back to
 * double-newline splitting; ≥1 when any text exists, 0 when empty.
 */
export function paragraphCountOf(html: string): number {
  if (!containsHtmlLike(html)) {
    const text = html.trim()
    if (!text) return 0
    return text.split(/\n{2,}/).filter((chunk) => chunk.trim().length > 0).length
  }
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const blocks = doc.querySelectorAll(
      'p, h1, h2, h3, h4, h5, h6, li, blockquote, pre',
    )
    if (blocks.length > 0) return blocks.length
    return (doc.body.textContent ?? '').trim().length > 0 ? 1 : 0
  } catch {
    return 0
  }
}

/** Inline custom-emoji `<img>` tags count as one "character" for counters/validation. */
const CUSTOM_EMOJI_IMG =
  /<img\b[^>]*class\s*=\s*(?:"[^"]*\bbtl-emoji\b[^"]*"|'[^']*\bbtl-emoji\b[^']*')[^>]*>/gi

/** Visible text of an HTML fragment — used by validators/counters. */
export function htmlToPlainText(html: string): string {
  const source = html.replace(CUSTOM_EMOJI_IMG, '\u{1F642}')
  if (!containsHtmlLike(source)) return source
  try {
    const doc = new DOMParser().parseFromString(source, 'text/html')
    return (doc.body.textContent ?? '').replace(NUL, '')
  } catch {
    return source.replace(/<[^>]*>/g, ' ')
  }
}

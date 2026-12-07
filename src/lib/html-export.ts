/**
 * HTML Export (spec §44) — Rich Content → clean, production-ready HTML.
 *
 * Export types:
 *  - `exportHtmlFragment`    — sanitized HTML fragment (embed in another page)
 *  - `exportHtmlDocument`    — standalone, UTF-8, responsive, print-friendly
 *  - `exportPrintableHtml`   — same document + `@page`/print rules (Ctrl+P)
 *
 * Every export runs through `sanitizeRichHtml()` first — exports are
 * production-ready by construction (§44 "No Unsafe Content"). No scripts are
 * ever emitted.
 */
import { sanitizeRichHtml } from './sanitize'

/** Escape text for inclusion in an HTML element/attribute context. */
export const escapeHtml = (raw: string): string =>
  raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

/** §44 "HTML Fragment" — sanitized, self-contained fragment of the body. */
export function exportHtmlFragment(html: string): string {
  return sanitizeRichHtml(html)
}

export interface HtmlExportOptions {
  /** Post/document title — escaped before embedding. Defaults to `Document`. */
  title?: string
  /** BCP-47 language tag for `<html lang>`. Defaults to `bn`. */
  lang?: string
  /** The rich body HTML (sanitized inside this function). */
  html: string
}

/** Inline stylesheet shared by documents + printable output. Minimal, semantic, print-safe. */
const documentStyles = `
  :root { color-scheme: light; }
  body {
    margin: 0; padding: 2rem 1rem;
    background: #f6f7f8; color: #1c1e21;
    font-family: 'Inter', 'Noto Sans Bengali', system-ui, -apple-system, sans-serif;
    line-height: 1.65; font-size: 16px;
  }
  main.btl-export {
    max-width: 720px; margin: 0 auto; padding: 2rem 2.25rem;
    background: #ffffff; border: 1px solid #e4e6eb; border-radius: 12px;
  }
  h1, h2, h3, h4, h5, h6 { line-height: 1.3; margin: 1.4em 0 0.5em; }
  h1:first-child, h2:first-child, h3:first-child { margin-top: 0; }
  p { margin: 0 0 0.9em; }
  ul, ol { padding-left: 1.5em; }
  blockquote {
    margin: 1em 0; padding: 0.25em 1em;
    border-left: 4px solid #d0d3d9; color: #4b4f56; background: #f0f2f5; border-radius: 6px;
  }
  pre {
    background: #1c1e21; color: #e4e6eb; padding: 0.85em 1em; border-radius: 8px;
    overflow-x: auto; font-size: 0.9em;
  }
  code { font-family: ui-monospace, 'SFMono-Regular', Consolas, monospace; font-size: 0.92em; }
  hr { border: 0; border-top: 1px solid #e4e6eb; margin: 1.5em 0; }
  a { color: #0866ff; }
  img { max-width: 100%; height: auto; border-radius: 8px; }
  table { border-collapse: collapse; }
  @media print {
    body { background: #ffffff; padding: 0; font-size: 12pt; }
    main.btl-export { border: 0; border-radius: 0; padding: 0; max-width: none; }
    a { color: inherit; text-decoration: underline; }
    pre, blockquote, img, table { break-inside: avoid; }
  }
`

/** §44 "Printable HTML" — document + explicit page setup for printing/PDF. */
const printStyles = `
  @page { size: A4; margin: 2cm; }
`

/**
 * Standalone HTML5 document (§44 "HTML Output"): UTF-8, responsive,
 * accessible, production-ready. Body is sanitized; `title` is escaped;
 * no scripts are emitted.
 */
export function exportHtmlDocument({ title = 'Document', lang = 'bn', html }: HtmlExportOptions): string {
  const body = sanitizeRichHtml(html)
  const safeTitle = escapeHtml(title)
  const safeLang = escapeHtml(lang)
  return `<!doctype html>
<html lang="${safeLang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${safeTitle}</title>
<style>${documentStyles}</style>
</head>
<body>
<main class="btl-export">
${body}
</main>
</body>
</html>
`
}

/** Printable variant of {@link exportHtmlDocument} (§44 "Printable HTML"). */
export function exportPrintableHtml(options: HtmlExportOptions): string {
  return exportHtmlDocument(options).replace('</style>', `${printStyles}</style>`)
}

/** Filesystem-safe `.html` filename derived from a title (or `document`). */
export function slugifyFilename(title: string | undefined): string {
  const slug = (title ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0980-\u09ff]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return slug || 'document'
}

/**
 * SafeHtml (spec §43 "Safe Rendering") — the **single choke point** for
 * rendering stored rich HTML in the app. Everything that leaves
 * `dangerouslySetInnerHTML` in this codebase goes through here.
 *
 * Rendering rules applied (§43):
 *  - Trusted HTML only — input is run through `sanitizeRichHtml()` (§39)
 *    *again* at render time, on top of the write-path sanitization.
 *  - No script execution / no inline events / no dangerous URLs — guaranteed
 *    by the sanitizer's whitelist (§37/§38) + the §39 structure gate.
 *  - Visibility / role validation live in the feed (posts are already
 *    filtered for the current user before reaching the card).
 */
import { useMemo } from 'react'
import { sanitizeRichHtml } from '@/lib/sanitize'

export interface SafeHtmlProps {
  html: string
  className?: string
}

export function SafeHtml({ html, className }: SafeHtmlProps) {
  const clean = useMemo(() => sanitizeRichHtml(html), [html])
  // Editor-authored, sanitized on write and again here on render.
  // eslint-disable-next-line react/no-danger
  return <div className={className} dangerouslySetInnerHTML={{ __html: clean }} />
}

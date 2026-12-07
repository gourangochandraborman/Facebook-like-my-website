/**
 * RichTextEditor v0.6.0 — Part 5 (User Experience) complete per spec:
 * §46 keyboard shortcuts (Ctrl/Cmd+B/I/U · Shift+S · Shift+7/8 · Alt+1–3 ·
 * Shift+C · `/` · Ctrl/Cmd+K · Ctrl/Cmd+Enter → publish · Esc · cross-platform
 * Ctrl/Cmd mapping) · `aria-keyshortcuts` on toolbar controls · §47 C-menu
 * (right-click quick actions, keyboard friendly) · §48 floating toolbar on
 * text selection (auto-positioned, fade-in, hide on collapse) · §49 slash
 * commands intentionally Future · §50 placeholder (auto-hidden via
 * `data-empty`, localized `editorContext` defaults) · §51/§52 autosave +
 * draft integration (composer-level, unchanged) · §53/§54/§55 char/word/
 * paragraph counters + reading time · §56 accessibility pass
 * (aria-invalid, focus-visible, keyshortcut hints) · §57/§58 responsive
 * (horizontal scroll < md · two-row wrapped toolbar ≥ md) · §59 desktop
 * (floating toolbar + keyboard shortcuts + context menu).
 *
 * Controlled surface: `value` is a **lightly-sanitized HTML string** authored
 * by this editor; rendering elsewhere sanitizes again (defense in depth).
 * The foundation keeps the SAME element id (`#body`) so smoke suites keep
 * resolving their target, and plain-text flows stay valid via `htmlToPlainText()`
 * (validators, counters, duplicate detection).
 *
 * Security: writes via `execCommand` cannot inject markup — the browser owns
 * the DOM. `sanitizeRichHtml()` runs at publish-time and at render-time AND
 * at paste-time AND at copy-time — four layers keep hostile HTML (color: red,
 * url(…), onclick, javascript:) from ever landing, while keeping the editor's
 * own inline style output (color/background/font-size/text-align) within the
 * allowlist.
 *
 * Paste modes (§40): `keep` (default) sanitizes + normalizes external HTML
 * (Word/Docs junk unwrapped, comments/empty tags pruned) · `strip` keeps block
 * structure but removes inline formatting · `plain` inserts raw text.
 * `Ctrl/Cmd+Shift+V` forces `plain` for a single paste.
 */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  ClipboardPaste,
  Code2,
  Copy,
  Download,
  Eraser,
  Ellipsis,
  FileCode2,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Heading5,
  Heading6,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Palette,
  Paperclip,
  Printer,
  Quote,
  Redo2,
  RemoveFormatting,
  Scissors,
  Strikethrough,
  TextSelect,
  Type,
  Underline as UnderlineIcon,
  Undo2,
  X,
} from 'lucide-react'
import { EmojiPicker, type EmojiPick } from '@/components/ui/EmojiPicker'
import { createPortal } from 'react-dom'
import { ColorPickerPopup } from '@/components/ui/ColorPickerPopup'
import { EditorContextMenu } from '@/components/ui/EditorContextMenu'
import { cn } from '@/lib/utils'
import { htmlToPlainText, paragraphCountOf, sanitizeRichHtml, stripFormattingHtml, stripZeroWidthChars } from '@/lib/sanitize'
import { exportHtmlDocument, exportHtmlFragment, exportPrintableHtml, slugifyFilename } from '@/lib/html-export'
import type { LucideIcon } from 'lucide-react'

export interface RichTextEditorProps {
  id?: string
  value: string
  onChange: (next: string) => void
  placeholder?: string
  maxLength?: number
  autoFocus?: boolean
  className?: string
  'aria-label'?: string
  /**
   * Optional image insertion contract (spec §27 Image Embed): the consumer
   * validates + compresses; editor inserts the resulting `<img>` at the caret.
   * Return `null` to cancel insertion (notice handled by consumer).
   */
  onInsertImage?: (file: File) => Promise<{ dataUrl: string; alt: string } | null>
  /**
   * Optional attachment callback (spec §28 File Attachment): adds the file to
   * the post-level attachment list rendered below the body.
   */
  onAddAttachment?: (file: File) => Promise<void>
  /**
   * Optional document title used for §44 HTML-export filenames
   * (`slugifyFilename`). Falls back to `document`.
   */
  exportName?: string
  /**
   * §51/§46 Ctrl/Cmd+Enter — publish the current document. The editor stays
   * controlled; the consumer owns the submit pipeline.
   */
  onSubmitShortcut?: () => void
  /**
   * §50 Dynamic Placeholder — picks a localized default when `placeholder`
   * is not set explicitly (own placeholder always wins).
   */
  editorContext?: 'post' | 'comment' | 'reply' | 'announcement' | 'course' | 'bio'
  /**
   * §62 Comments Integration — trims the chrome for inline surfaces
   * (comments, replies): only History · Bold · Italic · Underline · Link ·
   * Emoji (spec §62 feature set), no footer counters except characters, no
   * export popover, smaller min-height. The composing pipeline is identical.
   */
  lightweight?: boolean
}

/** §50 Dynamic Placeholder — localized defaults per writing surface. */
const EDITOR_CONTEXT_PLACEHOLDERS: Record<NonNullable<RichTextEditorProps['editorContext']>, string> = {
  post: 'কী প্ল্যান করেছো, কী শিখলে, কী বাকি রইলো...',
  comment: 'মন্তব্য লিখো...',
  reply: 'উত্তর লিখো...',
  announcement: 'ঘোষণা লিখুন...',
  course: 'কোর্সের বর্ণনা লিখুন...',
  bio: 'নিজের সম্পর্কে লিখুন...',
}

/** Words @ ≈200 wpm. */
export function wordCountOf(text: string): number {
  const trimmed = text.trim()
  return trimmed ? trimmed.split(/\s+/).length : 0
}

export function readingMinutes(words: number): number {
  if (words <= 0) return 0
  return Math.max(1, Math.ceil(words / 200))
}

interface ToolbarButton {
  key: string
  label: string
  icon?: LucideIcon
  /** Filled swatch for color picks — rendered as a dot. */
  swatch?: string
  /** Plain text glyph for size picks (S N M L XL). */
  text?: string
  /** Machine-readable shortcut(s) for assistive tech (§56 `aria-keyshortcuts`). */
  keysc?: string
  run: (ctx: ToolbarContext, value?: string) => void
  /** Enabled? When false the button renders disabled with a "Future" tooltip. */
  enabled: boolean
  future?: string
  /** Optional value passed to run() — colors, sizes, etc. */
  value?: string
}

interface ToolbarContext {
  exec: (command: string, value?: string) => void
  insertHtml: (html: string) => void
  insertPlain: (text: string) => void
  /** Block-format with selection splitting (headings/paragraphs). */
  formatBlockSmart: (tag: string) => void
}

/* ------------------------------------------------------------------ */
/* §selection-aware block formatting (headings)                        */
/*                                                                     */
/* Native `execCommand('formatBlock')` always retags the WHOLE block    */
/* containing the selection. The editor instead splits the affected     */
/* block(s) at the selection boundaries, retags only the selected       */
/* fragment (and, for multi-block selections, the blocks fully or       */
/* partially inside it), leaving the surrounding text as-is.            */
/* ------------------------------------------------------------------ */

const INLINE_TAGS = new Set([
  'STRONG', 'B', 'EM', 'I', 'U', 'S', 'SPAN', 'A', 'CODE', 'BR', 'IMG', 'FONT',
])

/** Wrap contiguous inline runs of children directly under the editor in <p>. */
const normalizeInlineRuns = (editor: HTMLElement) => {
  let bucket: ChildNode[] = []
  const flush = () => {
    if (bucket.length === 0) return
    const first = bucket[0]
    const p = document.createElement('p')
    first.parentNode?.insertBefore(p, first)
    for (const node of bucket) p.appendChild(node)
    bucket = []
  }
  for (const child of Array.from(editor.childNodes)) {
    const isInline =
      child.nodeType === Node.TEXT_NODE ||
      (child.nodeType === Node.ELEMENT_NODE && INLINE_TAGS.has((child as HTMLElement).tagName))
    if (isInline) bucket.push(child)
    else flush()
  }
  flush()
}

/** First node inside `block` that comes right after `node`, or null at block end. */
const nextNodeWithin = (block: HTMLElement, node: Node): Node | null => {
  let current: Node | null = node
  while (current) {
    if (current.nextSibling) return current.nextSibling
    const parent: Node | null = current.parentNode
    if (!parent || parent === block) return null
    current = parent
  }
  return null
}

/**
 * Compute the first node of the "right" side of a split at (container, offset).
 * Returns null when the boundary sits exactly at the end of `block`.
 */
const splitPointOf = (
  block: HTMLElement,
  container: Node,
  offset: number,
): Node | null => {
  if (container.nodeType === Node.TEXT_NODE) {
    const text = container as Text
    if (offset >= text.data.length) return nextNodeWithin(block, text)
    if (offset === 0) return text
    return text.splitText(offset)
  }
  const child = container.childNodes[offset]
  if (child) return child
  return nextNodeWithin(block, container)
}

/**
 * Split `block` at the boundary before `node` (which must be inside it). All
 * content from `node` onwards is moved into a fresh clone of `block` inserted
 * right after it; nested inline elements (<strong>…) are split too. Returns
 * the right-hand block.
 */
const splitBlockAtNode = (block: HTMLElement, node: Node): HTMLElement => {
  const chain: HTMLElement[] = []
  let el =
    (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement) as HTMLElement | null
  while (el && el !== block) {
    chain.push(el) // inside-out
    el = el.parentElement
  }
  // Split each ancestor inside-out, moving the right half into a clone.
  let current: Node = node
  for (const ancestor of chain) {
    const clone = ancestor.cloneNode(false) as HTMLElement
    let sib: Node | null = current
    while (sib) {
      const next: Node | null = sib.nextSibling
      clone.appendChild(sib)
      sib = next
    }
    if (ancestor.nextSibling) ancestor.parentNode?.insertBefore(clone, ancestor.nextSibling)
    else ancestor.parentNode?.appendChild(clone)
    current = clone
  }
  const rightBlock = block.cloneNode(false) as HTMLElement
  let sib: Node | null = current
  while (sib) {
    const next: Node | null = sib.nextSibling
    rightBlock.appendChild(sib)
    sib = next
  }
  if (block.nextSibling) block.parentNode?.insertBefore(rightBlock, block.nextSibling)
  else block.parentNode?.appendChild(rightBlock)
  return rightBlock
}

/** Retag a block element, moving its children into the new tag. */
const retagBlock = (block: HTMLElement, tag: string): HTMLElement => {
  if (block.tagName.toLowerCase() === tag.toLowerCase()) return block
  const el = document.createElement(tag)
  while (block.firstChild) el.appendChild(block.firstChild)
  block.replaceWith(el)
  return el
}

/**
 * Snapshot of the selection boundaries as plain (node, offset) references.
 * Chrome re-anchors every Range whose boundary sits at a text-split position,
 * so DOM splitting can never be driven by a live Range — drive it by
 * references captured before the first mutation.
 */
interface SelectionSnap {
  aNode: Node
  aOffset: number
  fNode: Node
  fOffset: number
}

/**
 * Apply a block format (h1–h6 / p) honoring the selection:
 *   • selection covering a whole block → whole block(s) (browser-like)
 *   • partial selection → only the selected fragment becomes the block
 * Root-level blocks only; selections nested inside lists fall back to native.
 * End boundary is split before the start boundary so start references stay valid.
 */
const applyBlockFormat = (
  editor: HTMLElement,
  snap: SelectionSnap,
  tag: string,
): { changed: boolean; converted: HTMLElement[] } => {
  const rootBlockOf = (node: Node): HTMLElement | null => {
    let el = (
      node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement
    ) as HTMLElement | null
    if (!el) return null
    while (el.parentNode && el.parentNode !== editor) el = el.parentNode as HTMLElement
    return el.parentNode === editor ? el : null
  }

  const startBlock = rootBlockOf(snap.aNode)
  const endBlock = rootBlockOf(snap.fNode)
  if (!startBlock || !endBlock) return { changed: false, converted: [] }

  // "At block start/end" = no visible content before/after the selection inside
  // the block (boundary comparisons against selectNodeContents() ranges can
  // never equal 0 across node types — use content, not node identity).
  const isAtBlockStart = (block: HTMLElement, node: Node, offset: number) => {
    const r = document.createRange()
    r.setStart(block, 0)
    r.setEnd(node, offset)
    if (r.toString().trim().length > 0) return false
    return !r.cloneContents().querySelector('img, hr, video, audio, iframe')
  }
  const isAtBlockEnd = (block: HTMLElement, node: Node, offset: number) => {
    const r = document.createRange()
    r.setStart(node, offset)
    r.setEnd(block, block.childNodes.length)
    if (r.toString().trim().length > 0) return false
    return !r.cloneContents().querySelector('img, hr, video, audio, iframe')
  }

  const singleBlock = startBlock === endBlock
  const coversStart = isAtBlockStart(startBlock, snap.aNode, snap.aOffset)
  const coversEnd = isAtBlockEnd(endBlock, snap.fNode, snap.fOffset)
  const coversAll = singleBlock && coversStart && coversEnd
  if (coversAll) {
    return { changed: false, converted: [retagBlock(startBlock, tag)] }
  }

  // Step 1 — split the END boundary first (start references stay valid).
  if (!coversEnd) {
    const np = splitPointOf(endBlock, snap.fNode, snap.fOffset)
    if (np) splitBlockAtNode(endBlock, np)
  }
  // Step 2 — split the START boundary. In multi-block, endBlock keeps the
  // selection-end block; in single-block everything left is the selection.
  let middleStart = startBlock
  if (!coversStart) {
    const np = splitPointOf(startBlock, snap.aNode, snap.aOffset)
    if (np) middleStart = splitBlockAtNode(startBlock, np)
  }
  // Step 3 — retag everything from the selection start block to selection end block.
  const endBound = singleBlock ? middleStart : endBlock
  const converted: HTMLElement[] = []
  let cursor: ChildNode | null = middleStart
  while (cursor) {
    if (cursor.nodeType === Node.ELEMENT_NODE) converted.push(cursor as HTMLElement)
    if (cursor === endBound) break
    cursor = cursor.nextSibling
  }
  for (const block of converted) retagBlock(block, tag)
  return { changed: true, converted }
}

/** HTML for inserting an inline `<code>` around the live selection (or empty). */
const selectedCodeHtml = (): string => {
  const selection = window.getSelection()
  const selected = selection?.toString() ?? ''
  return selected.trim()
    ? `<code>${selected
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')}</code>`
    : '<code></code>'
}

/** One toolbar control — swatch / text glyph / icon (or the color popups). */
function ToolbarButton({
  button,
  ctx,
  dense = false,
}: {
  button: ToolbarButton
  ctx: ToolbarContext
  /** Tighter 24px cell — used by the two-row toolbar. */
  dense?: boolean
}) {
  if (button.key === 'tc-more' || button.key === 'hl-more') {
    const isText = button.key === 'tc-more'
    return (
      <ColorPickerPopup
        mode={isText ? 'text' : 'highlight'}
        triggerLabel={isText ? 'টেক্সট রঙ — আরও রঙ' : 'হাইলাইট — আরও রঙ'}
        onPick={(hex) => {
          if (hex) ctx.exec(isText ? 'foreColor' : 'hiliteColor', hex)
          else ctx.exec(isText ? 'foreColor' : 'hiliteColor', isText ? '#e4e6eb' : 'transparent')
        }}
      />
    )
  }
  const Icon = button.icon
  return (
    <button
      type="button"
      // Keep selection alive while the button steals focus.
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => button.run(ctx, button.value)}
      disabled={!button.enabled}
      aria-label={button.label}
      aria-keyshortcuts={button.keysc}
      aria-disabled={!button.enabled}
      title={
        button.enabled
          ? button.label
          : `${button.label} — ${button.future ?? 'শীঘ্রই'}`
      }
      className={cn(
        'grid touch-manipulation place-items-center rounded-md transition-colors',
        dense ? 'size-6' : 'size-7',
        button.enabled
          ? 'cursor-pointer text-ink-muted hover:bg-surface-hover hover:text-ink'
          : 'cursor-not-allowed text-ink-subtle opacity-50',
      )}
    >
      {button.swatch ? (
        <span
          aria-hidden="true"
          className="size-5 rounded-full border border-white/15"
          style={{ backgroundColor: button.swatch }}
        />
      ) : button.text ? (
        <span className="text-[11px] font-bold leading-none text-ink-muted">{button.text}</span>
      ) : Icon ? (
        <Icon className="size-4" aria-hidden="true" />
      ) : null}
    </button>
  )
}

/** Editor commands — browser-owned DOM, no markup injection risk. */
const BUTTONS: Array<{
  group: string
  label: string
  buttons: ToolbarButton[]
}> = [
  {
    group: 'history',
    label: 'ইতিহাস',
    buttons: [
      { key: 'undo', label: 'Undo', icon: Undo2, keysc: 'Control+Z', enabled: true, run: ({ exec }) => exec('undo') },
      { key: 'redo', label: 'Redo', icon: Redo2, keysc: 'Control+Y Control+Shift+Z', enabled: true, run: ({ exec }) => exec('redo') },
    ],
  },
  {
    group: 'blocks',
    label: 'হেডিং',
    buttons: [
      { key: 'h1', label: 'H1', icon: Heading1, keysc: 'Control+Alt+1', enabled: true, run: ({ formatBlockSmart }) => formatBlockSmart('h1') },
      { key: 'h2', label: 'H2', icon: Heading2, keysc: 'Control+Alt+2', enabled: true, run: ({ formatBlockSmart }) => formatBlockSmart('h2') },
      { key: 'h3', label: 'H3', icon: Heading3, keysc: 'Control+Alt+3', enabled: true, run: ({ formatBlockSmart }) => formatBlockSmart('h3') },
      { key: 'h4', label: 'H4', icon: Heading4, enabled: true, run: ({ formatBlockSmart }) => formatBlockSmart('h4') },
      { key: 'h5', label: 'H5', icon: Heading5, enabled: true, run: ({ formatBlockSmart }) => formatBlockSmart('h5') },
      { key: 'h6', label: 'H6', icon: Heading6, enabled: true, run: ({ formatBlockSmart }) => formatBlockSmart('h6') },
      { key: 'p', label: 'Paragraph', icon: ChevronDown, enabled: true, run: ({ formatBlockSmart }) => formatBlockSmart('p') },
    ],
  },
  {
    group: 'emphasis',
    label: 'জোর দেওয়া',
    buttons: [
      { key: 'bold', label: 'Bold', icon: Bold, keysc: 'Control+B', enabled: true, run: ({ exec }) => exec('bold') },
      { key: 'italic', label: 'Italic', icon: Italic, keysc: 'Control+I', enabled: true, run: ({ exec }) => exec('italic') },
      { key: 'underline', label: 'Underline', icon: UnderlineIcon, keysc: 'Control+U', enabled: true, run: ({ exec }) => exec('underline') },
      { key: 'strike', label: 'Strikethrough', icon: Strikethrough, keysc: 'Control+Shift+S', enabled: true, run: ({ exec }) => exec('strikeThrough') },
    ],
  },
  {
    group: 'alignment',
    label: 'অ্যালাইনমেন্ট',
    buttons: [
      { key: 'alignLeft', label: 'Left align', icon: AlignLeft, enabled: true, run: ({ exec }) => exec('justifyLeft') },
      { key: 'alignCenter', label: 'Center', icon: AlignCenter, enabled: true, run: ({ exec }) => exec('justifyCenter') },
      { key: 'alignRight', label: 'Right align', icon: AlignRight, enabled: true, run: ({ exec }) => exec('justifyRight') },
      { key: 'alignJustify', label: 'Justify', icon: AlignJustify, enabled: true, run: ({ exec }) => exec('justifyFull') },
    ],
  },
  {
    group: 'lists',
    label: 'লিস্ট',
    buttons: [
      { key: 'ul', label: 'Bullet list', icon: List, keysc: 'Control+Shift+8', enabled: true, run: ({ exec }) => exec('insertUnorderedList') },
      { key: 'ol', label: 'Numbered list', icon: ListOrdered, keysc: 'Control+Shift+7', enabled: true, run: ({ exec }) => exec('insertOrderedList') },
    ],
  },
  {
    group: 'blocks2',
    label: 'ব্লক',
    buttons: [
      { key: 'quote', label: 'Quote', icon: Quote, enabled: true, run: ({ exec }) => exec('formatBlock', 'blockquote') },
      { key: 'pre', label: 'Code block', icon: Code2, keysc: 'Control+Shift+C', enabled: true, run: ({ exec }) => exec('formatBlock', 'pre') },
      { key: 'code', label: 'Inline code', icon: Code2, keysc: 'Control+/', enabled: true, run: ({ insertHtml }) => insertHtml(selectedCodeHtml()) },
      { key: 'hr', label: 'Horizontal rule', icon: Minus, enabled: true, run: ({ exec }) => exec('insertHorizontalRule') },
    ],
  },
  {
    group: 'text-color',
    label: 'টেক্সট রঙ',
    buttons: [
      { key: 'tc-blue', label: 'Text color: Blue', swatch: '#8ab4f8', enabled: true, value: '#8ab4f8', run: ({ exec }, value) => exec('foreColor', value) },
      { key: 'tc-danger', label: 'Text color: Red', swatch: '#f02849', enabled: true, value: '#f02849', run: ({ exec }, value) => exec('foreColor', value) },
      { key: 'tc-green', label: 'Text color: Green', swatch: '#31a24c', enabled: true, value: '#31a24c', run: ({ exec }, value) => exec('foreColor', value) },
      { key: 'tc-warning', label: 'Text color: Yellow', swatch: '#f7b928', enabled: true, value: '#f7b928', run: ({ exec }, value) => exec('foreColor', value) },
      { key: 'tc-teal', label: 'Text color: Teal', swatch: '#2dd4bf', enabled: true, value: '#2dd4bf', run: ({ exec }, value) => exec('foreColor', value) },
      { key: 'tc-violet', label: 'Text color: Violet', swatch: '#d8b4fe', enabled: true, value: '#d8b4fe', run: ({ exec }, value) => exec('foreColor', value) },
      { key: 'tc-pink', label: 'Text color: Pink', swatch: '#f9a8d4', enabled: true, value: '#f9a8d4', run: ({ exec }, value) => exec('foreColor', value) },
      { key: 'tc-bright', label: 'Text color: Bright', swatch: '#e4e6eb', enabled: true, value: '#e4e6eb', run: ({ exec }, value) => exec('foreColor', value) },
      { key: 'tc-clear', label: 'Remove text color', icon: RemoveFormatting, enabled: true, value: '#e4e6eb', run: ({ exec }, value) => exec('foreColor', value) },
      // Rendered as a wide-palette popup (see toolbar special case).
      { key: 'tc-more', label: 'আরও রঙ…', icon: Palette, enabled: true, run: () => {} },
    ],
  },
  {
    group: 'highlight',
    label: 'হাইলাইট',
    buttons: [
      { key: 'hl-yellow', label: 'Highlight: Yellow', swatch: '#fef08a', enabled: true, value: '#fef08a', run: ({ exec }, value) => exec('hiliteColor', value) },
      { key: 'hl-mint', label: 'Highlight: Mint', swatch: '#bbf7d0', enabled: true, value: '#bbf7d0', run: ({ exec }, value) => exec('hiliteColor', value) },
      { key: 'hl-rose', label: 'Highlight: Rose', swatch: '#fecdd3', enabled: true, value: '#fecdd3', run: ({ exec }, value) => exec('hiliteColor', value) },
      { key: 'hl-blue', label: 'Highlight: Blue', swatch: '#bfdbfe', enabled: true, value: '#bfdbfe', run: ({ exec }, value) => exec('hiliteColor', value) },
      { key: 'hl-violet', label: 'Highlight: Violet', swatch: '#e9d5ff', enabled: true, value: '#e9d5ff', run: ({ exec }, value) => exec('hiliteColor', value) },
      { key: 'hl-teal', label: 'Highlight: Teal', swatch: '#99f6e4', enabled: true, value: '#99f6e4', run: ({ exec }, value) => exec('hiliteColor', value) },
      { key: 'hl-clear', label: 'Remove highlight', icon: Eraser, enabled: true, value: 'transparent', run: ({ exec }, value) => exec('hiliteColor', value) },
      // Rendered as a wide-palette popup (see toolbar special case).
      { key: 'hl-more', label: 'আরও রঙ…', icon: Palette, enabled: true, run: () => {} },
    ],
  },
  {
    group: 'font-size',
    label: 'আকার',
    buttons: [
      { key: 'fs-s', label: 'Small', text: 'S', enabled: true, value: '1', run: ({ exec }, value) => exec('fontSize', value) },
      { key: 'fs-n', label: 'Normal', text: 'N', enabled: true, value: '3', run: ({ exec }, value) => exec('fontSize', value) },
      { key: 'fs-m', label: 'Medium', text: 'M', enabled: true, value: '4', run: ({ exec }, value) => exec('fontSize', value) },
      { key: 'fs-l', label: 'Large', text: 'L', enabled: true, value: '5', run: ({ exec }, value) => exec('fontSize', value) },
      { key: 'fs-xl', label: 'Extra Large', text: 'XL', enabled: true, value: '6', run: ({ exec }, value) => exec('fontSize', value) },
    ],
  },
  {
    group: 'future',
    label: 'কালের জন্য',
    buttons: [
      { key: 'font', label: 'Font family', icon: Type, enabled: false, future: 'Part 6', run: () => {} },
    ],
  },
]

export function RichTextEditor({
  id = 'body',
  value,
  onChange,
  placeholder,
  maxLength,
  autoFocus,
  className,
  'aria-label': ariaLabel,
  onInsertImage,
  onAddAttachment,
  exportName,
  onSubmitShortcut,
  editorContext,
  lightweight = false,
}: RichTextEditorProps) {
  const contentRef = useRef<HTMLDivElement | null>(null)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const imageInputRef = useRef<HTMLInputElement | null>(null)
  const attachmentInputRef = useRef<HTMLInputElement | null>(null)
  // Link popover state — persisted across focus shifts (popover steals focus).
  const savedRangeRef = useRef<Range | null>(null)
  // Last NON-collapsed selection inside the editor — toolbar clicks that
  // shift focus to a button collapse the live Selection before a handler
  // runs (and that collapse fires selectionchange, overwriting the tracker);
  // keep a non-collapsed snapshot and restore it on demand.
  const lastEditorRangeRef = useRef<Range | null>(null)
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')
  const [linkMode, setLinkMode] = useState<'insert' | 'edit'>('insert')
  // §40 Paste modes — default "Keep Formatting". Ctrl/Cmd+Shift+V forces plain.
  const [pasteMode, setPasteMode] = useState<'keep' | 'strip' | 'plain'>('keep')
  const pasteModeRef = useRef(pasteMode)
  pasteModeRef.current = pasteMode
  const plainPasteRef = useRef(false)
  // §44 Export popover (footer download button).
  const [exportOpen, setExportOpen] = useState(false)
  // §47 Right-click context menu position (null = closed).
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null)
  // §48 Floating toolbar position relative to the editor root (null = hidden).
  const [floatToolbar, setFloatToolbar] = useState<{ top: number; left: number } | null>(null)
  // "সব টুল" (all tools) popup — opens from the floating toolbar button; shows
  // the complete BUTTONS grid. Own visibility so the floating bar may hide.
  const [toolsOpen, setToolsOpen] = useState(false)
  const toolsButtonRef = useRef<HTMLButtonElement | null>(null)
  const toolsPanelRef = useRef<HTMLDivElement | null>(null)
  const [toolsPanelPos, setToolsPanelPos] = useState<{ top?: number; bottom?: number; left: number } | null>(null)
  // §50 Placeholder — localized default when the consumer doesn't set one.
  const resolvedPlaceholder = placeholder ?? (editorContext ? EDITOR_CONTEXT_PLACEHOLDERS[editorContext] : undefined)
  const plainText = useMemo(() => htmlToPlainText(value), [value])
  const paragraphs = useMemo(() => paragraphCountOf(value), [value])
  const isEmpty = useMemo(
    () => plainText.trim().length === 0 && !/<(img|hr)\b/i.test(value),
    [plainText, value],
  )
  const remaining = maxLength != null ? Math.max(0, maxLength - plainText.length) : null
  const words = useMemo(() => wordCountOf(plainText), [plainText])
  const minutes = useMemo(() => readingMinutes(words), [words])
  const over = maxLength != null && plainText.length > maxLength

  /** One-way sync from parent value → DOM, carefully avoiding caret jumps. */
  useLayoutEffect(() => {
    // CSS-mode formatting — spans with inline styles instead of legacy <font>.
    try {
      document.execCommand('styleWithCSS', false, 'true')
    } catch {
      // best effort
    }
    const el = contentRef.current
    if (!el) return
    if (el.innerHTML !== value) el.innerHTML = value
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const el = contentRef.current
    if (!el) return
    if (el.innerHTML !== value) el.innerHTML = value
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  const emitChange = useCallback(() => {
    const el = contentRef.current
    if (!el) return
    onChange(stripZeroWidthChars(el.innerHTML))
  }, [onChange])

  const insertHtml = useCallback(
    (html: string) => {
      const el = contentRef.current
      if (!el) return
      el.focus()
      document.execCommand('insertHTML', false, html)
      emitChange()
    },
    [emitChange],
  )

  const insertPlain = useCallback(
    (text: string) => {
      const el = contentRef.current
      if (!el) return
      el.focus()
      document.execCommand('insertText', false, text)
      emitChange()
    },
    [emitChange],
  )

  /**
   * Emoji insertion — unicode glyphs go in as text; a custom (uploaded) emoji
   * goes in as an inline `<img class="btl-emoji">` that the sanitizer allows
   * (data:image/* src + btl-* class), so it survives write/render cleaning.
   */
  const handleEmojiPick = useCallback(
    (pick: EmojiPick) => {
      if (pick.type === 'unicode') {
        insertPlain(pick.emoji)
        return
      }
      // Bengali letters are full of combining marks — they are intentionally allowed.
      // eslint-disable-next-line no-misleading-character-class
      const safeName = pick.name.replace(/[^a-z0-9\u09c0-\u09ff-]/gi, '-').slice(0, 32) || 'emoji'
      insertHtml(
        `<img class="btl-emoji" src="${pick.dataUrl}" alt=":${safeName}:" width="20" height="20" />`,
      )
    },
    [insertHtml, insertPlain],
  )

  const exec = useCallback(
    (command: string, value?: string) => {
      const el = contentRef.current
      if (!el) return
      el.focus()
      document.execCommand(command, false, value)
      emitChange()
    },
    [emitChange],
  )

  /**
   * §46-style block formatting for headings/paragraphs — applies the tag ONLY
   * to the current selection (splitting the surrounding block), not to the
   * whole line. Falls back to native `formatBlock` for collapsed selections,
   * whole-block selections, and selections nested inside lists.
   */
  const formatBlockSmart = useCallback(
    (tag: string) => {
      const editor = contentRef.current
      if (!editor) return
      const selection = window.getSelection()
      // Prefer the live Selection; fall back to the last tracked non-collapsed
      // one when focus moved to a toolbar button (focus shift collapses the
      // live range — activeElement tells us the caret is no longer in the
      // editor).
      const focusInEditor = document.activeElement === editor
      const live = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null
      let range = live && editor.contains(live.commonAncestorContainer) ? live : null
      if (!range || (range.collapsed && !focusInEditor)) {
        const saved = lastEditorRangeRef.current
        if (saved && document.contains(saved.commonAncestorContainer) && editor.contains(saved.commonAncestorContainer)) {
          range = saved.cloneRange()
          editor.focus()
          const sel = window.getSelection()
          sel?.removeAllRanges()
          sel?.addRange(range)
          range = sel?.rangeCount ? sel.getRangeAt(0) : range
        }
      }
      if (!range) {
        exec('formatBlock', tag)
        return
      }
      // Snapshot the boundary references BEFORE re-wrapping inline runs —
      // moving nodes across parents collapses/mutates a live Range in Chrome.
      const snap: SelectionSnap = {
        aNode: range.startContainer,
        aOffset: range.startOffset,
        fNode: range.endContainer,
        fOffset: range.endOffset,
      }
      normalizeInlineRuns(editor)
      if (snap.aNode === snap.fNode && snap.aOffset === snap.fOffset) {
        exec('formatBlock', tag)
        return
      }
      let result: { changed: boolean; converted: HTMLElement[] }
      try {
        result = applyBlockFormat(editor, snap, tag)
      } catch {
        // Last-resort fallback: native block formatting (whole block).
        exec('formatBlock', tag)
        return
      }
      if (!result.changed && result.converted.length === 0) {
        // Nested (list item) or non-block selection — use native behavior.
        exec('formatBlock', tag)
        return
      }
      // Re-select the converted fragment so the caret reflects what changed.
      if (result.converted.length > 0) {
        const sel = window.getSelection()
        const block = result.converted[0]
        if (sel && document.contains(block)) {
          editor.focus()
          const selRange = document.createRange()
          selRange.selectNodeContents(block)
          sel.removeAllRanges()
          sel.addRange(selRange)
        }
      }
      emitChange()
    },
    [emitChange, exec],
  )

  /** §46 shared Inline Code path (toolbar button + Ctrl+/ + context menu). */
  const applyInlineCode = useCallback(() => {
    insertHtml(selectedCodeHtml())
  }, [insertHtml])

  // Toolbar action context — shared by the main toolbar and the all-tools popup.
  const ctx: ToolbarContext = { exec, insertHtml, insertPlain, formatBlockSmart }

  // §48 Floating toolbar — track the live selection; show/hide + auto-position.
  useEffect(() => {
    let raf = 0
    const update = () => {
      window.cancelAnimationFrame(raf)
      raf = window.requestAnimationFrame(() => {
        const host = contentRef.current
        const root = rootRef.current
        const selection = window.getSelection()
        if (!host || !root || !selection || selection.rangeCount === 0) {
          setFloatToolbar(null)
          return
        }
        const range = selection.getRangeAt(0)
        if (range.collapsed || !host.contains(range.commonAncestorContainer)) {
          setFloatToolbar(null)
          return
        }
        if (range.toString().trim().length === 0) {
          setFloatToolbar(null)
          return
        }
        const rect = range.getBoundingClientRect()
        const rootRect = root.getBoundingClientRect()
        const barWidth = 304
        const top = Math.max(4, rect.top - rootRect.top - 46)
        const ideal = rect.left - rootRect.left + rect.width / 2 - barWidth / 2
        const left = Math.min(Math.max(4, ideal), Math.max(4, rootRect.width - barWidth - 4))
        setFloatToolbar({ top, left })
      })
    }
    document.addEventListener('selectionchange', update)
    return () => {
      document.removeEventListener('selectionchange', update)
      window.cancelAnimationFrame(raf)
    }
  }, [])

  /**
   * §41 Clipboard Handling — write a **sanitized rich + plain-text** flavor
   * pair to the clipboard. Selection copy and multi-block copy both serialize
   * the live selection (lists / headings / quotes survive), images survive
   * when they pass the sanitizer's src allowlist, and no inline event or
   * style can leak out. Returns whether the selection was inside the editor.
   */
  const writeCleanClipboard = useCallback(
    (event: React.ClipboardEvent<HTMLDivElement>): boolean => {
      const host = contentRef.current
      const selection = window.getSelection()
      if (!host || !selection || selection.rangeCount === 0) return false
      const range = selection.getRangeAt(0)
      if (!host.contains(range.commonAncestorContainer)) return false
      const scratch = document.createElement('div')
      scratch.appendChild(range.cloneContents())
      event.clipboardData.setData('text/html', sanitizeRichHtml(scratch.innerHTML))
      event.clipboardData.setData('text/plain', selection.toString())
      event.preventDefault()
      return true
    },
    [],
  )

  /** §41 Plain Copy / Cut fallback keeps the same flavors minus formatting. */
  const handleCopy = useCallback(
    (event: React.ClipboardEvent<HTMLDivElement>) => {
      writeCleanClipboard(event)
    },
    [writeCleanClipboard],
  )

  const handleCut = useCallback(
    (event: React.ClipboardEvent<HTMLDivElement>) => {
      if (writeCleanClipboard(event)) {
        document.execCommand('delete')
        emitChange()
      }
    },
    [writeCleanClipboard, emitChange],
  )

  /**
   * §47 — "Cut" from the context menu. `execCommand('cut')` silently fails in
   * many Chrome/Electron builds, so write the sanitized rich + plain flavors
   * to the clipboard directly, then remove the selection via Range
   * (`deleteContents`) — undoable as one editor mutation in the browser.
   */
  const cutSelection = useCallback(() => {
    const el = contentRef.current
    const selection = window.getSelection()
    if (!el || !selection || selection.rangeCount === 0) return
    const range = selection.getRangeAt(0)
    if (!el.contains(range.commonAncestorContainer)) return
    if (range.collapsed) return
    const plain = selection.toString()
    const scratch = document.createElement('div')
    scratch.appendChild(range.cloneContents())
    const rich = sanitizeRichHtml(scratch.innerHTML)
    const remove = () => {
      range.deleteContents()
      emitChange()
    }
    if (navigator.clipboard?.write) {
      const item = new ClipboardItem({
        'text/html': new Blob([rich], { type: 'text/html' }),
        'text/plain': new Blob([plain], { type: 'text/plain' }),
      })
      navigator.clipboard.write([item]).then(remove, remove)
    } else if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(plain).then(remove, remove)
    } else {
      remove()
    }
  }, [emitChange])

  /** §47 — "Copy" from the context menu (execCommand('copy') may be blocked). */
  const copySelection = useCallback(() => {
    const el = contentRef.current
    const selection = window.getSelection()
    if (!el || !selection || selection.rangeCount === 0) return
    const range = selection.getRangeAt(0)
    if (!el.contains(range.commonAncestorContainer)) return
    if (range.collapsed) return
    const plain = selection.toString()
    const scratch = document.createElement('div')
    scratch.appendChild(range.cloneContents())
    const rich = sanitizeRichHtml(scratch.innerHTML)
    if (navigator.clipboard?.write) {
      const item = new ClipboardItem({
        'text/html': new Blob([rich], { type: 'text/html' }),
        'text/plain': new Blob([plain], { type: 'text/plain' }),
      })
      navigator.clipboard.write([item]).catch(() => {
        navigator.clipboard?.writeText(plain).catch(() => {})
      })
    } else {
      navigator.clipboard?.writeText(plain).catch(() => {})
    }
  }, [])

  /** §40 "Paste as Plain Text" — insert raw text, honoring line breaks. */
  const insertPlainTextBlock = useCallback((text: string) => {
    const escaped = text
      .replace(/\r\n/g, '\n')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
    document.execCommand('insertHTML', false, escaped.replace(/\n/g, '<br>'))
  }, [])

  /**
   * Insert a clipboard payload using the same paste rules as the `paste`
   * event handler (§40): keep → sanitized HTML · strip → block structure
   * only · plain → raw text with line breaks preserved.
   */
  const insertClipboardContent = useCallback(
    (html: string, text: string, mode: 'keep' | 'strip' | 'plain') => {
      const el = contentRef.current
      if (!el) return
      el.focus()
      const m = plainPasteRef.current ? 'plain' : mode
      plainPasteRef.current = false
      if (m === 'plain') {
        if (text) insertPlainTextBlock(text)
        else if (html) insertPlainTextBlock(html.replace(/<[^>]*>/g, ' '))
      } else if (m === 'strip') {
        if (html) document.execCommand('insertHTML', false, stripFormattingHtml(html))
        else if (text) insertPlainTextBlock(text)
      } else {
        // Keep Formatting (default) — sanitized + normalized (§39/§40).
        if (html) document.execCommand('insertHTML', false, sanitizeRichHtml(html))
        else if (text) insertPlainTextBlock(text)
      }
      emitChange()
    },
    [emitChange, insertPlainTextBlock],
  )

  /**
   * §47 — "Paste" for the right-click menu. `execCommand('paste')` is
   * deliberately blocked by browsers, so read the async clipboard API
   * instead and funnel it through `insertClipboardContent`.
   */
  const pasteFromContextMenu = useCallback(
    (mode: 'keep' | 'strip' | 'plain') => {
      const fallbackReadText = () => {
        navigator.clipboard
          ?.readText?.()
          .then((text) => insertClipboardContent('', text, mode))
          .catch(() => {
            /* clipboard read denied — nothing reasonable to do */
          })
      }
      if (!navigator.clipboard?.read) {
        fallbackReadText()
        return
      }
      navigator.clipboard
        .read()
        .then(async (items) => {
          let html = ''
          let text = ''
          for (const item of items) {
            try {
              if (!html && item.types.includes('text/html')) {
                html = await (await item.getType('text/html')).text()
              }
            } catch {
              /* type unsupported — skip */
            }
            try {
              if (!text && item.types.includes('text/plain')) {
                text = await (await item.getType('text/plain')).text()
              }
            } catch {
              /* type unsupported — skip */
            }
          }
          if (!html && !text) fallbackReadText()
          else insertClipboardContent(html, text, mode)
        })
        .catch(fallbackReadText)
    },
    [insertClipboardContent],
  )

  /** §44 — trigger a browser download of an HTML payload. */
  const downloadHtml = useCallback((filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    anchor.rel = 'noopener'
    anchor.click()
    URL.revokeObjectURL(url)
  }, [])

  /** §44 "Printable HTML" — render into a hidden iframe and print it. */
  const printHtml = useCallback((content: string) => {
    const frame = document.createElement('iframe')
    frame.setAttribute('aria-hidden', 'true')
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden'
    frame.srcdoc = content
    frame.addEventListener('load', () => {
      try {
        frame.contentWindow?.focus()
        frame.contentWindow?.print()
      } finally {
        // Leave the frame briefly so the print dialog can read from it.
        window.setTimeout(() => frame.remove(), 2000)
      }
    })
    document.body.appendChild(frame)
  }, [])

  /** Track the last selection made inside the editor (see lastEditorRangeRef). */
  useEffect(() => {
    const onSelectionChange = () => {
      const el = contentRef.current
      const sel = window.getSelection()
      if (!el || !sel || sel.rangeCount === 0) return
      const range = sel.getRangeAt(0)
      if (el.contains(range.commonAncestorContainer) && !range.collapsed) {
        lastEditorRangeRef.current = range.cloneRange()
      }
    }
    document.addEventListener('selectionchange', onSelectionChange)
    return () => document.removeEventListener('selectionchange', onSelectionChange)
  }, [])

  /** "সব টুল" popup — position, outside click, Escape, scroll/resize follow. */
  const TOOLS_PANEL_HEIGHT = 440
  const TOOLS_PANEL_WIDTH = 344
  useEffect(() => {
    if (!toolsOpen) return
    const update = () => {
      const rect = toolsButtonRef.current?.getBoundingClientRect()
      if (!rect) return
      const spaceAbove = rect.top
      const spaceBelow = window.innerHeight - rect.bottom
      const openUp = spaceAbove >= TOOLS_PANEL_HEIGHT || spaceAbove >= spaceBelow
      const left = Math.min(
        Math.max(8, rect.left),
        Math.max(8, window.innerWidth - TOOLS_PANEL_WIDTH - 8),
      )
      if (openUp) {
        setToolsPanelPos({
          bottom: Math.min(
            Math.max(8, window.innerHeight - rect.top + 8),
            Math.max(8, window.innerHeight - TOOLS_PANEL_HEIGHT - 8),
          ),
          left,
        })
      } else {
        setToolsPanelPos({
          top: Math.min(rect.bottom + 8, Math.max(8, window.innerHeight - TOOLS_PANEL_HEIGHT - 8)),
          left,
        })
      }
    }
    update()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setToolsOpen(false)
    }
    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (toolsPanelRef.current?.contains(target)) return
      if (toolsButtonRef.current?.contains(target)) return
      setToolsOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onMouseDown)
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [toolsOpen])

  // Auto-focus on mount when requested.
  useEffect(() => {
    if (autoFocus) contentRef.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Insert <img> via consumer callback at the current selection (or append). */
  const handleImageChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (!file || !onInsertImage) return
      const result = await onInsertImage(file)
      if (!result) return
      const el = contentRef.current
      if (!el) return
      el.focus()
      const safeSrc = result.dataUrl
      const safeAlt = (result.alt || 'image').slice(0, 200)
      // execCommand('insertHTML') preserves caret — browser owns the DOM tree.
      document.execCommand(
        'insertHTML',
        false,
        `<img src="${safeSrc}" alt="${safeAlt.replace(/"/g, '&quot;')}" loading="lazy" />`,
      )
      emitChange()
    },
    [onInsertImage, emitChange],
  )

  const handleAttachmentChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (!file || !onAddAttachment) return
      await onAddAttachment(file)
    },
    [onAddAttachment],
  )

  /** URL verification — blocks javascript:, data:, vbscript:, file:. */
  const isSafeUrl = (raw: string): boolean => {
    // eslint-disable-next-line no-control-regex -- control chars are the point
  const trimmed = raw.trim().replace(/[\u0000-\u0020]+/g, '')
    if (!trimmed) return false
    return !/^(javascript|data|vbscript|file):/i.test(trimmed) &&
      /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(trimmed)
  }

  /** Find an <a> wrapping the current selection, if any. */
  const findSelectedAnchor = (): HTMLAnchorElement | null => {
    const selection = window.getSelection()
    if (!selection) return null
    const inside = (node: Node | null): HTMLAnchorElement | null => {
      if (!node) return null
      const element = node instanceof Element ? node : node.parentElement
      return element?.closest('a') ?? null
    }
    return inside(selection.anchorNode) ?? inside(selection.focusNode)
  }

  const openLinkPopover = useCallback(() => {
    const selection = window.getSelection()
    savedRangeRef.current = selection && selection.rangeCount
      ? selection.getRangeAt(0).cloneRange()
      : null
    const anchor = findSelectedAnchor()
    setLinkMode(anchor ? 'edit' : 'insert')
    setLinkUrl(anchor?.getAttribute('href') ?? '')
    setLinkOpen(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const closeLinkPopover = useCallback(() => setLinkOpen(false), [])

  const submitLink = useCallback(() => {
    const raw = linkUrl.trim()
    if (raw && !isSafeUrl(raw)) return
    const el = contentRef.current
    if (!el) {
      setLinkOpen(false)
      return
    }
    // Restore the saved selection before applying the command.
    if (savedRangeRef.current) {
      el.focus()
      const selection = window.getSelection()
      selection?.removeAllRanges()
      selection?.addRange(savedRangeRef.current)
    }
    const anchor = findSelectedAnchor()

    if (linkMode === 'edit' && anchor) {
      if (!raw) {
        const fragment = document.createDocumentFragment()
        while (anchor.firstChild) fragment.appendChild(anchor.firstChild)
        anchor.replaceWith(fragment)
      } else {
        anchor.setAttribute('href', raw)
        anchor.setAttribute('target', '_blank')
        anchor.setAttribute('rel', 'noopener noreferrer')
      }
      setLinkOpen(false)
      emitChange()
      return
    }

    if (!raw) {
      setLinkOpen(false)
      return
    }
    document.execCommand('createLink', false, raw)
    el.querySelectorAll(`a[href="${raw.replace(/"/g, '&quot;')}"]`).forEach((a) => {
      a.setAttribute('target', '_blank')
      a.setAttribute('rel', 'noopener noreferrer')
    })
    setLinkOpen(false)
    emitChange()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emitChange, linkMode, linkUrl])

  return (
    <div
      ref={rootRef}
      className={cn(
        'relative rounded-control border bg-surface-raised transition-colors focus-within:border-brand',
        over ? 'border-danger' : 'border-line',
        className,
      )}
    >
      {/* Toolbar — দুই লাইন · sticky (below the app header) · horizontal scroll when narrow */}
      {(() => {
        const renderGroups = (groups: string[]) =>
          BUTTONS.filter(({ group }) => groups.includes(group)).map(({ group, label, buttons }) => (
            <div
              key={group}
              role="group"
              aria-label={label}
              className="flex shrink-0 items-center gap-0.5 px-1.5 py-1"
            >
              {(lightweight && group === 'emphasis'
                ? buttons.filter((button) => ['bold', 'italic', 'underline', 'strike'].includes(button.key))
                : buttons
              ).map((button) => (
                <ToolbarButton key={button.key} button={button} ctx={ctx} dense={!lightweight} />
              ))}
            </div>
          ))
        return (
          <div
            role="toolbar"
            aria-label="টেক্সট ফরম্যাটিং"
            className={cn(
              'z-20 divide-line/70 border-b border-line/70 bg-surface/95 backdrop-blur',
              // App header is 64px sticky top-0 z-40 — pin the toolbar just below it (top-16).
              // (Editor root is overflow-visible so the sticky scrollport is the window.)
              lightweight
                ? 'relative flex items-stretch divide-x overflow-x-auto scrollbar-none'
                : 'sticky top-16 rounded-t-[9px]',
            )}
          >
            {/* Line 1 — structure: history · হেডিং · জোর দেওয়া · অ্যালাইনমেন্ট · লিস্ট · ব্লক */}
            {lightweight ? null : (
              <div className="flex divide-x divide-line/70 overflow-x-auto scrollbar-none">
                {renderGroups(['history', 'blocks', 'emphasis', 'alignment', 'lists', 'blocks2'])}
              </div>
            )}
            <div
              className={cn(
                'flex divide-x divide-line/70 overflow-x-auto scrollbar-none',
                !lightweight && 'border-t border-line/70/60',
              )}
            >
              {lightweight
                ? renderGroups(['history', 'emphasis', 'lists', 'blocks2'])
                : renderGroups(['text-color', 'highlight', 'font-size', 'future'])}

              {/* §40 Paste mode — cycle Keep Formatting → Remove Formatting → Plain Text (full-mode only) */}
              {!lightweight ? (
                <div
                  role="group"
                  aria-label="পেস্ট মোড"
                  className="flex shrink-0 items-center gap-0.5 px-1.5 py-1"
                >
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() =>
              setPasteMode((mode) => (mode === 'keep' ? 'strip' : mode === 'strip' ? 'plain' : 'keep'))
            }
            aria-label={`পেস্ট মোড: ${pasteMode === 'keep' ? 'ফরম্যাটিং সহ' : pasteMode === 'strip' ? 'ফরম্যাটিং ছাড়া (ব্লক কাঠামো)' : 'প্লেইন টেক্সট'}`}
            aria-pressed={pasteMode !== 'keep'}
            title={`পেস্ট মোড: ${
              pasteMode === 'keep'
                ? 'ফরম্যাটিং সহ (স্যানিটাইজড)'
                : pasteMode === 'strip'
                  ? 'ফরম্যাটিং ছাড়া (ব্লক কাঠামো থাকবে)'
                  : 'প্লেইন টেক্সট'
            } — ক্লিকে বদলাও, Ctrl+Shift+V = প্লেইন\nClick: cycle paste mode`}
            className="relative grid size-6 cursor-pointer place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <ClipboardPaste className="size-4" aria-hidden="true" />
            {pasteMode !== 'keep' ? (
              <span
                aria-hidden="true"
                className="absolute right-0.5 top-0.5 size-2 rounded-full bg-brand"
              />
            ) : null}
          </button>
              </div>
              ) : null}

              {/* Media & links — rendered from props (Image · Attachment · Link · Emoji) */}
              {/* Lightweight mode: only Link + Emoji (§62). */}
              <div
                role="group"
                aria-label="মিডিয়া"
                className="flex shrink-0 items-center gap-0.5 px-1.5 py-1"
              >
          {!lightweight ? (
            <>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            className="hidden"
            onChange={handleImageChange}
          />
          <input
            ref={attachmentInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={handleAttachmentChange}
          />
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => imageInputRef.current?.click()}
            disabled={!onInsertImage}
            aria-label="Image insert"
            title="ইমেজ এম্বেড (composer পাইপলাইন)"
            className={cn(
              'grid size-6 place-items-center rounded-md transition-colors',
              onInsertImage
                ? 'cursor-pointer text-ink-muted hover:bg-surface-hover hover:text-ink'
                : 'cursor-not-allowed text-ink-subtle opacity-50',
            )}
          >
            <ImageIcon className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => attachmentInputRef.current?.click()}
            disabled={!onAddAttachment}
            aria-label="Attachment insert"
            title="ফাইল অ্যাটাচ করো (attachment card হিসেবে দেখানো হবে)"
            className={cn(
              'grid size-6 place-items-center rounded-md transition-colors',
              onAddAttachment
                ? 'cursor-pointer text-ink-muted hover:bg-surface-hover hover:text-ink'
                : 'cursor-not-allowed text-ink-subtle opacity-50',
            )}
          >
            <Paperclip className="size-4" aria-hidden="true" />
          </button>
            </>
          ) : null}
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={openLinkPopover}
            aria-label="Link insert"
            aria-keyshortcuts="Control+K"
            aria-expanded={linkOpen}
            title={linkMode === 'edit' ? 'লিংক আপডেট/রিমুভ করো' : 'লিংক যোগ করো'}
            className="grid size-6 cursor-pointer place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <Link2 className="size-4" aria-hidden="true" />
          </button>
          <EmojiPicker onPick={handleEmojiPick} dense={!lightweight} />
        </div>
            </div>
          </div>
        )
      })()}

      {/* Link popover — anchored below the toolbar (Insert/Edit/Remove) */}
      {linkOpen ? (
        <div
          role="dialog"
          aria-label="লিংক এডিট"
          className="flex items-center gap-2 border-b border-line/70 bg-surface px-3 py-2"
        >
          <span className="text-[11px] font-semibold text-ink-subtle">
            {linkMode === 'edit' ? 'লিংক এডিট' : 'লিংক যোগ করুন'}
          </span>
          <input
            type="url"
            autoFocus
            value={linkUrl}
            onChange={(event) => setLinkUrl(event.target.value)}
            placeholder="https://example.com"
            aria-label="লিংক URL"
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                submitLink()
              }
              if (event.key === 'Escape') setLinkOpen(false)
            }}
            className="h-8 min-w-0 flex-1 rounded-md border border-line bg-canvas px-3 text-xs text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
          />
          <button
            type="button"
            onClick={submitLink}
            className="cursor-pointer rounded-md bg-brand px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-hover"
          >
            {linkMode === 'edit' && !linkUrl.trim() ? 'Remove' : 'Save'}
          </button>
          <button
            type="button"
            onClick={closeLinkPopover}
            className="cursor-pointer rounded-md px-2.5 py-1.5 text-xs text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
          >
            বাতিল
          </button>
        </div>
      ) : null}

      {/* Content area — contenteditable with sanitized-editor-authored HTML */}
      <div
        id={id}
        ref={contentRef}
        role="textbox"
        aria-multiline="true"
        aria-label={ariaLabel ?? resolvedPlaceholder ?? 'বর্ণনা'}
        aria-invalid={over || undefined}
        contentEditable
        suppressContentEditableWarning
        spellCheck="false"
        data-placeholder={resolvedPlaceholder}
        data-empty={isEmpty}
        onContextMenu={(event) => {
          // §47 — right-click quick actions; don't steal focus/selection.
          event.preventDefault()
          setContextMenu({ x: event.clientX, y: event.clientY })
        }}
        onInput={emitChange}
        onCopy={handleCopy}
        onCut={handleCut}
        onPaste={(event) => {
          // Paste-time sanitization (spec §40 Paste rules): never let unsafe
          // markup reach the editor's DOM — sanitize before insertion.
          // Mode: `plain` (or Ctrl/Cmd+Shift+V) → raw text; `strip` → block
          // structure without inline formatting; `keep` → sanitized HTML.
          const clip = event.clipboardData
          if (!clip) return
          event.preventDefault()
          const el = contentRef.current
          el?.focus()
          const mode = plainPasteRef.current ? 'plain' : pasteModeRef.current
          plainPasteRef.current = false
          const html = clip.getData('text/html')
          const text = clip.getData('text/plain')
          if (mode === 'plain') {
            if (text) insertPlainTextBlock(text)
            else if (html) insertPlainTextBlock(html.replace(/<[^>]*>/g, ' '))
          } else if (mode === 'strip') {
            if (html) document.execCommand('insertHTML', false, stripFormattingHtml(html))
            else if (text) insertPlainTextBlock(text)
          } else {
            // Keep Formatting (default) — sanitized + normalized (§39/§40).
            if (html) {
              document.execCommand('insertHTML', false, sanitizeRichHtml(html))
            } else if (text) {
              insertPlainTextBlock(text)
            }
          }
          emitChange()
        }}
        // §46 Keyboard Shortcuts — cross-platform (Ctrl Win/Linux · Cmd macOS).
        onKeyDown={(event) => {
          // Escape — close popovers (context menu handles its own Esc).
          if (event.key === 'Escape') {
            if (linkOpen) {
              event.preventDefault()
              setLinkOpen(false)
            } else if (exportOpen) {
              event.preventDefault()
              setExportOpen(false)
            }
            return
          }
          const mod = event.ctrlKey || event.metaKey
          const key = event.key.toLowerCase()
          const code = event.code

          if (mod) {
            // §40: Ctrl/Cmd+Shift+V — paste as plain text (next paste event).
            if (event.shiftKey && !event.altKey && key === 'v') {
              plainPasteRef.current = true
              return
            }
            // §46 Ctrl/Cmd+Enter — publish (consumer owns the submit pipeline).
            if (key === 'enter') {
              if (onSubmitShortcut) {
                event.preventDefault()
                onSubmitShortcut()
              }
              return
            }
            // §46 Ctrl/Cmd+K — insert link popover.
            if (!event.shiftKey && !event.altKey && key === 'k') {
              event.preventDefault()
              openLinkPopover()
              return
            }
            // §46 Ctrl/Cmd+B / I / U.
            if (!event.shiftKey && !event.altKey && key === 'b') {
              event.preventDefault()
              exec('bold')
              return
            }
            if (!event.shiftKey && !event.altKey && key === 'i') {
              event.preventDefault()
              exec('italic')
              return
            }
            if (!event.shiftKey && !event.altKey && key === 'u') {
              event.preventDefault()
              exec('underline')
              return
            }
            // §46 Ctrl/Cmd+Shift+S — strikethrough (Chrome reserves Ctrl+Shift+S
            // for "Save Page As"; the toolbar button always works — see 08 §46).
            if (event.shiftKey && !event.altKey && key === 's') {
              event.preventDefault()
              exec('strikeThrough')
              return
            }
            // §46 Ctrl/Cmd+Shift+7 / 8 — numbered / bullet list (layout-proof).
            if (event.shiftKey && !event.altKey && code === 'Digit7') {
              event.preventDefault()
              exec('insertOrderedList')
              return
            }
            if (event.shiftKey && !event.altKey && code === 'Digit8') {
              event.preventDefault()
              exec('insertUnorderedList')
              return
            }
            // §46 Ctrl/Cmd+Alt+1/2/3 — headings 1–3 (selection-aware).
            if (event.altKey && !event.shiftKey && code === 'Digit1') {
              event.preventDefault()
              formatBlockSmart('h1')
              return
            }
            if (event.altKey && !event.shiftKey && code === 'Digit2') {
              event.preventDefault()
              formatBlockSmart('h2')
              return
            }
            if (event.altKey && !event.shiftKey && code === 'Digit3') {
              event.preventDefault()
              formatBlockSmart('h3')
              return
            }
            // §46 Ctrl/Cmd+Shift+C — code block (spec's binding; Ctrl+Shift+C is DevTools in Chrome).
            if (event.shiftKey && !event.altKey && key === 'c') {
              event.preventDefault()
              exec('formatBlock', 'pre')
              return
            }
            // §46 Ctrl/Cmd+/ — inline code.
            if (!event.shiftKey && !event.altKey && event.key === '/') {
              event.preventDefault()
              applyInlineCode()
              return
            }
            // Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y — native undo/redo (browser-owned).
            return
          }
          // Keep Enter + Tab sane (Tab moves focus out, not inserts a tab).
          if (event.key === 'Tab') {
            event.preventDefault()
            ;(event.currentTarget.parentElement?.querySelector('select, input, button') as HTMLElement | null)?.focus()
          }
        }}
        className={cn(
          'btl-rich block w-full overflow-y-auto px-3.5 py-3 text-sm leading-relaxed text-ink',
          lightweight ? 'min-h-12 max-h-48' : 'min-h-64',
          'focus:outline-none',
          'empty:before:pointer-events-none empty:before:text-ink-subtle empty:before:content-[attr(data-placeholder)]',
          // Chrome leaves a stray <br> in an "empty" contenteditable — the
          // `:empty` pseudo-class then never matches, so the placeholder is
          // driven by `data-empty` instead (§50 "auto-hide on typing").
          'data-[empty=true]:before:pointer-events-none data-[empty=true]:before:text-ink-subtle data-[empty=true]:before:content-[attr(data-placeholder)]',
        )}
      />

      {/* §48 Floating toolbar — appears above a live text selection */}
      {floatToolbar ? (
        <div
          role="toolbar"
          aria-label="দ্রুত ফরম্যাট"
          data-floating-toolbar
          style={{ top: floatToolbar.top, left: floatToolbar.left }}
          className="absolute z-30 flex h-9 animate-fade-in items-center gap-0.5 rounded-lg border border-line bg-surface-raised px-1 shadow-pop"
        >
          {[
            { label: 'Bold', icon: Bold, keysc: 'Control+B', run: () => exec('bold') },
            { label: 'Italic', icon: Italic, keysc: 'Control+I', run: () => exec('italic') },
            { label: 'Underline', icon: UnderlineIcon, keysc: 'Control+U', run: () => exec('underline') },
          ].map(({ label, icon: Icon, keysc, run }) => (
            <button
              key={label}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={run}
              aria-label={label}
              aria-keyshortcuts={keysc}
              title={label}
              className="grid size-7 cursor-pointer place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
            >
              <Icon className="size-4" aria-hidden="true" />
            </button>
          ))}
          <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-line" />
          {[
            { label: 'Text color: Blue', swatch: '#8ab4f8', run: () => exec('foreColor', '#8ab4f8') },
            { label: 'Text color: Red', swatch: '#f02849', run: () => exec('foreColor', '#f02849') },
            { label: 'Text color: Green', swatch: '#31a24c', run: () => exec('foreColor', '#31a24c') },
            { label: 'Text color: Yellow', swatch: '#f7b928', run: () => exec('foreColor', '#f7b928') },
            { label: 'Text color: Violet', swatch: '#d8b4fe', run: () => exec('foreColor', '#d8b4fe') },
          ].map(({ label, swatch, run }) => (
            <button
              key={label}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={run}
              aria-label={label}
              title={label}
              className="grid size-6 cursor-pointer place-items-center rounded-full transition-transform hover:scale-110"
            >
              <span
                aria-hidden="true"
                className="size-4 rounded-full border border-white/15"
                style={{ backgroundColor: swatch }}
              />
            </button>
          ))}
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => exec('foreColor', '#e4e6eb')}
            aria-label="Remove text color"
            title="রঙ মুছো"
            className="grid size-6 cursor-pointer place-items-center rounded-full text-ink-subtle transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <RemoveFormatting className="size-4" aria-hidden="true" />
          </button>
          <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-line" />
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={openLinkPopover}
            aria-label="Link insert"
            aria-keyshortcuts="Control+K"
            title="লিংক (Ctrl+K)"
            className="grid size-7 cursor-pointer place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <Link2 className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => exec('formatBlock', 'blockquote')}
            aria-label="Quote"
            title="উদ্ধৃতি (Quote)"
            className="grid size-7 cursor-pointer place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <Quote className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={applyInlineCode}
            aria-label="Inline code"
            aria-keyshortcuts="Control+/"
            title="ইনলাইন কোড (Ctrl+/)"
            className="grid size-7 cursor-pointer place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <Code2 className="size-4" aria-hidden="true" />
          </button>
          <EmojiPicker onPick={handleEmojiPick} />
          {/* সব টুল — full toolset as a popup (keeps the selection menu compact) */}
          <button
            type="button"
            ref={toolsButtonRef}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              setToolsOpen((value) => !value)
            }}
            aria-label="সব টুল"
            aria-expanded={toolsOpen}
            aria-haspopup="dialog"
            title="সব টুল"
            className={cn(
              'grid size-7 cursor-pointer place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink',
              toolsOpen && 'bg-surface-hover text-ink',
            )}
          >
            <Ellipsis className="size-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* সব টুল popup — the complete toolbar toolset, portalled to body */}
      {toolsOpen
        ? createPortal(
            <div
              ref={toolsPanelRef}
              role="dialog"
              aria-label="সব টুল"
              style={
                toolsPanelPos
                  ? {
                      position: 'fixed',
                      top: toolsPanelPos.top,
                      bottom: toolsPanelPos.bottom,
                      left: toolsPanelPos.left,
                    }
                  : { position: 'fixed', visibility: 'hidden' }
              }
              className="z-50 max-h-[440px] w-[344px] overflow-y-auto rounded-2xl border border-line bg-surface-raised p-2.5 shadow-pop"
            >
              <div className="flex items-center justify-between gap-2 pb-1.5">
                <p className="text-[11px] font-semibold text-ink">সব টুল</p>
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => setToolsOpen(false)}
                  aria-label="বন্ধ করো"
                  title="বন্ধ করো"
                  className="grid size-6 cursor-pointer place-items-center rounded-md text-ink-subtle transition-colors hover:bg-surface-hover hover:text-ink"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
              {BUTTONS.map(({ group, label, buttons }) => (
                <div
                  key={group}
                  role="group"
                  aria-label={label}
                  className="mt-1.5 border-t border-line/60 pt-1.5 first:mt-0 first:border-t-0 first:pt-0"
                >
                  <p className="px-1 pb-1 text-[9px] font-semibold uppercase tracking-wide text-ink-subtle">
                    {label}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {buttons.map((button) => (
                      <ToolbarButton key={button.key} button={button} ctx={ctx} />
                    ))}
                  </div>
                </div>
              ))}
              <div role="group" aria-label="মিডিয়া" className="mt-1.5 border-t border-line/60 pt-1.5">
                <p className="px-1 pb-1 text-[9px] font-semibold uppercase tracking-wide text-ink-subtle">
                  মিডিয়া
                </p>
                <div className="flex flex-wrap gap-1">
                  {!lightweight ? (
                    <>
                      <button
                        type="button"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => imageInputRef.current?.click()}
                        disabled={!onInsertImage}
                        aria-label="Image insert"
                        title="ইমেজ এম্বেড (composer পাইপলাইন)"
                        className={cn(
                          'grid size-8 place-items-center rounded-md transition-colors',
                          onInsertImage
                            ? 'cursor-pointer text-ink-muted hover:bg-surface-hover hover:text-ink'
                            : 'cursor-not-allowed text-ink-subtle opacity-50',
                        )}
                      >
                        <ImageIcon className="size-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => attachmentInputRef.current?.click()}
                        disabled={!onAddAttachment}
                        aria-label="Attachment insert"
                        title="ফাইল অ্যাটাচ করো"
                        className={cn(
                          'grid size-8 place-items-center rounded-md transition-colors',
                          onAddAttachment
                            ? 'cursor-pointer text-ink-muted hover:bg-surface-hover hover:text-ink'
                            : 'cursor-not-allowed text-ink-subtle opacity-50',
                        )}
                      >
                        <Paperclip className="size-4" aria-hidden="true" />
                      </button>
                    </>
                  ) : null}
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={openLinkPopover}
                    aria-label="Link insert"
                    aria-keyshortcuts="Control+K"
                    title="লিংক যোগ করো"
                    className="grid size-8 cursor-pointer place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
                  >
                    <Link2 className="size-4" aria-hidden="true" />
                  </button>
                  <EmojiPicker onPick={handleEmojiPick} />
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}

      {/* §47 Right-click context menu (fixed, viewport-clamped, keyboard-friendly) */}
      {contextMenu ? (
        <EditorContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => setContextMenu(null)}
          items={[
            { key: 'undo', label: 'আনডু · Undo', icon: Undo2, shortcut: 'Ctrl+Z', onSelect: () => exec('undo') },
            { key: 'redo', label: 'রিডু · Redo', icon: Redo2, shortcut: 'Ctrl+Y', onSelect: () => exec('redo') },
            { key: 'cut', label: 'কাট · Cut', icon: Scissors, shortcut: 'Ctrl+X', separator: true, onSelect: cutSelection },
            { key: 'copy', label: 'কপি · Copy', icon: Copy, shortcut: 'Ctrl+C', onSelect: copySelection },
            { key: 'paste', label: 'পেস্ট · Paste', icon: ClipboardPaste, shortcut: 'Ctrl+V', onSelect: () => pasteFromContextMenu(pasteModeRef.current) },
            { key: 'paste-plain', label: 'ফরম্যাটিং ছাড়া পেস্ট', icon: Eraser, shortcut: 'Ctrl+Shift+V', onSelect: () => pasteFromContextMenu('plain') },
            { key: 'select-all', label: 'সব সিলেক্ট · Select All', icon: TextSelect, shortcut: 'Ctrl+A', separator: true, onSelect: () => document.execCommand('selectAll') },
            { key: 'bold', label: 'বোল্ড · Bold', icon: Bold, shortcut: 'Ctrl+B', separator: true, onSelect: () => exec('bold') },
            { key: 'italic', label: 'ইটালিক · Italic', icon: Italic, shortcut: 'Ctrl+I', onSelect: () => exec('italic') },
            { key: 'underline', label: 'আন্ডারলাইন · Underline', icon: UnderlineIcon, shortcut: 'Ctrl+U', onSelect: () => exec('underline') },
            { key: 'link', label: 'লিংক · Insert Link', icon: Link2, shortcut: 'Ctrl+K', separator: true, onSelect: openLinkPopover },
            { key: 'image', label: 'ইমেজ · Insert Image', icon: ImageIcon, disabled: !onInsertImage, onSelect: () => imageInputRef.current?.click() },
          ]}
          footer={(() => {
            let recent: string[] = []
            try {
              const parsed = JSON.parse(window.localStorage.getItem('btl.recent-emojis') ?? '[]')
              if (Array.isArray(parsed)) recent = parsed.filter((item): item is string => typeof item === 'string')
            } catch {
              recent = []
            }
            const strip = (recent.length ? recent : ['😀', '❤️', '🔥', '👍', '🎉', '😂', '🙏', '✨']).slice(0, 8)
            return (
              <div className="flex items-center gap-0.5">
                {strip.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    aria-label={`ইমোজি ${emoji}`}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      setContextMenu(null)
                      insertPlain(emoji)
                    }}
                    className="grid size-7 cursor-pointer place-items-center rounded-md text-base transition-colors hover:bg-surface-hover"
                  >
                    {emoji}
                  </button>
                ))}
                <span className="ml-auto text-[9px] font-semibold text-ink-subtle">ইমোজি</span>
              </div>
            )
          })()}
        />
      ) : null}

      {/* Footer status — words · paragraphs · reading time · counter · §44 export */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-b-[9px] border-t border-line/70 bg-surface px-3 py-1.5 text-[10px] tabular-nums text-ink-subtle"
        aria-live="polite"
      >
        {lightweight ? (
          <span />
        ) : (
          <span className="flex items-center gap-3">
            <span title="শব্দসংখ্যা">{words} শব্দ</span>
            <span title="প্যারাগ্রাফ">{paragraphs} প্যারাগ্রাফ</span>
            <span title="পড়তে সময় (≈200 wpm)">
              ≈ {minutes} মিনিট
            </span>
          </span>
        )}
        <span className="flex items-center gap-1.5">
          {maxLength ? (
            <>
              <span title={`সর্বোচ্চ ${maxLength} অক্ষর`} className={cn(over && 'font-semibold text-danger')}>
                {plainText.length}/{maxLength}
              </span>
              {remaining != null && !over ? (
                <span title="বাকি অক্ষর" className="text-ink-subtle">
                  · বাকি {remaining}
                </span>
              ) : null}
            </>
          ) : (
            <span>{plainText.length} অক্ষর</span>
          )}

          {/* §44 HTML Export — fragment · standalone document · printable (full-mode only) */}
          {!lightweight ? (
          <span className="relative">
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => setExportOpen((open) => !open)}
              disabled={plainText.length === 0}
              aria-label="HTML এক্সপোর্ট"
              aria-expanded={exportOpen}
              aria-haspopup="dialog"
              title="HTML এক্সপোর্ট (স্যানিটাইজড · UTF-8)"
              className={cn(
                'grid size-7 place-items-center rounded-md transition-colors',
                plainText.length === 0
                  ? 'cursor-not-allowed text-ink-subtle opacity-50'
                  : 'cursor-pointer text-ink-muted hover:bg-surface-hover hover:text-ink',
              )}
            >
              <Download className="size-4" aria-hidden="true" />
            </button>
            {exportOpen ? (
              <>
                {/* Click-away backdrop */}
                <button
                  type="button"
                  aria-label="এক্সপোর্ট মেনু বন্ধ করো"
                  tabIndex={-1}
                  onClick={() => setExportOpen(false)}
                  className="fixed inset-0 z-10 cursor-default bg-transparent"
                />
                <div
                  role="dialog"
                  aria-label="HTML এক্সপোর্ট"
                  className="absolute bottom-8 right-0 z-20 w-64 overflow-hidden rounded-xl border border-line bg-surface-raised p-1.5 shadow-pop"
                >
                  <p className="px-2.5 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
                    HTML এক্সপোর্ট · UTF-8
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      downloadHtml(`${slugifyFilename(exportName)}.html`, exportHtmlDocument({ title: exportName || 'Document', lang: 'bn', html: value }))
                      setExportOpen(false)
                    }}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-ink transition-colors hover:bg-surface-hover"
                  >
                    <FileCode2 className="size-4 shrink-0 text-brand" aria-hidden="true" />
                    <span>
                      <span className="block font-medium">HTML ডকুমেন্ট (.html)</span>
                      <span className="block text-[10px] text-ink-subtle">standalone · responsive · print-ready</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      downloadHtml(`${slugifyFilename(exportName)}.fragment.html`, exportHtmlFragment(value))
                      setExportOpen(false)
                    }}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-ink transition-colors hover:bg-surface-hover"
                  >
                    <Code2 className="size-4 shrink-0 text-brand" aria-hidden="true" />
                    <span>
                      <span className="block font-medium">HTML ফ্র্যাগমেন্ট (.html)</span>
                      <span className="block text-[10px] text-ink-subtle">শুধু body-এর কনটেন্ট</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      printHtml(exportPrintableHtml({ title: exportName || 'Document', lang: 'bn', html: value }))
                      setExportOpen(false)
                    }}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-ink transition-colors hover:bg-surface-hover"
                  >
                    <Printer className="size-4 shrink-0 text-brand" aria-hidden="true" />
                    <span>
                      <span className="block font-medium">প্রিন্টযোগ্য HTML</span>
                      <span className="block text-[10px] text-ink-subtle">প্রিন্ট ডায়ালগ / PDF হিসেবে সংরক্ষণ</span>
                    </span>
                  </button>
                  <p className="border-t border-line/60 px-2.5 pb-1 pt-1.5 text-[9px] leading-snug text-ink-subtle">
                    সব এক্সপোর্ট স্যানিটাইজড — স্ক্রিপ্ট বা বিপজ্জনক URL ছাড়াই।
                  </p>
                </div>
              </>
            ) : null}
          </span>
          ) : null}
        </span>
      </div>
    </div>
  )
}

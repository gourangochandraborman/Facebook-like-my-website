import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { createPortal } from 'react-dom'
import { Clock, Loader2, Plus, Search, Smile, Sparkles, X } from 'lucide-react'
import { UNICODE_EMOJI_GROUPS, type EmojiTuple } from '@/lib/emoji-data'
import {
  addCustomEmoji,
  deleteCustomEmoji,
  listCustomEmojis,
  type CustomEmoji,
} from '@/lib/custom-emojis'
import { cn } from '@/lib/utils'

export type EmojiPick =
  | { type: 'unicode'; emoji: string }
  | { type: 'custom'; name: string; dataUrl: string }

const RECENT_KEY = 'recent-emojis'
/** Estimated panel height — used only to pick an open direction. */
const PANEL_HEIGHT = 415
const PANEL_WIDTH = 320 // w-80
const VIEWPORT_MARGIN = 8
const PANEL_GAP = 8

export function EmojiPicker({
  onPick,
  className,
  dense = false,
}: {
  onPick: (pick: EmojiPick) => void
  className?: string
  /** Tighter trigger cell (two-row toolbar). */
  dense?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [group, setGroup] = useState('smileys')
  const [query, setQuery] = useState('')
  const [recent, setRecent] = useState<string[]>(() => {
    try {
      return JSON.parse(window.localStorage.getItem(`btl.${RECENT_KEY}`) ?? '[]')
    } catch {
      return []
    }
  })
  const [customs, setCustoms] = useState<CustomEmoji[]>(() => listCustomEmojis())
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  /** Two-click delete: first click arms the red ×, second confirms. */
  const [armedDeleteId, setArmedDeleteId] = useState<string | null>(null)
  const armedTimerRef = useRef<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  // Fixed-position coordinates — `absolute` would be clipped by the
  // overflow rules of the surrounding toolbar/editor (overflow-x-auto implies
  // overflow-y: auto; the editor root is overflow-hidden).
  const [panelPos, setPanelPos] = useState<{
    top?: number
    bottom?: number
    left: number
  } | null>(null)

  const updatePanelPos = () => {
    const rect = buttonRef.current?.getBoundingClientRect()
    if (!rect) return
    const spaceAbove = rect.top
    const spaceBelow = window.innerHeight - rect.bottom
    const openUp = spaceAbove >= PANEL_HEIGHT || spaceAbove >= spaceBelow
    const left = Math.min(
      Math.max(VIEWPORT_MARGIN, rect.left),
      Math.max(VIEWPORT_MARGIN, window.innerWidth - PANEL_WIDTH - VIEWPORT_MARGIN),
    )
    if (openUp) {
      // Anchor the panel's bottom edge just above the button — exact fit
      // regardless of the panel's real height. Clamp both sides: a button
      // below/above the fold would otherwise push the panel off-viewport.
      const rawBottom = window.innerHeight - rect.top + PANEL_GAP
      const maxBottom = Math.max(VIEWPORT_MARGIN, window.innerHeight - PANEL_HEIGHT - VIEWPORT_MARGIN)
      setPanelPos({ bottom: Math.min(Math.max(VIEWPORT_MARGIN, rawBottom), maxBottom), left })
    } else {
      const rawTop = rect.bottom + PANEL_GAP
      const maxTop = Math.max(VIEWPORT_MARGIN, window.innerHeight - PANEL_HEIGHT - VIEWPORT_MARGIN)
      setPanelPos({ top: Math.min(Math.max(VIEWPORT_MARGIN, rawTop), maxTop), left })
    }
  }

  useEffect(() => {
    if (!open) return
    updatePanelPos()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    const onClick = (event: MouseEvent) => {
      const target = event.target as Node
      if (rootRef.current?.contains(target)) return
      if (panelRef.current?.contains(target)) return
      setOpen(false)
    }
    // Keep the fixed panel glued to its button while the page scrolls/resizes.
    const onLayoutChange = () => updatePanelPos()
    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onClick)
    window.addEventListener('resize', onLayoutChange)
    window.addEventListener('scroll', onLayoutChange, true)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onClick)
      window.removeEventListener('resize', onLayoutChange)
      window.removeEventListener('scroll', onLayoutChange, true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // Clear transient upload/delete UI state when the panel closes.
  useEffect(() => {
    if (open) return
    setUploadError(null)
    setArmedDeleteId(null)
    setQuery('')
    if (armedTimerRef.current) window.clearTimeout(armedTimerRef.current)
  }, [open])

  useEffect(
    () => () => {
      if (armedTimerRef.current) window.clearTimeout(armedTimerRef.current)
    },
    [],
  )

  const pickUnicode = (emoji: string) => {
    onPick({ type: 'unicode', emoji })
    setRecent((current) => {
      const next = [emoji, ...current.filter((item) => item !== emoji)].slice(0, 16)
      try {
        window.localStorage.setItem(`btl.${RECENT_KEY}`, JSON.stringify(next))
      } catch {
        // best effort
      }
      return next
    })
  }

  const pickCustom = (entry: CustomEmoji) => {
    onPick({ type: 'custom', name: entry.name, dataUrl: entry.dataUrl })
  }

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setUploading(true)
    setUploadError(null)
    try {
      await addCustomEmoji(file)
      setCustoms(listCustomEmojis())
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'আপলোড ব্যর্থ হয়েছে।')
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = (id: string) => {
    if (armedDeleteId === id) {
      deleteCustomEmoji(id)
      setCustoms(listCustomEmojis())
      setArmedDeleteId(null)
      if (armedTimerRef.current) window.clearTimeout(armedTimerRef.current)
      return
    }
    setArmedDeleteId(id)
    if (armedTimerRef.current) window.clearTimeout(armedTimerRef.current)
    armedTimerRef.current = window.setTimeout(() => setArmedDeleteId(null), 2600)
  }

  const q = query.trim().toLowerCase()
  const searching = q.length > 0

  // While searching, match across ALL groups (the full Unicode set is huge).
  const unicodeActive: EmojiTuple[] = searching
    ? UNICODE_EMOJI_GROUPS.flatMap((item) => item.emojis)
        .filter(([, keywords]) => keywords.includes(q))
        .slice(0, 96)
    : group === 'recent'
      ? recent.map((emoji): EmojiTuple => [emoji, ''])
      : (UNICODE_EMOJI_GROUPS.find((item) => item.id === group)?.emojis ?? [])

  const customMatches = searching
    ? customs.filter((item) => item.name.includes(q))
    : group === 'custom'
      ? customs
      : []

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        ref={buttonRef}
        type="button"
        // Keep the editor selection alive while the picker steals focus.
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          // Compute the position synchronously so the portalled panel
          // renders in the right place on its first frame.
          if (!open) updatePanelPos()
          setOpen((value) => !value)
        }}
        aria-label="ইমোজি পিকার খুলুন"
        aria-haspopup="dialog"
        aria-expanded={open}
        className={cn(
          'flex cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink',
          dense ? 'size-6' : 'h-9 w-9',
        )}
      >
        <Smile className="size-5" />
      </button>
      {open
        ? createPortal(
            <div
              ref={panelRef}
              role="dialog"
              aria-label="ইমোজি পিকার"
              style={
                panelPos
                  ? {
                      position: 'fixed',
                      top: panelPos.top,
                      bottom: panelPos.bottom,
                      left: panelPos.left,
                    }
                  : { position: 'fixed', visibility: 'hidden' }
              }
              className="z-50 w-80 animate-slide-up rounded-2xl border border-line bg-surface-raised p-3 shadow-pop"
            >
              <div className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5">
                <Search className="size-4 shrink-0 text-ink-subtle" />
                <input
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="ইমোজি খুঁজুন… (যেমন: heart, fire, cat)"
                  aria-label="ইমোজি খুঁজুন"
                  onKeyDown={(event) => {
                    // The panel lives in a portal (outside any form), but keep
                    // Enter from doing anything surprising.
                    if (event.key === 'Enter') event.preventDefault()
                  }}
                  className="h-7 min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
                />
              </div>
              {/* Tab strip — wraps to a second row: 11 tabs don't fit in one
                  scrollable row (clipped tabs would be unreachable). */}
              <div className="mt-2 flex flex-wrap gap-1 border-b border-line/70 pb-2">
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => setGroup('recent')}
                  title="Recent"
                  aria-pressed={group === 'recent' && !searching}
                  className={cn(
                    'flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors',
                    group === 'recent' && !searching ? 'bg-brand-soft' : 'hover:bg-surface-hover',
                  )}
                >
                  <Clock className="size-4" />
                </button>
                {UNICODE_EMOJI_GROUPS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => setGroup(item.id)}
                    title={item.label}
                    aria-pressed={group === item.id && !searching}
                    className={cn(
                      'shrink-0 cursor-pointer rounded-md px-2 py-1 text-base transition-colors',
                      group === item.id && !searching ? 'bg-brand-soft' : 'hover:bg-surface-hover',
                    )}
                  >
                    {item.emoji}
                  </button>
                ))}
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => setGroup('custom')}
                  title="আমার ইমোজি (কাস্টম)"
                  aria-pressed={group === 'custom' && !searching}
                  className={cn(
                    'flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors',
                    group === 'custom' && !searching ? 'bg-brand-soft' : 'hover:bg-surface-hover',
                  )}
                >
                  <Sparkles className="size-4" />
                </button>
              </div>

              {uploadError ? (
                <p role="alert" className="mt-2 text-[11px] font-medium leading-snug text-danger">
                  {uploadError}
                </p>
              ) : null}

              {/* Unicode grid — full Unicode set while searching */}
              {(searching || group !== 'custom') && (
                <div className="mt-2 grid max-h-44 grid-cols-8 gap-1 overflow-y-auto">
                  {unicodeActive.length > 0 ? (
                    unicodeActive.map(([emoji]) => (
                      <button
                        key={emoji}
                        type="button"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => pickUnicode(emoji)}
                        className="cursor-pointer rounded-lg py-1 text-xl transition-colors hover:bg-surface-hover"
                      >
                        {emoji}
                      </button>
                    ))
                  ) : (
                    <p className="col-span-8 py-4 text-center text-xs text-ink-subtle">
                      {group === 'recent'
                        ? 'এখনো কোনো ইমোজি সম্প্রতি ব্যবহার করোনি'
                        : 'কোনো ইমোজি পাওয়া যায়নি'}
                    </p>
                  )}
                </div>
              )}

              {/* Custom emojis — own tab, or matched results while searching */}
              {(group === 'custom' || (searching && customMatches.length > 0)) && (
                <div className="mt-2">
                  {searching ? (
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
                      আমার ইমোজি
                    </p>
                  ) : null}
                  <div className="grid max-h-32 grid-cols-8 gap-1 overflow-y-auto">
                    {!searching ? (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                        title="নিজের ইমোজি আপলোড করো"
                        aria-label="কাস্টম ইমোজি আপলোড করো"
                        className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border border-dashed border-line text-ink-subtle transition-colors hover:border-brand hover:text-brand"
                      >
                        {uploading ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <Plus className="size-4" />
                        )}
                        <span className="text-[8px] font-semibold leading-none">আপলোড</span>
                      </button>
                    ) : null}
                    {customMatches.map((entry) => (
                      <div key={entry.id} className="group/custom relative">
                        <button
                          type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => pickCustom(entry)}
                          title={`:${entry.name}:`}
                          aria-label={`কাস্টম ইমোজি ${entry.name}`}
                          className="flex aspect-square w-full cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-surface-hover"
                        >
                          <img
                            src={entry.dataUrl}
                            alt={`:${entry.name}:`}
                            loading="lazy"
                            className="size-6 object-contain"
                          />
                        </button>
                        {!searching ? (
                          <button
                            type="button"
                            onClick={() => handleDelete(entry.id)}
                            title={
                              armedDeleteId === entry.id
                              ? 'মুছতে আবার ক্লিক করো'
                              : 'কাস্টম ইমোজিটা মুছো'
                            }
                            aria-label={
                              armedDeleteId === entry.id
                                ? 'মুছতে আবার ক্লিক করো'
                                : `কাস্টম ইমোজি ${entry.name} মুছো`
                            }
                            className={cn(
                              'absolute -right-1 -top-1 grid size-4 cursor-pointer place-items-center rounded-full border border-line bg-canvas text-ink-subtle transition-all',
                              armedDeleteId === entry.id
                                ? 'scale-125 border-danger bg-danger text-white opacity-100'
                                : 'opacity-0 hover:text-danger group-hover/custom:opacity-100 focus:opacity-100',
                            )}
                          >
                            <X className="size-2.5" strokeWidth={3} />
                          </button>
                        ) : null}
                      </div>
                    ))}
                  </div>
                  {!searching && customs.length === 0 ? (
                    <p className="mt-1.5 text-[10px] leading-snug text-ink-subtle">
                      নিজের মজার ইমোজি আপলোড করো — PNG/JPEG/WebP/GIF (সর্বোচ্চ ৪MB, ৬৪px-এ ছোট করা হবে)।
                    </p>
                  ) : null}
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/gif,image/webp,image/avif"
                className="hidden"
                onChange={handleFileChange}
                aria-hidden="true"
                tabIndex={-1}
              />
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}

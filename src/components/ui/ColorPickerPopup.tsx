/**
 * Wide-palette color picker popover (text color / highlight).
 *
 * Opens via a portal to `document.body` with fixed coordinates — the toolbar
 * clips overflow, same reasoning as the EmojiPicker. Offers: recent colors,
 * a 10-shade grayscale ramp, 8 hue families × 10 tones, a native custom color
 * input, and a clear action. Picks are remembered under `btl.recent-colors`.
 * All values are `#rrggbb` / `transparent`, which the sanitizer allows.
 */
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { createPortal } from 'react-dom'
import { Check, Palette, X } from 'lucide-react'
import { cn } from '@/lib/utils'

const RECENT_KEY = 'btl.recent-colors'
const MAX_RECENT = 10
const VIEWPORT_MARGIN = 8
const PANEL_GAP = 8
const PANEL_HEIGHT = 330
const PANEL_WIDTH = 288

const GRAYSCALE = [
  '#0f0f10', '#2a2a2c', '#3f3f42', '#58585d', '#737378',
  '#8f8f95', '#ababb0', '#c7c7cc', '#e2e2e6', '#f5f5f7',
]

/** 8 hue families × 10 tones (light → deep), generated in HSL for even ramps. */
const HUES: Array<{ name: string; hue: number }> = [
  { name: 'লাল', hue: 4 },
  { name: 'কমলা', hue: 28 },
  { name: 'হলুদ', hue: 50 },
  { name: 'সবুজ', hue: 130 },
  { name: 'টিয়েল', hue: 172 },
  { name: 'নীল', hue: 214 },
  { name: 'বেগুনি', hue: 262 },
  { name: 'গোলাপী', hue: 332 },
]
const TONE_L = [92, 83, 74, 65, 56, 48, 41, 34, 27, 19]
const TONE_S = [55, 65, 72, 76, 80, 80, 76, 70, 62, 55]

const hslToHex = (h: number, s: number, l: number): string => {
  const sat = s / 100
  const light = l / 100
  const k = (n: number) => (n + h / 30) % 12
  const a = sat * Math.min(light, 1 - light)
  const f = (n: number) =>
    light - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  const to = (x: number) =>
    Math.round(255 * x)
      .toString(16)
      .padStart(2, '0')
  return `#${to(f(0))}${to(f(8))}${to(f(4))}`
}

const HUE_ROWS = HUES.map(({ name, hue }) => ({
  name,
  colors: TONE_L.map((l, i) => hslToHex(hue, TONE_S[i], l)),
}))

const readRecent = (): string[] => {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(RECENT_KEY) ?? '[]')
    if (Array.isArray(parsed)) {
      return parsed.filter((c): c is string => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)).slice(0, MAX_RECENT)
    }
  } catch {
    // best effort
  }
  return []
}

export interface ColorPickerPopupProps {
  /** Decides the trigger glyph and the meaning of the "clear" action. */
  mode: 'text' | 'highlight'
  /** Called with a `#rrggbb` hex, or `null` to clear/reset the color. */
  onPick: (hex: string | null) => void
  /** Accessible label for the trigger button. */
  triggerLabel: string
  /** Extra classes for the trigger button. */
  className?: string
}

export function ColorPickerPopup({ mode, onPick, triggerLabel, className }: ColorPickerPopupProps) {
  const [open, setOpen] = useState(false)
  const [recent, setRecent] = useState<string[]>(() =>
    typeof window === 'undefined' ? [] : readRecent(),
  )
  const [lastPick, setLastPick] = useState<string | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [panelPos, setPanelPos] = useState<{ top?: number; bottom?: number; left: number } | null>(null)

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
      setPanelPos({ bottom: Math.min(Math.max(VIEWPORT_MARGIN, window.innerHeight - rect.top + PANEL_GAP), Math.max(VIEWPORT_MARGIN, window.innerHeight - PANEL_HEIGHT - VIEWPORT_MARGIN)), left })
    } else {
      setPanelPos({ top: Math.min(rect.bottom + PANEL_GAP, Math.max(VIEWPORT_MARGIN, window.innerHeight - PANEL_HEIGHT - VIEWPORT_MARGIN)), left })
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

  const pick = (hex: string | null) => {
    if (hex) {
      setRecent((current) => {
        const next = [hex, ...current.filter((item) => item.toLowerCase() !== hex.toLowerCase())].slice(0, MAX_RECENT)
        try {
          window.localStorage.setItem(RECENT_KEY, JSON.stringify(next))
        } catch {
          // best effort
        }
        return next
      })
      setLastPick(hex)
    }
    onPick(hex)
    setOpen(false)
  }

  const onCustomColor = (event: ChangeEvent<HTMLInputElement>) => {
    const hex = event.target.value
    if (/^#[0-9a-fA-F]{6}$/.test(hex)) pick(hex)
  }

  const SectionLabel = ({ children }: { children: string }) => (
    <p className="mt-2 mb-1 text-[9px] font-semibold uppercase tracking-wide text-ink-subtle">{children}</p>
  )

  const renderCell = (hex: string) => (
    <button
      key={hex}
      type="button"
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => pick(hex)}
      title={hex}
      aria-label={`রঙ ${hex}`}
      style={{ backgroundColor: hex }}
      className="group/color relative size-5 cursor-pointer rounded-md border border-white/10 transition-transform hover:scale-125 hover:border-white/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      {lastPick?.toLowerCase() === hex.toLowerCase() ? (
        <Check className="absolute inset-0 m-auto size-3 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]" aria-hidden="true" />
      ) : null}
    </button>
  )

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          if (!open) updatePanelPos()
          setOpen((value) => !value)
        }}
        aria-label={triggerLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        title={triggerLabel}
        className={cn(
          'grid size-8 max-sm:size-9 touch-manipulation cursor-pointer place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink',
          className,
        )}
      >
        <Palette className="size-4" aria-hidden="true" />
      </button>
      {open
        ? createPortal(
            <div
              ref={panelRef}
              role="dialog"
              aria-label={mode === 'text' ? 'টেক্সট রঙ পিকার' : 'হাইলাইট রঙ পিকার'}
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
              className="z-50 w-[288px] animate-slide-up rounded-2xl border border-line bg-surface-raised p-3 shadow-pop"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold text-ink">
                  {mode === 'text' ? 'টেক্সট রঙ' : 'হাইলাইট রঙ'}
                </p>
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => pick(null)}
                  title="রঙ মুছো"
                  aria-label="রঙ মুছো"
                  className="flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium text-ink-subtle transition-colors hover:bg-surface-hover hover:text-ink"
                >
                  <X className="size-3" aria-hidden="true" /> মুছো
                </button>
              </div>

              {recent.length > 0 ? (
                <>
                  <SectionLabel>সাম্প্রতিক</SectionLabel>
                  <div className="grid grid-cols-10 gap-1">{recent.map(renderCell)}</div>
                </>
              ) : null}

              <SectionLabel>ধূসর</SectionLabel>
              <div className="grid grid-cols-10 gap-1">{GRAYSCALE.map(renderCell)}</div>

              <SectionLabel>রঙ</SectionLabel>
              <div className="space-y-1">
                {HUE_ROWS.map((row) => (
                  <div key={row.name} className="grid grid-cols-10 gap-1" title={row.name}>
                    {row.colors.map(renderCell)}
                  </div>
                ))}
              </div>

              <SectionLabel>নিজের রঙ</SectionLabel>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                title="নিজের রঙ বেছে নাও"
                aria-label="কাস্টম রঙ বেছে নাও"
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-dashed border-line px-2.5 py-1.5 text-[10px] font-medium text-ink-muted transition-colors hover:border-brand hover:text-ink"
              >
                <span
                  aria-hidden="true"
                  className="size-4 rounded-full border border-white/20"
                  style={{ background: 'conic-gradient(#f44336,#ff9800,#ffeb3b,#4caf50,#2196f3,#9c27b0,#f44336)' }}
                />
                কাস্টম রঙ…
              </button>
              <input
                ref={inputRef}
                type="color"
                defaultValue="#3b82f6"
                onChange={onCustomColor}
                className="pointer-events-none absolute h-0 w-0 opacity-0"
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

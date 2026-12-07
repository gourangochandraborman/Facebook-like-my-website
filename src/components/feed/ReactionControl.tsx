import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { ThumbsUp } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ReactionPicker } from '@/components/feed/ReactionPicker'
import { REACTION_META, type ReactionKind } from '@/types'

export interface ReactionControlProps {
  /** The caller's current reaction on this post (null = none). */
  myReaction: ReactionKind | null
  /** Called with the next reaction kind, or null to remove. Parent persists. */
  onReact: (kind: ReactionKind | null) => void
  /** Disabled (e.g. deleted post surfaces) — spec §09 "Disabled" state. */
  disabled?: boolean
  className?: string
  /** Compact variant for comment rows — smaller hit area, no full width. */
  dense?: boolean
}

/** True for touch-first / narrow layouts — the picker becomes a bottom sheet. */
function prefersSheet(): boolean {
  if (typeof window === 'undefined') return false
  if (window.innerWidth < 640) return true
  return window.matchMedia?.('(hover: none), (pointer: coarse)').matches ?? false
}

const LONG_PRESS_MS = 420
const HOVER_OPEN_DELAY_MS = 380
const HOVER_CLOSE_DELAY_MS = 320
const MOVE_CANCEL_PX = 12

/**
 * Part 2 (spec §09) — Facebook-style Like button with the full state machine:
 * Default · Hovered · Pressed · Active · Disabled. Click toggles Like;
 * hover (desktop, hover-capable) or long-press (any pointer) opens the
 * Reaction Picker; right-click / ContextMenu key opens it as well.
 * One reaction per post — removing is handled by the same entry point.
 */
export function ReactionControl({
  myReaction,
  onReact,
  disabled = false,
  className,
  dense = false,
}: ReactionControlProps) {
  const [picker, setPicker] = useState<'desktop' | 'sheet' | null>(null)
  /** §41 — polite announcement for screen readers (add / change / remove). */
  const [announcement, setAnnouncement] = useState('')
  const prevReactionRef = useRef(myReaction)
  const [pickerAutoFocus, setPickerAutoFocus] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const pressTimerRef = useRef<number | undefined>(undefined)
  const pressStartRef = useRef<{ x: number; y: number } | null>(null)
  const longPressFiredRef = useRef(false)
  const hoverOpenTimerRef = useRef<number | undefined>(undefined)
  const hoverCloseTimerRef = useRef<number | undefined>(undefined)

  const clearPressTimer = useCallback(() => {
    window.clearTimeout(pressTimerRef.current)
    pressTimerRef.current = undefined
  }, [])
  const clearHoverTimers = useCallback(() => {
    window.clearTimeout(hoverOpenTimerRef.current)
    window.clearTimeout(hoverCloseTimerRef.current)
  }, [])

  const closePicker = useCallback((returnFocus = false) => {
    setPicker(null)
    setPickerAutoFocus(false)
    if (returnFocus) buttonRef.current?.focus()
  }, [])

  // §41 — announce reaction add / change / remove to screen readers via a
  // polite live region. Only fires on actual transitions, never on mount.
  useEffect(() => {
    const prev = prevReactionRef.current
    if (prev === myReaction) return
    prevReactionRef.current = myReaction
    if (myReaction && !prev) setAnnouncement(`${REACTION_META[myReaction].label} রিঅ্যাকশন করা হয়েছে`)
    else if (myReaction && prev) setAnnouncement(`রিঅ্যাকশন বদলানো হয়েছে: ${REACTION_META[myReaction].label}`)
    else setAnnouncement('রিঅ্যাকশন সরানো হয়েছে')
  }, [myReaction])

  // Close on outside press + Escape.
  useEffect(() => {
    if (!picker) return
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return
      // The sheet renders a fixed backdrop outside rootRef — it handles itself.
      if (picker === 'sheet') return
      closePicker()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closePicker(true)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [picker, closePicker])

  const openPicker = useCallback((viaKeyboard: boolean) => {
    clearHoverTimers()
    clearPressTimer()
    setPickerAutoFocus(viaKeyboard)
    setPicker(prefersSheet() ? 'sheet' : 'desktop')
  }, [clearHoverTimers, clearPressTimer])

  const handlePick = useCallback(
    (kind: ReactionKind) => {
      onReact(kind)
      closePicker(true)
    },
    [onReact, closePicker],
  )

  // ── Long-press (touch & mouse) ───────────────────────────────────────────
  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (disabled) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    longPressFiredRef.current = false
    pressStartRef.current = { x: event.clientX, y: event.clientY }
    clearPressTimer()
    pressTimerRef.current = window.setTimeout(() => {
      longPressFiredRef.current = true
      openPicker(false)
    }, LONG_PRESS_MS)
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const start = pressStartRef.current
    if (!start) return
    const dx = Math.abs(event.clientX - start.x)
    const dy = Math.abs(event.clientY - start.y)
    if (dx > MOVE_CANCEL_PX || dy > MOVE_CANCEL_PX) {
      clearPressTimer()
      pressStartRef.current = null
    }
  }

  const onPointerEnd = useCallback(() => {
    clearPressTimer()
    pressStartRef.current = null
  }, [clearPressTimer])

  const onClick = () => {
    // Swallow the click that follows a long-press.
    if (longPressFiredRef.current) {
      longPressFiredRef.current = false
      return
    }
    closePicker()
    onReact(myReaction ? null : 'like')
  }

  const onContextMenu = (event: ReactMouseEvent<HTMLButtonElement>) => {
    if (disabled) return
    event.preventDefault()
    openPicker(false)
  }

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    // ContextMenu key (or Shift+F10) opens the picker — keyboard equivalent
    // of long-press.
    if (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) {
      event.preventDefault()
      openPicker(true)
    }
  }

  // ── Desktop hover (only on hover-capable pointers) ───────────────────────
  const onMouseEnter = () => {
    if (disabled || prefersSheet()) return
    window.clearTimeout(hoverCloseTimerRef.current)
    clearPressTimer()
    window.clearTimeout(hoverOpenTimerRef.current)
    hoverOpenTimerRef.current = window.setTimeout(() => {
      setPickerAutoFocus(false)
      setPicker('desktop')
    }, HOVER_OPEN_DELAY_MS)
  }

  const onMouseLeave = () => {
    window.clearTimeout(hoverOpenTimerRef.current)
    window.clearTimeout(hoverCloseTimerRef.current)
    hoverCloseTimerRef.current = window.setTimeout(
      () => setPicker((open) => (open === 'desktop' ? null : open)),
      HOVER_CLOSE_DELAY_MS,
    )
  }

  const meta = myReaction ? REACTION_META[myReaction] : null

  return (
    <div
      ref={rootRef}
      className={cn('relative', className)}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      {picker === 'desktop' ? (
        <div className="absolute bottom-full left-0 z-30 mb-2">
          <ReactionPicker
            variant="desktop"
            current={myReaction}
            autoFocus={pickerAutoFocus}
            onPick={handlePick}
            onClose={() => closePicker(true)}
          />
        </div>
      ) : null}

      {picker === 'sheet' ? (
        <ReactionPicker
          variant="sheet"
          current={myReaction}
          autoFocus={pickerAutoFocus}
          onPick={handlePick}
          onClose={() => closePicker(true)}
        />
      ) : null}

      {/* §41 — polite live region: announces add / change / remove to screen readers. */}
      <span aria-live="polite" aria-atomic="true" className="sr-only" data-testid="reaction-live-region">
        {announcement}
      </span>

      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        onClick={onClick}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onPointerLeave={onPointerEnd}
        onContextMenu={onContextMenu}
        onKeyDown={onKeyDown}
        aria-pressed={myReaction !== null}
        aria-haspopup="dialog"
        aria-expanded={picker !== null}
        aria-label={
          meta ? `রিঅ্যাকশন: ${meta.label} — সরাতে আবার চাপুন` : 'লাইক দিন'
        }
        data-testid="reaction-button"
        className={cn(
          dense
            ? 'flex min-h-7 w-auto cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium'
            : 'flex min-h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium',
          'transition-all duration-150 motion-reduce:transition-none',
          'hover:bg-surface-hover active:scale-95 motion-reduce:active:scale-100',
          'disabled:cursor-not-allowed disabled:opacity-60',
          meta ? 'bg-surface-hover/50' : 'text-ink-muted',
        )}
      >
        {meta ? (
          <span
            aria-hidden="true"
            className="text-lg leading-none"
            style={{ color: meta.color }}
          >
            {meta.emoji}
          </span>
        ) : (
          <ThumbsUp className={dense ? 'size-3.5' : 'size-4'} aria-hidden="true" />
        )}
        <span
          className="leading-none"
          style={meta ? { color: meta.color } : undefined}
        >
          {meta ? meta.label : 'Like'}
        </span>
      </button>
    </div>
  )
}

export default ReactionControl

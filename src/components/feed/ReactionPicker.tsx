import {
  useEffect,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { cn } from '@/lib/utils'
import { REACTION_KINDS, REACTION_META, type ReactionKind } from '@/types'

export interface ReactionPickerProps {
  /** Called with the chosen reaction — the caller owns closing + side effects. */
  onPick: (kind: ReactionKind) => void
  /** Close without choosing. */
  onClose: () => void
  /** Currently active reaction (highlighted + aria-checked). */
  current?: ReactionKind | null
  /**
   * `desktop` — absolutely positioned above the caller (caller provides the
   * `relative` wrapper). `sheet` — mobile bottom sheet with backdrop.
   */
  variant?: 'desktop' | 'sheet'
  /** When opened via keyboard, move focus onto the current (or Like) reaction. */
  autoFocus?: boolean
}

/**
 * Part 2 (spec §13) — the six default reactions. Facebook-style:
 * hover/long-press on desktop, long-press / bottom sheet on mobile.
 * Keyboard: ←/→ (and ↑/↓) cycle, Enter/Space pick, Esc closes.
 * Single-select semantics — `radiogroup` / `radio` + `aria-checked`.
 */
export function ReactionPicker({
  onPick,
  onClose,
  current = null,
  variant = 'desktop',
  autoFocus = false,
}: ReactionPickerProps) {
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!autoFocus) return
    const target =
      listRef.current?.querySelector<HTMLButtonElement>(
        `[data-reaction="${current ?? 'like'}"]`,
      ) ?? listRef.current?.querySelector<HTMLButtonElement>('[data-reaction]')
    target?.focus()
  }, [autoFocus, current])

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const handled = [
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Home',
      'End',
      'Escape',
      'Tab',
    ]
    if (!handled.includes(event.key)) return
    if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault()
      onClose()
      return
    }
    const buttons = Array.from(
      listRef.current?.querySelectorAll<HTMLButtonElement>('[data-reaction]') ??
        [],
    )
    if (buttons.length === 0) return
    event.preventDefault()
    const activeIndex = buttons.findIndex(
      (button) => button === document.activeElement,
    )
    let nextIndex: number
    if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = buttons.length - 1
    else {
      const delta =
        event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1
      nextIndex =
        activeIndex < 0
          ? 0
          : (activeIndex + delta + buttons.length) % buttons.length
    }
    buttons[nextIndex]?.focus()
  }

  const panel = (
    <div
      ref={listRef}
      role="radiogroup"
      aria-label="রিঅ্যাকশন বেছে নিন"
      aria-orientation="horizontal"
      onKeyDown={onKeyDown}
      className={cn(
        'flex items-center',
        variant === 'sheet'
          ? 'justify-between gap-1 border-t border-line bg-surface-raised px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-3 shadow-pop'
          : 'gap-0.5 rounded-full border border-line/80 bg-surface-raised/95 p-1.5 shadow-pop backdrop-blur-sm animate-pop-in',
      )}
    >
      {REACTION_KINDS.map((kind) => {
        const meta = REACTION_META[kind]
        const active = kind === current
        return (
          <button
            key={kind}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={meta.label}
            data-reaction={kind}
            title={meta.label}
            onClick={() => {
              onPick(kind)
              onClose()
            }}
            className={cn(
              'group relative flex cursor-pointer items-center justify-center rounded-full transition-transform duration-150',
              'hover:scale-125 hover:-translate-y-1 focus-visible:scale-125 focus-visible:-translate-y-1 focus-visible:outline-none',
              'motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:hover:translate-y-0',
              variant === 'sheet' ? 'size-14' : 'size-11',
              active && 'bg-surface-hover ring-2 ring-[#8ab4f8]/40',
            )}
          >
            <span aria-hidden="true" className="text-2xl leading-none">
              {meta.emoji}
            </span>
            {variant === 'desktop' ? (
              <span
                role="tooltip"
                className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-black/90 px-2 py-0.5 text-[10px] font-medium text-white opacity-0 transition-opacity duration-100 group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                {meta.label}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )

  if (variant === 'sheet') {
    return (
      <div className="fixed inset-0 z-40 flex flex-col justify-end">
        {/* Backdrop — tapping anywhere outside the panel closes it. */}
        <button
          type="button"
          aria-label="বন্ধ করো"
          className="absolute inset-0 cursor-default bg-black/50"
          onClick={onClose}
        />
        <div className="relative animate-slide-up">{panel}</div>
      </div>
    )
  }

  return panel
}

export default ReactionPicker

/**
 * EditorContextMenu (spec §47) — right-click quick actions inside the rich
 * text editor. Presentational: the editor builds the action list.
 *
 * Rules (§47): Responsive (clamped to viewport) · Keyboard Friendly (Arrow
 * Up/Down, Home/End, Enter/Space, Escape) · Touch Compatible (tap targets).
 */
import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import type { LucideIcon } from 'lucide-react'

export interface ContextMenuItem {
  key: string
  label: string
  /** Lucide icon component. */
  icon?: LucideIcon
  /** Shortcut hint rendered right-aligned (display only). */
  shortcut?: string
  disabled?: boolean
  /** Starts a visual separator before this item. */
  separator?: boolean
  onSelect: () => void
}

export interface EditorContextMenuProps {
  /** Viewport coordinates (clientX/clientY) of the right-click point. */
  x: number
  y: number
  items: ContextMenuItem[]
  /** Optional static row pinned under the items (e.g. an emoji strip). */
  footer?: ReactNode
  onClose: () => void
}

export function EditorContextMenu({ x, y, items, footer, onClose }: EditorContextMenuProps) {
  const menuRef = useRef<HTMLDivElement | null>(null)

  // Clamp the menu into the viewport once mounted (§47 "Responsive").
  useEffect(() => {
    const menu = menuRef.current
    if (!menu) return
    const rect = menu.getBoundingClientRect()
    const maxX = Math.max(8, window.innerWidth - rect.width - 8)
    const maxY = Math.max(8, window.innerHeight - rect.height - 8)
    menu.style.left = `${Math.min(Math.max(8, x), maxX)}px`
    menu.style.top = `${Math.min(Math.max(8, y), maxY)}px`
    menu.style.visibility = 'visible'

    // Autofocus the first enabled item for keyboard users.
    const first = menu.querySelector<HTMLButtonElement>('button[role="menuitem"]:not([disabled])')
    first?.focus()
  }, [x, y])

  // Escape closes; outside pointer closes. Restore focus is the editor's concern.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        onClose()
      }
    }
    const onPointerDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) onClose()
    }
    window.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('mousedown', onPointerDown, true)
    return () => {
      window.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('mousedown', onPointerDown, true)
    }
  }, [onClose])

  const onMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const menu = menuRef.current
    if (!menu) return
    const entries = Array.from(
      menu.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]:not([disabled])'),
    )
    if (entries.length === 0) return
    const current = entries.indexOf(document.activeElement as HTMLButtonElement)
    const focusAt = (index: number) => {
      const next = ((index % entries.length) + entries.length) % entries.length
      entries[next]?.focus()
    }
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        focusAt(current < 0 ? 0 : current + 1)
        break
      case 'ArrowUp':
        event.preventDefault()
        focusAt(current < 0 ? entries.length - 1 : current - 1)
        break
      case 'Home':
        event.preventDefault()
        focusAt(0)
        break
      case 'End':
        event.preventDefault()
        focusAt(entries.length - 1)
        break
      default:
        break
    }
  }

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label="এডিটর কর্মকাণ্ড"
      onKeyDown={onMenuKeyDown}
      style={{ left: x, top: y, visibility: 'hidden' }}
      className="fixed z-50 w-56 animate-fade-in overflow-hidden rounded-xl border border-line bg-surface-raised py-1 shadow-pop"
    >
      {items.map((item) => {
        const Icon = item.icon
        return (
          <div key={item.key}>
            {item.separator ? (
              <div aria-hidden="true" role="separator" className="my-1 h-px bg-line/70" />
            ) : null}
            <button
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                item.onSelect()
                onClose()
              }}
              className={cn(
                'flex w-full cursor-pointer items-center gap-2.5 px-3 py-1.5 text-left text-xs transition-colors',
                item.disabled
                  ? 'cursor-not-allowed text-ink-subtle opacity-50'
                  : 'text-ink hover:bg-surface-hover',
              )}
            >
              {Icon ? <Icon className="size-4 shrink-0 text-ink-muted" aria-hidden="true" /> : null}
              <span className="flex-1">{item.label}</span>
              {item.shortcut ? (
                <kbd className="rounded border border-line bg-canvas px-1.5 py-0.5 text-[9px] font-semibold text-ink-subtle">
                  {item.shortcut}
                </kbd>
              ) : null}
            </button>
          </div>
        )
      })}
      {footer ? (
        <div className="border-t border-line/70 px-2 py-1.5" role="group" aria-label="ইমোজি">
          {footer}
        </div>
      ) : null}
    </div>
  )
}

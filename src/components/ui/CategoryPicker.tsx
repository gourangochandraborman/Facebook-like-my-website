import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { canAccessCategory, canPostInCategory } from '@/lib/category-access'
import { Check, ChevronDown, Folder, Plus, Search } from 'lucide-react'
import { cn } from '@/lib/utils'

import { SPEC_CATEGORIES, colorFor, iconFor } from '@/lib/taxonomy'
import { isCategoryHidden, applyCategoryOrder } from '@/lib/taxonomy-visibility'

export { SPEC_CATEGORIES }

export function CategoryBadge({ name }: { name: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
        colorFor(name),
      )}
    >
      <span aria-hidden="true">{iconFor(name)}</span>
      {name}
    </span>
  )
}

export function CategoryCombobox({
  value,
  onChange,
  storeCategories,
  disabled,
}: {
  value: string
  onChange: (value: string) => void
  storeCategories: string[]
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const { user } = useAuth()
  const role = user?.role

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    const onClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onClick)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onClick)
    }
  }, [open])

  const options = useMemo(() => {
    const known = SPEC_CATEGORIES.map((item) => item.name)
    const all = Array.from(new Set([...known, ...storeCategories]))
      .filter((name) => !isCategoryHidden(name))
      .filter((name) => canAccessCategory(role, name)) // view access
      .filter((name) => canPostInCategory(role, name)) // posting rules (Announcements = admin-only)
      .sort((a, b) => a.localeCompare(b, 'bn'))
    const ordered = applyCategoryOrder(all.map((name) => ({ name }))).map((item) => item.name)
    const q = query.trim().toLowerCase()
    return q
      ? ordered.filter((name) => name.toLowerCase().includes(q))
      : ordered
  }, [query, storeCategories, role])

  const exactMatch = options.some(
    (name) => name.toLowerCase() === query.trim().toLowerCase(),
  )

  const select = (name: string) => {
    onChange(name)
    setOpen(false)
    setQuery('')
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((open) => !open)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-control border border-line bg-surface-raised pl-3.5 pr-3 text-sm text-ink transition-colors hover:border-[#4e5052] focus:border-brand focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
      >
        {value ? (
          <CategoryBadge name={value} />
        ) : (
          <span className="flex items-center gap-2 text-ink-subtle">
            <Folder className="size-4" /> ক্যাটাগরি বাছাই করো (ঐচ্ছিক)
          </span>
        )}
        <ChevronDown
          className={cn(
            'size-4 shrink-0 text-ink-subtle transition-transform',
            open && 'rotate-180',
          )}
        />
      </button>
      {open ? (
        <div
          role="listbox"
          aria-label="ক্যাটাগরি তালিকা"
          className="absolute left-0 z-30 mt-2 w-full min-w-64 animate-slide-up overflow-hidden rounded-xl border border-line bg-surface-raised shadow-pop"
        >
          <div className="flex items-center gap-2 border-b border-line/70 px-3 py-2">
            <Search className="size-4 shrink-0 text-ink-subtle" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="ক্যাটাগরি খুঁজুন…"
              aria-label="ক্যাটাগরি খুঁজুন"
              className="h-7 min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
            />
          </div>
          <div className="max-h-56 overflow-y-auto p-1.5">
            {value ? (
              <button
                type="button"
                role="option"
                aria-selected="false"
                onClick={() => {
                  onChange('')
                  setOpen(false)
                  setQuery('')
                }}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-[#ff9aa9] transition-colors hover:bg-surface-hover"
              >
                ক্লিয়ার করো — ক্যাটাগরি ছাড়া পোস্ট হবে
              </button>
            ) : null}
            {options.map((name) => (
              <button
                key={name}
                type="button"
                role="option"
                aria-selected={value === name}
                onClick={() => select(name)}
                className={cn(
                  'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-surface-hover',
                  value === name ? 'text-ink' : 'text-ink-muted',
                )}
              >
                <CategoryBadge name={name} />
                {value === name ? <Check className="size-4 text-[#8ab4f8]" /> : null}
              </button>
            ))}
            {query.trim() && !exactMatch ? (
              <button
                type="button"
                role="option"
                aria-selected="false"
                onClick={() => select(query.trim())}
                className="mt-1 flex w-full cursor-pointer items-center gap-2 rounded-lg border border-dashed border-line px-3 py-2 text-left text-sm text-ink transition-colors hover:border-brand hover:bg-surface-hover"
              >
                <Plus className="size-4 text-success" />
                নতুন ক্যাটাগরি: <CategoryBadge name={query.trim()} />
              </button>
            ) : null}
            {options.length === 0 && !query.trim() ? (
              <p className="px-3 py-4 text-center text-xs text-ink-subtle">
                ক্যাটাগরি নেই
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}

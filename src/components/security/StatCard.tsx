import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

const toneClasses = {
  brand: 'bg-brand-soft text-[#8ab4f8]',
  success: 'bg-success-soft text-[#7ee2a0]',
  warning: 'bg-warning-soft text-[#ffd166]',
  danger: 'bg-danger-soft text-[#ff9aa9]',
  info: 'bg-[#123a3a] text-[#5eead4]',
  neutral: 'bg-surface-hover text-ink-muted',
} as const

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'brand',
}: {
  label: string
  value: number | string
  hint?: string
  icon: LucideIcon
  tone?: keyof typeof toneClasses
}) {
  return (
    <div className="rounded-card border border-line/70 bg-surface p-4 shadow-card">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-2xl font-bold tracking-tight text-ink">{value}</p>
          <p className="mt-1 truncate text-xs font-medium text-ink-muted" title={label}>{label}</p>
        </div>
        <span
          className={cn(
            'grid size-9 shrink-0 place-items-center rounded-lg',
            toneClasses[tone],
          )}
        >
          <Icon className="size-4" />
        </span>
      </div>
      {hint ? (
        <p className="mt-3 truncate text-[11px] text-ink-subtle" title={hint}>{hint}</p>
      ) : null}
    </div>
  )
}

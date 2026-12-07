import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  icon?: LucideIcon
  title: string
  body?: string
  action?: ReactNode
  className?: string
}

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'rounded-card border border-dashed border-line bg-surface p-10 text-center',
        className,
      )}
    >
      {Icon ? (
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-surface-hover text-ink-muted">
          <Icon className="size-6" />
        </span>
      ) : null}
      <p className="mt-4 text-sm font-semibold text-ink">{title}</p>
      {body ? (
        <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-ink-muted">
          {body}
        </p>
      ) : null}
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  )
}

interface ErrorStateProps {
  code: string
  title: string
  body?: string
  action?: ReactNode
  className?: string
}

export function ErrorState({
  code,
  title,
  body,
  action,
  className,
}: ErrorStateProps) {
  return (
    <div className={cn('text-center', className)}>
      <p className="text-6xl font-bold tracking-tight text-brand">{code}</p>
      <h1 className="mt-3 text-xl font-semibold text-ink">{title}</h1>
      {body ? (
        <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
          {body}
        </p>
      ) : null}
      {action ? <div className="mt-6 flex flex-wrap justify-center gap-2">{action}</div> : null}
    </div>
  )
}

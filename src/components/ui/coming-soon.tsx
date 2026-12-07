/*
 * Honest "not built yet" markers (spec exists, implementation pending).
 * Used wherever 14_Admin_CMS.md promises a surface we don't ship yet —
 * never fake interactivity, never silently omit.
 */
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Rocket } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ComingSoonPill({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full border border-warning/40 bg-warning-soft/40 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#ffd166]',
        className,
      )}
    >
      <Rocket className="size-2.5" aria-hidden="true" />
      Coming Soon
    </span>
  )
}

export function ComingSoonCard({
  icon: Icon,
  title,
  body,
  children,
  className,
}: {
  icon?: LucideIcon
  title: string
  body?: string
  children?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'rounded-card border border-dashed border-warning/30 bg-surface p-4',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-xs font-semibold text-ink">
          {Icon ? <Icon className="size-4 text-[#ffd166]" aria-hidden="true" /> : null}
          {title}
        </p>
        <ComingSoonPill />
      </div>
      {body ? (
        <p className="mt-1.5 text-[11px] leading-relaxed text-ink-muted">{body}</p>
      ) : null}
      {children ? <div className="mt-2">{children}</div> : null}
    </div>
  )
}

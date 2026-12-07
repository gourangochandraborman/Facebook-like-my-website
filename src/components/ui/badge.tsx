import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

type Tone =
  | 'neutral'
  | 'brand'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'outline'

const toneClasses: Record<Tone, string> = {
  neutral: 'bg-surface-hover text-ink-muted',
  brand: 'bg-brand-soft text-[#8ab4f8]',
  success: 'bg-success-soft text-[#7ee2a0]',
  warning: 'bg-warning-soft text-[#ffd166]',
  danger: 'bg-danger-soft text-[#ff9aa9]',
  info: 'bg-[#123a3a] text-[#5eead4]',
  outline: 'border border-line text-ink-muted',
}

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone
}

export function Badge({ className, tone = 'neutral', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide',
        toneClasses[tone],
        className,
      )}
      {...props}
    />
  )
}

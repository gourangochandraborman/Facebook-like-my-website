import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'outline'
  | 'danger'
  | 'success'

export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon'

const base =
  'inline-flex cursor-pointer touch-manipulation items-center justify-center rounded-control font-semibold transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50'

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-brand text-white shadow-sm hover:bg-brand-hover active:translate-y-px',
  secondary:
    'bg-surface-hover text-ink hover:bg-[#4a4b4d] active:translate-y-px',
  ghost: 'text-ink-muted hover:bg-surface-hover hover:text-ink',
  outline: 'border border-line bg-transparent text-ink hover:bg-surface-hover',
  danger: 'bg-danger text-white hover:brightness-110 active:translate-y-px',
  success: 'bg-success text-white hover:brightness-110 active:translate-y-px',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 px-3 text-xs',
  md: 'h-10 gap-2 px-4 text-sm',
  lg: 'h-12 gap-2.5 px-6 text-base',
  icon: 'size-11 justify-center',
}

export function buttonClasses({
  variant = 'primary',
  size = 'md',
  className,
}: {
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
} = {}) {
  return cn(base, variantClasses[variant], sizeClasses[size], className)
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses({ variant, size, className })}
      {...props}
    />
  )
}

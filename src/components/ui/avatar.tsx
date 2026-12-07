import { cn, initialsOf } from '@/lib/utils'

const sizes = {
  sm: 'size-8 text-[11px]',
  md: 'size-10 text-sm',
  lg: 'size-14 text-lg',
  xl: 'size-20 text-2xl',
}

const palettes = [
  'bg-[#3b5998]',
  'bg-[#2f6f4f]',
  'bg-[#7a3f8f]',
  'bg-[#8a4b2f]',
  'bg-[#2f5f8a]',
]

export interface AvatarProps {
  name: string
  src?: string
  size?: keyof typeof sizes
  className?: string
}

export function Avatar({ name, src, size = 'md', className }: AvatarProps) {
  const palette =
    palettes[
      Array.from(name).reduce((total, char) => total + char.charCodeAt(0), 0) %
        palettes.length
    ]

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn(
          'shrink-0 rounded-full object-cover ring-2 ring-line/60',
          sizes[size],
          className,
        )}
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-line/60',
        palette,
        sizes[size],
        className,
      )}
    >
      {initialsOf(name)}
    </span>
  )
}

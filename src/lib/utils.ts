import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatRelativeTime(isoDate: string): string {
  const then = new Date(isoDate).getTime()
  if (Number.isNaN(then)) return ''

  const diffSeconds = Math.round((then - Date.now()) / 1000)
  const formatter = new Intl.RelativeTimeFormat('bn', { numeric: 'auto' })

  const steps: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ['year', 60 * 60 * 24 * 365],
    ['month', 60 * 60 * 24 * 30],
    ['week', 60 * 60 * 24 * 7],
    ['day', 60 * 60 * 24],
    ['hour', 60 * 60],
    ['minute', 60],
    ['second', 1],
  ]

  for (const [unit, seconds] of steps) {
    if (Math.abs(diffSeconds) >= seconds || unit === 'second') {
      return formatter.format(Math.round(diffSeconds / seconds), unit)
    }
  }

  return ''
}

/** Abbreviate large counts, Facebook-style: 999 → "999", 1200 → "1.2K", 1_500_000 → "1.5M". */
export function formatCount(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '0'
  if (value < 1000) return String(value)
  const units: Array<[number, string]> = [
    [1_000_000, 'M'],
    [1_000, 'K'],
  ]
  for (const [size, suffix] of units) {
    if (value >= size) {
      const out = value / size
      // one decimal only when it adds information (1.2K, 10K, 999K)
      return `${out >= 100 ? Math.round(out) : Math.round(out * 10) / 10}${suffix}`
    }
  }
  return String(value)
}

/** Split text into highlighted vs non-highlighted segments around a search query (case-insensitive). */
export function splitByQuery(
  text: string,
  query?: string,
): Array<{ text: string; match: boolean }> {
  const q = (query ?? '').trim()
  if (!q) return [{ text, match: false }]
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const regex = new RegExp(escaped, 'ig')
  const parts: Array<{ text: string; match: boolean }> = []
  let last = 0
  for (const match of text.matchAll(regex)) {
    const start = match.index ?? 0
    if (start > last) parts.push({ text: text.slice(last, start), match: false })
    parts.push({ text: match[0], match: true })
    last = start + match[0].length
  }
  if (last < text.length) parts.push({ text: text.slice(last), match: false })
  return parts.length > 0 ? parts : [{ text, match: false }]
}

export function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  )
  const value = bytes / 1024 ** exponent
  return `${value.toFixed(value >= 10 || exponent === 0 ? 0 : 1)} ${units[exponent]}`
}

/**
 * Shared category taxonomy — single source for the spec §12 built-in list,
 * the hash-derived fallback styling, and consumers that need the raw registry
 * (CategoryPicker combobox badges, Admin CMS).
 */

export interface SpecCategory {
  name: string
  icon: string
  className: string
}

/** Spec §12 categories with icon + fixed colors (spec's example list). */
export const SPEC_CATEGORIES: SpecCategory[] = [
  { name: 'Learning', icon: '📚', className: 'bg-[#123a3a] text-[#5eead4]' },
  { name: 'Freelancing', icon: '💼', className: 'bg-[#1d3a5f] text-[#8ab4f8]' },
  { name: 'Programming', icon: '💻', className: 'bg-[#3a2a4d] text-[#d8b4fe]' },
  { name: 'Graphic Design', icon: '🎨', className: 'bg-[#402025] text-[#ffb3c1]' },
  { name: 'Digital Marketing', icon: '📈', className: 'bg-[#1e3a2a] text-[#7ee2a0]' },
  { name: 'Video Editing', icon: '🎥', className: 'bg-[#33250f] text-[#ffd166]' },
  { name: 'AI Tools', icon: '🤖', className: 'bg-[#26262f] text-[#a5b4fc]' },
  { name: 'Goals', icon: '🎯', className: 'bg-[#3a1f2f] text-[#f9a8d4]' },
  { name: 'Daily Plan', icon: '📅', className: 'bg-[#1c3a3a] text-[#67e8f9]' },
  { name: 'Notes', icon: '📝', className: 'bg-[#2a2a2a] text-[#e4e6eb]' },
  { name: 'Announcements', icon: '📣', className: 'bg-[#3a2f14] text-[#fbbf24]' },
  { name: 'React', icon: '⚛️', className: 'bg-[#0e2f3d] text-[#67e8f9]' },
  { name: 'Security', icon: '🛡️', className: 'bg-[#391c1c] text-[#ff9aa9]' },
  { name: 'Community', icon: '👥', className: 'bg-[#243447] text-[#8ab4f8]' },
  { name: 'Planning', icon: '🗂️', className: 'bg-[#23352d] text-[#7ee2a0]' },
  { name: 'Dynamic Programming', icon: '🧮', className: 'bg-[#2f2335] text-[#d8b4fe]' },
]

export const FALLBACK_COLORS = [
  'bg-[#123a3a] text-[#5eead4]',
  'bg-[#1d3a5f] text-[#8ab4f8]',
  'bg-[#3a2a4d] text-[#d8b4fe]',
  'bg-[#402025] text-[#ffb3c1]',
  'bg-[#1e3a2a] text-[#7ee2a0]',
  'bg-[#33250f] text-[#ffd166]',
]

export function colorFor(name: string): string {
  const known = SPEC_CATEGORIES.find((item) => item.name === name)
  if (known) return known.className
  let hash = 0
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0
  }
  return FALLBACK_COLORS[Math.abs(hash) % FALLBACK_COLORS.length]
}

export function iconFor(name: string): string {
  return (
    SPEC_CATEGORIES.find((item) => item.name === name)?.icon ?? '🏷️'
  )
}

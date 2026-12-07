/**
 * §18/§19 — Visibility + ordering for categories & tags.
 * Taxonomy rows never die on disk — admin marks them hidden; widgets that
 * *should* hide them respect `isCategoryHidden`/`isTagHidden`.
 */
const KEY = 'btl.taxonomy-visibility'
const ORDER_KEY = 'btl.category-order'

export interface TaxonomyVisibility {
  hiddenCategories: string[]
  hiddenTags: string[]
}

const EMPTY: TaxonomyVisibility = { hiddenCategories: [], hiddenTags: [] }

export function readTaxonomyVisibility(): TaxonomyVisibility {
  try {
    const raw = window.localStorage.getItem(KEY)
    const parsed = raw ? (JSON.parse(raw) as Partial<TaxonomyVisibility>) : {}
    return {
      hiddenCategories: parsed.hiddenCategories ?? [],
      hiddenTags: parsed.hiddenTags ?? [],
    }
  } catch {
    return EMPTY
  }
}

export function writeTaxonomyVisibility(next: TaxonomyVisibility): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* quota */
  }
}

const has = (list: string[], value: string) =>
  list.some((item) => item.trim().toLowerCase() === value.trim().toLowerCase())

export function isCategoryHidden(name: string, source?: TaxonomyVisibility): boolean {
  const v = source ?? readTaxonomyVisibility()
  return has(v.hiddenCategories, name)
}
export function isTagHidden(name: string, source?: TaxonomyVisibility): boolean {
  const v = source ?? readTaxonomyVisibility()
  return has(v.hiddenTags, name)
}

export function setCategoryHidden(name: string, hidden: boolean): TaxonomyVisibility {
  const v = readTaxonomyVisibility()
  const key = name.trim().toLowerCase()
  const hiddenCategories = hidden
    ? [...v.hiddenCategories.filter((x) => x.trim().toLowerCase() !== key), key]
    : v.hiddenCategories.filter((x) => x.trim().toLowerCase() !== key)
  const next = { ...v, hiddenCategories }
  writeTaxonomyVisibility(next)
  return next
}

export function setTagHidden(name: string, hidden: boolean): TaxonomyVisibility {
  const v = readTaxonomyVisibility()
  const key = name.trim().toLowerCase()
  const hiddenTags = hidden
    ? [...v.hiddenTags.filter((x) => x.trim().toLowerCase() !== key), key]
    : v.hiddenTags.filter((x) => x.trim().toLowerCase() !== key)
  const next = { ...v, hiddenTags }
  writeTaxonomyVisibility(next)
  return next
}

export function readCategoryOrder(): string[] {
  try {
    const raw = window.localStorage.getItem(ORDER_KEY)
    const parsed = raw ? (JSON.parse(raw) as string[]) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function writeCategoryOrder(order: string[]): void {
  try {
    window.localStorage.setItem(ORDER_KEY, JSON.stringify(order))
  } catch {
    /* quota */
  }
}

/** Stable sort honoring the explicit order first, then the existing order. */
export function applyCategoryOrder<T extends { name: string }>(list: T[], order?: string[]): T[] {
  const o = order ?? readCategoryOrder()
  if (o.length === 0) return list
  const pos = new Map(o.map((name, index) => [name.trim().toLowerCase(), index]))
  return [...list].sort((a, b) => {
    const pa = pos.get(a.name.trim().toLowerCase()) ?? Number.MAX_SAFE_INTEGER
    const pb = pos.get(b.name.trim().toLowerCase()) ?? Number.MAX_SAFE_INTEGER
    return pa - pb || a.name.localeCompare(b.name, 'bn')
  })
}

/** Test helper — matches spec language: "if not yet ordered, return input". */
export const __internals = { readTaxonomyVisibility, readCategoryOrder }

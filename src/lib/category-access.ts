/**
 * §17 addendum — per-category role access control.
 *
 * Each post category can be pinned to a subset of roles (Admin / Paid
 * Student / General User). Unlisted categories are open to everyone.
 * Admins always bypass (same rule as the rest of the visibility matrix).
 *
 * Posting is separately restricted: only the listed roles may post into a
 * category. By default every role may post — except 'Announcements',
 * which is admin-only (per the platform rule: general users and paid
 * students must not publish announcements).
 */
import type { Role } from '@/types'

const KEY = 'btl.category-access'

export type CategoryAccessMap = Record<string, Role[]>

/** Posting rules — which roles may PUBLISH into the category. Unlisted = everyone. */
const POST_RESTRICTED: Record<string, readonly Role[]> = {
  Announcements: ['admin'],
}

const ALL_ROLES: readonly Role[] = ['admin', 'paid_student', 'user']
const normalize = (value: string) => value.trim().toLowerCase()
const cleanRoles = (roles: readonly Role[]) =>
  ALL_ROLES.filter((role) => roles.includes(role))

export function readCategoryAccess(): CategoryAccessMap {
  try {
    const raw = window.localStorage.getItem(KEY)
    const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {}
    const out: CategoryAccessMap = {}
    for (const [key, value] of Object.entries(parsed)) {
      if (!Array.isArray(value)) continue
      const roles = cleanRoles(value as Role[])
      out[normalize(key)] = roles // empty list = locked to admin only
    }
    return out
  } catch {
    return {}
  }
}

export function writeCategoryAccess(next: CategoryAccessMap): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* quota */
  }
}

/** Admins always pass; everyone else needs the category's role list (missing = open). */
export function canAccessCategory(
  role: Role | null | undefined,
  category: string | undefined,
  map?: CategoryAccessMap,
): boolean {
  const categoryKey = category ? normalize(category) : ''
  if (!categoryKey) return true
  if (role === 'admin') return true
  const access = map ?? readCategoryAccess()
  const allowed = access[categoryKey]
  if (!allowed) return true
  return Boolean(role) && allowed.includes(role as Role)
}

/** Which roles — if any — may publish into this category (unlisted = everyone). */
export function postableRoles(category: string | undefined): readonly Role[] {
  const categoryKey = category ? normalize(category) : ''
  return categoryKey ? (POST_RESTRICTED[categoryKey] ?? ALL_ROLES) : ALL_ROLES
}

/** May this role publish into the category? Admins always may. */
export function canPostInCategory(
  role: Role | null | undefined,
  category: string | undefined,
): boolean {
  if (role === 'admin') return true
  const allowed = postableRoles(category)
  return Boolean(role) && allowed.includes(role as Role)
}

/** Set (or clear) the access list for a category. Empty list = locked to admin only. */
export function setCategoryRoles(name: string, roles: readonly Role[], map?: CategoryAccessMap): CategoryAccessMap {
  const key = normalize(name)
  const current = { ...(map ?? readCategoryAccess()) }
  const cleaned = cleanRoles(roles)
  if (cleaned.length >= ALL_ROLES.length) {
    delete current[key] // everyone — no need to store
  } else {
    current[key] = cleaned
  }
  writeCategoryAccess(current)
  return current
}

/** Human summary for tooltips/badges. */
export function categoryAccessSummary(name: string, map?: CategoryAccessMap): string {
  const key = normalize(name)
  const access = map ?? readCategoryAccess()
  const allowed = access[key]
  if (!allowed) return 'সবার জন্য উন্মুক্ত'
  const labels: Record<Role, string> = {
    admin: 'Admin',
    paid_student: 'Paid',
    user: 'General',
  }
  return allowed.length === 0 ? 'শুধু Admin' : `অ্যাক্সেস: ${allowed.map((role) => labels[role]).join(' + ')}`
}

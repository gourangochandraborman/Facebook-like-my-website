/**
 * Visibility matrix (spec `09_Visibility.md` §09–§19, §27, §33) — single source of
 * truth for who can see what. Mirrors `public.can_view_post()` in the
 * (unapplied) migration `202611140001_initial_schema.sql`.
 *
 * Deliberately dependency-light: pure helpers only (Post, User, Role + the
 * caller's per-feed preferences). Feed and Saved both consume this file —
 * do not copy the matrix into components.
 */
import type { Post, User } from '@/types'
import { canAccessCategory } from '@/lib/category-access'

export interface VisibilityContext {
  user: User | null
  /** Admin sees everything (own audiences incl. admin_only posts). */
  isAdmin: boolean
  /** Per-user "hidden from my feed" pref — applied unless `showHidden`. */
  hiddenIds?: string[]
  /** Admin-only "show hidden" toggle. */
  showHidden?: boolean
  /** Admin lane filter (`deleted` | `archived` | undefined/other). */
  adminFilter?: string
  /**
   * `true` when the caller reached the post via a shared direct link
   * (`/feed?post=<id>`). Required for `unlisted` posts — they are link-only:
   * hidden from feed/search/profile lists, visible to anyone holding the link.
   * All other visibilities ignore this flag (except gates below, which win).
   */
  viaDirectLink?: boolean
}

const parseTime = (iso: string | undefined): number | null => {
  if (!iso) return null
  const t = new Date(iso).getTime()
  return Number.isFinite(t) ? t : null
}

export function canSeePost(post: Post, ctx: VisibilityContext): boolean {
  const { user, isAdmin, adminFilter, viaDirectLink } = ctx
  const hiddenIds = ctx.hiddenIds ?? []
  const showHidden = ctx.showHidden ?? false

  if (post.deletedAt) return isAdmin && adminFilter === 'deleted'
  if (!showHidden && hiddenIds.includes(post.id)) return false

  // Category access gate (§17 addendum) — admin always bypasses; everyone else
  // needs the category's role list (unlisted = open to all).
  if (!isAdmin && post.category && !canAccessCategory(user?.role, post.category)) return false

  // Pre-publication review (Settings — Require post approval).
  if (post.status === 'pending') {
    return isAdmin || post.authorId === user?.id
  }
  if (post.status === 'rejected') {
    return isAdmin
  }

  // §33 Scheduled visibility — pending posts visible to author + admin only.
  const scheduled = parseTime(post.scheduledAt)
  if (scheduled !== null && scheduled > Date.now()) {
    if (!isAdmin && post.authorId !== user?.id) return false
  }
  // §33 Temporary visibility — after expiry, author + admin only.
  const expires = parseTime(post.expiresAt)
  if (expires !== null && expires <= Date.now()) {
    if (!isAdmin && post.authorId !== user?.id) return false
  }

  if (post.isArchived) {
    if (adminFilter === 'archived' && isAdmin) return true
    if (!isAdmin && post.authorId !== user?.id) return false
    return true
  }
  // Admin's explicit audience allow-list (§33 "Selected Users").
  if (Array.isArray(post.audienceUserIds) && post.audienceUserIds.length > 0) {
    if (isAdmin) return true
    if (post.authorId === user?.id) return true
    return !!user && post.audienceUserIds.includes(user.id)
  }
  if (post.visibility === 'unlisted') {
    // Link-only: hidden from feed/search for everyone except the owner and
    // admin; a shared link opens it for anyone signed in.
    return Boolean(viaDirectLink) || isAdmin || post.authorId === user?.id
  }
  if (post.visibility === 'public') return true
  if (isAdmin) return true
  if (post.authorId === user?.id) return true
  if (post.visibility === 'private') return post.authorRole === user?.role
  if (post.visibility === 'paid_students') return user?.role === 'paid_student'
  if (post.visibility === 'users') return user?.role === 'user'
  // admin_only / selected_users (without an allow-list) → fail closed
  return false
}

/** Spec §27 row: "Select Audience — admin only". */
export function canSelectAudience(role: User['role'] | undefined): boolean {
  return role === 'admin'
}

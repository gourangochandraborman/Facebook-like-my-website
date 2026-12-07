/**
 * Spec `11_Likes.md` §18 — Like/Reaction role permission matrix.
 * Single source of truth for WHO may react, moderate, or view reaction data.
 * Enforced at the store boundary (`setReaction`, `moderateRemoveReactions`) —
 * never trust the UI alone.
 *
 * Demo subset: the platform has exactly three authenticated roles
 * (`Role = 'admin' | 'paid_student' | 'user'`, spec `05_Roles.md`). Guests
 * are spec-Future — the matrix below fails closed for them:
 *   • Guest may read PUBLIC reaction counts only (§23 "Public Count Only")
 *   • Guest may not react / change / remove / moderate — ever
 * The demo build additionally hides every reaction surface behind
 * `requireAuth`, so guests never reach the feed at all; these helpers exist
 * so a future guest lane cannot silently inherit write access.
 */
import type { Role } from '@/types'

/** §18 matrix — Like / Change / Remove rows. Every authenticated role; fail closed otherwise. */
export function canReactWithRole(role: Role | string | undefined | null): boolean {
  switch (role) {
    case 'admin':
    case 'paid_student':
    case 'user':
      return true
    default:
      // Guest (Future) and anything unrecognised — no write access.
      return false
  }
}

/**
 * §18 matrix — View Count column. Demo: any authenticated user may view the
 * counter (the feed is login-only). Guests (Future) would be limited to
 * public posts' aggregate counts — enforced by the caller's visibility
 * check (§23), not by this helper.
 */
export function canViewReactionCount(role: Role | string | undefined | null): boolean {
  return canReactWithRole(role)
}

/** §18/§20 — only Admin may view moderation surfaces or remove invalid reactions. */
export function canModerateReactions(role: Role | string | undefined | null): boolean {
  return role === 'admin'
}

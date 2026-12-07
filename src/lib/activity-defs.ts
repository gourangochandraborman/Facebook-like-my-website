/**
 * 15_Student_Dashboard.md Part 6 — shared activity definitions.
 *
 * Kept dependency-free so the store (`demo-store.ts`) and the timeline data
 * layer (`user-activity.ts`) can both import it without a cycle.
 */

/** Auditable actions that are allowed to surface in the member timeline. */
export const USER_ACTIVITY_ACTIONS = [
  'post_created',
  'post_published',
  'post_edited',
  'post_updated',
  'post_archived',
  'post_unarchived',
  'archive_post',
  'unarchive_post',
  'delete_post',
  'post_deleted',
  'comment_created',
  'comment_edited',
  'comment_deleted',
  'reaction_added',
  'reaction_changed',
  'reaction_removed',
  'post_saved',
  'post_unsaved',
  'profile_updated',
] as const

export const USER_ACTIVITY_ACTION_SET = new Set<string>(USER_ACTIVITY_ACTIONS)

/**
 * Same-tab activity-change signal. `storage` only fires in OTHER tabs, so every
 * `logSecurityEvent` mutation also dispatches this so the Activity Timeline and
 * the Dashboard's Recent Activity refresh immediately.
 */
export const SECURITY_EVENTS_CHANGED_EVENT = 'btl:security-events-changed'

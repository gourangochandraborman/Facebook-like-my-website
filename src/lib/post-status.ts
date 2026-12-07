import type { Post } from '@/types'

/**
 * Shared post lifecycle label for the dashboard and My Posts.
 *
 * These are derived states of the existing Post fields — not new database
 * statuses. Visibility is deliberately separate: a Published post can still be
 * Private, Unlisted, or audience-restricted.
 */
export type PostStatusKey =
  | 'published'
  | 'pending'
  | 'rejected'
  | 'archived'
  | 'scheduled'
  | 'expired'

export type PostStatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'

export interface PostStatusInfo {
  key: PostStatusKey
  label: string
  tone: PostStatusTone
}

/** The latest meaningful timestamp for a post (edit wins over creation). */
export function postUpdatedAt(post: Post): number {
  const edited = post.editedAt ? new Date(post.editedAt).getTime() : 0
  const created = new Date(post.createdAt).getTime()
  return Math.max(
    Number.isFinite(edited) ? edited : 0,
    Number.isFinite(created) ? created : 0,
  )
}

export function postStatus(post: Post, now = Date.now()): PostStatusInfo {
  if (post.status === 'pending') return { key: 'pending', label: 'Pending Review', tone: 'warning' }
  if (post.status === 'rejected') return { key: 'rejected', label: 'Rejected', tone: 'danger' }
  if (post.isArchived) return { key: 'archived', label: 'Archived', tone: 'neutral' }

  const scheduled = post.scheduledAt ? new Date(post.scheduledAt).getTime() : null
  if (scheduled !== null && Number.isFinite(scheduled) && scheduled > now) {
    return { key: 'scheduled', label: 'Scheduled', tone: 'info' }
  }

  const expires = post.expiresAt ? new Date(post.expiresAt).getTime() : null
  if (expires !== null && Number.isFinite(expires) && expires <= now) {
    return { key: 'expired', label: 'Expired', tone: 'neutral' }
  }

  return { key: 'published', label: 'Published', tone: 'success' }
}

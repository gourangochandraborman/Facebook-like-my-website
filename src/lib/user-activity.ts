/**
 * 15_Student_Dashboard.md Part 6 — Activity Timeline data layer.
 *
 * Reuses the existing `SecurityEvent` audit trail as the single activity log
 * (spec §83.1 "reuse the existing event-record system"). This module is the
 * ONE place that decides which recorded actions are user-facing activity and
 * how a stored event resolves to a safe, permission-checked display item.
 *
 * Privacy rules (spec §84–§91):
 *  - Only events whose `actorId` is the signed-in user are returned.
 *  - A referenced post is re-authorized on every read; its title/link is only
 *    exposed while `canSeePost` still passes.
 *  - Stored `detail`/`targetName` strings are never rendered for content whose
 *    access cannot be verified, so a later visibility change cannot leak a
 *    private title through an old event row.
 *  - Drafts are excluded entirely: their event rows contain draft titles and
 *    drafts are not part of the Part 6 timeline.
 */
import type { Post, SecurityEvent } from '@/types'
import { commentStore, postStore, securityEventStore } from '@/lib/demo-store'
import {
  USER_ACTIVITY_ACTIONS,
  USER_ACTIVITY_ACTION_SET,
} from '@/lib/activity-defs'
import { canSeePost, type VisibilityContext } from '@/lib/visibility'

export { USER_ACTIVITY_ACTIONS }

export type ActivityCategory =
  | 'post'
  | 'comment'
  | 'reaction'
  | 'saved'
  | 'account'

export interface UserActivity {
  id: string
  createdAt: string
  action: string
  category: ActivityCategory
  /** Stable short label ("You created a new post"). */
  label: string
  /** True for a one-level reply (comment_created with a parent id). */
  isReply: boolean
  /** Related post id when the recorded target can be traced to a post. */
  postId?: string
  /** Related comment id, for comment-backed events. */
  commentId?: string
}

const CATEGORY_OF_ACTION: Record<string, ActivityCategory> = {
  post_created: 'post',
  post_published: 'post',
  post_edited: 'post',
  post_updated: 'post',
  post_archived: 'post',
  post_unarchived: 'post',
  archive_post: 'post',
  unarchive_post: 'post',
  delete_post: 'post',
  post_deleted: 'post',
  comment_created: 'comment',
  comment_edited: 'comment',
  comment_deleted: 'comment',
  reaction_added: 'reaction',
  reaction_changed: 'reaction',
  reaction_removed: 'reaction',
  post_saved: 'saved',
  post_unsaved: 'saved',
  profile_updated: 'account',
}

const LABEL_OF_ACTION: Record<string, string> = {
  post_created: 'You created a new post',
  post_published: 'You published a post',
  post_edited: 'You updated your post',
  post_updated: 'You updated your post',
  post_archived: 'You archived a post',
  post_unarchived: 'You restored a post from the archive',
  archive_post: 'You archived a post',
  unarchive_post: 'You restored a post from the archive',
  delete_post: 'You deleted a post',
  post_deleted: 'You deleted a post',
  comment_created: 'You commented on a post',
  comment_edited: 'You edited your comment',
  comment_deleted: 'You deleted your comment',
  reaction_added: 'You reacted to a post',
  reaction_changed: 'You changed your reaction',
  reaction_removed: 'You removed your reaction',
  post_saved: 'You saved a post',
  post_unsaved: 'You removed a saved post',
  profile_updated: 'You updated your profile',
}

const REPLY_LABEL = 'You replied to a discussion'

/** Parse the parent comment id out of the recorded comment detail. */
function parentIdFromDetail(detail: string): string | null {
  const match = /\(reply to ([^)]+)\)/.exec(detail)
  return match?.[1] ?? null
}

/** Parse the comment id out of `comment <id> on post <postId>`. */
function commentIdFromDetail(detail: string): string | undefined {
  const match = /^comment (\S+) on post /.exec(detail)
  return match?.[1]
}

/** Parse the comment id out of `none → heart on comment <commentId>`. */
function commentIdFromReactionDetail(detail: string): string | undefined {
  const match = /on comment (\S+)\s*$/.exec(detail)
  return match?.[1]
}

function isCommentBackedAction(action: string): boolean {
  return action.startsWith('comment_')
}

function isCommentReaction(event: SecurityEvent): boolean {
  return (
    event.action.startsWith('reaction_') &&
    Boolean(commentIdFromReactionDetail(event.detail))
  )
}

/**
 * Resolve the recorded target to a related post id without trusting the
 * stored title. Comment create/edit/delete events store the POST id as
 * `targetId`; post reactions also store the POST id; comment reactions store
 * the COMMENT id in `targetId` and can only be mapped to their parent post.
 */
function relatedPostId(
  event: SecurityEvent,
  commentId: string | undefined,
): string | undefined {
  if (!event.targetId) return undefined
  if (isCommentBackedAction(event.action)) return event.targetId
  if (!commentId) return event.targetId
  const comment = commentStore.list().find((item) => item.id === commentId)
  return comment?.postId
}

function reactionCommentLabel(action: string): string {
  if (action === 'reaction_added') return 'You reacted to a comment'
  if (action === 'reaction_removed') return 'You removed your comment reaction'
  return 'You changed your comment reaction'
}

function toActivity(event: SecurityEvent): UserActivity | null {
  const category = CATEGORY_OF_ACTION[event.action]
  if (!category) return null
  const isReply =
    event.action === 'comment_created' && Boolean(parentIdFromDetail(event.detail))
  const commentId = isCommentBackedAction(event.action)
    ? commentIdFromDetail(event.detail)
    : isCommentReaction(event)
      ? commentIdFromReactionDetail(event.detail)
      : undefined
  const label = isReply
    ? REPLY_LABEL
    : isCommentReaction(event)
      ? reactionCommentLabel(event.action)
      : LABEL_OF_ACTION[event.action] ?? 'Activity'
  return {
    id: event.id,
    createdAt: event.createdAt,
    action: event.action,
    category,
    label,
    isReply,
    postId: relatedPostId(event, commentId),
    commentId,
  }
}

/**
 * All genuine, owner-scoped activity for the signed-in user, newest first.
 * Sorted by timestamp then id so pagination is stable.
 */
export function listUserActivity(userId: string): UserActivity[] {
  if (!userId) return []
  return securityEventStore
    .list()
    .filter(
      (event) =>
        event.actorId === userId &&
        USER_ACTIVITY_ACTION_SET.has(event.action),
    )
    .map(toActivity)
    .filter((item): item is UserActivity => item !== null)
    .sort((a, b) => {
      const diff =
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      if (diff !== 0) return diff
      return b.id.localeCompare(a.id)
    })
}

export type ActivityTargetState =
  | 'ok'
  | 'missing'
  | 'restricted'
  | 'unavailable'
  | 'none'

export interface ResolvedActivityTarget {
  post?: Post
  href?: string
  /** Only set for `state: 'ok'` — the live, authorized post title. */
  title?: string
  state: ActivityTargetState
}

/**
 * Resolve an activity item against the CURRENT post state and permissions.
 * The stored title is never used — only the live, authorized post is echoed.
 */
export function resolveActivityTarget(
  activity: UserActivity,
  ctx: VisibilityContext,
): ResolvedActivityTarget {
  if (!activity.postId) return { state: 'none' }
  const post = postStore.list().find((item) => item.id === activity.postId)
  if (!post) return { state: 'missing' }
  if (post.deletedAt) return { state: 'unavailable' }
  // A shared-link resolution is required for `unlisted` posts; every other
  // gate (visibility, category, audience, schedule, archive) still applies.
  if (!canSeePost(post, { ...ctx, viaDirectLink: true })) {
    return { state: 'restricted' }
  }
  return {
    post,
    title: post.title.trim(),
    href: `/feed?post=${post.id}`,
    state: 'ok',
  }
}

/** Cross-tab + same-tab change signal for the timeline. */
export { SECURITY_EVENTS_CHANGED_EVENT } from '@/lib/activity-defs'

/**
 * Notification → activity rule (spec §92.3): creating an activity record must
 * not automatically create a notification. This guard exists so future code
 * has a single, obvious place to check and cannot accidentally couple them.
 */
export function activityCreatesNotification(): false {
  return false
}

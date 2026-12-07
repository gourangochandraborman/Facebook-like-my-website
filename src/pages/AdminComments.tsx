/*
 * 14_Admin_CMS.md §13 — Comment Management (demo-grade).
 * Central comment moderation: recent/reported/hidden/deleted/most-replied
 * filters, search, hide/unhide, soft-delete/restore — all audit-logged.
 * Per-post comment locks are spec-Future (no allowComments field in the demo
 * store) and are marked Coming Soon.
 */
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Eye,
  EyeOff,
  Flag,
  Lock,
  LockOpen,
  MessageSquare,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/state'
import {
  commentStore,
  postStore,
  commentReportStore,
  hideComment,
  unhideComment,
  deleteComment,
  restoreComment,
  pinComment,
  setCommentsLocked,
  editComment,
  isCommentDeleted,
  isCommentHidden,
  logSecurityEvent,
} from '@/lib/demo-store'
import { Modal } from '@/components/ui/modal'
import { Field, Textarea } from '@/components/ui/input'
import { Pencil, Pin } from 'lucide-react'
import { htmlToPlainText } from '@/lib/sanitize'
import { cn, formatRelativeTime } from '@/lib/utils'

type Filter = 'recent' | 'reported' | 'hidden' | 'deleted' | 'most_replied'

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: 'recent', label: 'Recent' },
  { id: 'reported', label: 'Reported' },
  { id: 'hidden', label: 'Hidden' },
  { id: 'deleted', label: 'Deleted' },
  { id: 'most_replied', label: 'Most Replied' },
]

export default function AdminCommentsPage() {
  const { user } = useAuth()
  const [filter, setFilter] = useState<Filter>('recent')
  const [query, setQuery] = useState('')
  const [flash, setFlash] = useState<string | null>(null)
  const [editTarget, setEditTarget] = useState<{ id: string; body: string } | null>(null)

  // Re-read after each mutation so hide/delete reflect immediately.
  const [comments, setComments] = useState(() => commentStore.list())
  const [postsSnapshot, setPostsSnapshot] = useState(() => postStore.list())
  const postsById = useMemo(() => new Map(postsSnapshot.map((post) => [post.id, post])), [postsSnapshot])
  const reportedIds = useMemo(
    () =>
      new Set(
        commentReportStore
          .list()
          .filter((report) => report.status === 'open')
          .map((report) => report.commentId),
      ),
    [],
  )
  const replyCount = useMemo(() => {
    const counts = new Map<string, number>()
    for (const comment of comments) {
      if (comment.parentId) counts.set(comment.parentId, (counts.get(comment.parentId) ?? 0) + 1)
    }
    return counts
  }, [comments])

  const needle = query.trim().toLowerCase()
  const filtered = useMemo(() => {
    const list = comments.filter((comment) => {
      if (filter === 'reported' && !reportedIds.has(comment.id)) return false
      if (filter === 'hidden' && !isCommentHidden(comment)) return false
      if (filter === 'deleted' && !isCommentDeleted(comment)) return false
      if (!needle) return true
      const post = postsById.get(comment.postId)
      const haystack = [
        htmlToPlainText(comment.body),
        comment.authorName,
        post?.title ?? '',
        post?.category ?? '',
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(needle)
    })
    if (filter === 'most_replied') {
      return list
        .filter((comment) => !comment.parentId)
        .sort(
          (a, b) =>
            (replyCount.get(b.id) ?? 0) - (replyCount.get(a.id) ?? 0) ||
            b.createdAt.localeCompare(a.createdAt),
        )
    }
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }, [comments, filter, needle, reportedIds, postsById, replyCount])

  const notify = (message: string) => {
    setFlash(message)
    window.setTimeout(() => setFlash(null), 3200)
  }

  const log = (action: string, commentId: string, detail: string, tone: 'info' | 'warning' | 'danger' = 'info') =>
    logSecurityEvent({
      action,
      detail: `comment=${commentId} · ${detail}`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      targetId: commentId,
      tone,
    })

  const act = (kind: 'hide' | 'unhide' | 'delete' | 'restore' | 'pin', commentId: string) => {
    if (kind === 'restore') {
      restoreComment(commentId, { id: user!.id, role: 'admin', name: user!.name })
      log('comment_restored', commentId, 'restored', 'info')
      notify('Comment restored')
      setComments(commentStore.list())
      return
    }
    if (kind === 'pin') {
      const target = commentStore.list().find((item) => item.id === commentId)
      const nextPin = !target?.pinnedAt
      pinComment(commentId, { id: user!.id, name: user!.name, role: user!.role }, nextPin)
      log(nextPin ? 'comment_pinned' : 'comment_unpinned', commentId, nextPin ? 'pinned' : 'unpinned')
      notify(nextPin ? 'Comment pinned' : 'Comment unpinned')
      setComments(commentStore.list())
      return
    }
    if (kind === 'unhide') {
      unhideComment(commentId, { id: user!.id, name: user!.name, role: 'admin' })
      log('comment_unhidden', commentId, 'unhidden')
      notify('কমেন্ট আবার দেখা যাবে')
      setComments(commentStore.list())
      return
    }
    if (kind === 'hide') {
      hideComment(
        commentId,
        { id: user!.id, name: user!.name, role: 'admin' },
        'অ্যাডমিন লুকালেন',
      )
      log('comment_hidden', commentId, 'hidden', 'warning')
      notify('কমেন্ট লুকানো হলো')
      setComments(commentStore.list())
      return
    }
    deleteComment(commentId, { id: user!.id, role: 'admin', name: user!.name })
    log('comment_deleted', commentId, 'soft-deleted', 'danger')
    notify('কমেন্ট soft-delete হলো')
    setComments(commentStore.list())
  }

  const toggleLock = (postId: string, locked: boolean) => {
    setCommentsLocked(postId, { id: user!.id, name: user!.name, role: 'admin' }, locked)
    setPostsSnapshot(postStore.list())
    notify(locked ? 'Comments locked' : 'Comments unlocked')
    logSecurityEvent({
      action: locked ? 'comments_locked' : 'comments_unlocked',
      detail: `post ${postId} lock change`,
      actorId: user!.id,
      actorName: user!.name,
      tone: 'warning',
      targetId: postId,
    })
  }
  const startEdit = (comment: { id: string; body: string }) =>
    setEditTarget({ id: comment.id, body: htmlToPlainText(comment.body) })
  const saveEdit = () => {
    if (!editTarget) return
    const result = editComment(editTarget.id, { id: user!.id, name: user!.name, role: 'admin' }, editTarget.body)
    if (!result.ok) { setFlash(result.error ?? 'Save failed'); return }
    logSecurityEvent({
      action: 'comment_edited',
      detail: `comment ${editTarget.id} edited`,
      actorId: user!.id,
      actorName: user!.name,
      tone: 'info',
      targetId: editTarget.id,
    })
    setEditTarget(null)
    setFlash('Comment updated')
    setComments(commentStore.list())
  }

  const counts = {
    recent: comments.filter((c) => !isCommentDeleted(c)).length,
    reported: comments.filter((c) => reportedIds.has(c.id)).length,
    hidden: comments.filter(isCommentHidden).length,
    deleted: comments.filter(isCommentDeleted).length,
    most_replied: comments.filter((c) => !c.parentId && (replyCount.get(c.id) ?? 0) > 0).length,
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
            <MessageSquare className="size-5 text-[#8ab4f8]" aria-hidden="true" />
            কমেন্ট ম্যানেজমেন্ট
          </h1>
          <p className="mt-1 text-xs text-ink-subtle">
            {filtered.length} টি মন্তব্য · hide/delete/restore — সব audit-log হয়
          </p>
        </div>

        {flash ? (
          <div
            role="status"
            className="animate-fade-in rounded-control border border-success/40 bg-success-soft px-4 py-2.5 text-sm text-[#7ee2a0]"
          >
            {flash}
          </div>
        ) : null}

        {/* Search */}
        <div className="flex min-w-0 items-center gap-1.5 rounded-control border border-line bg-surface px-2 py-1.5">
          <Search className="size-4 shrink-0 text-ink-subtle" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="কমেন্ট, লেখক বা পোস্টের শিরোনাম খোঁজো…"
            aria-label="কমেন্ট খুঁজুন"
            className="w-full bg-transparent text-xs text-ink outline-none placeholder:text-ink-subtle"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="মুছুন"
              className="grid size-6 shrink-0 cursor-pointer place-items-center rounded text-ink-subtle hover:text-ink"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="ফিল্টার">
          {FILTERS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => setFilter(id as Filter)}
              className={cn(
                'cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors',
                filter === id
                  ? 'border-brand bg-brand text-white'
                  : 'border-line text-ink-muted hover:border-brand/50 hover:text-ink',
              )}
            >
              {label}
              <span className="ml-1 tabular-nums opacity-80">{counts[id as Filter]}</span>
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="কোনো কমেন্ট মেলেনি"
            body="ফিল্টার বা খোঁজ পরিবর্তন করে আবার চেষ্টা করো।"
          />
        ) : (
          <ul className="space-y-2">
            {filtered.map((comment) => {
              const post = postsById.get(comment.postId)
              const deleted = isCommentDeleted(comment)
              const hidden = isCommentHidden(comment)
              const reported = reportedIds.has(comment.id)
              const reactionCount = Object.values(comment.reactionCounts ?? {}).reduce(
                (sum, count) => sum + count,
                0,
              )
              return (
                <li key={comment.id}>
                  <Card className={cn(deleted && 'border-danger/30 opacity-80')}>
                    <CardContent className="p-3">
                      <div className="flex flex-wrap items-start gap-3">
                        <Avatar name={comment.authorName} size="sm" className="mt-0.5 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-ink-subtle">
                            <span className="font-semibold text-ink-muted">{comment.authorName}</span>
                            {comment.parentId ? <Badge tone="neutral">reply</Badge> : null}
                            {hidden ? <Badge tone="warning">লুকানো</Badge> : null}
                            {deleted ? <Badge tone="danger">মুছে ফেলা</Badge> : null}
                            {reported ? (
                              <Badge tone="danger">
                                <Flag className="size-3" aria-hidden="true" /> রিপোর্টেড
                              </Badge>
                            ) : null}
                            <span aria-hidden="true">·</span>
                            <span>{formatRelativeTime(comment.createdAt)}</span>
                            {reactionCount > 0 ? <span aria-hidden="true">· 👍 {reactionCount}</span> : null}
                            {(replyCount.get(comment.id) ?? 0) > 0 ? (
                              <span aria-hidden="true">· ↩ {replyCount.get(comment.id)} replies</span>
                            ) : null}
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                            {htmlToPlainText(comment.body)}
                          </p>
                          {post ? (
                            <Link
                              to={`/feed?post=${post.id}`}
                              className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-[#8ab4f8] hover:underline"
                            >
                              পোস্ট: {post.title.slice(0, 60)}
                              {post.title.length > 60 ? '…' : ''} →
                            </Link>
                          ) : null}
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                          {hidden ? (
                            <Button
                              variant="outline"
                              size="sm"
                              aria-label="কমেন্ট unhide করুন"
                              title="Unhide"
                              onClick={() => act('unhide', comment.id)}
                              disabled={deleted}
                            >
                              <Eye className="size-4" />
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              aria-label="কমেন্ট hide করুন"
                              title="Hide"
                              onClick={() => act('hide', comment.id)}
                              disabled={deleted}
                            >
                              <EyeOff className="size-4" />
                            </Button>
                          )}
                          {deleted ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              aria-label="Restore comment"
                              title="Restore"
                              onClick={() => act('restore', comment.id)}
                            >
                              <RotateCcw className="size-4" />
                            </Button>
                          ) : null}
                          <Button
                            variant={comment.pinnedAt ? 'secondary' : 'ghost'}
                            size="sm"
                            aria-label={comment.pinnedAt ? 'Unpin comment' : 'Pin comment'}
                            title={comment.pinnedAt ? 'Unpin' : 'Pin'}
                            aria-pressed={Boolean(comment.pinnedAt)}
                            onClick={() => act('pin', comment.id)}
                          >
                            <Pin className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label="Edit comment"
                            title="Edit"
                            onClick={() => startEdit(comment)}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={postsById.get(comment.postId)?.commentsLocked ? 'Unlock comments on this post' : 'Lock comments on this post'}
                            title={postsById.get(comment.postId)?.commentsLocked ? 'Unlock comments' : 'Lock comments'}
                            className={postsById.get(comment.postId)?.commentsLocked ? 'text-[#ffd166]' : undefined}
                            onClick={() =>
                              toggleLock(comment.postId, !postsById.get(comment.postId)?.commentsLocked)
                            }
                          >
                            {postsById.get(comment.postId)?.commentsLocked ? (
                              <Lock className="size-4" />
                            ) : (
                              <LockOpen className="size-4" />
                            )}
                          </Button>
                          {!deleted ? (
                            <Button
                              variant="danger"
                              size="sm"
                              aria-label="কমেন্ট delete করুন"
                              title="Soft delete"
                              onClick={() => act('delete', comment.id)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          ) : null}
                          {reported ? (
                            <Link to="/admin/reports">
                              <Button variant="ghost" size="sm" title="রিপোর্ট রিভিউ">
                                <Flag className="size-4" />
                              </Button>
                            </Link>
                          ) : null}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </li>
              )
            })}
          </ul>
        )}

        {/* Footer — moderation actions summary */}
        <p className="flex flex-wrap items-center justify-center gap-2 text-center text-[10px] text-ink-subtle">
          Restore · Pin/Unpin · Lock/Unlock (per-post) · Edit · Hide/Unhide · Soft delete/restore · সব audit-logged · hidden/deleted কমেন্ট admin + owner দেখতে পারে ·{' '}
          <Link to="/admin/security/audit" className="font-semibold text-[#8ab4f8] hover:underline">
            Activity Log →
          </Link>
        </p>
      </div>

      <Modal
        open={editTarget !== null}
        onClose={() => setEditTarget(null)}
        title="কমেন্ট এডিট করুন"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditTarget(null)}>
              বাতিল
            </Button>
            <Button onClick={saveEdit}>
              সংরক্ষণ করুন
            </Button>
          </>
        }
      >
        <Field label="কমেন্ট বডি (plain text)" htmlFor="edit-comment-body">
          <Textarea
            id="edit-comment-body"
            value={editTarget?.body ?? ''}
            onChange={(event) =>
              setEditTarget((current) => current && { ...current, body: event.target.value })
            }
            maxLength={5000}
            className="min-h-32"
          />
        </Field>
      </Modal>
    </AppShell>
  )
}

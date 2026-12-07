import { memo, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import {
  ChevronDown,
  ChevronRight,
  CornerDownRight,
  Eye,
  EyeOff,
  Flag,
  MessageCircle,
  Pencil,
  Pin,
  Send,
  Trash2,
  Bookmark,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { apiEnabled } from '@/lib/api-flags'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/input'
import { RichTextEditor } from '@/components/ui/RichTextEditor'
import {
  addComment,
  commentReactionStore,
  commentReportStore,
  commentStore,
  deleteComment,
  editComment,
  hideComment,
  isCommentDeleted,
  isCommentHidden,
  latestCommentBodies,
  logSecurityEvent,
  pinComment,
  postStore,
  reportComment,
  savedCommentStore,
  setCommentReaction,
  toggleSavedComment,
  unhideComment,
} from '@/lib/demo-store'
import { rateLimitStatus, recordRateLimit } from '@/lib/rate-limit'
import { detectSpam, SPAM_MESSAGE } from '@/lib/spam'
import { htmlToPlainText, sanitizeRichHtml } from '@/lib/sanitize'
import { SafeHtml } from '@/components/ui/SafeHtml'
import { cn, formatCount, formatRelativeTime } from '@/lib/utils'
import {
  REPORT_REASON_LABEL,
  ROLE_LABEL,
  REACTION_META,
  type Comment,
  type ReactionKind,
  type ReportReason,
  type Visibility,
} from '@/types'
import { VisibilityBadge } from '@/components/feed/VisibilityBadge'
import { ReactionControl } from '@/components/feed/ReactionControl'
import { ReactionViewersModal } from '@/components/feed/ReactionViewersModal'

const byCreatedAt = (a: Comment, b: Comment) =>
  new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()

const COMMENT_MAX = 5000

const HIDE_REASONS = [
  'Spam',
  'Abuse',
  'Offensive Language',
  'Duplicate',
  'Policy Violation',
  'Manual Moderation',
] as const

/**
 * §62 Comments — Facebook-style threaded comments (1-level) powered by the
 * shared RichTextEditor in lightweight mode. Bodies are sanitized on write
 * (demo-store) and re-sanitized on render (SafeHtml).
 *
 * Spec 10_Comments.md (A-scope): edit (owner/admin), soft-delete with
 * placeholder, hidden comments (admin+owner only), comment reports with
 * moderation queue, spam heuristics, activity logs.
 */
export const CommentSection = memo(function CommentSection({
  postId,
  onChanged,
  visibility,
}: {
  postId: string
  onChanged?: () => void
  /** Parent post's visibility — inherited by every comment (spec §17/§24). */
  visibility?: Visibility
}) {
  const { user, accounts } = useAuth()
  const identities = useMemo(
    () =>
      new Map(
        accounts.map((account) => [
          account.id,
          {
            name: account.name,
            role: account.role,
            avatarUrl: account.avatarUrl,
          },
        ]),
      ),
    [accounts],
  )
  const resolveIdentity = (comment: Comment) => {
    const identity = identities.get(comment.authorId)
    return {
      name: identity?.name ?? comment.authorName,
      role: (identity?.role ?? comment.authorRole) as typeof comment.authorRole,
      avatarUrl: identity?.avatarUrl ?? undefined,
    }
  }
  const [draft, setDraft] = useState('')
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({})
  const [replyOpenFor, setReplyOpenFor] = useState<string | null>(null)
  const [commentError, setCommentError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [comments, setComments] = useState<Comment[]>(() =>
    commentStore.list().filter((c) => c.postId === postId).sort(byCreatedAt),
  )
  const [commentViewersTarget, setCommentViewersTarget] = useState<Comment | null>(null)
  const [savedCommentIds, setSavedCommentIds] = useState<string[]>(() =>
    savedCommentStore.list(),
  )
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState('')
  const [reportTarget, setReportTarget] = useState<Comment | null>(null)
  const [reportReason, setReportReason] = useState<ReportReason>('spam')
  const [reportDetail, setReportDetail] = useState('')
  const [reportError, setReportError] = useState<string | null>(null)
  const [hideTarget, setHideTarget] = useState<Comment | null>(null)
  const [hideReason, setHideReason] = useState<string>(HIDE_REASONS[0])
  /** §12/§13 — collapse/expand the replies under a top-level comment. */
  const [collapsedReplies, setCollapsedReplies] = useState<Record<string, boolean>>({})

  /** §16 "Reported" — admin sees an inline flag on comments with open reports. */
  const reportCounts = useMemo(() => {
    const map = new Map<string, number>()
    if (user?.role !== 'admin') return map
    for (const report of commentReportStore.list()) {
      if (report.status !== 'open') continue
      map.set(report.commentId, (map.get(report.commentId) ?? 0) + 1)
    }
    return map
  }, [user?.role])

  /** Spec §33 "Focus Input Box" — focus WITHOUT scroll-jacking the reader's position. */
  useEffect(() => {
    if (!user) return
    // wait a tick — the editor must mount + settle before we can focus it
    const timer = window.setTimeout(
      () => document.getElementById('comment-body')?.focus({ preventScroll: true }),
      180,
    )
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const refresh = () => {
    setComments(
      commentStore.list().filter((c) => c.postId === postId).sort(byCreatedAt),
    )
    onChanged?.()
  }

  const handleCommentReact = (commentId: string, kind: ReactionKind | null) => {
    if (!user) return
    const result = setCommentReaction(commentId, kind, {
      id: user.id,
      name: user.name,
      role: user.role,
    })
    if (!result.ok) {
      flashNotice(result.error)
      return
    }
    refresh()
  }

  const handleSaveComment = (commentId: string) => {
    if (!user) return
    const nowSaved = toggleSavedComment(commentId)
    setSavedCommentIds(savedCommentStore.list())
    flashNotice(nowSaved ? 'কমেন্ট সেভ হয়েছে।' : 'কমেন্ট সেভ থেকে সরানো হয়েছে।')
  }

  const flashNotice = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice(null), 3200)
  }

  const plainDraft = useMemo(() => htmlToPlainText(draft), [draft])
  const plainDraftTrimmed = plainDraft.trim()
  const draftOver = plainDraftTrimmed.length > COMMENT_MAX
  const firstName = (user?.name ?? '').trim().split(/\s+/)[0] ?? ''
  const commentPlaceholder = firstName
    ? `${firstName} হিসেবে কমেন্ট করো…`
    : 'কমেন্ট লিখুন…'

  const { topLevel, repliesByParent } = useMemo(() => {
    const tops: Comment[] = []
    const map = new Map<string, Comment[]>()
    for (const comment of comments) {
      if (comment.parentId) {
        const bucket = map.get(comment.parentId) ?? []
        bucket.push(comment)
        map.set(comment.parentId, bucket)
      } else {
        tops.push(comment)
      }
    }
    for (const bucket of map.values()) bucket.sort(byCreatedAt)
    tops.sort((a, b) => {
      const aPin = a.pinnedAt ? 1 : 0
      const bPin = b.pinnedAt ? 1 : 0
      if (aPin !== bPin) return bPin - aPin
      return byCreatedAt(a, b)
    })
    return { topLevel: tops, repliesByParent: map }
  }, [comments])

  const parentPost = useMemo(
    () => postStore.list().find((post) => post.id === postId) ?? null,
    [postId],
  )
  const commentsLocked = Boolean(parentPost?.commentsLocked)

  /** Spec §28/§29 — «Failure Handling: Write Error Log» — audit every rejection. */
  const logRejection = (detail: string) => {
    if (!user) return
    logSecurityEvent({
      action: 'comment_rejected',
      detail,
      actorId: user.id,
      actorName: user.name,
      tone: 'warning',
      targetId: postId,
    })
  }

  /** Shared path for comments and replies (rate-limited, spam-checked, sanitized). */
  const submitComment = (body: string, parentId: string | null): boolean => {
    if (!apiEnabled('Comments API')) {
      setCommentError('Admin Comments API is disabled — comments are not accepted right now.')
      return false
    }
    if (!user) return false
    const plain = htmlToPlainText(body).trim()
    if (plain.length === 0 || plain.length > COMMENT_MAX) {
      setCommentError('কমেন্ট খালি বা ৫০০০ অক্ষরের বেশি হওয়া যাবে না।')
      logRejection(`empty-or-too-long (${plain.length} chars) on post ${postId}`)
      return false
    }
    const spam = detectSpam(
      plain,
      latestCommentBodies(user.id, 5),
    )
    if (spam) {
      setCommentError(SPAM_MESSAGE[spam])
      logRejection(`spam:${spam} on post ${postId}`)
      return false
    }
    const limit = rateLimitStatus('commentCreate', user.id)
    if (!limit.allowed) {
      setCommentError(
        `অনেক বেশি কমেন্ট করা হয়েছে — ${Math.ceil(limit.retryAfterSeconds / 60)} মিনিট পর চেষ্টা করো।`,
      )
      logSecurityEvent({
        action: 'comment_rate_limited',
        detail: `commentCreate exceeded on post ${postId} — retry after ${limit.retryAfterSeconds}s`,
        actorId: user.id,
        actorName: user.name,
        tone: 'warning',
        targetId: postId,
      })
      return false
    }
    recordRateLimit('commentCreate', user.id)
    try {
      addComment(
        postId,
        { id: user.id, name: user.name, role: user.role },
        sanitizeRichHtml(body),
        parentId,
      )
    } catch (error) {
      setCommentError(
        error instanceof Error ? error.message : 'কমেন্ট জমা দেওয়া যায়নি।',
      )
      logRejection(`store-blocked: ${error instanceof Error ? error.message : 'unknown'}`)
      return false
    }
    return true
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitComment(draft, null)) {
      setDraft('')
      setCommentError(null)
    }
    refresh()
  }

  const handleReplySubmit = (parentId: string) => (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const body = replyDrafts[parentId] ?? ''
    if (submitComment(body, parentId)) {
      setReplyDrafts((current) => ({ ...current, [parentId]: '' }))
      setReplyOpenFor(null)
      setCommentError(null)
    }
    refresh()
  }

  const handleDelete = (id: string) => {
    if (!user) return
    const limit = rateLimitStatus('commentDelete', user.id)
    if (!limit.allowed) {
      setCommentError('অনেক বেশি ডিলিট — পরে চেষ্টা করো।')
      return
    }
    recordRateLimit('commentDelete', user.id)
    if (deleteComment(id, { id: user.id, role: user.role, name: user.name }))
      refresh()
  }

  const handleStartEdit = (comment: Comment) => {
    setEditDraft(comment.body)
    setEditingId(comment.id)
  }

  const handleSaveEdit = (comment: Comment) => {
    if (!user) return
    const limit = rateLimitStatus('commentEdit', user.id)
    if (!limit.allowed) {
      setCommentError('অনেক বেশি এডিট — পরে চেষ্টা করো।')
      return
    }
    recordRateLimit('commentEdit', user.id)
    const result = editComment(
      comment.id,
      { id: user.id, role: user.role, name: user.name },
      editDraft,
    )
    if (!result.ok) {
      setCommentError(result.error ?? 'কমেন্ট সেভ হয়নি।')
      return
    }
    setEditingId(null)
    setEditDraft('')
    setCommentError(null)
    refresh()
  }

  const handleReport = () => {
    if (!user || !reportTarget) return
    const limit = rateLimitStatus('commentReport', user.id)
    if (!limit.allowed) {
      setReportError('অনেক বেশি রিপোর্ট — পরে চেষ্টা করো।')
      return
    }
    recordRateLimit('commentReport', user.id)
    const result = reportComment(
      reportTarget.id,
      { id: user.id, name: user.name },
      reportReason,
      reportDetail,
    )
    if (!result.ok) {
      setReportError(result.error ?? 'রিপোর্ট জমা হয়নি।')
      return
    }
    setReportTarget(null)
    setReportDetail('')
    setReportReason('spam')
    setReportError(null)
    flashNotice('রিপোর্ট জমা হয়েছে — অ্যাডমিন রিভিউ করবেন।')
  }

  const submitHide = () => {
    if (!user || !hideTarget) return
    const result = hideComment(
      hideTarget.id,
      { id: user.id, role: user.role, name: user.name },
      hideReason,
    )
    if (!result.ok) {
      setCommentError(result.error ?? 'কমেন্ট লুকানো যায়নি।')
      setHideTarget(null)
      return
    }
    setHideTarget(null)
    setHideReason(HIDE_REASONS[0])
    refresh()
  }

  const handleUnhide = (id: string) => {
    if (!user) return
    unhideComment(id, { id: user.id, role: user.role, name: user.name })
    refresh()
  }

  const canModerate = user?.role === 'admin'
  const canDeleteNow = (comment: Comment) =>
    !!user &&
    !isCommentDeleted(comment) &&
    (comment.authorId === user.id || user.role === 'admin')
  const canEditNow = canDeleteNow
  const canReportNow = (comment: Comment) =>
    !!user && !isCommentDeleted(comment) && comment.authorId !== user.id

  const roleBadgeTone = (role: Comment['authorRole']) =>
    role === 'admin' ? 'brand' : role === 'paid_student' ? 'success' : 'neutral'

  const actionButtonClass =
    'grid size-7 cursor-pointer place-items-center rounded-md text-ink-subtle transition-colors hover:bg-surface-hover hover:text-ink'

  /** §12/§13 — one collapse/expand toggle per top-level thread ("উত্তরগুলো লুকাও/দেখো"). */
  const renderRepliesBlock = (comment: Comment): ReactNode => {
    if (comment.parentId) return null
    const replies = repliesByParent.get(comment.id)
    if (!replies || replies.length === 0) return null
    const collapsed = collapsedReplies[comment.id] ?? false
    return (
      <div className="ml-10 mt-2">
        <button
          type="button"
          onClick={() =>
            setCollapsedReplies((current) => ({
              ...current,
              [comment.id]: !current[comment.id],
            }))
          }
          aria-expanded={!collapsed}
          className="inline-flex min-h-6 cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-semibold text-ink-subtle transition-colors hover:bg-surface-hover hover:text-ink"
        >
          {collapsed ? (
            <ChevronRight className="size-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="size-3.5" aria-hidden="true" />
          )}
          {collapsed
            ? `উত্তরগুলো দেখো (${replies.length})`
            : 'উত্তরগুলো লুকাও'}
        </button>
        {!collapsed ? (
          <ul className="mt-1.5 space-y-2 border-l-2 border-line/60 pl-3">
            {replies.map((reply) => renderComment(reply, true))}
          </ul>
        ) : null}
      </div>
    )
  }

  const renderComment = (comment: Comment, isReply = false): ReactNode => {
    const author = resolveIdentity(comment)
    const deleted = isCommentDeleted(comment)
    const hidden = isCommentHidden(comment)
    const isAdmin = canModerate
    const isAuthor = !!user && comment.authorId === user.id
    const canSeeBody = !deleted && (!hidden || isAdmin || isAuthor)
    const replyCount = isReply
      ? 0
      : (repliesByParent.get(comment.id)?.length ?? 0)
    const replyBody = replyDrafts[comment.id] ?? ''
    const replyPlain = htmlToPlainText(replyBody).trim()
    const editing = editingId === comment.id
    const reactionTotal = Object.values(comment.reactionCounts ?? {}).reduce(
      (sum, n) => sum + (n ?? 0),
      0,
    )
    const isSaved = savedCommentIds.includes(comment.id)

    /* ---- soft-deleted: placeholder for everyone except admin -------------- */
    if (deleted && !isAdmin) {
      return (
        <li key={comment.id}>
          <div className="flex items-start gap-2.5">
            <Avatar
              name={author.name}
              src={author.avatarUrl}
              size="sm"
              className={cn('opacity-60', deleted && 'opacity-60')}
            />
            <div className="flex-1 rounded-2xl border border-dashed border-line px-3.5 py-2.5 text-xs italic text-ink-subtle">
              এই কমেন্টটি মুছে ফেলা হয়েছে।
            </div>
          </div>
          {renderRepliesBlock(comment)}
        </li>
      )
    }

    /* ---- hidden otherwise enough to see the placeholder -------------------- */
    if (hidden && !canSeeBody) {
      return (
        <li key={comment.id}>
          <div className="flex items-start gap-2.5">
            <Avatar name={author.name} src={author.avatarUrl} size="sm" />
            <div className="flex-1 rounded-2xl border border-dashed border-line px-3.5 py-2.5 text-xs italic text-ink-subtle">
              এই কমেন্টটি লুকানো হয়েছে।
            </div>
          </div>
          {renderRepliesBlock(comment)}
        </li>
      )
    }

    return (
      <li key={comment.id}>
        <div
          className={cn(
            'flex items-start gap-2.5',
            (deleted || hidden) && 'opacity-90',
          )}
        >
          <Avatar
            name={author.name}
            src={author.avatarUrl}
            size="sm"
            className={cn((deleted || hidden) && 'opacity-60')}
          />
          <div
            className={cn(
              'min-w-0 flex-1 rounded-2xl bg-surface-raised px-3.5 py-2.5',
              hidden && 'border border-dashed border-warning/40',
              deleted && 'border border-dashed border-danger/40',
            )}
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="truncate text-xs font-semibold text-ink">
                {author.name}
              </span>
              <Badge tone={roleBadgeTone(author.role)}>
                {ROLE_LABEL[author.role]}
              </Badge>
              {deleted ? (
                <Badge tone="danger">মুছে ফেলা হয়েছে</Badge>
              ) : hidden ? (
                <Badge tone="warning" title={isAdmin ? comment.hiddenReason : 'লুকানো কমেন্ট'}>
                  লুকানো
                </Badge>
              ) : null}
              <time
                className="text-[11px] text-ink-subtle"
                dateTime={comment.createdAt}
              >
                {formatRelativeTime(comment.createdAt)}
                {comment.editedAt ? (
                  <span
                    title={`সম্পাদিত · ${new Date(comment.editedAt).toLocaleString('bn-BD')}`}
                  >
                    {' '}· সম্পাদিত
                  </span>
                ) : null}
              </time>
              {comment.pinnedAt ? (
                <Badge tone="warning" title={`Pinned by ${comment.pinnedBy ?? 'Admin'}`}>
                  <Pin className="size-3" aria-hidden="true" /> Pinned
                </Badge>
              ) : null}
              {visibility ? (
                <VisibilityBadge visibility={visibility} />
              ) : null}
              {(() => {
                const count = reportCounts.get(comment.id) ?? 0
                return count > 0 ? (
                  <Badge tone="warning" title={`${count}টি খোলা রিপোর্ট`}>
                    <Flag className="size-3" aria-hidden="true" />
                    রিপোর্টেড{count > 1 ? ` · ${count}` : ''}
                  </Badge>
                ) : null
              })()}

              <div className="ml-auto flex items-center gap-0.5">
                {!deleted && user?.role === 'admin' ? (
                  <button
                    type="button"
                    onClick={() => {
                      pinComment(
                        comment.id,
                        { id: user.id, name: user.name, role: user.role },
                        !comment.pinnedAt,
                      )
                      refresh()
                    }}
                    aria-label={comment.pinnedAt ? 'Unpin comment' : 'Pin comment'}
                    title={comment.pinnedAt ? 'Unpin comment' : 'Pin comment'}
                    aria-pressed={Boolean(comment.pinnedAt)}
                    className={actionButtonClass}
                  >
                    <Pin className="size-3.5" />
                  </button>
                ) : null}
                {!deleted && canEditNow(comment) ? (
                  <button
                    type="button"
                    onClick={() =>
                      editing
                        ? (setEditingId(null), setEditDraft(''))
                        : handleStartEdit(comment)
                    }
                    aria-label="কমেন্ট এডিট করো"
                    title="এডিট করো"
                    aria-pressed={editing}
                    className={actionButtonClass}
                  >
                    <Pencil className="size-3.5" />
                  </button>
                ) : null}
                {!deleted && canReportNow(comment) ? (
                  <button
                    type="button"
                    onClick={() => {
                      setReportTarget(comment)
                      setReportError(null)
                    }}
                    aria-label="কমেন্ট রিপোর্ট করো"
                    title="রিপোর্ট করো"
                    className={actionButtonClass}
                  >
                    <Flag className="size-3.5" />
                  </button>
                ) : null}
                {!deleted && isAdmin ? (
                  hidden ? (
                    <button
                      type="button"
                      onClick={() => handleUnhide(comment.id)}
                      aria-label="কমেন্ট দেখাও"
                      title="লুকিয়ে রাখা কমেন্ট দেখাও"
                      className={actionButtonClass}
                    >
                      <Eye className="size-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setHideTarget(comment)
                        setHideReason(HIDE_REASONS[0])
                      }}
                      aria-label="কমেন্ট লুকাও"
                      title="কমেন্ট লুকাও"
                      className={actionButtonClass}
                    >
                      <EyeOff className="size-3.5" />
                    </button>
                  )
                ) : null}
                {!deleted && (comment.authorId === user?.id || isAdmin) ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(comment.id)}
                    aria-label="কমেন্ট মুছো"
                    title="কমেন্ট মুছো"
                    className={cn(
                      actionButtonClass,
                      'hover:bg-danger-soft hover:text-[#ff9aa9]',
                    )}
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                ) : null}
                {!deleted ? (
                  <button
                    type="button"
                    onClick={() => handleSaveComment(comment.id)}
                    aria-label={isSaved ? 'কমেন্ট সেভ থেকে সরানো আছে' : 'কমেন্ট সেভ করো'}
                    aria-pressed={isSaved}
                    title={isSaved ? 'সেভ থেকে সরাও' : 'কমেন্ট সেভ করো'}
                    data-testid="save-comment"
                    className={cn(
                      actionButtonClass,
                      isSaved && 'text-[#8ab4f8]',
                    )}
                  >
                    <Bookmark
                      className={cn('size-3.5', isSaved && 'fill-[#8ab4f8]')}
                      aria-hidden="true"
                    />
                  </button>
                ) : null}
              </div>
            </div>

            {isAdmin && hidden && comment.hiddenReason ? (
              <p className="mt-1 text-[10px] font-medium text-[#ffd166]">
                লুকানোর কারণ (অ্যাডমিন): {comment.hiddenReason}
              </p>
            ) : null}

            {editing ? (
              <div className="mt-2">
                <RichTextEditor
                  id={`edit-body-${comment.id}`}
                  lightweight
                  editorContext="reply"
                  aria-label="কমেন্ট সম্পাদনা"
                  value={editDraft}
                  onChange={setEditDraft}
                  maxLength={COMMENT_MAX}
                />
                <div className="mt-1.5 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null)
                      setEditDraft('')
                    }}
                    className="cursor-pointer rounded-md px-2.5 py-1.5 text-[11px] text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
                  >
                    বাতিল
                  </button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleSaveEdit(comment)}
                  >
                    সেভ করো
                  </Button>
                </div>
              </div>
            ) : (
              <SafeHtml
                html={comment.body}
                className="btl-rich mt-1 whitespace-pre-line text-sm leading-relaxed text-ink-muted"
              />
            )}

            {!deleted ? (
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <ReactionControl
                  dense
                  myReaction={comment.myReaction ?? null}
                  onReact={(kind) => handleCommentReact(comment.id, kind)}
                />
                {Object.entries(comment.reactionCounts ?? {})
                  .filter(([, count]) => (count ?? 0) > 0)
                  .map(([kind, count]) => {
                    const meta = REACTION_META[kind as ReactionKind]
                    return (
                      <button
                        key={kind}
                        type="button"
                        onClick={() => setCommentViewersTarget(comment)}
                        aria-label={`${count} টি ${meta.label} রিঅ্যাকশন — কারা দিয়েছেন দেখুন`}
                        data-testid="comment-reaction-chip"
                        className="flex min-h-7 cursor-pointer items-center gap-1 rounded-full border border-line bg-surface px-2 py-0.5 text-[11px] text-ink-muted transition-colors hover:border-brand/50 hover:text-ink"
                      >
                        <span aria-hidden="true">{meta.emoji}</span>
                        <span className="tabular-nums">{formatCount(count ?? 0)}</span>
                      </button>
                    )
                  })}
                {reactionTotal > 0 ? (
                  <button
                    type="button"
                    onClick={() => setCommentViewersTarget(comment)}
                    data-testid="comment-reaction-viewers"
                    className="min-h-7 cursor-pointer rounded-full px-1.5 text-[10px] font-semibold text-ink-subtle transition-colors hover:text-ink"
                  >
                    {formatCount(reactionTotal)} রিঅ্যাকশন
                  </button>
                ) : null}
              </div>
            ) : null}

            {insertedReplyLocked(comment) || editing ? null : !isReply ? (
              <div className="mt-1.5 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setReplyOpenFor((open) =>
                      open === comment.id ? null : comment.id,
                    )
                  }
                  aria-expanded={replyOpenFor === comment.id}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-1 text-[11px] font-semibold text-ink-subtle transition-colors hover:bg-surface-hover hover:text-ink"
                >
                  <CornerDownRight className="size-3.5" aria-hidden="true" />
                  উত্তর দাও{replyCount > 0 ? ` · ${replyCount}` : ''}
                </button>
              </div>
            ) : null}
            {!isReply && replyOpenFor === comment.id ? (
              <form onSubmit={handleReplySubmit(comment.id)} className="mt-1.5">
                <RichTextEditor
                  id={`reply-body-${comment.id}`}
                  lightweight
                  editorContext="reply"
                  aria-label="উত্তর লিখুন"
                  value={replyBody}
                  onChange={(next) =>
                    setReplyDrafts((current) => ({ ...current, [comment.id]: next }))
                  }
                  maxLength={COMMENT_MAX}
                />
                <div className="mt-1.5 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReplyOpenFor(null)}
                    className="cursor-pointer rounded-md px-2.5 py-1.5 text-[11px] text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
                  >
                    বাতিল
                  </button>
                  <Button
                    type="submit"
                    size="sm"
                    variant="primary"
                    aria-label="উত্তর পাঠাও"
                    disabled={replyPlain.length === 0}
                    className={cn(replyPlain.length === 0 && 'cursor-not-allowed opacity-50')}
                  >
                    উত্তর পাঠাও
                  </Button>
                </div>
              </form>
            ) : null}
          </div>
        </div>
        {renderRepliesBlock(comment)}
      </li>
    )
  }

  const insertedReplyLocked = (comment: Comment) =>
    isCommentDeleted(comment) || isCommentHidden(comment)

  return (
    <section
      aria-label="কমেন্টস"
      className="border-t border-line/70 px-4 py-3 animate-fade-in"
    >
      {notice ? (
        <p
          role="status"
          aria-live="polite"
          className="mb-2 rounded-control border border-success/40 bg-success-soft px-3 py-2 text-xs font-medium text-[#7ee2a0]"
        >
          {notice}
        </p>
      ) : null}

      {topLevel.length > 0 ? (
        <ul className="space-y-3">
          {topLevel.map((comment) => renderComment(comment))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-dashed border-line px-4 py-7 text-center">
          <span
            className="grid size-16 place-items-center rounded-full bg-surface-raised"
            aria-hidden="true"
          >
            <MessageCircle className="size-8 text-ink-subtle" />
          </span>
          <p className="text-base font-semibold text-ink-muted">
            এখনো কোনো কমেন্ট নেই
          </p>
          <p className="text-xs text-ink-subtle">
            প্রথম কমেন্টটা তুমিই লিখে ফেলো।
          </p>
        </div>
      )}

      {commentError ? (
        <p role="alert" className="mt-2 text-xs font-medium text-danger">
          {commentError}
        </p>
      ) : null}

      <ReactionViewersModal
        open={Boolean(commentViewersTarget)}
        onClose={() => setCommentViewersTarget(null)}
        targetLabel={
          commentViewersTarget
            ? htmlToPlainText(commentViewersTarget.body).trim().slice(0, 80)
            : ''
        }
        rows={
          commentViewersTarget
            ? commentReactionStore
                .list()
                .filter((row) => row.commentId === commentViewersTarget.id)
            : []
        }
      />

      {/* Report modal */}
      <Modal
        open={Boolean(reportTarget)}
        onClose={() => {
          setReportTarget(null)
          setReportError(null)
        }}
        title="কমেন্ট রিপোর্ট করো"
        description="অনুপযুক্ত কমেন্ট সম্পর্কে অ্যাডমিনকে জানাও। তোমার রিপোর্ট ব্যক্তিগত থাকবে।"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                setReportTarget(null)
                setReportError(null)
              }}
            >
              বাতিল
            </Button>
            <Button onClick={handleReport}>
              <Flag className="size-4" /> রিপোর্ট করো
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select
            id="report-reason"
            value={reportReason}
            onChange={(event) => setReportReason(event.target.value as ReportReason)}
            aria-label="রিপোর্টের কারণ"
          >
            {(Object.keys(REPORT_REASON_LABEL) as ReportReason[]).map((reason) => (
              <option key={reason} value={reason}>
                {REPORT_REASON_LABEL[reason]}
              </option>
            ))}
          </Select>
          <Textarea
            id="report-detail"
            value={reportDetail}
            onChange={(event) => setReportDetail(event.target.value)}
            placeholder="ঐচ্ছিক — কেন রিপোর্ট করছো (সর্বোচ্চ ৫০০ অক্ষর)"
            maxLength={500}
            aria-label="রিপোর্টের বিস্তারিত"
            className="min-h-20 text-sm"
          />
          {reportError ? (
            <p role="alert" className="text-xs font-medium text-danger">
              {reportError}
            </p>
          ) : null}
        </div>
      </Modal>

      {/* Hide modal (admin) */}
      <Modal
        open={Boolean(hideTarget)}
        onClose={() => setHideTarget(null)}
        title="কমেন্টটি লুকাও"
        description="লুকানো কমেন্ট সাধারণ ইউজার দেখতে পাবে না। অ্যাডমিন ও কমেন্টের মালিক এখনও দেখতে পাবেন।"
        footer={
          <>
            <Button variant="ghost" onClick={() => setHideTarget(null)}>
              বাতিল
            </Button>
            <Button onClick={submitHide}>
              <EyeOff className="size-4" /> লুকাও
            </Button>
          </>
        }
      >
        <Select
          id="hide-reason"
          value={hideReason}
          onChange={(event) => setHideReason(event.target.value)}
          aria-label="লুকানোর কারণ"
        >
          {HIDE_REASONS.map((reason) => (
            <option key={reason} value={reason}>
              {reason}
            </option>
          ))}
        </Select>
      </Modal>

      {/* Top-level comment composer — shared rich Text editor, lightweight */}
      {commentsLocked ? (
        <div
          role="status"
          className="mt-3 rounded-control border border-warning/40 bg-warning-soft/30 px-4 py-3 text-center"
        >
          <p className="text-xs font-semibold text-[#ffd166]">🔒 এই পোস্টে কমেন্ট বন্ধ আছে</p>
          <p className="mt-1 text-[10px] text-ink-subtle">
            অ্যাডমিন দ্বারা লক করা হয়েছে — নতুন মন্তব্য দেওয়া যাবে না।
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-3">
        <div className="flex items-start gap-2">
          <Avatar name={user?.name ?? 'Guest'} src={user?.avatarUrl} size="sm" className="mt-1.5" />
          <div className="min-w-0 flex-1">
            <RichTextEditor
              id="comment-body"
              lightweight
              editorContext="comment"
              aria-label="কমেন্ট লিখুন"
              placeholder={commentPlaceholder}
              value={draft}
              onChange={setDraft}
              maxLength={COMMENT_MAX}
            />
            <div className="mt-1.5 flex items-center justify-between gap-2">
              {/* one-tap emoji strip — Facebook-style quick composer row (scrolls, never overflows) */}
              <div
                role="toolbar"
                aria-label="দ্রুত ইমোজি"
                className="scrollbar-none flex min-w-0 items-center gap-0.5 overflow-x-auto"
              >
                {['👍', '❤️', '😂', '🙏', '🔥', '💯'].map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      const host = document.getElementById('comment-body')
                      host?.focus()
                      document.execCommand('insertText', false, emoji)
                    }}
                    aria-label={`ইমোজি যোগ করো ${emoji}`}
                    title={`${emoji} যোগ করো`}
                    className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-lg leading-none transition-transform hover:scale-125 hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <span aria-hidden="true">{emoji}</span>
                  </button>
                ))}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {draftOver ? (
                  <span role="alert" className="text-[10px] font-semibold leading-none text-danger">
                    {COMMENT_MAX}+
                  </span>
                ) : (
                  <span className="hidden whitespace-nowrap text-[10px] text-ink-subtle min-[480px]:inline">
                    সর্বোচ্চ {COMMENT_MAX}
                  </span>
                )}
                <Button
                  type="submit"
                  size="icon"
                  variant="primary"
                  aria-label="কমেন্ট পাঠাও"
                  disabled={plainDraftTrimmed.length === 0 || draftOver}
                  className={cn(
                    (plainDraftTrimmed.length === 0 || draftOver) &&
                      'cursor-not-allowed opacity-50',
                  )}
                >
                  <Send className="size-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </form>
      )}
    </section>
  )
})

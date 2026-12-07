import {
  memo,
  useEffect,
  useRef,
  useState,
  useMemo,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bookmark,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileArchive,
  File as FileIcon,
  FileText,
  Flag,
  Link2,
  MessageCircle,
  MoreVertical,
  Pencil,
  Pin,
  PinOff,
  RotateCcw,
  Share2,
  Star,
  StarOff,
  Trash2,
} from 'lucide-react'
import { Lightbox } from '@/components/ui/Lightbox'
import { VideoEmbed } from '@/components/feed/VideoEmbed'
import { formatBytes } from '@/lib/media'
import type { PostVideo } from '@/types'
import type { Visibility } from '@/types'
import { REACTION_KINDS, REACTION_META, ROLE_LABEL } from '@/types'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { CommentSection } from '@/components/feed/CommentSection'
import { Highlighted } from '@/components/ui/Highlighted'
import { VisibilityBadge } from '@/components/feed/VisibilityBadge'
import { cn, formatCount, formatRelativeTime } from '@/lib/utils'
import { SafeHtml } from '@/components/ui/SafeHtml'
import { ReactionControl } from '@/components/feed/ReactionControl'
import { ReactionViewersModal } from '@/components/feed/ReactionViewersModal'
import { useAuth } from '@/context/AuthContext'
import { reactionStore } from '@/lib/demo-store'
import type { ReactionKind } from '@/types'

export { VisibilityBadge }

export type PostCardAction =
  | 'like'
  | 'react'
  | 'save'
  | 'report'
  | 'edit'
  | 'delete'
  | 'pin'
  | 'feature'
  | 'archive'
  | 'hide'
  | 'share'
  | 'copy'
  | 'duplicate'

export interface PostCardProps {
  postId: string
  authorName: string
  authorRole: 'admin' | 'paid_student' | 'user'
  /** Author's account id — resolves the CURRENT name/role/avatar at render time (never stale). */
  authorId?: string
  title: string
  body: string
  visibility: Visibility
  createdAt: string
  likeCount: number
  commentCount: number
  tags?: string[]
  /** Part 5 — unique viewers (attributed rows; derived on read). */
  viewCount?: number
  /** Part 2 — the caller's reaction (null = none). Replaces the boolean `liked`. */
  reaction?: ReactionKind | null
  /** Part 2 — per-kind reaction totals for the summary line (top 3 shown). */
  reactionCounts?: Partial<Record<ReactionKind, number>>
  saved?: boolean
  isPinned?: boolean
  isFeatured?: boolean
  isArchived?: boolean
  scheduledAt?: string
  expiresAt?: string
  /** Ids picked in the admin's "Selected Users" audience (for badge). */
  audienceUserIds?: string[]
  isDeleted?: boolean
  editedAt?: string
  hidden?: boolean
  /** Search query to highlight in the title and body. */
  highlight?: string
  /** §36 — number of visible comments that matched the current search query. */
  commentMatchCount?: number
  /** Ring the card briefly (deep-link `?post=<id>`). */
  flash?: boolean
  /** Menu capabilities — keep them primitives so memo() works. */
  canEdit?: boolean
  canDelete?: boolean
  canAdmin?: boolean
  canReport?: boolean
  canCopy?: boolean
  canShare?: boolean
  imageUrls?: string[]
  /** Per-image alt text (a11y) - index-aligned with `imageUrls`. */
  imageAlts?: string[]
  attachments?: Array<{ name: string; size: number; mimeType?: string; dataUrl?: string }>
  video?: PostVideo
  onAction?: (
    action: PostCardAction,
    postId: string,
    reaction?: ReactionKind | null,
  ) => void
  onCommentsChanged?: () => void
}

/** True when the body looks like editor-authored markup rather than plain text. */
const containsRichMarkup = (s: string): boolean => /<[a-z][\s\S]*>/i.test(s)

/** Gallery layout rules mirror spec §21 (1–9 images, Facebook-style). */
function ImageGallery({ urls, alts }: { urls: string[]; alts?: string[] }) {
  const [lightbox, setLightbox] = useState<number | null>(null)

  const count = urls.length
  const containerClass =
    count === 1
      ? 'grid-cols-1'
      : count === 2
        ? 'grid-cols-2 gap-1 p-1'
        : count === 3
          ? 'grid-cols-2 grid-rows-2 gap-1 p-1 h-80 sm:h-96'
          : count === 4
            ? 'grid-cols-2 grid-rows-2 gap-1 p-1 h-96'
            : 'grid-cols-3 gap-1 p-1'

  const items = urls.slice(0, 9)
  const extra = count - items.length

  return (
    <>
      <div className={cn('grid', containerClass)}>
        {items.map((src, i) => {
          const span =
            count === 3 && i === 0
              ? 'row-span-2 h-full'
              : count === 3
                ? 'h-full'
                : ''
          const alt = alts?.[i]?.trim() || `ছবি ${i + 1}`
          return (
            <button
              key={i}
              type="button"
              onClick={() => setLightbox(i)}
              aria-label={`ছবি ${i + 1} বড় করে দেখুন`}
              className={cn(
                'relative cursor-pointer overflow-hidden transition-opacity hover:opacity-95',
                count === 1 ? 'max-h-96' : 'h-full min-h-24',
                span,
              )}
            >
              <img
                src={src}
                alt={alt}
                loading="lazy"
                className={cn(
                  'h-full w-full object-cover',
                  count === 1 && 'max-h-96 w-full object-contain bg-surface-raised',
                )}
              />
              {extra > 0 && i === items.length - 1 ? (
                <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-lg font-semibold text-white">
                  +{extra}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>
      <Lightbox
        images={urls}
        alts={alts}
        index={lightbox}
        onClose={() => setLightbox(null)}
        onIndexChange={setLightbox}
      />
    </>
  )
}

function attachmentIcon(name: string) {
  const ext = name.split('.').pop()?.toLowerCase() ?? ''
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return FileArchive
  if (['txt', 'md', 'csv', 'json', 'log', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'].includes(ext))
    return FileText
  return FileIcon
}

function AttachmentCard({
  attachment,
}: {
  attachment: { name: string; size: number; mimeType?: string; dataUrl?: string }
}) {
  const Icon = attachmentIcon(attachment.name)
  return (
    <li className="flex items-center gap-3 rounded-xl border border-line/70 bg-surface-raised p-2.5">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-surface-hover text-ink-muted">
        <Icon className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold text-ink" title={attachment.name}>
          {attachment.name}
        </p>
        <p className="mt-0.5 text-[10px] text-ink-subtle">
          {formatBytes(attachment.size)}
          {attachment.mimeType ? ` · ${attachment.mimeType}` : ''}
        </p>
      </div>
      {attachment.dataUrl ? (
        <span className="flex shrink-0 items-center gap-1">
          <a
            href={attachment.dataUrl}
            target="_blank"
            rel="noreferrer"
            download={undefined}
            aria-label="খুলে দেখুন"
            title="খুলে দেখুন"
            className="grid size-8 cursor-pointer place-items-center rounded-lg text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <Eye className="size-4" />
          </a>
          <a
            href={attachment.dataUrl}
            download={attachment.name}
            aria-label="ডাউনলোড"
            title="ডাউনলোড"
            className="grid size-8 cursor-pointer place-items-center rounded-lg text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <Download className="size-4" />
          </a>
        </span>
      ) : (
        <span className="shrink-0 rounded-full border border-line px-2 py-0.5 text-[10px] text-ink-subtle">
          demo metadata
        </span>
      )}
    </li>
  )
}

interface MenuItem {
  key: string
  label: string
  icon: typeof Pencil
  danger?: boolean
}

export const PostCard = memo(function PostCard({
  postId,
  authorName,
  authorRole,
  authorId,
  title,
  body,
  visibility,
  createdAt,
  likeCount,
  commentCount,
  tags,
  reaction = null,
  reactionCounts,
  saved = false,
  isPinned,
  isFeatured,
  isArchived,
  scheduledAt,
  expiresAt,
  isDeleted = false,
  editedAt,
  hidden = false,
  audienceUserIds,
  highlight,
  commentMatchCount,
  flash = false,
  viewCount = 0,
  canEdit,
  canDelete,
  canAdmin,
  canReport,
  canCopy,
  canShare,
  imageUrls,
  imageAlts,
  attachments,
  video,
  onAction,
  onCommentsChanged,
}: PostCardProps) {
  const { accounts } = useAuth()
  const resolvedName = useMemo(() => {
    if (!authorId) return authorName
    return accounts.find((account) => account.id === authorId)?.name ?? authorName
  }, [accounts, authorId, authorName])
  const resolvedRole = useMemo(() => {
    if (!authorId) return authorRole as 'admin' | 'paid_student' | 'user'
    return (
      accounts.find((account) => account.id === authorId)?.role ??
      authorRole
    ) as 'admin' | 'paid_student' | 'user'
  }, [accounts, authorId, authorRole])
  const resolvedAvatar = useMemo(() => {
    if (!authorId) return undefined
    return accounts.find((account) => account.id === authorId)?.avatarUrl ?? undefined
  }, [accounts, authorId])

  const [commentsOpen, setCommentsOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [viewersOpen, setViewersOpen] = useState(false)
  const viewerRows = useMemo(
    () => reactionStore.list().filter((row) => row.postId === postId),
    [postId, likeCount],
  )
  const menuRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    const onClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onClick)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onClick)
    }
  }, [menuOpen])

  const menuItems: MenuItem[] = []
  if (canCopy)
    menuItems.push({ key: 'copy', label: 'লিংক কপি', icon: Link2 })
  if (canShare)
    menuItems.push({ key: 'share', label: 'শেয়ার করো', icon: Share2 })
  menuItems.push({
    key: 'hide',
    label: hidden ? 'আবার দেখাও' : 'আমার ফিড থেকে লুকাও',
    icon: EyeOff,
  })
  if (canEdit) menuItems.push({ key: 'edit', label: 'এডিট করো', icon: Pencil })
  if (canEdit) menuItems.push({ key: 'duplicate', label: 'ডুপ্লিকেট', icon: Copy })
  if (canAdmin)
    menuItems.push({
      key: 'pin',
      label: isPinned ? 'Unpin করুন' : 'পিন করুন',
      icon: isPinned ? PinOff : Pin,
    })
  if (canAdmin)
    menuItems.push({
      key: 'feature',
      label: isFeatured ? 'Unfeature করুন' : 'Feature করুন',
      icon: isFeatured ? StarOff : Star,
    })
  if (canAdmin || canEdit)
    menuItems.push({
      key: 'archive',
      label: isArchived ? 'Archive থেকে ফেরত' : 'Archive করুন',
      icon: RotateCcw,
    })
  if (canDelete)
    menuItems.push({
      key: 'delete',
      label: isDeleted ? 'Restore করুন' : 'Delete করুন',
      icon: isDeleted ? RotateCcw : Trash2,
      danger: !isDeleted,
    })

  const onMenuKeyDown = (event: ReactKeyboardEvent, index: number) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    const buttons = menuRef.current?.querySelectorAll<HTMLButtonElement>(
      '[role="menuitem"]',
    )
    if (!buttons?.length) return
    const direction = event.key === 'ArrowDown' ? 1 : -1
    const next = (index + direction + buttons.length) % buttons.length
    buttons[next]?.focus()
  }

  // Part 2 (spec §15) — reaction summary: top-3 icons + total.
  // `likeCount` is the sum of every reaction kind.
  const sortedReactions = REACTION_KINDS.map((kind) => ({
    kind,
    count: reactionCounts?.[kind] ?? 0,
  }))
    .filter((entry) => entry.count > 0)
    .sort(
      (a, b) =>
        b.count - a.count || REACTION_META[a.kind].order - REACTION_META[b.kind].order,
    )
  const topReactions = sortedReactions.slice(0, 3)
  const distribution = sortedReactions
    .map(({ kind, count }) => `${REACTION_META[kind].emoji} ${formatCount(count)}`)
    .join('  ·  ')

  return (
    <article
      id={`post-card-${postId}`}
      className={cn(
        'rounded-card border border-line/70 bg-surface shadow-card transition-shadow hover:shadow-pop',
        flash && 'ring-2 ring-[#8ab4f8] shadow-[0_0_0_4px_rgba(138,180,248,0.25)]',
        isDeleted && 'opacity-75',
      )}
    >
      <header className="flex items-start gap-3 p-4 pb-3">
        <Avatar name={resolvedName} src={resolvedAvatar} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="truncate text-sm font-semibold text-ink">
              {resolvedName}
            </span>
            <Badge
              tone={
                resolvedRole === 'admin'
                  ? 'brand'
                  : resolvedRole === 'paid_student'
                    ? 'success'
                    : 'neutral'
              }
            >
              {ROLE_LABEL[resolvedRole]}
            </Badge>
            {isPinned ? <Badge tone="warning">📌 Pinned</Badge> : null}
            {isFeatured ? <Badge tone="brand">⭐ Featured</Badge> : null}
            {isArchived ? <Badge tone="neutral">📦 Archived</Badge> : null}
            {isDeleted ? <Badge tone="danger">🗑 Deleted</Badge> : null}
            {hidden ? <Badge tone="outline">🙈 লুকানো</Badge> : null}
            {scheduledAt && new Date(scheduledAt).getTime() > Date.now() ? (
              <Badge tone="brand" title={`প্রকাশ হবে: ${new Date(scheduledAt).toLocaleString('bn-BD')}`}>
                📅 Scheduled
              </Badge>
            ) : null}
            {expiresAt ? (
              <Badge
                tone={new Date(expiresAt).getTime() <= Date.now() ? 'danger' : 'outline'}
                title={`মেয়াদ: ${new Date(expiresAt).toLocaleString('bn-BD')}`}
              >
                ⏳ Temporary{new Date(expiresAt).getTime() <= Date.now() ? ' · Expired' : ''}
              </Badge>
            ) : null}
            {audienceUserIds && audienceUserIds.length > 0 ? (
              <Badge tone="brand" title={`সিলেক্টেড ইউজার: ${audienceUserIds.length} জন`}>
                🎯 Selected · {audienceUserIds.length}
              </Badge>
            ) : null}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
            <time dateTime={createdAt}>{formatRelativeTime(createdAt)}</time>
            {editedAt ? (
              <>
                <span aria-hidden="true">·</span>
                <span title={new Date(editedAt).toLocaleString()}>Edited</span>
              </>
            ) : null}
            <span aria-hidden="true">·</span>
            <VisibilityBadge visibility={visibility} />
          </div>
        </div>
        <div className="relative shrink-0" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="আরও বিকল্প"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            className="cursor-pointer rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <MoreVertical className="size-5" />
          </button>
          {menuOpen ? (
            <div
              role="menu"
              aria-label="পোস্ট বিকল্প"
              className="absolute right-0 top-10 z-30 w-56 animate-slide-up overflow-hidden rounded-xl border border-line bg-surface-raised shadow-pop"
            >
              {menuItems.map((item, index) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onAction?.(item.key as PostCardAction, postId)
                      setMenuOpen(false)
                    }}
                    onKeyDown={(event) => onMenuKeyDown(event, index)}
                    className={cn(
                      'flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-left text-sm transition-colors hover:bg-surface-hover',
                      item.danger
                        ? 'text-[#ff9aa9] hover:bg-danger-soft'
                        : 'text-ink-muted hover:text-ink',
                    )}
                  >
                    <Icon className="size-4 shrink-0" />
                    {item.label}
                  </button>
                )
              })}
            </div>
          ) : null}
        </div>
      </header>

      <div className="space-y-2.5 px-4 pb-4">
        <h2 className="text-[17px] font-semibold leading-snug tracking-tight text-ink">
          <Highlighted text={title} query={highlight} />
        </h2>
        {containsRichMarkup(body) ? (
          <SafeHtml
            html={body}
            className="btl-rich whitespace-pre-line text-sm leading-relaxed text-ink-muted"
          />
        ) : (
          <p className="whitespace-pre-line text-sm leading-relaxed text-ink-muted">
            <Highlighted text={body} query={highlight} />
          </p>
        )}
        {tags?.length ? (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() =>
                  navigate(`/feed?tag=${encodeURIComponent(tag)}`)
                }
                className="inline-flex min-h-6 cursor-pointer items-center rounded-full bg-surface-hover px-3 py-1 text-[11px] font-medium text-ink-muted transition-colors hover:text-ink"
              >
                #{tag}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {imageUrls?.length ? (
        <div className="border-t border-line/70">
          <ImageGallery urls={imageUrls} alts={imageAlts} />
        </div>
      ) : null}

      {video ? <VideoEmbed video={video} postId={postId} /> : null}

      {attachments?.length ? (
        <ul className="space-y-2 border-t border-line/70 p-3">
          {attachments.map((attachment) => (
            <AttachmentCard key={`${attachment.name}-${attachment.size}`} attachment={attachment} />
          ))}
        </ul>
      ) : null}

      <div className="flex items-center justify-between border-t border-line/70 px-4 py-1.5 text-xs text-ink-subtle">
        <span className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setViewersOpen(true)}
            data-testid="reactions-viewers"
            aria-label={`${formatCount(likeCount)} টি রিঅ্যাকশন — কারা দিয়েছেন দেখুন`}
            title={distribution || undefined}
            className="-mx-1 flex min-h-7 cursor-pointer items-center gap-1.5 rounded-md px-1 transition-colors hover:bg-surface-hover hover:text-ink"
          >
            {topReactions.length > 0 ? (
              <span className="hidden -space-x-1.5 min-[300px]:flex" aria-hidden="true">
                {topReactions.map(({ kind }) => (
                  <span
                    key={kind}
                    className="flex size-5 items-center justify-center rounded-full border border-line bg-surface text-[10px] leading-none"
                  >
                    {REACTION_META[kind].emoji}
                  </span>
                ))}
              </span>
            ) : null}
            {formatCount(likeCount)} রিঅ্যাকশন
          </button>
          <span>·</span>
          <span>{formatCount(commentCount)} কমেন্ট</span>
          {highlight && commentMatchCount && commentMatchCount > 0 ? (
            <Badge tone="info" title="কমেন্ট বডিতে মিল পাওয়া গেছে">
              💬 মন্তব্যে মিল{commentMatchCount > 1 ? ` · ${commentMatchCount}` : ''}
            </Badge>
          ) : null}
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          {canReport && !isDeleted ? (
            <button
              type="button"
              onClick={() => onAction?.('report', postId)}
              aria-label="পোস্ট রিপোর্ট করুন"
              title="রিপোর্ট করুন"
              className="flex min-h-6 cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] text-ink-subtle transition-colors hover:bg-danger-soft hover:text-[#ff9aa9]"
            >
              <Flag className="size-3.5" aria-hidden="true" />
              <span className="hidden min-[300px]:inline">রিপোর্ট</span>
            </button>
          ) : null}
          <span
            className="flex items-center gap-1.5 rounded-md px-1.5 py-1 text-ink-subtle"
            title={`${formatCount(viewCount)} অনন্য দর্শক`}
            aria-label={`${formatCount(viewCount)} অনন্য দর্শক`}
            data-testid="view-count"
          >
            <Eye className="size-4" aria-hidden="true" />
            <span className="text-[11px] font-semibold tabular-nums text-ink-muted">
              {formatCount(viewCount)}
            </span>
          </span>
        </span>
      </div>

      {isDeleted ? null : (
        <footer className="grid grid-cols-3 gap-1 border-t border-line/70 p-1.5">
          <ReactionControl
            myReaction={reaction}
            onReact={(kind) => onAction?.('react', postId, kind)}
          />
          <button
            type="button"
            onClick={() => setCommentsOpen((open) => !open)}
            aria-pressed={commentsOpen}
            aria-expanded={commentsOpen}
            className={cn(
              'flex cursor-pointer items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-colors hover:bg-surface-hover',
              commentsOpen ? 'text-[#8ab4f8]' : 'text-ink-muted',
            )}
          >
            <MessageCircle className="size-4" />
            Comment
          </button>
          <button
            type="button"
            onClick={() => onAction?.('save', postId)}
            aria-pressed={saved}
            className={cn(
              'flex cursor-pointer items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition-colors hover:bg-surface-hover',
              saved ? 'text-[#8ab4f8]' : 'text-ink-muted',
            )}
          >
            <Bookmark
              className={cn('size-4', saved && 'fill-[#8ab4f8]')}
            />
            Save
          </button>
        </footer>
      )}

      {commentsOpen && !isDeleted ? (
        <CommentSection postId={postId} visibility={visibility} onChanged={onCommentsChanged} />
      ) : null}

      <ReactionViewersModal
        open={viewersOpen}
        onClose={() => setViewersOpen(false)}
        targetLabel={title}
        rows={viewerRows}
      />
    </article>
  )
})

import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Eye,
  FileText,
  Images,
  Paperclip,
  Pencil,
  Send,
  Trash2,
  TriangleAlert,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button, buttonClasses } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { PostCard } from '@/components/feed/PostCard'
import { EmptyState } from '@/components/ui/state'
import { addPost, logSecurityEvent } from '@/lib/demo-store'
import { sanitizeRichHtml, htmlToPlainText } from '@/lib/sanitize'
import { rateLimitStatus, recordRateLimit } from '@/lib/rate-limit'
import { validatePostDraft } from '@/lib/validation'
import {
  consumeDraft,
  deleteDraft,
  migrateLegacyDraft,
  visibleDrafts,
  type DraftRecord,
} from '@/lib/drafts'
import { formatRelativeTime } from '@/lib/utils'
import { ROLE_LABEL, type Visibility } from '@/types'

const VISIBILITY_LABEL: Record<Visibility, string> = {
  public: '🌐 Public',
  private: '🔒 Private',
  admin_only: '🛡️ Admin-only',
  paid_students: '🎓 Paid Students',
  users: '👤 Users',
  unlisted: '🔗 Unlisted',
  selected_users: '🎯 Selected Users',
}

export default function DraftsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [version, setVersion] = useState(0)
  const [previewTarget, setPreviewTarget] = useState<DraftRecord | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DraftRecord | null>(null)
  const [flash, setFlash] = useState<string | null>(null)

  // One-time legacy migration (idempotent) — then read fresh on every mutation.
  useEffect(() => {
    if (user) migrateLegacyDraft(user)
    setVersion((value) => value + 1)
    // run once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const drafts = useMemo(() => visibleDrafts(user), [user, version])
  const isAdmin = user?.role === 'admin'

  useEffect(() => {
    if (!flash) return
    const timer = window.setTimeout(() => setFlash(null), 3200)
    return () => window.clearTimeout(timer)
  }, [flash])

  const publish = (draft: DraftRecord) => {
    if (!user) return
    const title = draft.title.trim()
    // Sanitized HTML body — publishable as-is.
    const body = sanitizeRichHtml(draft.body)
    const validation = validatePostDraft({
      title,
      body,
      visibility: draft.visibility,
      tags: draft.tags,
      category: draft.category,
      authorId: draft.authorId,
    })
    if (!validation.ok) {
      setFlash(`⚠ ${validation.errors[0]}`)
      if (validation.blocked) {
        logSecurityEvent({
          action: 'publish_blocked',
          detail: `ডুপ্লিকেট (draft): ${title.slice(0, 80)}`,
          actorId: user.id,
          actorName: user.name,
          tone: 'warning',
          targetName: title.slice(0, 60),
        })
      }
      return
    }
    const limit = rateLimitStatus('postCreate', draft.authorId)
    if (!limit.allowed) {
      setFlash(`অনেক বেশি পোস্ট করা হয়েছে — ${Math.ceil(limit.retryAfterSeconds / 60)} মিনিট পর চেষ্টা করো।`)
      logSecurityEvent({
        action: 'rate_limited',
        detail: 'পোস্ট রেট লিমিট (৮/ঘণ্টা) — draft publish',
        actorId: user.id,
        actorName: user.name,
        tone: 'warning',
      })
      return
    }
    recordRateLimit('postCreate', draft.authorId)
    const created = addPost(
      { id: draft.authorId, name: draft.authorName, role: draft.authorRole },
      {
        title,
        body,
        visibility: draft.visibility,
        tags: draft.tags,
        category: draft.category.trim() || undefined,
        imageUrls: draft.media
          .filter((m) => m.kind === 'image')
          .map((m) => m.dataUrl),
        imageAlts: draft.media
          .filter((m) => m.kind === 'image')
          .map((m) => m.alt?.trim() ?? ''),
        attachments: draft.media
          .filter((m) => m.kind === 'attachment')
          .map((m) => ({
            name: m.name,
            size: m.size,
            mimeType: m.mimeType,
            dataUrl: m.dataUrl,
          })),
      },
    )
    // Remove from registry — publish converts the draft into a real post.
    consumeDraft(draft.id)
    setVersion((value) => value + 1)
    navigate(`/feed?post=${created.id}`)
  }

  const confirmDelete = () => {
    if (!deleteTarget || !user) return
    deleteDraft(deleteTarget.id, { id: user.id, name: user.name })
    setDeleteTarget(null)
    setFlash('খসড়াটি মুছে ফেলা হয়েছে।')
    setVersion((value) => value + 1)
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
              <FileText className="size-5 text-[#8ab4f8]" /> আমার ড্রাফ্ট
              <Badge tone="neutral">{drafts.length}</Badge>
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              অসমাপ্ত পোস্টগুলো এখানে জমা থাকে — ফিডে দেখা যায় না, কেউ এগুলো দেখতে
              পায় না (তুমি ও অ্যাডমিন ছাড়া)।
            </p>
          </div>
          <Link to="/create" className={buttonClasses({ size: 'sm' })}>
            নতুন পোস্ট
          </Link>
        </div>

        {flash ? (
          <div
            role="status"
            className="animate-fade-in rounded-control border border-warning/40 bg-warning-soft px-4 py-2.5 text-sm text-[#ffd166]"
          >
            {flash}
          </div>
        ) : null}

        {drafts.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="কোনো ড্রাফ্ট নেই"
            body="পোস্ট লেখা শুরু করলেই অটোসেভ এখানকার তালিকায় জমা হবে।"
            action={
              <Link to="/create" className={buttonClasses({ size: 'sm' })}>
                পোস্ট লিখতে যাও
              </Link>
            }
          />
        ) : (
          <ul className="space-y-3">
            {drafts.map((draft) => {
              const images = draft.media.filter((m) => m.kind === 'image')
              const attachments = draft.media.filter((m) => m.kind === 'attachment')
              const canPublish =
                draft.title.trim().length >= 5 &&
                htmlToPlainText(draft.body).trim().length >= 15
              return (
                <li
                  key={draft.id}
                  className="rounded-card border border-line/70 bg-surface p-4"
                >
                  {isAdmin ? (
                    <p className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold text-ink-subtle">
                      <Avatar name={draft.authorName} src={user?.avatarUrl} size="sm" className="size-4 text-[8px]" />
                      {draft.authorName} · {ROLE_LABEL[draft.authorRole]}
                    </p>
                  ) : null}

                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {draft.title.trim() || (
                          <span className="text-ink-subtle">(শিরোনাম লেখা হয়নি)</span>
                        )}
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-subtle">
                        সর্বশেষ {formatRelativeTime(draft.updatedAt)} ·{' '}
                        {VISIBILITY_LABEL[draft.visibility]}
                        {draft.category ? ` · ${draft.category}` : ''}
                      </p>
                    </div>
                    {draft.media.length > 0 ? (
                      <span className="flex shrink-0 items-center gap-2 text-[10px] font-semibold text-ink-subtle">
                        {images.length > 0 ? (
                          <span className="flex items-center gap-1">
                            <Images className="size-3.5" /> {images.length}
                          </span>
                        ) : null}
                        {attachments.length > 0 ? (
                          <span className="flex items-center gap-1">
                            <Paperclip className="size-3.5" /> {attachments.length}
                          </span>
                        ) : null}
                      </span>
                    ) : null}
                  </div>

                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                    {htmlToPlainText(draft.body).trim() || '(বর্ণনা লেখা হয়নি)'}
                  </p>

                  {images.length > 0 ? (
                    <div className="mt-2 flex gap-1.5 overflow-hidden">
                      {images.slice(0, 4).map((image, i) => (
                        <img
                          key={i}
                          src={image.thumbDataUrl ?? image.dataUrl}
                          alt={image.name}
                          className="h-14 w-14 rounded-md border border-line/60 object-cover"
                        />
                      ))}
                    </div>
                  ) : null}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-3">
                    <div className="flex flex-wrap gap-1.5">
                      {draft.tags.slice(0, 4).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-surface-hover px-2 py-0.5 text-[10px] font-medium text-ink-muted"
                        >
                          #{tag}
                        </span>
                      ))}
                      {draft.tags.length > 4 ? (
                        <span className="px-1 text-[10px] text-ink-subtle">
                          +{draft.tags.length - 4}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setPreviewTarget(draft)}
                        aria-label="পূর্বরূপ দেখুন"
                      >
                        <Eye className="size-4" />
                      </Button>
                      <Link
                        to={`/create?draft=${draft.id}`}
                        className={buttonClasses({ variant: 'outline', size: 'sm' })}
                      >
                        <Pencil className="size-4" /> এডিট
                      </Link>
                      <Button
                        variant="success"
                        size="sm"
                        disabled={!canPublish}
                        title={
                          canPublish
                            ? 'পোস্ট করো'
                            : 'শিরোনাম ≥৫ ও বর্ণনা ≥১৫ অক্ষর দরকার'
                        }
                        onClick={() => publish(draft)}
                      >
                        <Send className="size-4" /> পোস্ট করো
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-[#ff9aa9] hover:bg-danger-soft"
                        onClick={() => setDeleteTarget(draft)}
                        aria-label="খসড়া মুছে ফেলুন"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <Modal
        open={Boolean(previewTarget)}
        onClose={() => setPreviewTarget(null)}
        title="খসড়ার পূর্বরূপ"
        description="ফিডে ঠিক যেমন দেখা যাবে।"
        footer={
          <button
            type="button"
            onClick={() => setPreviewTarget(null)}
            className={buttonClasses({ size: 'sm' })}
          >
            বন্ধ করুন
          </button>
        }
      >
        <div className="max-h-[70vh] overflow-y-auto">
          {previewTarget ? (
            <PostCard
              postId="preview"
              authorName={previewTarget.authorName}
              authorRole={previewTarget.authorRole}
              authorId={previewTarget.authorId}
              title={previewTarget.title.trim() || '(শিরোনাম লেখা হয়নি)'}
              body={
                htmlToPlainText(previewTarget.body).trim()
                  ? previewTarget.body
                  : '(বর্ণনা লেখা হয়নি)'
              }
              visibility={previewTarget.visibility}
              createdAt={previewTarget.createdAt}
              scheduledAt={previewTarget.scheduledAt}
              expiresAt={previewTarget.expiresAt}
              audienceUserIds={previewTarget.audienceUserIds}
              likeCount={0}
              commentCount={0}
              tags={previewTarget.tags.length > 0 ? previewTarget.tags : undefined}
              imageUrls={previewTarget.media
                .filter((m) => m.kind === 'image')
                .map((m) => m.dataUrl)}
              imageAlts={previewTarget.media
                .filter((m) => m.kind === 'image')
                .map((m) => m.alt?.trim() ?? '')}
              attachments={previewTarget.media
                .filter((m) => m.kind === 'attachment')
                .map((m) => ({
                  name: m.name,
                  size: m.size,
                  mimeType: m.mimeType,
                  dataUrl: m.dataUrl,
                }))}
              canEdit={false}
              canDelete={false}
              canAdmin={false}
              canReport={false}
              canCopy={false}
              canShare={false}
            />
          ) : null}
        </div>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="খসড়াটি মুছে ফেলবে?"
        description={`"${deleteTarget?.title.trim() || '(শিরোনামবিহীন খসড়া)'}" চিরতরে মুছে যাবে। এই কাজটি ফিরিয়ে আনা যাবে না। সিদ্ধান্ত অডিট লগে লেখা হবে।`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              ফিরে যাও
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              <Trash2 className="size-4" /> মুছে ফেলো
            </Button>
          </>
        }
      >
        <p className="flex items-start gap-2 rounded-control border border-danger/40 bg-danger-soft px-3 py-2 text-xs leading-relaxed text-[#ffb3c1]">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {deleteTarget?.media.length ?? 0}টি মিডিয়াসহ পুরো খসড়াটি মুছে যাবে।
        </p>
      </Modal>
    </AppShell>
  )
}

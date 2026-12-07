/*
 * 14_Admin_CMS.md §12 — Post Management (demo-grade).
 * Central moderation for every post: filters, search, pin/feature/archive/
 * soft-delete (restore included) — all audit-logged via security events.
 * Draft/Scheduled filters are spec-Future for cross-user posts (those live
 * per-user in localStorage) and are rendered disabled with Coming Soon.
 */
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Download,
  Archive,
  Check,
  FileText,
  Pencil,
  Flag,
  Hash,
  Pin,
  RotateCcw,
  Search,
  Star,
  Trash2,
  X,
  XCircle,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Select } from '@/components/ui/select'
import { VisibilityBadge } from '@/components/feed/VisibilityBadge'
import { EmptyState } from '@/components/ui/state'
import {
  postStore,
  reportStore,
  isReportOpen,
  logSecurityEvent,
  setPostReviewStatus,
} from '@/lib/demo-store'
import { htmlToPlainText } from '@/lib/sanitize'
import { cn, formatRelativeTime } from '@/lib/utils'
import { ComingSoonPill } from '@/components/ui/coming-soon'
import type { Post } from '@/types'

type Filter =
  | 'all'
  | 'pending'
  | 'public'
  | 'private'
  | 'pinned'
  | 'featured'
  | 'deleted'
  | 'reported'
  | 'scheduled'
const SORTS = ['newest', 'oldest', 'liked', 'commented', 'viewed'] as const
type SortKey = (typeof SORTS)[number]

const FILTERS: Array<{ id: Filter | 'draft' | 'scheduled'; label: string; soon?: boolean }> = [
  { id: 'all', label: 'সব' },
  { id: 'pending', label: 'Pending Review' },
  { id: 'public', label: 'Public' },
  { id: 'private', label: 'Private' },
  { id: 'pinned', label: 'Pinned' },
  { id: 'featured', label: 'Featured' },
  { id: 'deleted', label: 'Deleted' },
  { id: 'reported', label: 'Reported' },
  { id: 'scheduled', label: 'Scheduled' },
]


const applyMutation = (
  setPosts: (updater: (current: Post[]) => Post[]) => void,
  fn: (post: Post) => Post,
) =>
  setPosts((current) => {
    const next = current.map(fn)
    postStore.save(next)
    return next
  })

export default function AdminPostsPage() {
  const { user } = useAuth()
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortKey>('newest')
  const [flash, setFlash] = useState<string | null>(null)

  const [posts, setPosts] = useState(() => postStore.list())
  const reportCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const report of reportStore.list()) {
      if (!isReportOpen(report)) continue
      counts.set(report.postId, (counts.get(report.postId) ?? 0) + 1)
    }
    return counts
  }, [])

  const needle = query.trim().toLowerCase()
  const filtered = useMemo(() => {
    const byNewest = (a: Post, b: Post) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    const list = posts.filter((post) => {
      if (filter === 'public' && post.visibility !== 'public') return false
      if (filter === 'private' && post.visibility !== 'private') return false
      if (filter === 'pinned' && !post.isPinned) return false
      if (filter === 'featured' && !post.isFeatured) return false
      if (filter === 'deleted' && !post.deletedAt) return false
      if (filter === 'reported' && !reportCounts.has(post.id)) return false
      if (filter === 'pending' && post.status !== 'pending') return false
      if (filter === 'scheduled' && !(post.scheduledAt && new Date(post.scheduledAt).getTime() > Date.now())) return false
      if (!needle) return true
      const haystack = [
        post.title,
        htmlToPlainText(post.body),
        post.authorName,
        post.category ?? '',
        ...(post.tags ?? []),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(needle)
    })
    switch (sort) {
      case 'oldest':
        return list.sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
        )
      case 'liked':
        return list.sort((a, b) => b.likeCount - a.likeCount || byNewest(a, b))
      case 'commented':
        return list.sort((a, b) => b.commentCount - a.commentCount || byNewest(a, b))
      case 'viewed':
        return list.sort(
          (a, b) => (b.viewCount ?? 0) - (a.viewCount ?? 0) || byNewest(a, b),
        )
      default:
        return list.sort(byNewest)
    }
  }, [posts, filter, needle, sort, reportCounts])

  const exportCsv = () => {
    const escape = (value: string | number | undefined) =>
      `"${String(value ?? '').replace(/"/g, '""')}"`
    const rows = [['id', 'title', 'author', 'category', 'visibility', 'tags', 'likes', 'comments', 'views', 'createdAt', 'status']]
    for (const post of filtered) {
      rows.push([
        post.id,
        post.title,
        post.authorName,
        post.category ?? '',
        post.visibility,
        (post.tags ?? []).join(' '),
        String(post.likeCount),
        String(post.commentCount),
        String(post.viewCount ?? 0),
        post.createdAt,
        post.status ?? 'approved',
      ])
    }
    const csv = rows.map((row) => row.map(escape).join(',')).join('\r\n')
    const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `btl-posts-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
    notify(`${filtered.length} পোস্ট CSV-তে এক্সপোর্ট হয়েছে`)
  }

  const notify = (message: string) => {
    setFlash(message)
    window.setTimeout(() => setFlash(null), 3200)
  }

  const log = (action: string, postId: string, detail: string, tone: 'info' | 'warning' | 'danger' = 'info') =>
    logSecurityEvent({
      action,
      detail: `post=${postId} · ${detail}`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      targetId: postId,
      tone,
    })

  const togglePin = (post: Post) => {
    if (post.deletedAt) return
    applyMutation(setPosts, (item) =>
      item.id === post.id ? { ...item, isPinned: !item.isPinned } : item,
    )
    log(post.isPinned ? 'unpin_post' : 'pin_post', post.id, `pin → ${!post.isPinned}`, 'info')
    notify(post.isPinned ? 'পিন সরানো হলো' : 'পোস্ট পিন হলো')
  }
  const toggleFeature = (post: Post) => {
    if (post.deletedAt) return
    applyMutation(setPosts, (item) =>
      item.id === post.id ? { ...item, isFeatured: !item.isFeatured } : item,
    )
    log(
      post.isFeatured ? 'unfeature_post' : 'feature_post',
      post.id,
      `feature → ${!post.isFeatured}`,
      'info',
    )
    notify(post.isFeatured ? 'Feature সরানো হলো' : 'পোস্ট Feature হিসেবে চিহ্নিত হলো')
  }
  const toggleArchive = (post: Post) => {
    if (post.deletedAt) return
    applyMutation(setPosts, (item) =>
      item.id === post.id ? { ...item, isArchived: !item.isArchived } : item,
    )
    log(post.isArchived ? 'unarchive_post' : 'archive_post', post.id, `archive → ${!post.isArchived}`)
    notify(post.isArchived ? 'পোস্ট Archive থেকে ফেরত এলো' : 'পোস্ট Archive হলো')
  }
  const toggleDelete = (post: Post) => {
    applyMutation(setPosts, (item) =>
      item.id === post.id
        ? { ...item, deletedAt: item.deletedAt ? undefined : new Date().toISOString() }
        : item,
    )
    log(
      post.deletedAt ? 'restore_post' : 'delete_post',
      post.id,
      post.deletedAt ? 'restored' : 'soft-deleted',
      post.deletedAt ? 'info' : 'danger',
    )
    notify(post.deletedAt ? 'পোস্ট restore হলো' : 'পোস্ট soft-delete হলো')
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
              <FileText className="size-5 text-[#8ab4f8]" aria-hidden="true" />
              পোস্ট ম্যানেজমেন্ট
            </h1>
            <p className="mt-1 text-xs text-ink-subtle">
              {filtered.length} টি পোস্ট · pin/feature/archive/soft-delete — সব audit-log হয়
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="size-4" /> Export ({filtered.length})
          </Button>
          <Select
            value={sort}
            onChange={(event) => setSort(event.target.value as SortKey)}
            aria-label="সাজানো"
            className="h-9 min-w-[150px] text-xs"
          >
            <option value="newest">🆕 Newest</option>
            <option value="oldest">📜 Oldest</option>
            <option value="liked">👍 Most Liked</option>
            <option value="commented">💬 Most Commented</option>
            <option value="viewed">👁️ Most Viewed</option>
          </Select>
        </div>

        {flash ? (
          <div
            role="status"
            className="animate-fade-in rounded-control border border-success/40 bg-success-soft px-4 py-2.5 text-sm text-[#7ee2a0]"
          >
            {flash}
          </div>
        ) : null}

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="ফিল্টার">
          <div className="flex min-w-0 flex-1 basis-56 items-center gap-1.5 rounded-control border border-line bg-surface px-2 py-1.5">
            <Search className="size-4 shrink-0 text-ink-subtle" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="শিরোনাম, কন্টেন্ট, লেখক, ট্যাগ খোঁজো…"
              aria-label="পোস্ট খুঁজুন"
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
          {FILTERS.map(({ id, label, soon }) =>
            soon ? (
              <span
                key={id}
                aria-disabled="true"
                title="Coming Soon — cross-user ড্রাফট/শিডিউল demo-তে localStorage-ব্যক্তিগত; admin দের নিজস্বগুলো CreatePost-এ আছে"
                className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-full border border-dashed border-line px-2.5 py-1 text-[11px] font-medium text-ink-subtle/60"
              >
                {label} <ComingSoonPill />
              </span>
            ) : (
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
              </button>
            ),
          )}
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="কোনো পোস্ট মেলেনি"
            body="ফিল্টার বা খোঁজ পরিবর্তন করে আবার চেষ্টা করো।"
          />
        ) : (
          <ul className="space-y-2">
            {filtered.map((post) => (
              <li key={post.id}>
                <Card
                  className={cn(
                    post.deletedAt && 'border-danger/30 opacity-80',
                  )}
                >
                  <CardContent className="p-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/feed?post=${post.id}`}
                          className="line-clamp-1 text-sm font-semibold text-ink hover:underline"
                        >
                          {post.title}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-ink-subtle">
                          <span className="font-medium text-ink-muted">{post.authorName}</span>
                          <span aria-hidden="true">·</span>
                          <VisibilityBadge visibility={post.visibility} />
                          {post.status === 'pending' ? <Badge tone="warning">Pending Review</Badge> : null}
                          {post.status === 'rejected' ? <Badge tone="danger">Rejected</Badge> : null}
                          {post.isPinned ? <Badge tone="warning">📌 Pinned</Badge> : null}
                          {post.isFeatured ? <Badge tone="brand">⭐ Featured</Badge> : null}
                          {post.isArchived ? <Badge tone="neutral">🗄️ Archived</Badge> : null}
                          {post.deletedAt ? <Badge tone="danger">🗑️ Deleted</Badge> : null}
                          {reportCounts.has(post.id) ? (
                            <Badge tone="danger">
                              <Flag className="size-3" aria-hidden="true" /> {reportCounts.get(post.id)} report
                            </Badge>
                          ) : null}
                          <span aria-hidden="true">·</span>
                          <span>{formatRelativeTime(post.createdAt)}</span>
                        </div>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-[10px] tabular-nums text-ink-subtle">
                          <span>👍 {post.likeCount}</span>
                          <span>💬 {post.commentCount}</span>
                          <span>👁️ {post.viewCount ?? 0}</span>
                          {(post.tags ?? []).slice(0, 4).map((tag) => (
                            <span
                              key={tag}
                              className="inline-flex items-center gap-0.5 rounded-full border border-line bg-surface px-1.5 py-0.5"
                            >
                              <Hash className="size-2.5" aria-hidden="true" />
                              {tag}
                            </span>
                          ))}
                          {post.category ? (
                            <span className="rounded-full border border-line bg-surface px-1.5 py-0.5">
                              {post.category}
                            </span>
                          ) : null}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        {post.status === 'pending' ? (
                          <>
                            <Button
                              variant="success"
                              size="sm"
                              onClick={() => {
                                setPostReviewStatus(post.id, 'approved', { id: user?.id ?? '', name: user?.name ?? 'Admin', role: 'admin' })
                                setPosts(postStore.list())
                                notify('Approved — post is now live')
                              }}
                              aria-label="Approve post"
                              title="Approve — publish live"
                            >
                              <Check className="size-4" />
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => {
                                setPostReviewStatus(post.id, 'rejected', { id: user?.id ?? '', name: user?.name ?? 'Admin', role: 'admin' })
                                setPosts(postStore.list())
                                notify('Rejected — post stays hidden')
                              }}
                              aria-label="Reject post"
                              title="Reject — keep hidden"
                            >
                              <XCircle className="size-4" />
                            </Button>
                          </>
                        ) : null}
                        <Link
                          to={`/create?edit=${post.id}`}
                          title="Edit post"
                          aria-label="Edit post"
                          className="inline-flex size-9 items-center justify-center rounded-control border border-line text-ink-muted transition-colors hover:border-brand/50 hover:text-ink"
                        >
                          <Pencil className="size-4" />
                        </Link>
                        <Button
                          variant={post.isPinned ? 'secondary' : 'ghost'}
                          size="sm"
                          title={post.isPinned ? 'Unpin' : 'Pin'}
                          aria-label={post.isPinned ? 'Unpin পোস্ট' : 'Pin পোস্ট'}
                          onClick={() => togglePin(post)}
                          disabled={Boolean(post.deletedAt)}
                        >
                          <Pin className="size-4" />
                        </Button>
                        <Button
                          variant={post.isFeatured ? 'secondary' : 'ghost'}
                          size="sm"
                          title={post.isFeatured ? 'Unfeature' : 'Feature'}
                          aria-label={post.isFeatured ? 'Feature সরান' : 'Feature করুন'}
                          onClick={() => toggleFeature(post)}
                          disabled={Boolean(post.deletedAt)}
                        >
                          <Star className="size-4" />
                        </Button>
                        <Button
                          variant={post.isArchived ? 'secondary' : 'ghost'}
                          size="sm"
                          title={post.isArchived ? 'Archive থেকে ফেরান' : 'Archive'}
                          aria-label={post.isArchived ? 'Archive থেকে ফেরান' : 'Archive করুন'}
                          onClick={() => toggleArchive(post)}
                          disabled={Boolean(post.deletedAt)}
                        >
                          <Archive className="size-4" />
                        </Button>
                        <Button
                          variant={post.deletedAt ? 'secondary' : 'danger'}
                          size="sm"
                          title={post.deletedAt ? 'Restore' : 'Soft delete'}
                          aria-label={post.deletedAt ? 'Restore পোস্ট' : 'Soft delete পোস্ট'}
                          onClick={() => toggleDelete(post)}
                        >
                          {post.deletedAt ? <RotateCcw className="size-4" /> : <Trash2 className="size-4" />}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}

        <p className="text-center text-[10px] text-ink-subtle">
          ভুল করেছে? Soft-delete করা পোস্ট Restore করো — সব অ্যাকশন{' '}
          <Link to="/admin/security/audit" className="font-semibold text-[#8ab4f8] hover:underline">
            Activity Log
          </Link>
          -এ থাকে।
        </p>
      </div>
    </AppShell>
  )
}

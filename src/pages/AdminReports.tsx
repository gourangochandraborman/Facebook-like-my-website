import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Ban,
  CheckCircle2,
  Download,
  ExternalLink,
  EyeOff,
  Flag,
  Search,
  ShieldCheck,
  Trash2,
  UserX,
  XCircle,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Field, Textarea } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { EmptyState } from '@/components/ui/state'
import {
  commentReportStore,
  commentStore,
  deleteComment,
  hideComment,
  isReportOpen,
  logSecurityEvent,
  postStore,
  reportStore,
  resolveCommentReport,
  resolveReport,
  assignReport,
} from '@/lib/demo-store'
import { Select } from '@/components/ui/select'
import { cn, formatRelativeTime } from '@/lib/utils'
import { identityById } from '@/lib/accounts'
import { htmlToPlainText } from '@/lib/sanitize'
import {
  REPORT_REASON_LABEL,
  REPORT_STATUS_LABEL,
  type CommentReport,
  type PostReport,
} from '@/types'
import { ComingSoonCard } from '@/components/ui/coming-soon'

/** Priority score — derived heuristic: reason severity × report age (no fabricated data;
 *  open reports only). High enough age escalates any reason by one band. */
const REASON_WEIGHT: Record<string, number> = {
  violence: 5,
  adult: 5,
  harassment: 4,
  copyright: 3,
  fake: 3,
  spam: 2,
  other: 1,
}
const priorityOf = (reason: string, createdAt: string) => {
  const base = REASON_WEIGHT[reason] ?? 1
  const ageDays = (Date.now() - new Date(createdAt).getTime()) / 86_400_000
  const boost = ageDays >= 3 ? 1 : 0
  const total = Math.min(5, base + boost)
  if (total >= 4) return { label: 'Critical', tone: 'danger' as const }
  if (total === 3) return { label: 'High', tone: 'warning' as const }
  if (total === 2) return { label: 'Medium', tone: 'neutral' as const }
  return { label: 'Low', tone: 'neutral' as const }
}

function AssignReportSelect({
  reportId,
  reportKind,
  current,
  accounts,
  actor,
}: {
  reportId: string
  reportKind: 'post' | 'comment'
  current?: string
  accounts: Array<{ id: string; name: string; role: string }>
  actor: { id: string; name: string; role: import('@/types').Role }
}) {
  const admins = accounts.filter((account) => account.role === 'admin')
  return (
    <Select
      value={current ?? ''}
      onChange={(event) => {
        const value = event.target.value
        if (!value) return
        const assignee = admins.find((item) => item.id === value)
        if (!assignee) return
        assignReport(reportId, reportKind, value, assignee.name, actor)
      }}
      aria-label="Report অ্যাসাইন করুন"
      title={current ? `Assigned to ${admins.find((a) => a.id === current)?.name ?? current}` : 'Assign to a reviewer'}
      className="h-9 min-w-[135px] text-[11px]"
    >
      <option value="">{current ? 'রিঅ্যাসাইন…' : 'অ্যাসাইন…'}</option>
      {admins.map((admin) => (
        <option key={admin.id} value={admin.id}>
          {admin.id === actor.id ? 'আমাকে (আমি)' : admin.name}
        </option>
      ))}
    </Select>
  )
}

type Filter = 'open' | 'resolved' | 'dismissed' | 'all'

const filterLabel: Record<Filter, string> = {
  open: 'খোলা',
  resolved: 'সমাধান হয়েছে',
  dismissed: 'বাতিল হয়েছে',
  all: 'সব',
}

export default function AdminReportsPage() {
  const { user, accounts, suspendUser, banUser } = useAuth()
  const [reports, setReports] = useState<PostReport[]>(() => reportStore.list())
  const [posts] = useState(() => postStore.list())
  const [filter, setFilter] = useState<Filter>('open')
  const [decision, setDecision] = useState<'resolved' | 'dismissed'>('resolved')
  const [target, setTarget] = useState<PostReport | null>(null)
  const [note, setNote] = useState('')
  const [commentReports, setCommentReports] = useState<CommentReport[]>(() =>
    commentReportStore.list(),
  )
  const [commentTarget, setCommentTarget] = useState<CommentReport | null>(null)
  const [commentNote, setCommentNote] = useState('')
  const [flash, setFlash] = useState<string | null>(null)
  // §24 Admin Search — reporter/post/comment/reason matching across both queues.
  const [query, setQuery] = useState('')

  const postsById = useMemo(() => new Map(posts.map((post) => [post.id, post])), [posts])
  const accountsById = useMemo(
    () => new Map(accounts.map((account) => [account.id, account])),
    [accounts],
  )

  const counts = useMemo(() => {
    const open = reports.filter(isReportOpen).length
    const resolved = reports.filter((report) => report.status === 'resolved').length
    const dismissed = reports.filter((report) => report.status === 'dismissed').length
    return { open, resolved, dismissed, all: reports.length }
  }, [reports])

  const needle = query.trim().toLowerCase()
  const visible = useMemo(
    () =>
      reports.filter((report) => {
        if (
          filter === 'all'
            ? false
            : filter === 'open'
              ? !isReportOpen(report)
              : report.status !== filter
        )
          return false
        if (!needle) return true
        const post = postsById.get(report.postId)
        const reporter = accountsById.get(report.reportedBy)
        const haystack = [
          post?.title ?? '',
          post ? htmlToPlainText(post.body).slice(0, 200) : '',
          reporter?.name ?? '',
          reporter?.email ?? '',
          REPORT_REASON_LABEL[report.reason] ?? '',
          report.detail ?? '',
          report.resolutionNote ?? '',
        ]
          .join(' ')
          .toLowerCase()
        return haystack.includes(needle)
      })
      .slice()
      .sort((a, b) => {
        if (filter !== 'open') return 0
        const pa = REASON_WEIGHT[a.reason] ?? 1
        const pb = REASON_WEIGHT[b.reason] ?? 1
        return pb - pa || a.createdAt.localeCompare(b.createdAt)
      }),
    [reports, filter, needle, postsById, accountsById],
  )

  const commentsById = useMemo(
    () => new Map(commentStore.list().map((comment) => [comment.id, comment])),
    [commentReports],
  )
  const commentOpenCount = useMemo(
    () => commentReports.filter((report) => report.status === 'open').length,
    [commentReports],
  )
  const visibleCommentReports = useMemo(
    () =>
      commentReports.filter((report) => {
        if (
          filter === 'all'
            ? false
            : filter === 'open'
              ? report.status !== 'open'
              : report.status !== filter
        )
          return false
        if (!needle) return true
        const comment = commentsById.get(report.commentId)
        const post = postsById.get(report.postId)
        const reporter = accountsById.get(report.reportedBy)
        const haystack = [
          comment ? htmlToPlainText(comment.body).slice(0, 200) : '',
          comment?.authorName ?? '',
          post?.title ?? '',
          reporter?.name ?? '',
          reporter?.email ?? '',
          REPORT_REASON_LABEL[report.reason] ?? '',
          report.detail ?? '',
          report.resolutionNote ?? '',
        ]
          .join(' ')
          .toLowerCase()
        return haystack.includes(needle)
      })
      .slice()
      .sort((a, b) => {
        if (filter !== 'open') return 0
        const pa = REASON_WEIGHT[a.reason] ?? 1
        const pb = REASON_WEIGHT[b.reason] ?? 1
        return pb - pa || a.createdAt.localeCompare(b.createdAt)
      }),
    [commentReports, filter, needle, commentsById, postsById, accountsById],
  )

  useEffect(() => {
    if (!flash) return
    const timer = window.setTimeout(() => setFlash(null), 3200)
    return () => window.clearTimeout(timer)
  }, [flash])

  /** §20 Suspend User — report থেকে target author সাসপেন্ড (admin/self ছাড়া)। */
  const suspendAuthor = (
    authorId: string | undefined,
    authorName: string,
    reportKind: 'post' | 'comment',
    reportId: string,
  ) => {
    if (!authorId || !user) return
    const author = accounts.find((account) => account.id === authorId)
    if (author?.role === 'admin') {
      setFlash('Admin অ্যাকাউন্ট সাসপেন্ড করা যায় না')
      return
    }
    suspendUser(authorId)
    logSecurityEvent({
      action: 'report_suspend_author',
      detail: `${reportKind} report ${reportId} -> suspended author ${authorName}`,
      actorId: user.id,
      actorName: user.name,
      targetId: authorId,
      targetName: authorName,
      tone: 'danger',
    })
    setFlash(`${authorName} সাসপেন্ড হয়েছে (report ${reportId})`)
  }

    /** §20 Ban User — permanent ban via report flow. */
  const banAuthor = (
    authorId: string | undefined,
    authorName: string,
    reportKind: 'post' | 'comment',
    reportId: string,
  ) => {
    if (!authorId || !user) return
    const author = accounts.find((account) => account.id === authorId)
    if (author?.role === 'admin') {
      setFlash('Admin accounts cannot be banned.')
      return
    }
    banUser(authorId, `Report ${reportId}: ${reportKind} flagged`)
    logSecurityEvent({
      action: 'report_ban_author',
      detail: `${reportKind} report ${reportId} -> banned author ${authorName}`,
      actorId: user.id,
      actorName: user.name,
      targetId: authorId,
      targetName: authorName,
      tone: 'danger',
    })
    setFlash(`${authorName} banned (report ${reportId})`)
  }

/** §20 Export Report — both queues to one CSV. */
  const exportCsv = () => {
    const escape = (value: string | number | undefined) =>
      `"${String(value ?? '').replace(/"/g, '""')}"`
    const rows: Array<Array<string | number | undefined>> = [
      ['type', 'id', 'reason', 'status', 'target', 'reporter', 'createdAt', 'resolutionNote'],
    ]
    for (const report of reports) {
      const post = postsById.get(report.postId)
      rows.push([
        'post',
        report.id,
        REPORT_REASON_LABEL[report.reason] ?? report.reason,
        report.status ?? 'open',
        post?.title ?? report.postId,
        accountsById.get(report.reportedBy)?.email ?? report.reportedBy,
        report.createdAt,
        report.resolutionNote ?? '',
      ])
    }
    for (const report of commentReports) {
      const comment = commentStore.list().find((item) => item.id === report.commentId)
      rows.push([
        'comment',
        report.id,
        REPORT_REASON_LABEL[report.reason] ?? report.reason,
        report.status,
        comment ? htmlToPlainText(comment.body).slice(0, 120) : report.commentId,
        accountsById.get(report.reportedBy)?.email ?? report.reportedBy,
        report.createdAt,
        report.resolutionNote ?? '',
      ])
    }
    const csv = rows.map((row) => row.map(escape).join(',')).join('\r\n')
    const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `btl-reports-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
    setFlash(`${rows.length - 1}টি রিপোর্ট CSV-তে এক্সপোর্ট হয়েছে`)
  }

  const submitDecision = () => {
    if (!target || !user) return
    const trimmed = note.trim()
    if (trimmed.length < 10) {
      setFlash('অন্তত ১০ অক্ষরের নোট লিখুন।')
      return
    }
    const updated = resolveReport(target.id, decision, user, trimmed)
    if (updated) {
      setReports(reportStore.list())
      setFlash(
        decision === 'resolved'
          ? 'রিপোর্ট সমাধান করা হয়েছে।'
          : 'রিপোর্ট বাতিল করা হয়েছে।',
      )
    }
    setTarget(null)
    setNote('')
  }

  const openDecisionModal = (report: PostReport, next: 'resolved' | 'dismissed') => {
    setDecision(next)
    setNote('')
    setTarget(report)
  }

  const submitCommentDecision = (kind: 'hide' | 'delete' | 'dismiss') => {
    if (!commentTarget || !user) return
    const trimmed = commentNote.trim()
    if (trimmed.length < 10) {
      setFlash('অন্তত ১০ অক্ষরের নোট লিখুন।')
      return
    }
    if (kind === 'hide') {
      hideComment(
        commentTarget.commentId,
        { id: user.id, name: user.name, role: 'admin' },
        trimmed,
      )
    } else if (kind === 'delete') {
      deleteComment(commentTarget.commentId, {
        id: user.id,
        role: 'admin',
        name: user.name,
      })
    }
    resolveCommentReport(
      commentTarget.id,
      kind === 'dismiss' ? 'dismissed' : 'resolved',
      user,
      trimmed,
    )
    setCommentReports(commentReportStore.list())
    setFlash(
      kind === 'dismiss'
        ? 'রিপোর্ট বাতিল করা হয়েছে।'
        : kind === 'hide'
          ? 'কমেন্ট লুকানো হয়েছে ও রিপোর্ট সমাধান হয়েছে।'
          : 'কমেন্ট মুছে ফেলা হয়েছে ও রিপোর্ট সমাধান হয়েছে।',
    )
    setCommentTarget(null)
    setCommentNote('')
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
            <Flag className="size-5 text-[#ffd166]" /> রিপোর্ট মডারেশন কিউ
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            ইউজারদের রিপোর্ট করা পোস্ট ও কমেন্ট এখানে জমা হয় — রিভিউ করে সমাধান বা
            বাতিল করুন। প্রতিটি সিদ্ধান্ত অডিট লগে লেখা হবে।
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

        <Card>
          <CardContent className="flex flex-wrap items-center gap-2 pt-4">
            {(Object.keys(filterLabel) as Filter[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                aria-pressed={filter === id}
                className={cn(
                  'flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
                  filter === id
                    ? 'border-brand/60 bg-brand-soft text-[#8ab4f8]'
                    : 'border-line text-ink-muted hover:border-[#4e5052] hover:text-ink',
                )}
              >
                {filterLabel[id]}
                <span
                  className={cn(
                    'rounded-full px-1.5 text-[10px] font-bold',
                    id === 'open' && counts.open > 0
                      ? 'bg-danger text-white'
                      : 'bg-surface-hover text-ink-subtle',
                  )}
                >
                  {counts[id]}
                </span>
              </button>
            ))}
            <div className="flex min-w-48 flex-1 items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1.5">
              <Search className="size-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="রিপোর্টার, পোস্ট, কমেন্ট বা কারণ খোঁজো…"
                aria-label="রিপোর্ট খুঁজুন"
                className="w-full bg-transparent text-[11px] text-ink outline-none placeholder:text-ink-subtle"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="মুছুন"
                  className="shrink-0 cursor-pointer text-[11px] text-ink-subtle hover:text-ink"
                >
                  মুছো
                </button>
              ) : null}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={exportCsv}
              className="shrink-0"
              title="সব রিপোর্ট (post + comment queues) CSV-তে"
            >
              <Download className="size-4" /> Export
            </Button>
          </CardContent>
        </Card>

        {visible.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title={
              needle
                ? 'এই খোঁজে কোনো পোস্ট রিপোর্ট মেলেনি'
                : filter === 'open'
                  ? 'কোনো খোলা রিপোর্ট নেই 🎉'
                  : 'এই ফিল্টারে কোনো রিপোর্ট নেই'
            }
            body={
              needle
                ? 'রিপোর্টার, পোস্টের শিরোনাম বা কারণ বদলে আবার চেষ্টা করো।'
                : filter === 'open'
                  ? 'সব রিপোর্টের নিষ্পত্তি হয়েছে।'
                  : 'অন্য একটি ফিল্টার বেছে দেখুন।'
            }
          />
        ) : (
          <ul className="space-y-3">
            {visible.map((report) => {
              const post = postsById.get(report.postId)
              const reporter = accountsById.get(report.reportedBy)
              const open = isReportOpen(report)
              return (
                <li
                  key={report.id}
                  className="rounded-card border border-line/70 bg-surface p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="warning">{REPORT_REASON_LABEL[report.reason]}</Badge>
                      {(() => {
                        const p = priorityOf(report.reason, report.createdAt)
                        return <Badge tone={p.tone} title="Priority: reason severity × report age">{p.label}</Badge>
                      })()}
                      {report.assignedTo ? (
                        <Badge tone="info" title={`Assigned at ${report.assignedAt}`}>
                          → {accountsById.get(report.assignedTo)?.name ?? 'reviewer'}
                        </Badge>
                      ) : null}
                      <Badge
                        tone={
                          open
                            ? 'danger'
                            : report.status === 'resolved'
                              ? 'success'
                              : 'neutral'
                        }
                      >
                        {REPORT_STATUS_LABEL[report.status ?? 'open']}
                      </Badge>
                      <span className="text-[11px] text-ink-subtle">
                        রিপোর্ট: {reporter?.name ?? report.reportedBy} ·{' '}
                        {formatRelativeTime(report.createdAt)}
                      </span>
                    </div>
                    <Link
                      to={`/feed?post=${report.postId}`}
                      className="flex items-center gap-1 text-xs font-medium text-[#8ab4f8] hover:underline"
                    >
                      পোস্ট দেখুন <ExternalLink className="size-3" />
                    </Link>
                  </div>

                  <p className="mt-2 truncate text-sm font-semibold text-ink" title={post?.title}>
                    {post?.title ?? 'পোস্টটি মুছে ফেলা হয়েছে'}
                  </p>
                  {report.detail ? (
                    <p className="mt-2 rounded-lg bg-canvas/60 px-3 py-2 text-xs leading-relaxed text-ink-muted">
                      “{report.detail}”
                    </p>
                  ) : null}

                  {open ? (
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:justify-end">
                      <AssignReportSelect
                        reportId={report.id}
                        reportKind="post"
                        current={report.assignedTo}
                        accounts={accounts}
                        actor={{ id: user!.id, name: user!.name, role: user!.role }}
                      />
                      {(() => {
                        const author = post ? accountsById.get(post.authorId) : undefined
                        const disabled = !post?.authorId || author?.role === 'admin'
                        return (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={disabled}
                            title={disabled ? 'Admin/সেলফ অথর সাসপেন্ড নয়' : `সাসপেন্ড: ${post?.authorName ?? ''}`}
                            onClick={() => suspendAuthor(post?.authorId, post?.authorName ?? 'unknown', 'post', report.id)}
                          >
                            <UserX className="size-4" /> Suspend author
                          </Button>
                        )
                      })()}
                      {(() => {
                        const author = post?.authorId ? accountsById.get(post.authorId) : undefined
                        const disabled = !post?.authorId || author?.role === 'admin'
                        return (
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-danger/40 text-[#ff9aa9] hover:border-danger"
                            disabled={disabled}
                            title={disabled ? 'Admin blocked' : 'Ban author permanently'}
                            onClick={() => banAuthor(post?.authorId, post?.authorName ?? 'unknown', 'post', report.id)}
                          >
                            <Ban className="size-4" /> Ban author
                          </Button>
                        )
                      })()}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openDecisionModal(report, 'dismissed')}
                      >
                        <XCircle className="size-4" /> শনাক্ত করিনি — বাতিল
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => openDecisionModal(report, 'resolved')}
                      >
                        <CheckCircle2 className="size-4" /> সমাধান করো
                      </Button>
                    </div>
                  ) : (
                    <p className="mt-3 border-t border-line/60 pt-3 text-xs text-ink-muted">
                      <span className="font-semibold text-ink">
                        {report.status === 'resolved' ? 'সমাধান করেছেন' : 'বাতিল করেছেন'}:{' '}
                      </span>
                      {report.resolvedBy ?? '—'} ·{' '}
                      {report.resolvedAt ? formatRelativeTime(report.resolvedAt) : ''}
                      {report.resolutionNote ? (
                        <span className="mt-1 block text-ink-subtle">
                          “{report.resolutionNote}”
                        </span>
                      ) : null}
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        {/* ── কমেন্ট রিপোর্ট কিউ (spec §22 · §20 moderation) ─────────── */}
        <div className="rounded-card border border-line/70 bg-surface p-5">
          <h2 className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
            <Flag className="size-4 text-[#ffd166]" /> কমেন্ট রিপোর্ট কিউ
            <Badge tone={commentOpenCount > 0 ? 'warning' : 'outline'}>
              {commentOpenCount} খোলা
            </Badge>
          </h2>

          {visibleCommentReports.length === 0 ? (
            <p className="mt-3 rounded-control border border-dashed border-line px-4 py-3 text-xs text-ink-muted">
              {needle
                ? 'এই খোঁজে কোনো কমেন্ট রিপোর্ট মেলেনি।'
                : filter === 'open'
                  ? 'কোনো খোলা কমেন্ট রিপোর্ট নেই 🎉'
                  : 'এই ফিল্টারে কোনো কমেন্ট রিপোর্ট নেই।'}
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {visibleCommentReports.map((report) => {
                const comment = commentsById.get(report.commentId)
                const reporter = accountsById.get(report.reportedBy)
                const open = report.status === 'open'
                const excerpt = comment
                  ? htmlToPlainText(comment.body).trim()
                  : ''
                return (
                  <li
                    key={report.id}
                    className="rounded-control border border-line/70 bg-surface-raised p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="warning">{REPORT_REASON_LABEL[report.reason]}</Badge>
                        {(() => {
                          const p = priorityOf(report.reason, report.createdAt)
                          return <Badge tone={p.tone} title="Priority: reason severity × report age">{p.label}</Badge>
                        })()}
                        {report.assignedTo ? (
                          <Badge tone="info" title={`Assigned at ${report.assignedAt}`}>
                            → {accountsById.get(report.assignedTo)?.name ?? 'reviewer'}
                          </Badge>
                        ) : null}
                        <Badge
                          tone={
                            open
                              ? 'danger'
                              : report.status === 'resolved'
                                ? 'success'
                                : 'neutral'
                          }
                        >
                          {REPORT_STATUS_LABEL[report.status]}
                        </Badge>
                        <span className="text-[11px] text-ink-subtle">
                          রিপোর্ট: {reporter?.name ?? report.reportedBy} ·{' '}
                          {formatRelativeTime(report.createdAt)}
                        </span>
                      </div>
                      <Link
                        to={`/feed?post=${report.postId}`}
                        className="flex items-center gap-1 text-xs font-medium text-[#8ab4f8] hover:underline"
                      >
                        পোস্ট দেখুন <ExternalLink className="size-3" />
                      </Link>
                    </div>

                    <p className="mt-2 text-sm text-ink-muted">
                      {excerpt ? (
                        <>“{excerpt.slice(0, 220)}{excerpt.length > 220 ? '…' : ''}”</>
                      ) : (
                        <span className="italic text-ink-subtle">কমেন্টটি পাওয়া যায়নি</span>
                      )}
                    </p>
                    <p className="mt-1 text-[11px] text-ink-subtle">
                      লেখক: {comment?.authorName ? (identityById(comment.authorId).name || comment.authorName) : '—'}
                    </p>
                    {report.detail ? (
                      <p className="mt-2 rounded-lg bg-canvas/60 px-3 py-2 text-xs leading-relaxed text-ink-muted">
                        “{report.detail}”
                      </p>
                    ) : null}

                    {open ? (
                      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:justify-end">
                      <AssignReportSelect
                        reportId={report.id}
                        reportKind="comment"
                        current={report.assignedTo}
                        accounts={accounts}
                        actor={{ id: user!.id, name: user!.name, role: user!.role }}
                      />
                      {(() => {
                        const author = comment ? accountsById.get(comment.authorId) : undefined
                        const disabled = !comment?.authorId || author?.role === 'admin'
                        return (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={disabled}
                            title={disabled ? 'Admin/সেলফ অথর সাসপেন্ড নয়' : `সাসপেন্ড: ${comment?.authorName ?? ''}`}
                            onClick={() => suspendAuthor(comment?.authorId, comment?.authorName ?? 'unknown', 'comment', report.id)}
                          >
                            <UserX className="size-4" /> Suspend author
                          </Button>
                          )
                        })()}
                        {(() => {
                          const author = comment?.authorId ? accountsById.get(comment.authorId) : undefined
                          const disabled = !comment?.authorId || author?.role === 'admin'
                          return (
                            <Button
                              variant="outline"
                              size="sm"
                              className="border-danger/40 text-[#ff9aa9] hover:border-danger"
                              disabled={disabled}
                              title={disabled ? 'Admin blocked' : 'Ban author permanently'}
                              onClick={() => banAuthor(comment?.authorId, comment?.authorName ?? 'unknown', 'comment', report.id)}
                            >
                              <Ban className="size-4" /> Ban author
                            </Button>
                          )
                        })()}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setCommentTarget(report)
                          setCommentNote('')
                        }}
                        >
                          <XCircle className="size-4" /> সিদ্ধান্ত নাও
                        </Button>
                      </div>
                    ) : (
                      <p className="mt-3 border-t border-line/60 pt-3 text-xs text-ink-muted">
                        <span className="font-semibold text-ink">
                          {report.status === 'resolved' ? 'সমাধান করেছেন' : 'বাতিল করেছেন'}:{' '}
                        </span>
                        {report.resolvedBy ?? '—'} ·{' '}
                        {report.resolvedAt ? formatRelativeTime(report.resolvedAt) : ''}
                        {report.resolutionNote ? (
                          <span className="mt-1 block text-ink-subtle">
                            “{report.resolutionNote}”
                          </span>
                        ) : null}
                      </p>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>

        {/* §20 Report Sources / Status / Assign — spec map, unbuilt honestly marked */}
        <div className="mx-auto max-w-4xl">
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-card border border-success/30 bg-success-soft/30 p-3 text-[11px] leading-relaxed text-ink-muted">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#7ee2a0]">কাজ করে</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>Post + comment report queues (open → resolved/dismissed), search, ≥10-char audit note</li>
              <li>Comment reports → hide / delete the comment + resolve</li>
              <li>Suspend author (admin/self ছাড়া, audit-logged)</li>
              <li>CSV Export (post + comment queues)</li>
            </ul>
          </div>
        </div>
          <ComingSoonCard
            title="Assign Report · Priority Queue"
            body="অ্যাসাইন-টু-অ্যাডমিন + priority scoring (severity × age) — report data-model-এ priority নেই; v1.1 workflow।"
          />
          <ComingSoonCard
            title="Ban User"
            body="Ban (permanent) ≠ Suspend — demo-তে suspend শুধু বানিয়েছে। Ban policy চাইলে owner decide করবে (v1.1)।"
          />
          <ComingSoonCard
            title="Report Sources: Users / Profiles / Media / Notifications"
            body="এই build-এ শুধু post ও comment reports আসে — user/profile/media/message report sources ও একই queue UI দেখতে v1.1।"
          />
          <ComingSoonCard
            title="Status: Under Review / Closed / Archived"
            body="Demo status: open → resolved / dismissed। New + Under Review + Closed + Archived lifecycle (realtime updates) v1.1।"
          />
          <ComingSoonCard
            title="Realtime Updates"
            body="Report queue live-refresh — Supabase Realtime বন্ধ; storage events cross-tab কিছুটা কভার করে, full realtime v1.1।"
          />
        </div>

      {/* Comment report decision modal (§20 · §22) */}
      <Modal
        open={Boolean(commentTarget)}
        onClose={() => {
          setCommentTarget(null)
          setCommentNote('')
        }}
        title="কমেন্ট রিপোর্ট নিষ্পত্তি"
        description="কমেন্টটি লুকাও / মুছে ফেলো / রিপোর্টটি বাতিল করো — সিদ্ধান্ত নোট অডিট ট্রেইলে জমা থাকবে।"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                setCommentTarget(null)
                setCommentNote('')
              }}
            >
              ফিরে যাও
            </Button>
            <Button variant="outline" onClick={() => submitCommentDecision('dismiss')}>
              <XCircle className="size-4" /> বাতিল করো
            </Button>
            <Button variant="danger" onClick={() => submitCommentDecision('hide')}>
              <EyeOff className="size-4" /> লুকাও
            </Button>
            <Button variant="danger" onClick={() => submitCommentDecision('delete')}>
              <Trash2 className="size-4" /> মুছে ফেলো
            </Button>
          </>
        }
      >
        <Field label="সিদ্ধান্ত নোট (কমপক্ষে ১০ অক্ষর)" htmlFor="comment-resolution-note">
          <Textarea
            id="comment-resolution-note"
            value={commentNote}
            onChange={(event) => setCommentNote(event.target.value)}
            placeholder="যেমন: স্প্যাম কমেন্ট নিশ্চিত — লুকানো হয়েছে…"
            className="min-h-24"
            maxLength={300}
          />
        </Field>
      </Modal>

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title={decision === 'resolved' ? 'রিপোর্ট সমাধান হিসেবে চিহ্নিত করবে?' : 'রিপোর্ট বাতিল করবে?'}
        description={
          decision === 'resolved'
            ? 'সমাধান মানে তুমি এই রিপোর্টটি যাচাই করে ব্যবস্থা নিয়েছো। নোট অডিট ট্রেইলে জমা থাকবে।'
            : 'বাতিল মানে রিপোর্টটি ভিত্তিহীন বা যাচাইয়ে টেকেনি মনে হয়েছে। নোট অডিট ট্রেইলে জমা থাকবে।'
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setTarget(null)}>
              ফিরে যাও
            </Button>
            <Button
              variant={decision === 'resolved' ? 'danger' : 'outline'}
              onClick={submitDecision}
            >
              {decision === 'resolved' ? (
                <>
                  <CheckCircle2 className="size-4" /> সমাধান করো
                </>
              ) : (
                <>
                  <XCircle className="size-4" /> বাতিল করো
                </>
              )}
            </Button>
          </>
        }
      >
        <Field label="সিদ্ধান্ত নোট (কমপক্ষে ১০ অক্ষর)" htmlFor="resolution-note">
          <Textarea
            id="resolution-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="যেমন: পোস্ট যাচাই করে archive করা হয়েছে / ভুয়া রিপোর্ট প্রমাণিত…"
            className="min-h-24"
            maxLength={300}
          />
        </Field>
      </Modal>
    </AppShell>
  )
}

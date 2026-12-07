import { Link, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  History,
  IdCard,
  Mail,
  MessageSquare,
  Phone,
  ShieldAlert,
  ShieldCheck,
  ThumbsUp,
  Trash2,
  UserRound,
  XCircle,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { SecurityShell } from '@/components/security/SecurityShell'
import { ReviewBadge } from '@/components/security/ReviewBadge'
import { StatCard } from '@/components/security/StatCard'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { buttonClasses } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { postStore } from '@/lib/demo-store'
import {
  applicationCode,
  docTypeLabel,
  formatDate,
  formatDateTime,
  maskNid,
  maskPhone,
} from '@/lib/security'
import { formatRelativeTime } from '@/lib/utils'
import { identityById } from '@/lib/accounts'
import {
  DELETION_STATUS_LABEL,
  ROLE_LABEL,
  STATUS_LABEL,
  VISIBILITY_LABEL,
} from '@/types'

const TONE_DOT = {
  info: 'bg-[#2dd4bf]',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
} as const

export default function UserAuditPage() {
  const { userId } = useParams<{ userId: string }>()
  const { accounts, requests, deletionRequests, securityEvents } = useAuth()
  const resolvedName = (event: { actorId?: string; actorName: string }) =>
    (event.actorId ? identityById(event.actorId).name : '') || event.actorName
  const posts = postStore.list()

  const account = accounts.find((item) => item.id === userId)
  const deletion = deletionRequests.find((item) => item.userId === userId)
  const snapshot = account ?? deletion?.snapshot

  if (!snapshot || !userId) {
    return (
      <SecurityShell
        title="User Audit Profile"
        description="একজন সদস্যের অ্যাকাউন্ট, verification, content, report ও moderation history এক জায়গায় দেখুন।"
      >
        <Card>
          <CardContent className="space-y-4 p-8 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-surface-hover text-ink-subtle">
              <UserRound className="size-5" />
            </span>
            <div>
              <p className="text-base font-semibold text-ink">
                সদস্য পাওয়া যায়নি
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                অ্যাকাউন্টটি মুছে ফেলা হয়েছে অথবা আইডি ভুল।
              </p>
            </div>
            <Link
              to="/admin"
              className={buttonClasses({ variant: 'outline', size: 'md' })}
            >
              <ArrowLeft className="size-4" /> Admin panel
            </Link>
          </CardContent>
        </Card>
      </SecurityShell>
    )
  }

  const email = snapshot.email.toLowerCase()
  const userRequests = requests.filter(
    (request) => request.email.toLowerCase() === email,
  )
  const latestRequest = [...userRequests].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )[0]
  const userPosts = posts.filter((post) => post.authorId === snapshot.id)
  const comments = userPosts.reduce(
    (total, post) => total + post.commentCount,
    0,
  )
  const likes = userPosts.reduce((total, post) => total + post.likeCount, 0)
  const events = securityEvents
    .filter(
      (event) =>
        event.targetId === snapshot.id || event.targetName === snapshot.name,
    )
    .sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
  const userDeletions = deletionRequests.filter(
    (request) => request.userId === snapshot.id,
  )

  return (
    <SecurityShell
      title="User Audit Profile"
      description="একজন সদস্যের পরিচয়, verification, পোস্ট, কমেন্ট, রিপোর্ট, moderation ও deletion history। শুধু অনুমোদিত Admin এই প্রোফাইল দেখতে পারবেন।"
      actions={
        <Badge tone="outline">
          <ShieldCheck className="size-3.5" /> Admin-only view
        </Badge>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/security/trust-vault"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-3.5" /> Trust-Draft Vault
        </Link>
        <p className="font-mono text-[11px] text-ink-subtle">
          USER-{snapshot.id.slice(0, 8).toUpperCase()}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Posts"
          value={userPosts.length}
          icon={FileText}
          tone="brand"
        />
        <StatCard
          label="Comments"
          value={comments}
          icon={MessageSquare}
          tone="info"
        />
        <StatCard label="Likes received" value={likes} icon={ThumbsUp} tone="success" />
        <StatCard
          label="Open reports"
          value={0}
          icon={AlertTriangle}
          tone="warning"
          hint="কোনো রিপোর্ট নেই"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[0.72fr_1.28fr]">
        <div className="space-y-4">
          <Card>
            <CardContent className="space-y-4 p-5">
              <div className="flex items-start gap-3">
                <Avatar name={snapshot.name} size="xl" />
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-semibold text-ink">
                    {snapshot.name}
                  </h2>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <Badge tone="brand">{ROLE_LABEL[snapshot.role]}</Badge>
                    <Badge
                      tone={
                        snapshot.status === 'approved'
                          ? 'success'
                          : snapshot.status === 'pending'
                            ? 'warning'
                            : 'danger'
                      }
                    >
                      {STATUS_LABEL[snapshot.status]}
                    </Badge>
                  </div>
                  {deletion ? (
                    <Badge tone="warning" className="mt-1.5">
                      Deleted · snapshot retained
                    </Badge>
                  ) : null}
                </div>
              </div>

              <div className="space-y-2 text-xs text-ink-muted">
                <p className="flex min-w-0 items-center gap-2">
                  <Mail className="size-3.5 shrink-0 text-ink-subtle" />
                  <span className="truncate">{snapshot.email}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="size-3.5 text-ink-subtle" />
                  {maskPhone(snapshot.phone)}
                </p>
                <p className="flex items-center gap-2">
                  <IdCard className="size-3.5 text-ink-subtle" />
                  NID {maskNid(snapshot.nidNumber)}
                </p>
                <p className="flex items-center gap-2">
                  <CalendarDays className="size-3.5 text-ink-subtle" />
                  যোগ দিয়েছেন {formatDate(snapshot.createdAt)}
                </p>
                {snapshot.approvedAt ? (
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="size-3.5 text-[#7ee2a0]" />
                    অনুমোদিত {formatDate(snapshot.approvedAt)}
                  </p>
                ) : null}
              </div>

              {snapshot.reviewNote ? (
                <p className="rounded-control bg-surface-raised px-3 py-2.5 text-[11px] leading-relaxed text-ink-muted">
                  {snapshot.reviewNote}
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <ShieldAlert className="size-4 text-[#ffd166]" /> Moderation
                history
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-3">
              {events.length === 0 ? (
                <p className="rounded-control border border-dashed border-line px-3 py-5 text-center text-xs text-ink-muted">
                  কোনো moderation event নেই।
                </p>
              ) : (
                events.slice(0, 5).map((event) => (
                  <div key={event.id} className="flex items-start gap-2.5">
                    <span
                      className={`mt-1 size-2 shrink-0 rounded-full ${TONE_DOT[event.tone]}`}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-ink">
                        {event.detail}
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-subtle">
                        {resolvedName(event)} · {formatDateTime(event.createdAt)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <BadgeCheck className="size-4 text-[#5eead4]" /> Verification
                history
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-3">
              {userRequests.length === 0 ? (
                <p className="rounded-control border border-dashed border-line px-3 py-5 text-center text-xs text-ink-muted">
                  এই সদস্যের কোনো verification application পাওয়া যায়নি।
                </p>
              ) : (
                userRequests.map((request) => (
                  <div
                    key={request.id}
                    className="flex flex-wrap items-start justify-between gap-2 rounded-control bg-surface-raised px-3.5 py-3"
                  >
                    <div>
                      <p className="font-mono text-[11px] text-ink-subtle">
                        {applicationCode(request.id)}
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-ink">
                        {docTypeLabel(request.docType)} ·{' '}
                        {formatDateTime(request.createdAt)}
                      </p>
                      {request.reviewNote ? (
                        <p className="mt-1 max-w-md text-[11px] leading-relaxed text-ink-muted">
                          {request.reviewNote}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2">
                      <ReviewBadge request={request} />
                      <Link
                        to={`/admin/security/verification/${request.id}`}
                        className="text-[11px] font-semibold text-[#8ab4f8] hover:underline"
                      >
                        দেখো
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <FileText className="size-4 text-[#8ab4f8]" /> Post history
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-3">
              {userPosts.length === 0 ? (
                <p className="rounded-control border border-dashed border-line px-3 py-5 text-center text-xs text-ink-muted">
                  কোনো পোস্ট নেই।
                </p>
              ) : (
                userPosts.map((post) => (
                  <div
                    key={post.id}
                    className="rounded-control bg-surface-raised px-3.5 py-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-ink">
                        {post.title}
                      </p>
                      <Badge tone="outline">
                        {VISIBILITY_LABEL[post.visibility]}
                      </Badge>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-ink-muted">
                      {post.body}
                    </p>
                    <p className="mt-1.5 flex items-center gap-2 text-[11px] text-ink-subtle">
                      <Clock className="size-3" />
                      {formatRelativeTime(post.createdAt)} · {post.likeCount}{' '}
                      likes · {post.commentCount} comments
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <MessageSquare className="size-4 text-[#5eead4]" /> Comment
                  history
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-3">
                <p className="rounded-control border border-dashed border-line px-3 py-5 text-center text-[11px] leading-relaxed text-ink-muted">
                  কমেন্ট ডেটা এখনো ডেমো স্টোরে নেই। ব্যাকএন্ড যুক্ত হলে এখানে
                  comment/reply history দেখাবে।
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <AlertTriangle className="size-4 text-[#ffd166]" /> Report
                  history
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-3">
                <p className="rounded-control border border-dashed border-line px-3 py-5 text-center text-[11px] leading-relaxed text-ink-muted">
                  এই সদস্যের বিরুদ্ধে কোনো রিপোর্ট নেই। রিপোর্ট এলে এখানে কারণ ও
                  স্ট্যাটাসসহ দেখা যাবে।
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Trash2 className="size-4 text-[#ff9aa9]" /> Deletion history
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-3">
              {userDeletions.length === 0 ? (
                <p className="rounded-control border border-dashed border-line px-3 py-5 text-center text-xs text-ink-muted">
                  কোনো deletion request নেই।
                </p>
              ) : (
                userDeletions.map((request) => (
                  <div
                    key={request.id}
                    className="rounded-control bg-surface-raised px-3.5 py-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-ink">
                        {request.reason}
                      </p>
                      <Badge
                        tone={
                          request.status === 'pending'
                            ? 'warning'
                            : request.status === 'approved'
                              ? 'neutral'
                              : 'info'
                        }
                      >
                        {DELETION_STATUS_LABEL[request.status]}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-ink-subtle">
                      {formatDateTime(request.createdAt)}
                      {request.decidedAt
                        ? ` · decided ${formatDateTime(request.decidedAt)}`
                        : ''}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <History className="size-4 text-[#8ab4f8]" /> Security events
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-3">
              {events.length === 0 ? (
                <p className="rounded-control border border-dashed border-line px-3 py-5 text-center text-xs text-ink-muted">
                  কোনো security event নেই।
                </p>
              ) : (
                events.map((event) => (
                  <div key={event.id} className="flex items-start gap-2.5">
                    <span
                      className={`mt-1 size-2 shrink-0 rounded-full ${TONE_DOT[event.tone]}`}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-ink">
                        {event.detail}
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-subtle">
                        {resolvedName(event)} · {formatDateTime(event.createdAt)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {latestRequest ? (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <p className="flex items-center gap-2 text-xs text-ink-muted">
              <ShieldCheck className="size-4 text-[#7ee2a0]" />
              সাম্প্রতিক verification:{' '}
              <Link
                to={`/admin/security/verification/${latestRequest.id}`}
                className="font-semibold text-[#8ab4f8] hover:underline"
              >
                {applicationCode(latestRequest.id)}
              </Link>
            </p>
            <Link
              to="/admin/security/audit"
              className={buttonClasses({ variant: 'outline', size: 'sm' })}
            >
              <History className="size-3.5" /> Security log
            </Link>
          </CardContent>
        </Card>
      ) : null}

      {deletion ? (
        <p className="flex items-start gap-2 rounded-card border border-warning/25 bg-warning-soft/50 px-4 py-3 text-[11px] leading-relaxed text-[#ffd166]">
          {deletion.status === 'approved' ? (
            <XCircle className="mt-0.5 size-3.5 shrink-0" />
          ) : (
            <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
          )}
          এই প্রোফাইল Trust-Draft snapshot থেকে দেখানো হচ্ছে। ব্যক্তিগত ডকুমেন্ট
          retention period শেষে মুছে ফেলতে হবে।
        </p>
      ) : null}
    </SecurityShell>
  )
}

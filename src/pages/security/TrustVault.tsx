import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Archive,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  History,
  Lock,
  MessageSquare,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserRound,
  XCircle,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { SecurityShell } from '@/components/security/SecurityShell'
import { StatCard } from '@/components/security/StatCard'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button, buttonClasses } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { postStore } from '@/lib/demo-store'
import { formatDate, formatDateTime } from '@/lib/security'
import { formatRelativeTime } from '@/lib/utils'
import {
  DELETION_STATUS_LABEL,
  ROLE_LABEL,
  STATUS_LABEL,
  VISIBILITY_LABEL,
  type DeletionRequest,
} from '@/types'

const deletionTone = {
  pending: 'warning',
  approved: 'neutral',
  rejected: 'info',
} as const

export default function TrustVaultPage() {
  const { deletionRequests, securityEvents, approveDeletion, rejectDeletion } =
    useAuth()
  const posts = postStore.list()
  const [selectedId, setSelectedId] = useState<string | null>(
    deletionRequests[0]?.id ?? null,
  )
  const [decision, setDecision] = useState<'approve' | 'reject' | null>(null)
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)

  const selected: DeletionRequest | undefined =
    deletionRequests.find((item) => item.id === selectedId) ?? deletionRequests[0]

  const counts = useMemo(
    () => ({
      pending: deletionRequests.filter((item) => item.status === 'pending').length,
      approved: deletionRequests.filter((item) => item.status === 'approved')
        .length,
      rejected: deletionRequests.filter((item) => item.status === 'rejected')
        .length,
    }),
    [deletionRequests],
  )

  const userPosts = selected
    ? posts.filter((post) => post.authorId === selected.userId)
    : []
  const commentCount = userPosts.reduce(
    (total, post) => total + post.commentCount,
    0,
  )
  const moderationEvents = selected
    ? securityEvents.filter(
        (event) =>
          event.targetId === selected.userId ||
          event.targetName === selected.snapshot.name,
      )
    : []

  const applyDecision = () => {
    if (!selected || !decision) return
    if (note.trim().length < 10) {
      setError('অন্তত ১০ অক্ষরের রিভিউ নোট লিখুন।')
      return
    }
    if (decision === 'approve') {
      approveDeletion(selected.id, note)
    } else {
      rejectDeletion(selected.id, note)
    }
    setDecision(null)
    setNote('')
    setError(null)
  }

  return (
    <SecurityShell
      title="Trust-Draft Vault"
      description="অ্যাকাউন্ট ডিলিট রিকোয়েস্ট, রিভিউ নোট ও অডিট স্ন্যাপশট। সরাসরি স্থায়ী ডিলিট নয় — আগে ম্যানুয়াল রিভিউ।"
      actions={
        <Badge tone={counts.pending > 0 ? 'warning' : 'success'}>
          <Archive className="size-3.5" /> {counts.pending} pending
        </Badge>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Pending review"
          value={counts.pending}
          icon={Clock}
          tone="warning"
          hint="সিদ্ধান্তের অপেক্ষায়"
        />
        <StatCard
          label="Deletion approved"
          value={counts.approved}
          icon={Trash2}
          tone="danger"
          hint="Snapshot সংরক্ষিত"
        />
        <StatCard
          label="Deletion rejected"
          value={counts.rejected}
          icon={XCircle}
          tone="info"
          hint="অ্যাকাউন্ট সক্রিয়"
        />
        <StatCard
          label="Audit records"
          value={securityEvents.length}
          icon={History}
          tone="brand"
          hint="Append-only log"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[0.72fr_1.28fr]">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Archive className="size-4 text-[#8ab4f8]" /> Deletion requests
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 pt-3">
            {deletionRequests.length === 0 ? (
              <div className="rounded-control border border-dashed border-line px-4 py-10 text-center">
                <Archive className="mx-auto size-6 text-ink-subtle" />
                <p className="mt-2 text-sm font-semibold text-ink">
                  কোনো ডিলিট রিকোয়েস্ট নেই
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  ইউজার Settings → Delete Account থেকে রিকোয়েস্ট করলে এখানে
                  দেখা যাবে।
                </p>
                <Link
                  to="/settings/delete-account"
                  className={buttonClasses({
                    variant: 'outline',
                    size: 'sm',
                    className: 'mt-4',
                  })}
                >
                  Delete Account পেজ দেখো
                </Link>
              </div>
            ) : (
              deletionRequests.map((request) => {
                const active = selected?.id === request.id
                return (
                  <button
                    key={request.id}
                    type="button"
                    onClick={() => setSelectedId(request.id)}
                    className={
                      active
                        ? 'w-full cursor-pointer rounded-control border border-brand/40 bg-brand-soft/50 px-3.5 py-3 text-left'
                        : 'w-full cursor-pointer rounded-control border border-line/60 bg-surface-raised px-3.5 py-3 text-left transition-colors hover:border-line hover:bg-surface-hover'
                    }
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <Avatar name={request.snapshot.name} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink">
                            {request.snapshot.name}
                          </p>
                          <p className="truncate text-[11px] text-ink-subtle">
                            {request.snapshot.email}
                          </p>
                        </div>
                      </div>
                      <Badge tone={deletionTone[request.status]}>
                        {DELETION_STATUS_LABEL[request.status]}
                      </Badge>
                    </div>
                    <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-ink-muted">
                      {request.reason}
                    </p>
                    <p className="mt-2 flex items-center gap-1 text-[11px] text-ink-subtle">
                      <Clock className="size-3" />
                      {formatRelativeTime(request.createdAt)}
                    </p>
                  </button>
                )
              })
            )}
          </CardContent>
        </Card>

        {selected ? (
          <div className="space-y-4">
            <Card>
              <CardContent className="space-y-4 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <Avatar name={selected.snapshot.name} size="lg" />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold text-ink">
                          {selected.snapshot.name}
                        </h2>
                        <Badge tone={deletionTone[selected.status]}>
                          {DELETION_STATUS_LABEL[selected.status]}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-ink-subtle">
                        Trust-Draft ID · {selected.id}
                      </p>
                      <p className="mt-1 text-xs text-ink-muted">
                        রিকোয়েস্ট {formatDateTime(selected.createdAt)}
                      </p>
                    </div>
                  </div>
                  <Link
                    to={`/admin/users/${selected.userId}/audit`}
                    className={buttonClasses({ variant: 'outline', size: 'sm' })}
                  >
                    <UserRound className="size-3.5" /> User audit
                  </Link>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {[
                    ['Account created', formatDate(selected.snapshot.createdAt)],
                    ['Account status', STATUS_LABEL[selected.snapshot.status]],
                    ['Verification', 'Approved identity'],
                    ['Role', ROLE_LABEL[selected.snapshot.role]],
                    ['Previous email', selected.snapshot.email],
                    ['Previous phone', selected.snapshot.phone],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-control bg-surface-raised px-3 py-2.5"
                    >
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
                        {label}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-ink">{value}</p>
                    </div>
                  ))}
                </div>

                <div className="rounded-control border border-warning/25 bg-warning-soft/50 px-3.5 py-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#ffd166]">
                    <FileText className="size-3.5" /> Reason for deletion
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                    {selected.reason}
                  </p>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-3 sm:grid-cols-3">
              <Card>
                <CardContent className="p-4">
                  <p className="text-xl font-bold text-ink">{userPosts.length}</p>
                  <p className="mt-1 text-[11px] text-ink-muted">Post references</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-xl font-bold text-ink">{commentCount}</p>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    Comment references
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-xl font-bold text-ink">
                    {moderationEvents.length}
                  </p>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    Moderation events
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <MessageSquare className="size-4 text-[#8ab4f8]" /> Related
                  content & history
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-3">
                {userPosts.length === 0 ? (
                  <p className="rounded-control border border-dashed border-line px-3 py-6 text-center text-xs text-ink-muted">
                    এই সদস্যের কোনো পোস্ট পাওয়া যায়নি।
                  </p>
                ) : (
                  userPosts.slice(0, 4).map((post) => (
                    <div
                      key={post.id}
                      className="flex items-start justify-between gap-3 rounded-control bg-surface-raised px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-ink">
                          {post.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-ink-subtle">
                          {VISIBILITY_LABEL[post.visibility]} ·{' '}
                          {formatRelativeTime(post.createdAt)}
                        </p>
                      </div>
                      <Badge tone="outline" className="shrink-0">
                        {post.likeCount} likes · {post.commentCount} comments
                      </Badge>
                    </div>
                  ))
                )}

                <div className="flex items-start gap-2 rounded-control border border-line/60 px-3 py-2.5">
                  <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-[#7ee2a0]" />
                  <p className="text-[11px] leading-relaxed text-ink-muted">
                    {moderationEvents.length > 0
                      ? `${moderationEvents.length}টি security event সংরক্ষিত আছে।`
                      : 'এই সদস্যের বিরুদ্ধে কোনো moderation history নেই।'}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <ShieldAlert className="size-4 text-[#ffd166]" /> Admin decision
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-3">
                {selected.status === 'pending' ? (
                  <>
                    <div>
                      <label
                        htmlFor="vault-note"
                        className="text-xs font-medium text-ink"
                      >
                        Review notes
                      </label>
                      <Textarea
                        id="vault-note"
                        value={note}
                        onChange={(event) => {
                          setNote(event.target.value)
                          setError(null)
                        }}
                        placeholder="ডিলিট রিকোয়েস্টের কারণ, পোস্ট/কমেন্ট রিভিউ এবং সিদ্ধান্তের ব্যাখ্যা লিখুন..."
                        className="mt-1.5 min-h-24 text-xs"
                      />
                    </div>
                    {error ? (
                      <p className="rounded-control bg-danger-soft px-3 py-2 text-xs text-[#ff9aa9]">
                        {error}
                      </p>
                    ) : null}
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Button
                        variant="danger"
                        className="flex-1"
                        onClick={() => {
                          setError(null)
                          setDecision('approve')
                        }}
                      >
                        <Trash2 className="size-4" /> Deletion approve
                      </Button>
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => {
                          setError(null)
                          setDecision('reject')
                        }}
                      >
                        <XCircle className="size-4" /> Reject
                      </Button>
                    </div>
                  </>
                ) : (
                  <div
                    className={
                      selected.status === 'approved'
                        ? 'flex items-start gap-2 rounded-control bg-success-soft/50 px-3.5 py-3 text-xs text-[#7ee2a0]'
                        : 'flex items-start gap-2 rounded-control bg-[#123a3a] px-3.5 py-3 text-xs text-[#5eead4]'
                    }
                  >
                    {selected.status === 'approved' ? (
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                    ) : (
                      <XCircle className="mt-0.5 size-4 shrink-0" />
                    )}
                    <div>
                      <p className="font-semibold">
                        {selected.status === 'approved'
                          ? 'Deletion approved'
                          : 'Deletion rejected'}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed opacity-90">
                        সিদ্ধান্ত {formatDateTime(selected.decidedAt)}। Trust-Draft
                        snapshot সংরক্ষিত আছে।
                      </p>
                      {selected.reviewNote ? (
                        <div className="mt-2 border-t border-current/20 pt-2">
                          <p className="text-[10px] uppercase opacity-80">
                            Review note
                          </p>
                          <p className="mt-0.5 leading-relaxed">
                            {selected.reviewNote}
                          </p>
                          {selected.decidedBy ? (
                            <p className="mt-1 text-[10px] opacity-80">
                              {selected.decidedBy}
                            </p>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-2 rounded-control bg-canvas/60 px-3 py-2.5">
                  <Lock className="mt-0.5 size-3.5 shrink-0 text-ink-subtle" />
                  <p className="text-[11px] leading-relaxed text-ink-subtle">
                    অনুমোদনের পর অ্যাকাউন্ট ও সেশন বাতিল হবে; আইনসম্মত অডিট
                    রেকর্ড ছাড়া NID/Passport ফাইল দীর্ঘদিন রাখা যাবে না।
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <Card>
            <CardContent className="grid min-h-[18rem] place-items-center p-8 text-center">
              <div>
                <Archive className="mx-auto size-8 text-ink-subtle" />
                <p className="mt-3 text-sm font-semibold text-ink">
                  একটি রিকোয়েস্ট নির্বাচন করুন
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  বাঁ দিকের তালিকা থেকে Trust-Draft রেকর্ড খুলুন।
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="rounded-card border border-line/70 bg-surface p-4 text-xs leading-relaxed text-ink-muted">
        <p className="flex items-start gap-2">
          <CalendarDays className="mt-0.5 size-4 shrink-0 text-[#8ab4f8]" />
          <span>
            <span className="font-semibold text-ink">Retention reminder:</span>{' '}
            Trust-Draft ভল্ট কোনো অনির্দিষ্টকালীন NID আর্কাইভ নয়। শুধু আইনসম্মত
            ও প্রয়োজনীয় অডিট রেকর্ড রাখুন; ব্যক্তিগত ডকুমেন্ট retention period
            শেষে securely delete করুন।{' '}
            <Link to="/admin/security/audit" className="text-[#8ab4f8] hover:underline">
              Audit policy দেখো <ArrowRight className="inline size-3" />
            </Link>
          </span>
        </p>
      </div>

      <Modal
        open={decision !== null}
        onClose={() => setDecision(null)}
        title={
          decision === 'approve'
            ? 'Account deletion approve করবে?'
            : 'Deletion request reject করবে?'
        }
        description={
          decision === 'approve'
            ? 'অ্যাকাউন্টটি active কমিউনিটি থেকে সরানো হবে এবং Trust-Draft snapshot সংরক্ষিত থাকবে। এই কাজটি ফিরিয়ে নেওয়া যাবে না।'
            : 'অ্যাকাউন্টটি সক্রিয় থাকবে এবং ইউজারকে কারণ জানানো হবে।'
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setDecision(null)}>
              বাতিল
            </Button>
            <Button
              variant={decision === 'approve' ? 'danger' : 'outline'}
              onClick={applyDecision}
            >
              {decision === 'approve' ? (
                <>
                  <Trash2 className="size-4" /> Approve deletion
                </>
              ) : (
                <>
                  <XCircle className="size-4" /> Reject
                </>
              )}
            </Button>
          </>
        }
      >
        <div className="space-y-2 rounded-control bg-surface-raised px-3.5 py-3 text-xs text-ink-muted">
          <p className="font-medium text-ink">{selected?.snapshot.name}</p>
          <p>{selected?.reason}</p>
          {error ? (
            <p className="rounded-control bg-danger-soft px-3 py-2 text-[#ff9aa9]">
              {error}
            </p>
          ) : null}
        </div>
      </Modal>
    </SecurityShell>
  )
}

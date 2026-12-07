import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Filter,
  Search,
  ShieldAlert,
  UserRoundX,
  Users,
  XCircle,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { SecurityShell } from '@/components/security/SecurityShell'
import { StatCard } from '@/components/security/StatCard'
import { ReviewBadge } from '@/components/security/ReviewBadge'
import { ApplicantBadge } from '@/components/security/ApplicantBadge'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { buttonClasses } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  applicationCode,
  docTypeLabel,
  formatDateTime,
  maskPhone,
  reviewStateOf,
} from '@/lib/security'
import { cn } from '@/lib/utils'
import type { VerificationReviewState } from '@/types'

type FilterId = 'all' | VerificationReviewState

const filters: Array<{ id: FilterId; label: string }> = [
  { id: 'all', label: 'সব আবেদন' },
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'resubmission', label: 'Resubmission' },
]

export default function VerificationCenterPage() {
  const { requests, accounts } = useAuth()
  const [params] = useSearchParams()
  const initial = params.get('filter') as FilterId | null
  const [filter, setFilter] = useState<FilterId>(
    initial && filters.some((item) => item.id === initial) ? initial : 'all',
  )
  const [query, setQuery] = useState('')
  const [showPhones, setShowPhones] = useState(false)

  const counts = useMemo(() => {
    const result: Record<FilterId, number> = {
      all: requests.length,
      pending: 0,
      approved: 0,
      rejected: 0,
      resubmission: 0,
    }
    for (const request of requests) {
      result[reviewStateOf(request)] += 1
    }
    return result
  }, [requests])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return requests
      .filter((request) =>
        filter === 'all' ? true : reviewStateOf(request) === filter,
      )
      .filter((request) => {
        if (!needle) return true
        return [
          request.name,
          request.email,
          request.phone,
          applicationCode(request.id),
        ]
          .join(' ')
          .toLowerCase()
          .includes(needle)
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
  }, [filter, query, requests])

  const pending = counts.pending
  const approved = accounts.filter((item) => item.status === 'approved').length
  const rejected = counts.rejected
  const suspended = accounts.filter((item) => item.status === 'suspended').length

  return (
    <SecurityShell
      title="Verification Center"
      description="প্রতিটি আবেদন ম্যানুয়ালি যাচাই করুন। Approve না করা পর্যন্ত আবেদনকারী কমিউনিটি ফিডে প্রবেশ করতে পারবে না।"
      actions={
        <Badge tone="warning">
          <ShieldAlert className="size-3.5" /> {pending} awaiting review
        </Badge>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Total applications"
          value={requests.length}
          icon={Users}
          tone="brand"
        />
        <StatCard
          label="Pending"
          value={pending}
          icon={Clock}
          tone="warning"
          hint="ম্যানুয়াল যাচাই দরকার"
        />
        <StatCard
          label="Approved"
          value={approved}
          icon={CheckCircle2}
          tone="success"
          hint="সক্রিয় কমিউনিটি সদস্য"
        />
        <StatCard
          label="Rejected"
          value={rejected}
          icon={UserRoundX}
          tone="danger"
          hint={`${suspended} suspended account`}
        />
      </div>

      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative min-w-0 flex-1 lg:max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="নাম, Application ID, ফোন বা ইমেইল খুঁজুন"
                aria-label="আবেদন খুঁজুন"
                className="h-10 w-full rounded-control border border-line bg-surface-raised pl-9 pr-3 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-ink-subtle">
                <Filter className="size-3.5" />
                {visible.length} ফলাফল
              </span>
              <button
                type="button"
                onClick={() => setShowPhones((current) => !current)}
                className={cn(
                  'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors',
                  showPhones
                    ? 'border-warning/40 bg-warning-soft text-[#ffd166]'
                    : 'border-line text-ink-muted hover:bg-surface-hover',
                )}
              >
                {showPhones ? (
                  <EyeOff className="size-3.5" />
                ) : (
                  <Eye className="size-3.5" />
                )}
                {showPhones ? 'ফোন লুকাও' : 'ফোন দেখাও'}
              </button>
            </div>
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={cn(
                  'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
                  filter === item.id
                    ? 'bg-brand text-white'
                    : 'bg-surface-raised text-ink-muted hover:bg-surface-hover hover:text-ink',
                )}
              >
                {item.label}
                <span
                  className={cn(
                    'rounded-full px-1.5 text-[10px]',
                    filter === item.id
                      ? 'bg-white/20 text-white'
                      : 'bg-canvas/60 text-ink-subtle',
                  )}
                >
                  {counts[item.id]}
                </span>
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <div className="rounded-control border border-dashed border-line px-4 py-12 text-center">
              <span className="mx-auto grid size-12 place-items-center rounded-full bg-surface-hover text-ink-subtle">
                <Search className="size-5" />
              </span>
              <p className="mt-3 text-sm font-semibold text-ink">
                কোনো আবেদন পাওয়া যায়নি
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                ফিল্টার বা সার্চ বদলে আবার চেষ্টা করুন।
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilter('all')
                  setQuery('')
                }}
                className="mt-4 cursor-pointer text-xs font-semibold text-[#8ab4f8] hover:underline"
              >
                সব ফিল্টার রিসেট করো
              </button>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-line/70 text-[11px] uppercase tracking-wide text-ink-subtle">
                      <th className="pb-2.5 font-medium">আবেদনকারী</th>
                      <th className="pb-2.5 font-medium">Application</th>
                      <th className="pb-2.5 font-medium">Document</th>
                      <th className="pb-2.5 font-medium">জমা</th>
                      <th className="pb-2.5 font-medium">Status</th>
                      <th className="pb-2.5 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/60">
                    {visible.map((request) => (
                      <tr key={request.id} className="group">
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={request.name} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate font-medium text-ink">
                                {request.name}
                              </p>
                              <p className="truncate text-xs text-ink-subtle">
                                {request.email}
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] text-ink-subtle">
                                {showPhones
                                  ? request.phone
                                  : maskPhone(request.phone)}
                              </p>
                              <ApplicantBadge request={request} className="mt-1.5" />
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-3 font-mono text-xs text-ink-muted">
                          {applicationCode(request.id)}
                        </td>
                        <td className="py-3 pr-3">
                          <Badge tone="outline">
                            {docTypeLabel(request.docType)}
                          </Badge>
                        </td>
                        <td className="py-3 pr-3 text-xs text-ink-muted">
                          {formatDateTime(request.createdAt)}
                        </td>
                        <td className="py-3 pr-3">
                          <ReviewBadge request={request} />
                        </td>
                        <td className="py-3 text-right">
                          <Link
                            to={`/admin/security/verification/${request.id}`}
                            className={buttonClasses({
                              variant: 'outline',
                              size: 'sm',
                            })}
                          >
                            রিভিউ করো
                            <ArrowRight className="size-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 gap-2.5 md:hidden">
                {visible.map((request) => (
                  <Link
                    key={request.id}
                    to={`/admin/security/verification/${request.id}`}
                    className="min-w-0 overflow-hidden rounded-control border border-line/70 bg-surface-raised p-3.5 transition-colors hover:border-brand/40"
                  >
                    <div className="flex min-w-0 items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-1 items-start gap-2.5">
                        <Avatar name={request.name} size="sm" className="shrink-0" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink">
                            {request.name}
                          </p>
                          <p className="truncate text-xs text-ink-subtle">
                            {applicationCode(request.id)}
                          </p>
                        </div>
                      </div>
                      <ReviewBadge request={request} />
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-ink-subtle">
                      <Badge tone="outline">
                        {docTypeLabel(request.docType)}
                      </Badge>
                      <ApplicantBadge request={request} />
                      <span>{formatDateTime(request.createdAt)}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </>
          )}

          {filter === 'rejected' && counts.rejected > 0 ? (
            <p className="flex items-start gap-2 rounded-control bg-danger-soft/50 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#ff9aa9]">
              <XCircle className="mt-0.5 size-3.5 shrink-0" />
              Rejected আবেদনে কারণ ও রিভিউ নোট সংরক্ষিত থাকে, যাতে প্রয়োজনে
              resubmission দেওয়া যায়।
            </p>
          ) : null}
        </CardContent>
      </Card>
    </SecurityShell>
  )
}

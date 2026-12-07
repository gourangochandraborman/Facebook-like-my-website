import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileCheck2,
  IdCard,
  Lock,
  Mail,
  Phone,
  RefreshCcw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { SecurityShell } from '@/components/security/SecurityShell'
import { SecurePreview } from '@/components/security/SecurePreview'
import { ReviewBadge } from '@/components/security/ReviewBadge'
import { ApplicantBadge } from '@/components/security/ApplicantBadge'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button, buttonClasses } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import {
  applicationCode,
  docTypeLabel,
  formatDate,
  formatDateTime,
  maskNid,
  maskPhone,
  reviewStateOf,
} from '@/lib/security'
import { cn, formatRelativeTime } from '@/lib/utils'
import { STATUS_LABEL } from '@/types'

type Decision = 'approve' | 'reject' | 'resubmission'

const checklistItems = [
  {
    id: 'document',
    label: 'ডকুমেন্টের ছবি স্পষ্ট ও সম্পূর্ণ',
    hint: 'NID/Passport-এর সামনে-পেছনের অংশ পড়া যাচ্ছে।',
  },
  {
    id: 'face',
    label: 'ভিডিওতে মুখ ডকুমেন্টের ছবির সাথে মিলে',
    hint: '৩০ সেকেন্ডের ভিডিওতে ব্যক্তির পরিচয় নিশ্চিত হয়েছে।',
  },
  {
    id: 'details',
    label: 'নাম, NID নম্বর ও মোবাইল তথ্য মিলে',
    hint: 'আবেদনে দেওয়া তথ্য এবং ডকুমেন্টের তথ্য একই।',
  },
  {
    id: 'consent',
    label: 'Consent ও Privacy Policy গ্রহণ করা হয়েছে',
    hint: 'আবেদনকারী স্বেচ্ছায় যাচাইয়ের অনুমতি দিয়েছেন।',
  },
] as const

type ChecklistId = (typeof checklistItems)[number]['id']

export default function ApplicantReviewPage() {
  const { requestId } = useParams<{ requestId: string }>()
  const navigate = useNavigate()
  const {
    requests,
    approveRequest,
    rejectRequest,
    requestResubmission,
  } = useAuth()

  const request = requests.find((item) => item.id === requestId)
  const [checks, setChecks] = useState<Record<ChecklistId, boolean>>({
    document: false,
    face: false,
    details: false,
    consent: false,
  })
  const [notes, setNotes] = useState(request?.reviewNote ?? '')
  const [decision, setDecision] = useState<Decision | null>(null)
  const [decisionNote, setDecisionNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<Decision | null>(null)

  const allChecked = checklistItems.every((item) => checks[item.id])
  const state = request ? reviewStateOf(request) : 'pending'
  const readOnly = state === 'approved'

  const toggleCheck = (id: ChecklistId) => {
    setChecks((current) => ({ ...current, [id]: !current[id] }))
  }

  const openDecision = (next: Decision) => {
    setError(null)
    setDecisionNote(notes)
    setDecision(next)
  }

  const confirmDecision = () => {
    if (!request || !decision) return

    if (decision === 'approve') {
      if (!allChecked) {
        setError('Approve করার আগে চারটি checklist সম্পূর্ণ করুন।')
        return
      }
      approveRequest(request.id, notes)
      setDone('approve')
      setDecision(null)
      return
    }

    if (decisionNote.trim().length < 10) {
      setError('অন্তত ১০ অক্ষরের কারণ বা নির্দেশনা লিখুন।')
      return
    }

    if (decision === 'reject') {
      rejectRequest(request.id, decisionNote.trim())
      setDone('reject')
    } else {
      requestResubmission(request.id, decisionNote.trim())
      setDone('resubmission')
    }
    setDecision(null)
  }

  if (!request) {
    return (
      <SecurityShell
        title="Applicant Review"
        description="আবেদনকারীর পরিচয়, ডকুমেন্ট, ভিডিও ও consent এক জায়গায় যাচাই করুন।"
      >
        <Card>
          <CardContent className="space-y-4 p-8 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-surface-hover text-ink-subtle">
              <ShieldAlert className="size-5" />
            </span>
            <div>
              <p className="text-base font-semibold text-ink">
                আবেদনটি পাওয়া যায়নি
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                এটি মুছে ফেলা হয়েছে অথবা লিংকটি ভুল।
              </p>
            </div>
            <Link
              to="/admin/security/verification"
              className={buttonClasses({ variant: 'outline', size: 'md' })}
            >
              <ArrowLeft className="size-4" /> Verification Queue
            </Link>
          </CardContent>
        </Card>
      </SecurityShell>
    )
  }

  if (done) {
    const copy = {
      approve: {
        title: 'আবেদন অনুমোদিত হয়েছে',
        body: 'অ্যাকাউন্টটি ACTIVE হয়েছে এবং কমিউনিটি অ্যাক্সেস দেওয়া হয়েছে। সিদ্ধান্তটি Security Audit Log-এ রেকর্ড হয়েছে।',
        tone: 'success' as const,
        icon: CheckCircle2,
      },
      reject: {
        title: 'আবেদন বাতিল হয়েছে',
        body: 'কারণটি সংরক্ষণ করা হয়েছে। আবেদনকারীকে জানানোর নোটিফিকেশন ব্যাকএন্ড যুক্ত হলে যাবে।',
        tone: 'danger' as const,
        icon: XCircle,
      },
      resubmission: {
        title: 'Resubmission চাওয়া হয়েছে',
        body: 'আবেদনটি Pending অবস্থায় ফিরেছে। আবেদনকারী নতুন ডকুমেন্ট/ভিডিও দিয়ে আবার জমা দিতে পারবে।',
        tone: 'info' as const,
        icon: RefreshCcw,
      },
    }[done]
    const Icon = copy.icon

    return (
      <SecurityShell
        title="Decision recorded"
        description="সিদ্ধান্তটি সংরক্ষণ করা হয়েছে এবং audit trail-এ যোগ হয়েছে।"
      >
        <Card>
          <CardContent className="space-y-5 p-8 text-center">
            <span
              className={cn(
                'mx-auto grid size-14 place-items-center rounded-full',
                done === 'approve' && 'bg-success-soft text-[#7ee2a0]',
                done === 'reject' && 'bg-danger-soft text-[#ff9aa9]',
                done === 'resubmission' && 'bg-[#123a3a] text-[#5eead4]',
              )}
            >
              <Icon className="size-6" />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-ink">{copy.title}</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
                {copy.body}
              </p>
              <Badge tone={copy.tone} className="mt-3">
                {request.name} · {applicationCode(request.id)}
              </Badge>
            </div>
            <div className="flex flex-col justify-center gap-2 sm:flex-row">
              <Button
                variant="outline"
                onClick={() => navigate('/admin/security/verification')}
              >
                <ArrowLeft className="size-4" /> Verification Queue
              </Button>
              <Button onClick={() => navigate('/admin/security/audit')}>
                <ShieldCheck className="size-4" /> Security Log দেখো
              </Button>
            </div>
          </CardContent>
        </Card>
      </SecurityShell>
    )
  }

  return (
    <SecurityShell
      title="Applicant Review"
      description="ডকুমেন্ট, ৩০ সেকেন্ডের পরিচয় ভিডিও এবং consent একসাথে যাচাই করে সিদ্ধান্ত দিন।"
      actions={<ReviewBadge request={request} />}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/security/verification"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-3.5" /> Verification Queue
        </Link>
        <p className="font-mono text-xs text-ink-subtle">
          {applicationCode(request.id)}
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.45fr_0.85fr]">
        <div className="space-y-4">
          <Card>
            <CardContent className="p-5">
              <div className="flex flex-wrap items-start gap-4">
                <Avatar name={request.name} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold tracking-tight text-ink">
                      {request.name}
                    </h2>
                    <Badge tone={request.status === 'pending' ? 'warning' : 'success'}>
                      {STATUS_LABEL[request.status]}
                    </Badge>
                    <ApplicantBadge request={request} />
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    জমা দিয়েছেন {formatRelativeTime(request.createdAt)} ·{' '}
                    {formatDateTime(request.createdAt)}
                  </p>
                  <div className="mt-3 grid gap-2 text-xs text-ink-muted sm:grid-cols-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <Mail className="size-3.5 shrink-0 text-ink-subtle" />
                      <span className="truncate">{request.email}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <Phone className="size-3.5 text-ink-subtle" />
                      {maskPhone(request.phone)}
                    </span>
                    <span className="flex items-center gap-2">
                      <IdCard className="size-3.5 text-ink-subtle" />
                      {docTypeLabel(request.docType)} · {maskNid(request.nidNumber)}
                    </span>
                    <span className="flex items-center gap-2">
                      <CalendarDays className="size-3.5 text-ink-subtle" />
                      Application {formatDate(request.createdAt)}
                    </span>
                  </div>
                </div>
              </div>

              {request.message ? (
                <p className="mt-4 rounded-control border border-line/70 bg-surface-raised px-3.5 py-3 text-xs leading-relaxed text-ink-muted">
                  “{request.message}”
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <FileCheck2 className="size-4 text-[#8ab4f8]" />
                Identity documents
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 pt-3 sm:grid-cols-2">
              {request.docType === 'passport' ? (
                <div className="sm:col-span-2">
                  <SecurePreview
                    label="Passport image"
                    fileName={request.passportFileName}
                  />
                </div>
              ) : (
                <>
                  <SecurePreview
                    label="NID front"
                    fileName={request.nidFrontFileName ?? request.passportFileName}
                  />
                  <SecurePreview
                    label="NID back"
                    fileName={request.nidBackFileName}
                  />
                </>
              )}
              <div className="sm:col-span-2">
                <SecurePreview
                  label="30-second identity video"
                  fileName={request.videoFileName}
                  kind="video"
                  durationSeconds={request.videoDurationSeconds}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <ShieldCheck className="size-4 text-[#7ee2a0]" />
                Consent & declaration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-3">
              <div className="flex items-start gap-2.5 rounded-control bg-surface-raised px-3.5 py-3">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#7ee2a0]" />
                <div>
                  <p className="text-xs font-medium text-ink">
                    Privacy Policy ও Verification Consent
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">
                    পরিচয় যাচাইয়ের জন্য তথ্য দেওয়ার অনুমতি ·{' '}
                    {formatDateTime(request.consentAt ?? request.createdAt)}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-control bg-surface-raised px-3.5 py-3">
                <Lock className="mt-0.5 size-4 shrink-0 text-[#5eead4]" />
                <div>
                  <p className="text-xs font-medium text-ink">
                    ডকুমেন্ট শুধু অনুমোদিত অ্যাডমিন দেখতে পারবেন
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">
                    Public URL নেই; signed URL ও access log ব্যাকএন্ডে যুক্ত হবে।
                  </p>
                </div>
              </div>
              {request.reviewNote ? (
                <div className="rounded-control border border-line/70 px-3.5 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">
                    Previous review note
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    {request.reviewNote}
                  </p>
                  <p className="mt-1.5 text-[11px] text-ink-subtle">
                    {request.reviewedBy ?? 'Admin'} ·{' '}
                    {formatDateTime(request.reviewedAt)}
                  </p>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 lg:sticky lg:top-4 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <BadgeCheck className="size-4 text-[#5eead4]" />
                Admin review checklist
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-3">
              {checklistItems.map((item) => (
                <label
                  key={item.id}
                  className={cn(
                    'flex cursor-pointer items-start gap-2.5 rounded-control border px-3 py-2.5 transition-colors',
                    checks[item.id]
                      ? 'border-success/30 bg-success-soft/40'
                      : 'border-line/60 bg-surface-raised hover:border-line',
                  )}
                >
                  <input
                    type="checkbox"
                    checked={checks[item.id]}
                    onChange={() => toggleCheck(item.id)}
                    disabled={readOnly}
                    className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[#1877f2] disabled:cursor-not-allowed"
                  />
                  <span>
                    <span className="block text-xs font-medium text-ink">
                      {item.label}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-ink-subtle">
                      {item.hint}
                    </span>
                  </span>
                </label>
              ))}

              <div className="pt-1">
                <label
                  htmlFor="review-notes"
                  className="text-xs font-medium text-ink"
                >
                  Admin review notes
                </label>
                <Textarea
                  id="review-notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="পরিচয় যাচাই, তথ্যের মিল এবং সিদ্ধান্তের কারণ লিখুন..."
                  className="mt-1.5 min-h-24 text-xs"
                  disabled={readOnly}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-2 p-4">
              {readOnly ? (
                <div className="rounded-control bg-success-soft/50 px-3.5 py-3 text-xs leading-relaxed text-[#7ee2a0]">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="size-3.5" /> এই আবেদন আগেই অনুমোদিত
                  </p>
                  <p className="mt-1 text-[11px] opacity-90">
                    নতুন সিদ্ধান্ত নেওয়ার আগে অ্যাকাউন্ট স্ট্যাটাস পরিবর্তন করতে হবে।
                  </p>
                </div>
              ) : (
                <>
                  <Button
                    variant="success"
                    className="w-full"
                    disabled={!allChecked}
                    onClick={() => openDecision('approve')}
                  >
                    <UserCheck className="size-4" /> Approve application
                  </Button>
                  {!allChecked ? (
                    <p className="text-center text-[11px] text-ink-subtle">
                      Approve করতে চারটি checklist সম্পূর্ণ করুন।
                    </p>
                  ) : null}
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => openDecision('resubmission')}
                  >
                    <RefreshCcw className="size-4" /> Request resubmission
                  </Button>
                  <Button
                    variant="danger"
                    className="w-full"
                    onClick={() => openDecision('reject')}
                  >
                    <XCircle className="size-4" /> Reject application
                  </Button>
                </>
              )}
              <p className="pt-1 text-[11px] leading-relaxed text-ink-subtle">
                প্রতিটি সিদ্ধান্ত Owner/Admin নাম ও সময়সহ Security Audit Log-এ
                সংরক্ষিত হবে।
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <Modal
        open={decision !== null}
        onClose={() => setDecision(null)}
        title={
          decision === 'approve'
            ? 'আবেদন Approve করবে?'
            : decision === 'reject'
              ? 'আবেদন Reject করবে?'
              : 'Resubmission চাইবে?'
        }
        description={
          decision === 'approve'
            ? 'অনুমোদনের পর অ্যাকাউন্ট ACTIVE হবে এবং কমিউনিটি অ্যাক্সেস পাবে। এই কাজটি ফিরিয়ে নেওয়া যাবে না।'
            : decision === 'reject'
              ? 'Reject করলে কারণ আবেদনকারীকে জানানো হবে। অন্তত ১০ অক্ষরের কারণ লিখুন।'
              : 'কী সংশোধন করতে হবে তা স্পষ্টভাবে লিখুন। আবেদনটি Pending অবস্থায় ফিরে যাবে।'
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setDecision(null)}>
              বাতিল
            </Button>
            <Button
              variant={
                decision === 'approve'
                  ? 'success'
                  : decision === 'reject'
                    ? 'danger'
                    : 'primary'
              }
              onClick={confirmDecision}
            >
              {decision === 'approve' ? (
                <>
                  <UserCheck className="size-4" /> Approve
                </>
              ) : decision === 'reject' ? (
                <>
                  <XCircle className="size-4" /> Reject
                </>
              ) : (
                <>
                  <RefreshCcw className="size-4" /> পাঠাও
                </>
              )}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {decision !== 'approve' ? (
            <div>
              <label
                htmlFor="decision-note"
                className="text-xs font-medium text-ink"
              >
                কারণ / নির্দেশনা
              </label>
              <Textarea
                id="decision-note"
                value={decisionNote}
                onChange={(event) => {
                  setDecisionNote(event.target.value)
                  setError(null)
                }}
                placeholder="যেমন: ভিডিওতে মুখ স্পষ্ট নয়, ভালো আলোতে আবার জমা দিন..."
                className="mt-1.5 min-h-24 text-xs"
              />
            </div>
          ) : (
            <div className="rounded-control bg-surface-raised px-3.5 py-3 text-xs leading-relaxed text-ink-muted">
              <p className="font-medium text-ink">{request.name}</p>
              <p className="mt-0.5">{applicationCode(request.id)}</p>
              <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-ink-subtle">
                <Clock className="size-3" /> Submitted{' '}
                {formatDateTime(request.createdAt)}
              </p>
            </div>
          )}
          {error ? (
            <p className="flex items-start gap-2 rounded-control bg-danger-soft px-3 py-2 text-xs text-[#ff9aa9]">
              <ShieldAlert className="mt-0.5 size-3.5 shrink-0" /> {error}
            </p>
          ) : null}
        </div>
      </Modal>
    </SecurityShell>
  )
}

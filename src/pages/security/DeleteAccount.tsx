import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Archive,
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/badge'
import { Button, buttonClasses } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, Textarea } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { Modal } from '@/components/ui/modal'
import { formatDateTime } from '@/lib/security'

export default function DeleteAccountPage() {
  const { user, requestDeletion, deletionRequests } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [reason, setReason] = useState('')
  const [extra, setExtra] = useState('')
  const [agree, setAgree] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  const pending = deletionRequests.find(
    (request) => request.userId === user?.id && request.status === 'pending',
  )

  const submit = () => {
    setError(null)
    if (password.trim().length < 6) {
      setError('অ্যাকাউন্টের পাসওয়ার্ড দিয়ে পরিচয় নিশ্চিত করুন।')
      return
    }
    if (reason.trim().length < 10) {
      setError('ডিলিট করার কারণ অন্তত ১০ অক্ষরে লিখুন।')
      return
    }
    if (!agree) {
      setError('ডিলিট রিভিউ প্রক্রিয়া ও retention policy গ্রহণ করুন।')
      return
    }
    setConfirmOpen(true)
  }

  const confirm = async () => {
    setSubmitting(true)
    setError(null)
    try {
      await requestDeletion(
        extra.trim() ? `${reason.trim()} — ${extra.trim()}` : reason.trim(),
        password,
      )
      setPassword('')
      setConfirmOpen(false)
      setDone(true)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'রিকোয়েস্ট জমা হয়নি।')
      setConfirmOpen(false)
    } finally {
      setSubmitting(false)
    }
  }

  if (done || pending) {
    return (
      <AppShell>
        <div className="mx-auto max-w-3xl space-y-5">
          <Link
            to="/profile"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted transition-colors hover:text-ink"
          >
            <ArrowLeft className="size-3.5" /> Profile
          </Link>
          <Card>
            <CardContent className="space-y-5 p-8 text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-warning-soft text-[#ffd166]">
                <Clock className="size-6" />
              </span>
              <div>
                <h1 className="text-lg font-semibold text-ink">
                  Deletion request pending review
                </h1>
                <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-ink-muted">
                  আপনার অ্যাকাউন্ট এখনো মুছে ফেলা হয়নি। Owner/Admin রিভিউ করে
                  সিদ্ধান্ত দেবেন। এর মধ্যে আইনসম্মত ও প্রয়োজনীয় রেকর্ড
                  Trust-Draft Vault-এ সুরক্ষিত থাকবে।
                </p>
                {pending ? (
                  <div className="mx-auto mt-4 max-w-md rounded-control bg-surface-raised px-4 py-3 text-left">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
                      Request ID
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-ink">
                      {pending.id}
                    </p>
                    <p className="mt-2 text-[11px] text-ink-muted">
                      জমা {formatDateTime(pending.createdAt)}
                    </p>
                    <p className="mt-2 text-[11px] leading-relaxed text-ink-muted">
                      কারণ: {pending.reason}
                    </p>
                  </div>
                ) : null}
              </div>
              <div className="flex flex-col justify-center gap-2 sm:flex-row">
                <Button variant="outline" onClick={() => navigate('/profile')}>
                  Profile-এ ফিরে যাও
                </Button>
                <Button variant="ghost" onClick={() => navigate('/feed')}>
                  Feed দেখো
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-5">
        <Link
          to="/profile"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-3.5" /> Profile
        </Link>

        <div>
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#ff9aa9]">
            <ShieldAlert className="size-3.5" /> Account governance
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">
            অ্যাকাউন্ট ডিলিট রিকোয়েস্ট
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-muted">
            এটি তাৎক্ষণিক ডিলিট নয়। Owner/Admin আপনার প্রোফাইল, পোস্ট, কমেন্ট,
            রিপোর্ট ও অডিট হিস্ট্রি রিভিউ করার পর সিদ্ধান্ত দেবেন।
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Trash2 className="size-4 text-[#ff9aa9]" /> Deletion request form
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-3">
              <Field
                label="পাসওয়ার্ড দিয়ে নিশ্চিত করুন"
                htmlFor="delete-password"
                hint="আসল সিস্টেমে এখানে Supabase reauthentication হবে।"
              >
                <PasswordInput
                  id="delete-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setError(null)
                  }}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
              </Field>

              <Field
                label="ডিলিট করার কারণ"
                htmlFor="delete-reason"
                hint="অন্তত ১০ অক্ষর · এই কারণ Trust-Draft-এ সংরক্ষিত হবে।"
              >
                <Textarea
                  id="delete-reason"
                  value={reason}
                  onChange={(event) => {
                    setReason(event.target.value)
                    setError(null)
                  }}
                  placeholder="কেন অ্যাকাউন্ট ডিলিট করতে চান?"
                  className="min-h-24 text-sm"
                />
              </Field>

              <Field
                label="অতিরিক্ত ব্যাখ্যা (ঐচ্ছিক)"
                htmlFor="delete-extra"
              >
                <Textarea
                  id="delete-extra"
                  value={extra}
                  onChange={(event) => setExtra(event.target.value)}
                  placeholder="প্রয়োজনে অতিরিক্ত তথ্য..."
                  className="min-h-20 text-sm"
                />
              </Field>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-control border border-line/70 bg-surface-raised px-3.5 py-3">
                <input
                  type="checkbox"
                  checked={agree}
                  onChange={(event) => {
                    setAgree(event.target.checked)
                    setError(null)
                  }}
                  className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[#1877f2]"
                />
                <span className="text-[11px] leading-relaxed text-ink-muted">
                  আমি বুঝেছি যে অ্যাকাউন্ট সরাসরি মুছে যাবে না। রিভিউ শেষে
                  অনুমোদিত হলে সেশন বাতিল, ব্যক্তিগত তথ্য অপসারণ/অ্যানোনিমাইজ এবং
                  আইনসম্মত অডিট রেকর্ড সংরক্ষণ করা হবে।
                </span>
              </label>

              {error ? (
                <p className="flex items-start gap-2 rounded-control bg-danger-soft px-3.5 py-2.5 text-xs text-[#ff9aa9]">
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                  {error}
                </p>
              ) : null}

              <Button variant="danger" className="w-full" onClick={submit}>
                <Trash2 className="size-4" /> Deletion request জমা দাও
              </Button>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Archive className="size-4 text-[#8ab4f8]" /> What happens next
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-3">
                {[
                  {
                    icon: KeyRound,
                    title: '১. Reauthentication',
                    body: 'পাসওয়ার্ড/সেশন যাচাই করে রিকোয়েস্ট নিশ্চিত করা হয়।',
                  },
                  {
                    icon: Clock,
                    title: '২. Admin review',
                    body: 'প্রোফাইল, পোস্ট, কমেন্ট, রিপোর্ট ও অডিট হিস্ট্রি দেখা হয়।',
                  },
                  {
                    icon: ShieldCheck,
                    title: '৩. Trust-Draft snapshot',
                    body: 'আইনসম্মত ও প্রয়োজনীয় রেকর্ড সুরক্ষিত রাখা হয়।',
                  },
                  {
                    icon: Trash2,
                    title: '৪. Final deletion',
                    body: 'অনুমোদনের পর ব্যক্তিগত তথ্য মুছে/অ্যানোনিমাইজ করা হয়।',
                  },
                ].map((step) => (
                  <div key={step.title} className="flex items-start gap-2.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-raised text-[#8ab4f8]">
                      <step.icon className="size-3.5" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-ink">
                        {step.title}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">
                        {step.body}
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-3 p-4">
                <p className="flex items-center gap-2 text-xs font-semibold text-ink">
                  <Lock className="size-3.5 text-[#7ee2a0]" /> Data retention
                </p>
                <p className="text-[11px] leading-relaxed text-ink-muted">
                  NID/Passport ছবি বা পরিচয় ভিডিও অনির্দিষ্টকাল রাখা হবে না।
                  আইনসম্মত অডিট রেকর্ড আলাদা রাখা হবে, প্রযোজ্য Privacy Policy
                  অনুযায়ী।
                </p>
                <Link
                  to="/profile"
                  className={buttonClasses({ variant: 'outline', size: 'sm' })}
                >
                  Privacy notice দেখো
                </Link>
              </CardContent>
            </Card>

            <div className="flex items-start gap-2 rounded-control border border-line/60 bg-surface/60 px-3.5 py-3 text-[11px] leading-relaxed text-ink-subtle">
              <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-[#7ee2a0]" />
              <p>
                জমা দেওয়ার সাথে সাথেই অ্যাকাউন্ট মুছে যাবে না। Admin সিদ্ধান্তের
                আগে আপনার অ্যাক্সেস সীমিত হতে পারে, কিন্তু কাজের রেকর্ড হারাবে না।
              </p>
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Deletion request নিশ্চিত করবে?"
        description="রিকোয়েস্টটি Owner/Admin-এর কাছে যাবে। অনুমোদনের আগে অ্যাকাউন্ট স্থায়ীভাবে মুছে যাবে না।"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
              ফিরে যাও
            </Button>
            <Button variant="danger" onClick={confirm} disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> যাচাই হচ্ছে...
                </>
              ) : (
                <>
                  <Trash2 className="size-4" /> হ্যাঁ, জমা দাও
                </>
              )}
            </Button>
          </>
        }
      >
        <div className="space-y-2 rounded-control bg-surface-raised px-3.5 py-3 text-xs text-ink-muted">
          <p className="font-medium text-ink">{user?.name}</p>
          <p>{user?.email}</p>
          <p className="text-[11px] leading-relaxed">{reason}</p>
          <Badge tone="warning">Pending review</Badge>
        </div>
      </Modal>
    </AppShell>
  )
}

import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  Info,
  Lock,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { Badge } from '@/components/ui/badge'
import { Button, buttonClasses } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/input'
import {
  applicationCode,
  formatDateTime,
  REVIEW_LABEL,
  REVIEW_TONE,
  reviewStateOf,
} from '@/lib/security'
import type { ApplicationStatusResult } from '@/types'

export default function ApplicationStatusPage() {
  const { lookupApplicationStatus } = useAuth()
  const [reference, setReference] = useState('')
  const [phone, setPhone] = useState('')
  const [checked, setChecked] = useState(false)
  const [result, setResult] = useState<ApplicationStatusResult | null>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setResult(lookupApplicationStatus(reference, phone))
    setChecked(true)
  }

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="border-b border-line/60 bg-surface/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-brand text-sm font-black text-white">
              BTL
            </span>
            <span className="text-sm font-semibold tracking-tight text-ink">
              Best Time Learn
            </span>
          </Link>
          <Link
            to="/login"
            className="text-xs font-semibold text-ink-muted transition-colors hover:text-ink"
          >
            লগইন
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <Link
          to="/register"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-3.5" /> Registration
        </Link>

        <div className="mt-5 rounded-card border border-line/70 bg-surface p-5 shadow-card sm:p-7">
          <div className="max-w-xl">
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8ab4f8]">
              <BadgeCheck className="size-3.5" /> Application status
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">
              আবেদনের অবস্থা দেখুন
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Application ID এবং আবেদনে দেওয়া মোবাইল নম্বর দিন। নিরাপত্তার
              জন্য NID, পাসপোর্ট বা ভিডিও কখনো এই পেজে দেখানো হবে না।
            </p>
          </div>

          <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
            <Field label="Application ID" htmlFor="status-ref">
              <Input
                id="status-ref"
                value={reference}
                onChange={(event) => {
                  setReference(event.target.value)
                  setChecked(false)
                }}
                placeholder="BTL-2026-1001"
                autoComplete="off"
                required
              />
            </Field>
            <Field
              label="মোবাইল নম্বর"
              htmlFor="status-phone"
              hint="আবেদনে ব্যবহৃত নম্বর"
            >
              <Input
                id="status-phone"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value)
                  setChecked(false)
                }}
                placeholder="+8801XXXXXXXXX"
                inputMode="tel"
                autoComplete="tel"
                required
              />
            </Field>
            <div className="sm:col-span-2">
              <Button type="submit" className="w-full sm:w-auto">
                <Search className="size-4" /> স্ট্যাটাস দেখুন
              </Button>
            </div>
          </form>

          {checked ? (
            result ? (
              <StatusResult request={result} phone={phone} />
            ) : (
              <div className="mt-6 rounded-control border border-danger/25 bg-danger-soft/50 px-4 py-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-[#ff9aa9]">
                  <XCircle className="size-4" /> কোনো মিল পাওয়া যায়নি
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                  Application ID ও মোবাইল নম্বর ঠিক আছে কিনা দেখুন। তবু সমস্যা
                  হলে Owner/Admin-এর সাথে যোগাযোগ করুন।
                </p>
              </div>
            )
          ) : null}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {[
            {
              icon: Lock,
              title: 'Private by design',
              body: 'ডকুমেন্ট শুধু অনুমোদিত অ্যাডমিন দেখতে পারেন।',
            },
            {
              icon: Clock,
              title: 'Manual review',
              body: 'প্রতিটি আবেদন Owner/Admin নিজে যাচাই করেন।',
            },
            {
              icon: ShieldCheck,
              title: 'No auto-approval',
              body: 'অনুমোদন ছাড়া কেউ কমিউনিটি ফিডে ঢুকতে পারে না।',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-card border border-line/60 bg-surface/60 px-4 py-3"
            >
              <item.icon className="size-4 text-[#8ab4f8]" />
              <p className="mt-2 text-xs font-semibold text-ink">{item.title}</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">
                {item.body}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-start gap-2 rounded-control border border-line/60 bg-surface/50 px-4 py-3 text-[11px] leading-relaxed text-ink-subtle">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          <p>
            UI প্রিভিউ: এই স্ট্যাটাস লুকআপটি ডেমো স্টোর ব্যবহার করছে। আসল
            সিস্টেমে Application ID + OTP যাচাইয়ের পর সার্ভার-সাইড RPC থেকেই
            সীমিত স্ট্যাটাস ফেরানো হবে।
          </p>
        </div>
      </main>
    </div>
  )
}

function StatusResult({
  request,
  phone,
}: {
  request: ApplicationStatusResult
  phone: string
}) {
  const state = reviewStateOf(request)
  const navigate = useNavigate()
  const resubmit = () => {
    navigate('/register', {
      state: {
        resubmission: {
          reference: applicationCode(request.id),
          phone,
        },
      },
    })
  }
  return (
    <div className="mt-6 overflow-hidden rounded-control border border-line/70">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-raised px-4 py-3">
        <div>
          <p className="font-mono text-[11px] text-ink-subtle">
            {applicationCode(request.id)}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-ink">
            {request.name.split(' ')[0]} · আবেদনকারী
          </p>
        </div>
        <Badge tone={REVIEW_TONE[state]}>{REVIEW_LABEL[state]}</Badge>
      </div>
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-ink-muted">
          <span className="flex items-center gap-1.5">
            <CalendarDays className="size-3.5 text-ink-subtle" /> জমা{' '}
            {formatDateTime(request.createdAt)}
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="size-3.5 text-ink-subtle" /> Consent{' '}
            {formatDateTime(request.consentAt ?? request.createdAt)}
          </span>
        </div>

        <p className="rounded-control bg-surface-raised px-3.5 py-3 text-xs leading-relaxed text-ink-muted">
          {state === 'pending'
            ? 'আপনার আবেদন Owner/Admin-এর ম্যানুয়াল রিভিউয়ের অপেক্ষায় আছে। অনুমোদনের আগে কমিউনিটি ফিড ব্যবহার করা যাবে না।'
            : state === 'approved'
              ? 'আপনার পরিচয় যাচাই সম্পন্ন হয়েছে। এখন আপনার অ্যাকাউন্ট দিয়ে ফিড, পোস্ট ও কমেন্ট ব্যবহার করতে পারবেন।'
              : state === 'rejected'
                ? 'আপনার আবেদন বাতিল হয়েছে। কারণ দেখে প্রয়োজনে আবার আবেদন করুন।'
                : 'অতিরিক্ত তথ্য বা নতুন ভিডিও প্রয়োজন। রিভিউ নোট দেখে আবার জমা দিন।'}
        </p>

        {request.reviewNote ? (
          <div className="rounded-control border border-line/60 px-3.5 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
              Review note
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              {request.reviewNote}
            </p>
          </div>
        ) : null}

        {state === 'approved' ? (
          <Link
            to="/login"
            className={buttonClasses({ variant: 'primary', size: 'sm' })}
          >
            লগইন করো
          </Link>
        ) : state === 'resubmission' || state === 'rejected' ? (
          <Button variant="outline" size="sm" onClick={resubmit}>
            আবার জমা দাও
          </Button>
        ) : null}
      </div>
    </div>
  )
}

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  FileImage,
  IdCard,
  Info,
  Loader2,
  LockKeyhole,
  ShieldAlert,
  Upload,
  Video,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useSettings } from '@/context/SettingsContext'
import { Button } from '@/components/ui/button'
import { Field, Input, Textarea } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { applicationCode } from '@/lib/security'
import { formatBytes } from '@/lib/utils'
import { listBatches } from '@/lib/demo-store'
import {
  TEAM_ROLE_LABEL,
  type ApplicantKind,
  type Role,
  type TeamRole,
  type VerificationDocType,
} from '@/types'

const MAX_IMAGE_MB = 5
const MAX_VIDEO_MB = 50
const MAX_VIDEO_SECONDS = 30

interface FormState {
  name: string
  email: string
  phone: string
  password: string
  confirmPassword: string
  nidNumber: string
  message: string
  role: Extract<Role, 'user' | 'paid_student'>
  applicantKind: ApplicantKind | ''
  batchName: string
  teamRole: TeamRole | ''
  externalConfirmed: boolean
}

const initialForm: FormState = {
  name: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  nidNumber: '',
  message: '',
  role: 'user',
  applicantKind: '',
  batchName: '',
  teamRole: '',
  externalConfirmed: false,
}

interface ResubmissionLocationState {
  resubmission?: {
    reference: string
    phone: string
  }
}

function useObjectUrl(file: File | null) {
  const url = useMemo(
    () => (file ? URL.createObjectURL(file) : null),
    [file],
  )

  useEffect(() => {
    if (!url) return
    return () => URL.revokeObjectURL(url)
  }, [url])

  return url
}

function FilePicker({
  id,
  label,
  hint,
  accept,
  file,
  onPick,
  icon: Icon,
  error,
}: {
  id: string
  label: string
  hint: string
  accept: string
  file: File | null
  onPick: (file: File | null) => void
  icon: typeof Upload
  error?: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const previewUrl = useObjectUrl(file)
  const isImage = file?.type.startsWith('image/') ?? false
  const isVideo = file?.type.startsWith('video/') ?? false

  return (
    <div className="space-y-1.5">
      <span className="text-sm font-medium text-ink">{label}</span>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex w-full cursor-pointer items-center gap-3 rounded-control border border-dashed border-line bg-surface-raised px-3.5 py-3 text-left transition-colors hover:border-brand/60 hover:bg-surface-hover"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-soft text-[#8ab4f8]">
          <Icon className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-ink">
            {file ? file.name : 'ফাইল বাছাই করো'}
          </span>
          <span className="block text-xs text-ink-subtle">
            {file ? formatBytes(file.size) : hint}
          </span>
        </span>
        {file ? <Badge tone="success">✓</Badge> : null}
      </button>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(event) => onPick(event.target.files?.[0] ?? null)}
      />
      {previewUrl ? (
        <div className="overflow-hidden rounded-control border border-line/70 bg-canvas/60">
          {isImage ? (
            <img
              src={previewUrl}
              alt={`${label} preview`}
              className="h-36 w-full object-contain"
            />
          ) : isVideo ? (
            <video
              src={previewUrl}
              className="h-44 w-full object-cover"
              controls
              preload="metadata"
            />
          ) : null}
        </div>
      ) : null}
      {error ? (
        <p className="text-xs font-medium text-danger">{error}</p>
      ) : null}
    </div>
  )
}

export default function RegisterPage() {
  const { register, getResubmissionDraft, resubmitApplication } = useAuth()
  const { registrationOpen } = useSettings()
  const navigate = useNavigate()
  const location = useLocation()
  const resubmissionProof = (location.state as ResubmissionLocationState | null)
    ?.resubmission
  const resubmissionDraft = resubmissionProof
    ? getResubmissionDraft(resubmissionProof.reference, resubmissionProof.phone)
    : null
  const resubmissionError =
    resubmissionProof && !resubmissionDraft
      ? 'Resubmission তথ্য যাচাই করা যায়নি। Application Status থেকে আবার চেষ্টা করুন।'
      : null

  const [form, setForm] = useState<FormState>(() =>
    resubmissionDraft
      ? {
          ...initialForm,
          name: resubmissionDraft.name,
          email: resubmissionDraft.email,
          phone: resubmissionDraft.phone,
          message: resubmissionDraft.message ?? '',
          role: resubmissionDraft.role,
          applicantKind: resubmissionDraft.applicantKind ?? '',
          batchName: resubmissionDraft.batchName ?? '',
          teamRole: resubmissionDraft.teamRole ?? '',
          externalConfirmed: resubmissionDraft.applicantKind === 'external',
        }
      : initialForm,
  )
  const [batches] = useState(() => listBatches())
  const [docType, setDocType] = useState<VerificationDocType>(
    resubmissionDraft?.docType ?? 'nid',
  )
  const [nidFront, setNidFront] = useState<File | null>(null)
  const [nidBack, setNidBack] = useState<File | null>(null)
  const [passport, setPassport] = useState<File | null>(null)
  const [video, setVideo] = useState<File | null>(null)
  const [videoSeconds, setVideoSeconds] = useState<number | null>(null)
  const [consent, setConsent] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submittedId, setSubmittedId] = useState<string | null>(null)

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }))

  const handleImage = (
    file: File | null,
    setFile: (next: File | null) => void,
    errorKey: 'nidFront' | 'nidBack' | 'passport',
  ) => {
    if (!file) {
      setFile(null)
      return
    }
    if (!file.type.startsWith('image/')) {
      setErrors((current) => ({
        ...current,
        [errorKey]: 'শুধু ছবি (JPG/PNG) আপলোড করা যাবে।',
      }))
      return
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      setErrors((current) => ({
        ...current,
        [errorKey]: `ছবির সাইজ সর্বোচ্চ ${MAX_IMAGE_MB}MB হতে পারবে।`,
      }))
      return
    }
    setErrors((current) => ({ ...current, [errorKey]: '' }))
    setFile(file)
  }

  const handlePassport = (file: File | null) =>
    handleImage(file, setPassport, 'passport')

  const changeDocType = (next: VerificationDocType) => {
    setDocType(next)
    set('nidNumber', '')
    setNidFront(null)
    setNidBack(null)
    setPassport(null)
    setErrors((current) => {
      const copy = { ...current }
      delete copy.nidFront
      delete copy.nidBack
      delete copy.passport
      delete copy.nidNumber
      return copy
    })
  }

  const handleVideo = (file: File | null) => {
    setVideoSeconds(null)
    if (!file) {
      setVideo(null)
      return
    }
    if (!file.type.startsWith('video/')) {
      setErrors((current) => ({
        ...current,
        video: 'শুধু ভিডিও ফাইল আপলোড করা যাবে।',
      }))
      return
    }
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
      setErrors((current) => ({
        ...current,
        video: `ভিডিওর সাইজ সর্বোচ্চ ${MAX_VIDEO_MB}MB হতে পারবে।`,
      }))
      return
    }
    setErrors((current) => ({ ...current, video: '' }))
    setVideo(file)

    const objectUrl = URL.createObjectURL(file)
    const probe = document.createElement('video')
    probe.preload = 'metadata'
    probe.onloadedmetadata = () => {
      const seconds = Math.round(probe.duration)
      setVideoSeconds(seconds)
      URL.revokeObjectURL(objectUrl)
      if (seconds > MAX_VIDEO_SECONDS) {
        setErrors((current) => ({
          ...current,
          video: `ভিডিও সর্বোচ্চ ${MAX_VIDEO_SECONDS} সেকেন্ড হতে হবে (এই ভিডিওটি ${seconds} সেকেন্ড)।`,
        }))
      }
    }
    probe.onerror = () => URL.revokeObjectURL(objectUrl)
    probe.src = objectUrl
  }

  const validate = () => {
    const next: Record<string, string> = {}

    if (!form.applicantKind)
      next.applicantKind = 'তুমি কে — তা বেছে নিন।'
    else if (form.applicantKind === 'btldit_student' && !form.batchName)
      next.batchName = 'কোন ব্যাচের স্টুডেন্ট — তা বেছে নিন।'
    else if (form.applicantKind === 'btldit_team' && !form.teamRole)
      next.teamRole = 'তোমার রোল বেছে নিন।'
    else if (form.applicantKind === 'external' && !form.externalConfirmed)
      next.externalConfirmed = 'স্টুডেন্ট নন — চেকবক্সে টিক দিন।'

    if (form.name.trim().length < 3) next.name = 'পুরো নাম কমপক্ষে ৩ অক্ষরের হতে হবে।'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      next.email = 'সঠিক ইমেইল ঠিকানা দাও।'
    if (!/^(\+?88)?01[3-9]\d{8}$/.test(form.phone.replace(/[\s-]/g, '')))
      next.phone = 'সঠিক বাংলাদেশি মোবাইল নম্বর দাও (যেমন 017XXXXXXXX)।'
    if (docType === 'nid') {
      if (!/^\d{10,17}$/.test(form.nidNumber.trim()))
        next.nidNumber = 'NID নম্বর ১০–১৭ ডিজিটের হতে হবে।'
    } else if (!/^[A-Za-z0-9]{6,20}$/.test(form.nidNumber.trim())) {
      next.nidNumber = 'পাসপোর্ট নম্বর ৬–২০ অক্ষর/সংখ্যার হতে হবে।'
    }
    if (!resubmissionDraft) {
      if (form.password.length < 8)
        next.password = 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।'
      else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password))
        next.password = 'পাসওয়ার্ডে অন্তত একটি অক্ষর ও একটি সংখ্যা থাকতে হবে।'
      if (form.password !== form.confirmPassword)
        next.confirmPassword = 'দুটি পাসওয়ার্ড মিলছে না।'
    }

    if (docType === 'nid') {
      if (!nidFront) next.nidFront = 'NID-এর সামনের অংশের ছবি দিতে হবে।'
      if (!nidBack) next.nidBack = 'NID-এর পেছনের অংশের ছবি দিতে হবে।'
    } else if (!passport) {
      next.passport = 'পাসপোর্টের ছবি দিতে হবে।'
    }
    if (!video) next.video = '৩০ সেকেন্ডের পরিচয় ভিডিও দিতে হবে।'
    else if (videoSeconds !== null && videoSeconds > MAX_VIDEO_SECONDS)
      next.video = `ভিডিও সর্বোচ্চ ${MAX_VIDEO_SECONDS} সেকেন্ড হতে হবে।`

    if (!consent)
      next.consent = 'Privacy Policy ও verification consent গ্রহণ করতে হবে।'

    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitError(null)
    if (!registrationOpen || resubmissionError) return
    if (!validate()) return

    setSubmitting(true)
    try {
      const consentAt = new Date().toISOString()
      const applicantShared =
        form.applicantKind === 'btldit_student'
          ? { applicantKind: 'btldit_student' as const, batchName: form.batchName }
          : form.applicantKind === 'btldit_team'
            ? { applicantKind: 'btldit_team' as const, teamRole: form.teamRole as TeamRole }
            : { applicantKind: 'external' as const }
      const shared = {
        name: form.name,
        nidNumber: form.nidNumber,
        passportFileName:
          docType === 'passport'
            ? (passport?.name ?? '')
            : (nidFront?.name ?? ''),
        videoFileName: video?.name ?? '',
        message: form.message,
        role: form.role,
        docType,
        nidFrontFileName: docType === 'nid' ? nidFront?.name : undefined,
        nidBackFileName: docType === 'nid' ? nidBack?.name : undefined,
        videoDurationSeconds: videoSeconds ?? undefined,
        consentAt,
        ...applicantShared,
      }
      const submitted = resubmissionDraft && resubmissionProof
        ? await resubmitApplication({
            ...shared,
            reference: resubmissionProof.reference,
            phone: resubmissionProof.phone,
          })
        : await register({
            ...shared,
            email: form.email,
            phone: form.phone,
            password: form.password,
          })
      setSubmittedId(applicationCode(submitted.id))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'আবেদন জমা হয়নি।')
    } finally {
      setSubmitting(false)
    }
  }

  if (!registrationOpen) {
    return (
      <div className="grid min-h-dvh place-items-center px-4 py-12">
        <div className="w-full max-w-lg rounded-card border border-line/70 bg-surface p-8 text-center shadow-card">
          <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-danger-soft text-[#ff9aa9]">
            <LockKeyhole className="size-7" />
          </span>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-ink">
            রেজিস্ট্রেশন এখন বন্ধ 🔒
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            অ্যাডমিন এই মুহূর্তে নতুন অ্যাকাউন্ট খোলা বন্ধ রেখেছেন। এটি
            প্ল্যাটফর্মের মূল তালা — শুধুমাত্র অ্যাডমিন এটি খুলতে পারেন।
          </p>
          <div className="mt-6 rounded-control border border-warning/30 bg-warning-soft px-4 py-3 text-left text-xs leading-relaxed text-[#ffd166]">
            <p className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 size-4 shrink-0" />
              আগে থেকেই অ্যাকাউন্ট থাকলে লগইন করতে পারবেন। নতুন অ্যাকাউন্টের জন্য
              অ্যাডমিনের অনুমোদনের অপেক্ষা করতে হবে।
            </p>
          </div>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button onClick={() => navigate('/login')}>লগইন করো</Button>
            <Button variant="outline" onClick={() => navigate('/')}>
              হোমে ফিরে যাও
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (submittedId) {
    return (
      <div className="grid min-h-dvh place-items-center px-4 py-12">
        <div className="w-full max-w-lg rounded-card border border-line/70 bg-surface p-8 text-center shadow-card">
          <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-success-soft text-[#7ee2a0]">
            <CheckCircle2 className="size-8" />
          </span>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-ink">
            আবেদন জমা হয়েছে ✅
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            আপনার তথ্য অ্যাডমিনের কাছে পৌঁছেছে। পরিচয় যাচাই শেষে অ্যাকাউন্ট
            অ্যাপ্রুভ করা হবে — সাধারণত ২৪–৪৮ ঘণ্টা সময় লাগে।
          </p>
          <div className="mt-5 flex items-center justify-between rounded-control border border-line bg-surface-raised px-4 py-3 text-left">
            <div>
              <p className="text-[11px] uppercase tracking-wide text-ink-subtle">
                Request ID
              </p>
              <p className="font-mono text-sm font-semibold text-ink">
                {submittedId}
              </p>
            </div>
            <Badge tone="warning">Pending Review</Badge>
          </div>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button onClick={() => navigate('/application-status')}>
              আবেদনের স্ট্যাটাস দেখো
            </Button>
            <Button variant="outline" onClick={() => navigate('/login')}>
              লগইন পেজে যাও
            </Button>
            <Button variant="ghost" onClick={() => navigate('/')}>
              হোম
            </Button>
          </div>
          <p className="mt-5 text-xs text-ink-subtle">
            মনে রাখো: অ্যাপ্রুভালের আগে এই ইমেইল দিয়ে লগইন করলে "Pending"
            মেসেজ দেখাবে।
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-dvh px-4 py-10 sm:py-14">
      <div className="mx-auto w-full max-w-2xl">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="size-4" /> হোমে ফিরে যাও
        </Link>

        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">
              {resubmissionDraft
                ? 'আবেদনটি সংশোধন করে জমা দিন'
                : 'অ্যাকাউন্টের জন্য আবেদন'}
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              {resubmissionDraft
                ? 'আগের Application ID-টিই থাকবে। Admin যে অংশটি ঠিক করতে বলেছেন, সেটি নতুন করে দিন।'
                : 'অ্যাডমিন নিজে যাচাই করে অ্যাকাউন্ট অ্যাপ্রুভ করবেন। আবেদনের সব তথ্য সুরক্ষিত থাকবে।'}
            </p>
          </div>
          <Badge tone="brand">
            <BadgeCheck className="size-3.5" /> Verified Community
          </Badge>
        </div>

        {resubmissionError ? (
          <div className="mb-5 rounded-control border border-danger/40 bg-danger-soft px-4 py-3 text-xs leading-relaxed text-[#ff9aa9]">
            {resubmissionError}
          </div>
        ) : resubmissionDraft ? (
          <div className="mb-5 flex items-start gap-2 rounded-control border border-brand/30 bg-brand-soft/40 px-4 py-3 text-xs leading-relaxed text-ink-muted">
            <Info className="mt-0.5 size-4 shrink-0 text-[#8ab4f8]" />
            <span>
              <span className="font-semibold text-ink">Resubmission mode:</span>{' '}
              {resubmissionProof?.reference} · ইমেইল ও ফোন পরিবর্তন করা যাবে না।
              পাসওয়ার্ড আবার দিতে হবে না।
            </span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <section className="rounded-card border border-line/70 bg-surface p-5">
            <h2 className="text-sm font-semibold text-ink">১. ব্যক্তিগত তথ্য</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {/* ── “তুমি কে?” — BTLDIT student / BTLDIT team / external ── */}
              <div className="space-y-1.5 sm:col-span-2">
                <span className="text-sm font-medium text-ink">তুমি কে?</span>
                <div
                    role="radiogroup"
                    aria-label="তুমি কে?"
                    className="grid gap-2 sm:grid-cols-3"
                  >
                    {([
                      {
                        value: 'btldit_student',
                        emoji: '🎓',
                        title: 'BTLDIT কোর্সের স্টুডেন্ট',
                        hint: 'ব্যাচ বেছে নিতে হবে',
                      },
                      {
                        value: 'btldit_team',
                        emoji: '🧑‍🏫',
                        title: 'BTLDIT টিম / স্টাফ',
                        hint: 'Mentor · Teacher · Support Mentor',
                      },
                      {
                        value: 'external',
                        emoji: '🌐',
                        title: 'স্টুডেন্ট নন',
                        hint: 'বহিরাগত (External)',
                      },
                    ] as const).map((option) => {
                      const selected = form.applicantKind === option.value
                      return (
                        <label
                          key={option.value}
                          htmlFor={`applicantKind-${option.value}`}
                          className={
                            selected
                              ? 'flex cursor-pointer flex-col items-center gap-1 rounded-control border border-brand/60 bg-brand-soft/40 px-3 py-3 text-center transition-colors'
                              : 'flex cursor-pointer flex-col items-center gap-1 rounded-control border border-line/70 bg-surface-raised px-3 py-3 text-center transition-colors hover:border-line'
                          }
                        >
                          <input
                            id={`applicantKind-${option.value}`}
                            type="radio"
                            name="applicantKind"
                            value={option.value}
                            checked={selected}
                            onChange={() =>
                              setForm((current) => ({
                                ...current,
                                applicantKind: option.value,
                                batchName: '',
                                teamRole: '',
                                externalConfirmed: false,
                              }))
                            }
                            className="sr-only"
                          />
                          <span aria-hidden="true" className="text-2xl">
                            {option.emoji}
                          </span>
                          <span className="text-xs font-semibold text-ink">{option.title}</span>
                          <span className="text-[10px] leading-tight text-ink-subtle">
                            {option.hint}
                          </span>
                        </label>
                      )
                    })}
                  </div>
                {errors.applicantKind ? (
                  <p className="text-xs font-medium text-danger">{errors.applicantKind}</p>
                ) : (
                  <p className="text-xs text-ink-subtle">
                    BTLDIT-এর সাথে তোমার সম্পর্কটি বেছে নাও।
                  </p>
                )}

                {form.applicantKind === 'btldit_student' ? (
                  <div className="mt-3">
                    <Field
                      label="কোন ব্যাচের স্টুডেন্ট?"
                      htmlFor="batchName"
                      error={errors.batchName}
                      hint="ব্যাচ তালিকা অ্যাডমিন CMS & Settings থেকে ঠিক করেন।"
                    >
                      <Select
                        id="batchName"
                        value={form.batchName}
                        onChange={(event) => set('batchName', event.target.value)}
                      >
                        <option value="">ব্যাচ বেছে নিন…</option>
                        {batches.map((batch) => (
                          <option key={batch.id} value={batch.name}>
                            {batch.name}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                ) : null}

                {form.applicantKind === 'btldit_team' ? (
                  <div className="mt-3">
                    <Field
                      label="BTLDIT-এ তোমার রোল?"
                      htmlFor="teamRole"
                      error={errors.teamRole}
                    >
                      <Select
                        id="teamRole"
                        value={form.teamRole}
                        onChange={(event) =>
                          set('teamRole', event.target.value as FormState['teamRole'])
                        }
                      >
                        <option value="">রোল বেছে নিন…</option>
                        {(Object.keys(TEAM_ROLE_LABEL) as TeamRole[]).map((role) => (
                          <option key={role} value={role}>
                            {TEAM_ROLE_LABEL[role]}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                ) : null}

                {form.applicantKind === 'external' ? (
                  <div className="mt-3">
                    <label className="flex cursor-pointer items-start gap-3 rounded-control border border-line/70 bg-surface-raised px-4 py-3">
                      <input
                        id="externalConfirmed"
                        type="checkbox"
                        checked={form.externalConfirmed}
                        onChange={(event) => {
                          const checked = event.target.checked
                          setForm((current) => ({
                            ...current,
                            externalConfirmed: checked,
                          }))
                          setErrors((current) => ({ ...current, externalConfirmed: '' }))
                        }}
                        className="mt-0.5 size-5 shrink-0 cursor-pointer accent-[#1877f2]"
                      />
                      <span>
                        <span className="block text-sm font-medium text-ink">
                          আমি স্টুডেন্ট নই — আমি একজন বহিরাগত (External) ব্যবহারকারী।
                        </span>
                        <span className="mt-0.5 block text-xs text-ink-muted">
                          BTLDIT কোর্সের স্টুডেন্ট নই; আবেদনের বাকি অংশগুলো আগের মতোই
                          থাকবে। এটি অ্যাডমিনের যাচাইয়ে কাজে আসবে।
                        </span>
                      </span>
                    </label>
                    {errors.externalConfirmed ? (
                      <p className="mt-2 text-xs font-medium text-danger">
                        {errors.externalConfirmed}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <Field label="পুরো নাম" htmlFor="name" error={errors.name}>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(event) => set('name', event.target.value)}
                  placeholder="যেমন: সন্তুন রায়"
                  autoComplete="name"
                />
              </Field>
              <Field label="মোবাইল নম্বর" htmlFor="phone" error={errors.phone}>
                <Input
                  id="phone"
                  value={form.phone}
                  onChange={(event) => set('phone', event.target.value)}
                  placeholder="017XXXXXXXX"
                  inputMode="tel"
                  autoComplete="tel"
                  disabled={Boolean(resubmissionDraft)}
                />
              </Field>
              <Field label="ইমেইল" htmlFor="email" error={errors.email}>
                <Input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(event) => set('email', event.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  disabled={Boolean(resubmissionDraft)}
                />
              </Field>
              <Field
                label="আবেদনের ধরন"
                htmlFor="role"
                hint="চূড়ান্ত রোল অ্যাডমিন নির্ধারণ করবেন।"
              >
                <Select
                  id="role"
                  value={form.role}
                  onChange={(event) =>
                    set('role', event.target.value as FormState['role'])
                  }
                >
                  <option value="user">User — সাধারণ সদস্য</option>
                  <option value="paid_student">Paid Student — কোর্স শিক্ষার্থী</option>
                </Select>
              </Field>
            </div>
          </section>

          <section className="rounded-card border border-line/70 bg-surface p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-ink">
                  ২. পরিচয় যাচাই
                </h2>
                <p className="mt-1 text-xs text-ink-muted">
                  NID অথবা Passport—যে কোনো একটি গ্রহণযোগ্য পরিচয়পত্র দিয়ে Admin
                  যাচাই করবেন।
                </p>
              </div>
              <Badge tone="warning">Required</Badge>
            </div>

            <div className="mt-4 space-y-4">
              <Field
                label="পরিচয়পত্রের ধরন"
                htmlFor="docType"
                hint="NID ও Passport দুটো একসাথে দিতে হবে না।"
              >
                <Select
                  id="docType"
                  value={docType}
                  onChange={(event) =>
                    changeDocType(event.target.value as VerificationDocType)
                  }
                >
                  <option value="nid">National ID (NID)</option>
                  <option value="passport">Passport</option>
                </Select>
              </Field>

              {docType === 'nid' ? (
                <>
                  <Field
                    label="NID নম্বর"
                    htmlFor="nid"
                    hint="১০–১৭ ডিজিট। এটি শুধু অনুমোদিত Admin দেখতে পাবেন।"
                    error={errors.nidNumber}
                  >
                    <Input
                      id="nid"
                      value={form.nidNumber}
                      onChange={(event) =>
                        set('nidNumber', event.target.value)
                      }
                      placeholder="1990123456789"
                      inputMode="numeric"
                      autoComplete="off"
                    />
                  </Field>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <FilePicker
                      id="nid-front"
                      label="NID-এর সামনের অংশ"
                      hint={`JPG বা PNG, সর্বোচ্চ ${MAX_IMAGE_MB}MB`}
                      accept="image/*"
                      file={nidFront}
                      onPick={(file) =>
                        handleImage(file, setNidFront, 'nidFront')
                      }
                      icon={IdCard}
                      error={errors.nidFront}
                    />
                    <FilePicker
                      id="nid-back"
                      label="NID-এর পেছনের অংশ"
                      hint={`JPG বা PNG, সর্বোচ্চ ${MAX_IMAGE_MB}MB`}
                      accept="image/*"
                      file={nidBack}
                      onPick={(file) =>
                        handleImage(file, setNidBack, 'nidBack')
                      }
                      icon={IdCard}
                      error={errors.nidBack}
                    />
                  </div>
                </>
              ) : (
                <>
                  <Field
                    label="Passport নম্বর"
                    htmlFor="passport-number"
                    hint="৬–২০ অক্ষর/সংখ্যা। এটি শুধু অনুমোদিত Admin দেখতে পাবেন।"
                    error={errors.nidNumber}
                  >
                    <Input
                      id="passport-number"
                      value={form.nidNumber}
                      onChange={(event) =>
                        set('nidNumber', event.target.value.toUpperCase())
                      }
                      placeholder="A1234567"
                      autoComplete="off"
                    />
                  </Field>

                  <FilePicker
                    id="passport"
                    label="Passport image"
                    hint={`JPG বা PNG, সর্বোচ্চ ${MAX_IMAGE_MB}MB`}
                    accept="image/*"
                    file={passport}
                    onPick={handlePassport}
                    icon={FileImage}
                    error={errors.passport}
                  />
                </>
              )}

              <FilePicker
                id="video"
                label="৩০ সেকেন্ডের পরিচয় ভিডিও"
                hint={`সর্বোচ্চ ${MAX_VIDEO_SECONDS} সেকেন্ড, ${MAX_VIDEO_MB}MB`}
                accept="video/*"
                file={video}
                onPick={handleVideo}
                icon={Video}
                error={errors.video}
              />
              {video && videoSeconds !== null ? (
                <p className="text-xs text-ink-subtle">
                  ভিডিওর দৈর্ঘ্য: {videoSeconds} সেকেন্ড
                  {videoSeconds <= MAX_VIDEO_SECONDS ? ' ✓' : ' ✕'}
                </p>
              ) : null}

              <div className="flex items-start gap-2 rounded-control border border-brand/20 bg-brand-soft/40 px-3.5 py-3 text-[11px] leading-relaxed text-ink-muted">
                <Info className="mt-0.5 size-4 shrink-0 text-[#8ab4f8]" />
                <p>
                  এই তথ্য শুধু পরিচয় যাচাইয়ের জন্য নেওয়া হচ্ছে। Public profile,
                  feed বা অন্য সদস্যরা এই তথ্য দেখতে পাবে না। অনুমোদিত Admin
                  ছাড়া অন্য কাউকে ডকুমেন্ট/ভিডিও অ্যাক্সেস দেওয়া হবে না।
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-card border border-line/70 bg-surface p-5">
            <h2 className="text-sm font-semibold text-ink">
              {resubmissionDraft
                ? '৩. সংশোধনের নোট'
                : '৩. অ্যাকাউন্ট সিকিউরিটি'}
            </h2>
            {!resubmissionDraft ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field
                  label="পাসওয়ার্ড"
                  htmlFor="password"
                  hint="কমপক্ষে ৮ অক্ষর, একটি অক্ষর ও একটি সংখ্যা।"
                  error={errors.password}
                >
                  <PasswordInput
                    id="password"
                    value={form.password}
                    onChange={(event) => set('password', event.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                  />
                </Field>
                <Field
                  label="পাসওয়ার্ড নিশ্চিত করো"
                  htmlFor="confirmPassword"
                  error={errors.confirmPassword}
                >
                  <PasswordInput
                    id="confirmPassword"
                    value={form.confirmPassword}
                    onChange={(event) => set('confirmPassword', event.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                  />
                </Field>
              </div>
            ) : null}

            <div className="mt-4">
              <Field
                label={
                  resubmissionDraft
                    ? 'কী পরিবর্তন করলে? (Admin note)'
                    : 'অ্যাডমিনের জন্য নোট (ঐচ্ছিক)'
                }
                htmlFor="message"
                hint={
                  resubmissionDraft
                    ? 'Admin যে corrections বলেছেন, নতুন কী তথ্য/ডকুমেন্ট দিলে তা সংক্ষেপে লিখুন।'
                    : 'কেন অ্যাকাউন্ট দরকার, কী শিখতে চাও — সংক্ষেপে লেখো।'
                }
              >
                <Textarea
                  id="message"
                  value={form.message}
                  onChange={(event) => set('message', event.target.value)}
                  placeholder="আমি ফুল-স্ট্যাক ডেভেলপমেন্ট শিখছি..."
                  maxLength={500}
                />
              </Field>
            </div>
          </section>

          <section className="rounded-card border border-line/70 bg-surface p-5">
            <h2 className="text-sm font-semibold text-ink">
              ৪. Consent & Declaration
            </h2>
            <label
              htmlFor="consent"
              className="mt-4 flex cursor-pointer items-start gap-3 rounded-control border border-line/70 bg-surface-raised px-4 py-4"
            >
              <input
                id="consent"
                type="checkbox"
                checked={consent}
                onChange={(event) => {
                  setConsent(event.target.checked)
                  setErrors((current) => ({ ...current, consent: '' }))
                }}
                className="mt-0.5 size-5 shrink-0 cursor-pointer accent-[#1877f2]"
              />
              <span>
                <span className="block text-sm font-medium text-ink">
                  আমি Privacy Policy ও Verification Consent গ্রহণ করছি।
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-ink-muted">
                  আমি নিশ্চিত করছি যে দেওয়া নাম, নম্বর, পরিচয়পত্র ও ভিডিও সত্য।
                  এই তথ্য শুধু পরিচয় যাচাই এবং প্রয়োজনীয় audit-এর জন্য
                  সংরক্ষণ করা হবে। Public community-তে আমার সম্মতি ছাড়া
                  ডকুমেন্ট প্রকাশ করা হবে না।
                </span>
              </span>
            </label>
            {errors.consent ? (
              <p className="mt-2 text-xs font-medium text-danger">
                {errors.consent}
              </p>
            ) : null}
          </section>

          {submitError ? (
            <div
              role="alert"
              className="rounded-control border border-danger/40 bg-danger-soft px-3.5 py-2.5 text-sm text-[#ff9aa9]"
            >
              {submitError}
            </div>
          ) : null}

          <div className="flex flex-col gap-3 rounded-card border border-line/70 bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-ink-subtle">
              সাবমিট করলে তুমি নিশ্চিত করছো যে দেওয়া তথ্য সত্য। মিথ্যা তথ্য দিলে
              অ্যাকাউন্ট বাতিল হবে।
            </p>
            <Button
              type="submit"
              size="lg"
              disabled={submitting || Boolean(resubmissionError)}
              className="shrink-0"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> জমা হচ্ছে...
                </>
              ) : (
                <>
                  <Upload className="size-4" />{' '}
                  {resubmissionDraft ? 'Resubmission জমা দাও' : 'আবেদন জমা দাও'}
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

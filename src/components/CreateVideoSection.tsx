/*
 * §17 addendum — video composer section (inside CreatePost).
 * Admins see an inline policy bar with TWO independent ON/OFF switches
 * (manual upload / link) + shared role grants; everyone else gets the
 * composer only when their role is granted for that mode.
 * Two input modes:
 *   upload — file from the computer (validated, frame-captured poster)
 *   link   — direct media-file URL from ANY website (own player, no 3rd-party embeds)
 */
import { useEffect, useRef, useState } from 'react'
import {
  Clapperboard,
  Film,
  ImagePlus,
  Link2,
  Lock,
  ShieldCheck,
  Trash2,
  Upload,
  Loader2,
  CheckCircle2,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { captureVideoFrame, buildLinkPreview } from '@/lib/video-links'
import { compressImage } from '@/lib/media'
import {
  canUploadVideo,
  canLinkVideo,
  canPlatformEmbed,
  readVideoPolicy,
  writeVideoPolicy,
  type VideoPolicy,
  type VideoRoleKey,
} from '@/lib/video-policy'
import { logSecurityEvent } from '@/lib/demo-store'
import { Switch } from '@/components/ui/switch'
import type { PostVideo } from '@/types'
import type { Role } from '@/types'

export const VIDEO_MAX_BYTES = 8 * 1024 * 1024 // 8MB — localStorage reality, labelled
const VIDEO_EXTS = ['mp4', 'webm', 'ogg', 'ogv', 'mov', 'm4v', 'mpg', 'mpeg', 'mkv']

const ROLE_META: Array<{ key: VideoRoleKey; label: string }> = [
  { key: 'admin', label: 'Admin' },
  { key: 'paid_student', label: 'Paid Student' },
  { key: 'user', label: 'User' },
]

interface VideoComposerSectionProps {
  user: { id: string; name: string; role: Role } | null
  video: PostVideo | null
  onVideoChange: (video: PostVideo | null) => void
  className?: string
}

/** Admin-only inline policy control — same store as /admin/general-settings. */
function AdminPolicyBar({
  policy,
  onChange,
}: {
  policy: VideoPolicy
  onChange: (next: VideoPolicy, auditDetail: string) => void
}) {
  return (
    <div className="mb-2 rounded-lg border border-[#8b5cf6]/30 bg-[#7c5cf6]/10 px-3 py-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-[#c4b5fd]">
          <ShieldCheck className="size-4" aria-hidden="true" /> Admin — ভিডিও নিয়ন্ত্রণ
        </span>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-ink-muted">
        <span className="flex items-center gap-1.5">
          <Switch
            checked={policy.modes.upload.enabled}
            onCheckedChange={(value) =>
              onChange(
                { ...policy, modes: { ...policy.modes, upload: { enabled: value } } },
                `video manual upload ${value ? 'enabled' : 'disabled'}`,
              )
            }
            label="কম্পিউটার আপলোড"
          />
          <span className="text-[10px] font-semibold">কম্পিউটার আপলোড</span>
        </span>
        <span className="flex items-center gap-1.5">
          <Switch
            checked={policy.modes.link.enabled}
            onCheckedChange={(value) =>
              onChange(
                { ...policy, modes: { ...policy.modes, link: { enabled: value } } },
                `video link ${value ? 'enabled' : 'disabled'}`,
              )
            }
            label="লিংক যোগ"
          />
          <span className="text-[10px] font-semibold">লিংক যোগ</span>
        </span>
      </div>
        <span className="flex items-center gap-1.5 border-l border-line/70 pl-3" title="YouTube/Facebook ভিডিও (ইন-অ্যাপ এমবেড) — Admin opt-in; ডিফল্ট OFF">
          <Switch
            checked={policy.modes.platformEmbed.enabled}
            onCheckedChange={(value) =>
              onChange(
                { ...policy, modes: { ...policy.modes, platformEmbed: { enabled: value } } },
                `video platform embed ${value ? 'enabled' : 'disabled'} (YouTube/Facebook)`,
              )
            }
            label="YT/FB embed"
          />
          <span className="text-[10px] font-semibold text-[#ffd166]">YT/FB embed</span>
        </span>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5" role="group" aria-label="ভিডিও রোল পারমিশন">
        <span className="text-[9px] font-semibold uppercase tracking-wide text-ink-subtle">রোল:</span>
        {ROLE_META.map(({ key, label }) => {
          const granted = policy.roles[key]
          return (
            <button
              key={key}
              type="button"
              aria-pressed={granted}
              onClick={() =>
                onChange(
                  { ...policy, roles: { ...policy.roles, [key]: !granted } },
                  `video permission ${key} → ${granted ? 'revoked' : 'granted'}`,
                )
              }
              title={granted ? `${label} allowed — click to revoke` : `${label} blocked — click to allow`}
              className={cn(
                'cursor-pointer rounded-full border px-2 py-0.5 text-[10px] font-semibold transition-colors',
                granted
                  ? 'border-[#8b5cf6]/60 bg-[#7c5cf6]/25 text-[#c4b5fd]'
                  : 'border-line/70 text-ink-subtle hover:border-[#8b5cf6]/40 hover:text-ink',
              )}
            >
              {label}: {granted ? 'Allowed' : 'Blocked'}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function VideoComposerSection({
  user,
  video,
  onVideoChange,
  className,
}: VideoComposerSectionProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [mode, setMode] = useState<'upload' | 'link'>('upload')
  const [linkValue, setLinkValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [policy, setPolicy] = useState<VideoPolicy>(() => readVideoPolicy())

  const isAdmin = user?.role === 'admin'
  const uploadAllowed = canUploadVideo(user, policy)
  const linkAllowed = canLinkVideo(user, policy)

  // Keep active tab valid when modes toggle on/off
  useEffect(() => {
    if (!uploadAllowed && linkAllowed && mode === 'upload') setMode('link')
    if (uploadAllowed && !linkAllowed && mode === 'link') setMode('upload')
  }, [uploadAllowed, linkAllowed, mode])

  useEffect(() => {
    if (!video) {
      setError(null)
    }
  }, [video])

  const applyPolicy = (next: VideoPolicy, auditDetail: string) => {
    writeVideoPolicy(next)
    setPolicy(next)
    if (user) {
      logSecurityEvent({
        action: 'video_policy_changed',
        detail: auditDetail,
        actorId: user.id,
        actorName: user.name,
        tone: 'warning',
      })
    }
  }

  const onPickFile = async (file: File | undefined) => {
    if (!file) return
    if (!uploadAllowed) {
      setError('ম্যানুয়াল ভিডিও আপলোড বন্ধ — Admin ভিডিও কন্ট্রোলে চালু আছে কিনা দেখুন।')
      return
    }
    setError(null)
    const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
    if (!VIDEO_EXTS.includes(ext)) {
      setError(`সমর্থিত নয় (${ext || 'unknown'})। mp4, webm, ogg, mov, m4v, mkv ব্যবহার করুন।`)
      return
    }
    if (file.size > VIDEO_MAX_BYTES) {
      setError(`${Math.round((file.size / (1024 * 1024)) * 10) / 10}MB — সর্বোচ্চ ৮MB (ডেমো quota; production-এ Supabase Storage)।`)
      return
    }
    if (!file.type.startsWith('video') && !['mp4', 'webm', 'mov', 'm4v', 'mkv'].includes(ext)) {
      setError('ভিডিও ফাইল নয় — অনুগ্রহপূর্বক একটি ভিডিও ফাইল দিন।')
      return
    }
    setBusy(true)
    try {
      const [frame, dataUrl] = await Promise.all([
        captureVideoFrame(file).catch(() => null),
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result))
          reader.onerror = () => reject(new Error('ফাইল পড়া গেল না'))
          reader.readAsDataURL(file)
        }),
      ])
      if (dataUrl.length * 0.75 > VIDEO_MAX_BYTES) {
        setError('ভিডিওটি localStorage-এ রাখতে পারছে না — ছোট ফাইল ব্যবহার করুন।')
        return
      }
      onVideoChange({
        kind: 'upload',
        url: dataUrl,
        provider: 'upload',
        title: file.name,
        thumbnailUrl: frame?.thumbDataUrl,
        durationSeconds: frame?.durationSeconds,
        providerName: 'Uploaded',
        domain: 'upload',
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ভিডিও যোগ করা যায়নি।')
    } finally {
      setBusy(false)
    }
  }

  const prepareLink = async () => {
    if (!linkAllowed) {
      setError('লিংক ভিডিও যোগ বন্ধ — Admin ভিডিও কন্ট্রোলে চালু আছে কিনা দেখুন।')
      return
    }
    const raw = linkValue.trim()
    if (!raw) {
      setError('লিংকটি দিন।')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const result = await buildLinkPreview(raw, {
        allowPlatformEmbed: canPlatformEmbed(user, policy),
      })
      if (!result.ok) {
        setError(result.reason)
        return
      }
      onVideoChange(result.video)
      setLinkValue('')
    } finally {
      setBusy(false)
    }
  }

  const adminBar = isAdmin && user ? (
    <AdminPolicyBar policy={policy} onChange={applyPolicy} />
  ) : null

  // ---- Completely unavailable for this account -------------------------
  if (!uploadAllowed && !linkAllowed) {
    return (
      <div className={className}>
        {adminBar}
        <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning-soft/15 p-3.5">
          <Lock className="mt-0.5 size-5 shrink-0 text-[#ffd166]" aria-hidden="true" />
          <div className="min-w-0 text-[11px] leading-relaxed text-ink-muted">
            <p className="font-semibold text-[#ffd166]">ভিডিও পোস্টের পারমিশন নেই</p>
            <p className="mt-0.5">
              আপনার রোল (<span className="font-mono">{user?.role ?? '—'}</span>)-এ বা সরবরাহযোগ্য মোডে ভিডিও পোস্ট বন্ধ।
            </p>
            <p className="mt-1.5 text-[10px] text-ink-subtle">
              কারণ: অযাচিত ভিডিও পোস্টে স্টোরেজ (GB) নষ্ট হয় — ডিফল্টভাবে শুধু Admin-এর জন্য চালু, মোড দুটো আলাদা সুইচে।
            </p>
          </div>
        </div>
      </div>
    )
  }

  // ---- Attached state --------------------------------------------------
  if (video) {
    const label = video.provider === 'upload' ? 'Uploaded video' : video.domain ? `Direct link · ${video.domain}` : 'Video'
    return (
      <div className={className}>
        {adminBar}
        <div className="rounded-xl border border-[#8b5cf6]/30 bg-[#7c5cf6]/5 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-[#c4b5fd]">
              <Clapperboard className="size-4" aria-hidden="true" /> ভিডিও সংযুক্ত
            </span>
            <button
              type="button"
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-control border border-danger/40 bg-danger-soft/10 px-2.5 text-[11px] font-semibold text-[#ffb3c1] transition-colors hover:border-danger"
              onClick={() => onVideoChange(null)}
              aria-label="ভিডিও সরান"
            >
              <Trash2 className="size-4" aria-hidden="true" /> সরান
            </button>
          </div>
          <div className="mt-2 overflow-hidden rounded-lg border border-line/70">
            {video.thumbnailUrl ? (
              <img src={video.thumbnailUrl} alt={video.title ?? 'Video preview'} className="aspect-video w-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <div className="flex aspect-video w-full items-center justify-center bg-gradient-to-br from-[#0b0b14] to-[#1b1430]">
                <Film className="size-10 text-[#8b5cf6]" aria-hidden="true" />
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 border-t border-line/70 px-3 py-1.5 text-[10px] text-ink-muted">
              <span className="min-w-0 flex-1 truncate font-medium">{video.title ?? label}</span>
              <span className="hidden min-w-0 truncate text-[9px] text-ink-subtle xl:inline">{label}</span>
              <label className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-control border border-line px-2 text-[10px] font-semibold text-ink-muted transition-colors hover:border-[#8b5cf6]/50 hover:text-ink" title="কাস্টম থাম্বনেইল আপলোড করুন">
                <ImagePlus className="size-3.5" aria-hidden="true" /> থাম্বনেইল
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={async (event) => {
                    const file = event.target.files?.[0]
                    event.target.value = ''
                    if (!file) return
                    try {
                      const compressed = await compressImage(file, 1280, 0.78)
                      onVideoChange({ ...video, thumbnailUrl: compressed.dataUrl })
                      if (user) {
                        logSecurityEvent({
                          action: 'media_uploaded',
                          detail: `Custom video thumbnail set for ${video.title ?? 'video'} (${compressed.width}×${compressed.height})`,
                          actorId: user.id,
                          actorName: user.name,
                          tone: 'success',
                        })
                      }
                    } catch {
                      /* keep current poster */
                    }
                  }}
                />
              </label>
              <span className="shrink-0 text-[9px] font-bold uppercase tracking-wide text-ink-subtle">
                {video.url.startsWith('data:') ? 'Auto (frame)' : 'কাস্টম'}
              </span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ---- Composer UI (only modes the account may use) ---------------------
  const canUploadTab = uploadAllowed
  const canLinkTab = linkAllowed

  return (
    <div className={className}>
      {adminBar}
      <fieldset className="rounded-xl border border-line/70 bg-surface-raised/50 p-3">
        <legend className="flex items-center gap-2 px-1 text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">
          <Clapperboard className="size-4" aria-hidden="true" /> ভিডিও যোগ করুন
        </legend>

        <div role="tablist" aria-label="ভিডিও যোগের ধরন" className="mb-2 flex gap-1 rounded-lg border border-line/70 bg-surface p-1">
          {([
            { id: 'upload', label: 'কম্পিউটার থেকে আপলোড', icon: Upload, enabled: canUploadTab },
            { id: 'link', label: 'লিংক যোগ', icon: Link2, enabled: canLinkTab },
          ] as const).map(({ id, label, icon: Icon, enabled }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              aria-disabled={!enabled}
              disabled={!enabled}
              title={enabled ? undefined : 'Admin বন্ধ করে দিয়েছেন/রোল আপনার নয়'}
              onClick={() => { if (enabled) { setMode(id); setError(null) } }}
              className={cn(
                'flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md text-[11px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40',
                mode === id ? 'bg-[#7c5cf6] text-white' : 'text-ink-muted hover:text-ink',
              )}
            >
              <Icon className="size-4" aria-hidden="true" /> {label}
            </button>
          ))}
        </div>

        {mode === 'upload' && canUploadTab ? (
          <div>
            <input
              ref={fileRef}
              type="file"
              accept="video/mp4,video/webm,video/ogg,video/quicktime,video/x-m4v,video/mpeg,video/x-matroska,.mp4,.webm,.ogg,.ogv,.mov,.m4v,.mpg,.mpeg,.mkv"
              className="hidden"
              onChange={(event) => {
                void onPickFile(event.target.files?.[0])
                event.target.value = ''
              }}
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className="flex w-full cursor-pointer flex-col items-center gap-1.5 rounded-lg border border-dashed border-line px-3 py-4 text-center transition-colors hover:border-[#8b5cf6] hover:bg-surface-hover/30 disabled:cursor-wait"
            >
              {busy ? (
                <Loader2 className="size-6 animate-spin text-[#a78bfa]" aria-hidden="true" />
              ) : (
                <Upload className="size-6 text-ink-muted" aria-hidden="true" />
              )}
              <span className="text-xs font-semibold text-ink">{busy ? 'ফ্রেম ক্যাপচার হচ্ছে…' : 'ভিডিও ফাইল বাছুন'}</span>
              <span className="text-[10px] text-ink-subtle">mp4 · webm · ogg · mov · m4v · mkv — সর্বোচ্চ ৮MB (ডেমো quota)</span>
            </button>
            <p className="mt-1.5 flex items-center gap-1.5 text-[10px] text-ink-subtle">
              <ShieldCheck className="size-3.5 text-[#7ee2a0]" aria-hidden="true" /> আপলোড মুহূর্তেই ফ্রেম স্কিনশট তৈরি হয়; ভিডিও BTL-এর নিজস্ব প্লেয়ারেই চলবে।
            </p>
          </div>
        ) : mode === 'link' && canLinkTab ? (
          <div>
            <div className="flex gap-2">
              <input
                type="url"
                value={linkValue}
                onChange={(event) => setLinkValue(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    prepareLink()
                  }
                }}
                placeholder="https://example.com/video.mp4 — সরাসরি ভিডিও ফাইল লিংক"
                aria-label="ভিডিও লিংক"
                className="h-11 min-w-0 flex-1 rounded-control border border-line bg-surface-raised px-3 text-sm text-ink outline-none placeholder:text-ink-subtle focus:border-[#8b5cf6]"
              />
              <button
                type="button"
                onClick={prepareLink}
                disabled={busy || linkValue.trim().length === 0}
                className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-control border border-[#8b5cf6]/50 bg-[#7c5cf6]/20 px-4 text-xs font-semibold text-[#c4b5fd] transition-colors hover:border-[#8b5cf6] hover:bg-[#7c5cf6]/30 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <CheckCircle2 className="size-4" aria-hidden="true" />}
                প্রিভিউ
              </button>
            </div>
            <p className="mt-1.5 text-[10px] leading-relaxed text-ink-subtle">
              যেকোনো সাইটের <span className="text-ink-muted">সরাসরি</span> (.mp4, .webm, .ogg, .mov…) লিংক — BTL নিজস্ব প্লেয়ারে চালাবে। ইউটিউব/ফেসবুক লিংক সমর্থন করে না (তাদের নিজস্ব প্লেয়ার ছাড়া চলে না)।
            </p>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="mt-2 rounded-control border border-danger/40 bg-danger-soft px-3 py-2 text-[11px] text-[#ffb3c1]">{error}</p>
        ) : null}
      </fieldset>
    </div>
  )
}

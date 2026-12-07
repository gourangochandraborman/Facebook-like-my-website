/*
 * 14_Admin_CMS.md §25 — General Settings (production, local-first).
 * Persisted to localStorage (btl.settings) — same store the rest of the app reads.
 */

import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Clapperboard,
  Download,
  Globe,
  GraduationCap,
  ImagePlus,
  RotateCcw,
  Save,
  Settings2,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { compressImage } from '@/lib/media'
import { useAuth } from '@/context/AuthContext'
import { useSettings } from '@/context/SettingsContext'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { logSecurityEvent } from '@/lib/demo-store'
import { ComingSoonCard, ComingSoonPill } from '@/components/ui/coming-soon'
import {
  readVideoPolicy,
  resetVideoPolicy,
  writeVideoPolicy,
  DEFAULT_VIDEO_POLICY,
  type VideoRoleKey,
} from '@/lib/video-policy'

function downloadText(filename: string, text: string, mime = 'application/octet-stream') {
  const blob = new Blob([text], { type: mime })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

const IMPORTABLE_KEYS = [
  'platformName', 'platformDescription', 'contactEmail', 'supportUrl', 'websiteUrl', 'instagramUrl',
  'announcementBroadcast', 'commentNotifications', 'reactionNotifications',
  'maintenanceMessage', 'maintenanceEta', 'logoUrl',
] as const

export default function AdminGeneralSettingsPage() {
  const { user, recordSecurityEvent } = useAuth()
  const settings = useSettings()
  const { setFields } = settings

  const [form, setForm] = useState({
    platformName: settings.platformName,
    platformDescription: settings.platformDescription,
    contactEmail: settings.contactEmail,
    supportUrl: settings.supportUrl,
    websiteUrl: settings.websiteUrl,
    instagramUrl: settings.instagramUrl,
  })
  const [flash, setFlash] = useState<string | null>(null)

  const [videoPolicy, setVideoPolicy] = useState(() => readVideoPolicy())

  const toggleVideoUpload = (enabled: boolean) => {
    const next = { ...videoPolicy, modes: { ...videoPolicy.modes, upload: { enabled } } }
    writeVideoPolicy(next)
    setVideoPolicy(next)
    recordSecurityEvent({
      action: 'video_policy_changed',
      detail: `video manual upload ${enabled ? 'enabled' : 'disabled'}`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: enabled ? 'success' : 'warning',
    })
    setFlash(enabled ? 'ম্যানুয়াল ভিডিও আপলোড চালু করা হয়েছে' : 'ম্যানুয়াল ভিডিও আপলোড বন্ধ করা হয়েছে')
  }

  const toggleVideoRole = (key: VideoRoleKey) => {
    const next = {
      ...videoPolicy,
      roles: { ...videoPolicy.roles, [key]: !videoPolicy.roles[key] },
    }
    writeVideoPolicy(next)
    setVideoPolicy(next)
    recordSecurityEvent({
      action: 'video_policy_changed',
      detail: `video permission ${key} → ${next.roles[key] ? 'granted' : 'revoked'}`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      targetName: key,
      tone: next.roles[key] ? 'success' : 'warning',
    })
    setFlash(next.roles[key] ? `${key}-কে ভিডিও পারমিশন দেওয়া হয়েছে` : `${key}-র ভিডিও পারমিশন প্রত্যাহার`)
  }

  const toggleVideoLink = (enabled: boolean) => {
    const next = { ...videoPolicy, modes: { ...videoPolicy.modes, link: { enabled } } }
    writeVideoPolicy(next)
    setVideoPolicy(next)
    recordSecurityEvent({
      action: 'video_policy_changed',
      detail: `video link ${enabled ? 'enabled' : 'disabled'}`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: enabled ? 'success' : 'warning',
    })
    setFlash(enabled ? 'লিংক ভিডিও যোগ চালু করা হয়েছে' : 'লিংক ভিডিও যোগ বন্ধ করা হয়েছে')
  }

  const toggleVideoPlatformEmbed = (enabled: boolean) => {
    const next = {
      ...videoPolicy,
      modes: { ...videoPolicy.modes, platformEmbed: { enabled } },
    }
    writeVideoPolicy(next)
    setVideoPolicy(next)
    recordSecurityEvent({
      action: 'video_policy_changed',
      detail: `video platform embed (YouTube/Facebook/Vimeo) ${enabled ? 'ENABLED — third-party dependency' : 'disabled'}`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: enabled ? 'warning' : 'success',
    })
    setFlash(
      enabled
        ? 'তৃতীয়-পক্ষ এমবেড চালু — YouTube/Facebook ভিডিও BTL-এর ভেতরেই চলবে (স্কিনশট কার্ড + থিয়েটার)'
        : 'তৃতীয়-পক্ষ এমবেড বন্ধ — কোনো YouTube/Facebook অংশ থাকবে না',
    )
  }

  const toggleVideoPlatformLinkOut = (enabled: boolean) => {
    const next = {
      ...videoPolicy,
      modes: { ...videoPolicy.modes, platformLinkOut: { enabled } },
    }
    writeVideoPolicy(next)
    setVideoPolicy(next)
    recordSecurityEvent({
      action: 'video_policy_changed',
      detail: `video platform link-out button (Watch on YouTube/Facebook) ${enabled ? 'enabled' : 'disabled'}`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: enabled ? 'warning' : 'success',
    })
    setFlash(
      enabled
        ? '"Watch on {platform}" বাটন চালু — শিক্ষার্থীরা ভিডিও সোর্সে যেতে পারবেন'
        : '"Watch on {platform}" বাটন বন্ধ — ভিডিও কেবল প্ল্যাটফর্মের ভেতরেই দেখা যাবে',
    )
  }

  const resetVideoPolicyToDefault = () => {
    resetVideoPolicy()
    setVideoPolicy({ ...DEFAULT_VIDEO_POLICY })
    recordSecurityEvent({
      action: 'video_policy_changed',
      detail: 'video policy reset to default (admin only)',
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: 'warning',
    })
    setFlash('ভিডিও নীতি ডিফল্টে ফিরিয়ে আনা হয়েছে (শুধু Admin)')
  }


  const dirty = useMemo(
    () =>
      form.platformName !== settings.platformName ||
      form.platformDescription !== settings.platformDescription ||
      form.contactEmail !== settings.contactEmail ||
      form.supportUrl !== settings.supportUrl ||
      form.websiteUrl !== settings.websiteUrl ||
      form.instagramUrl !== settings.instagramUrl,
    [form, settings],
  )

  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
      setForm((current) => ({ ...current, [key]: event.target.value })),
  })

  const save = () => {
    if (!form.platformName.trim()) {
      setFlash('✕ Platform Name খালি রাখা যাবে না')
      return
    }
    setFields({ ...form })
    recordSecurityEvent({
      action: 'setting_changed',
      detail: 'General Settings updated (platform profile fields)',
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: 'success',
    })
  }

  const reset = () => {
    const defaults = {
      platformName: 'BTL Connect',
      platformDescription: 'Connect · Learn · Share · Grow',
      contactEmail: 'support@besttimelearn.com',
      supportUrl: 'https://btlconnect.pages.dev',
      websiteUrl: 'https://btlconnect.pages.dev',
      instagramUrl: 'https://instagram.com/btlconnect',
    }
    setForm(defaults)
    setFields(defaults)
    logSecurityEvent({
      action: 'setting_changed',
      detail: 'General Settings reset to defaults',
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: 'warning',
    })
    setFlash('General Settings ডিফল্টে সেট হয়েছে')
  }

  const onLogoPicked = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      // Brand tiles are small — cap hard at 256px to keep localStorage lean.
      const compressed = await compressImage(file, 256, 0.82)
      setFields({ logoUrl: compressed.dataUrl })
      recordSecurityEvent({
        action: 'setting_changed',
        detail: `Brand logo updated (${compressed.width}×${compressed.height})`,
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        tone: 'success',
      })
      setFlash('লোগো সেভ হয়েছে — topbar, favicon, og সব জায়গায় লাইভ।')
    } catch (error) {
      setFlash(error instanceof Error ? error.message : 'ইমেজ প্রসেস ব্যর্থ হয়েছে')
    }
  }

  const fileRef = useRef<HTMLInputElement>(null)

  const importSettings = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text())
      const candidate =
        parsed && typeof parsed === 'object' && parsed.settings && typeof parsed.settings === 'object'
          ? parsed.settings
          : parsed
      if (!candidate || typeof candidate !== 'object') {
        setFlash('✕ ফাইলটি বৈধ btl-settings JSON নয়')
        return
      }
      const record = candidate as Record<string, unknown>
      const picked: Record<string, unknown> = {}
      for (const key of IMPORTABLE_KEYS) {
        if (key in record) picked[key] = record[key]
      }
      if (Object.keys(picked).length === 0) {
        setFlash('✕ কোনো সমর্থিত কী পাওয়া যায়নি')
        return
      }
      setFields(picked as Partial<typeof settings>)
      setForm({
        platformName: String((picked.platformName as string) ?? settings.platformName),
        platformDescription: String((picked.platformDescription as string) ?? settings.platformDescription),
        contactEmail: String((picked.contactEmail as string) ?? settings.contactEmail),
        supportUrl: String((picked.supportUrl as string) ?? settings.supportUrl),
        websiteUrl: String((picked.websiteUrl as string) ?? settings.websiteUrl),
        instagramUrl: String((picked.instagramUrl as string) ?? settings.instagramUrl),
      })
      recordSecurityEvent({
        action: 'settings_imported',
        detail: `Imported ${Object.keys(picked).join(', ')}`,
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        tone: 'warning',
      })
      setFlash(`✓ ${Object.keys(picked).length}টি key ইমপোর্ট হয়েছে (audit-logged)`)
    } catch {
      setFlash('✕ ফাইল JSON নয় — ইমপোর্ট ব্যর্থ')
    }
  }

  const clearLogo = () => {
    setFields({ logoUrl: undefined })
    recordSecurityEvent({
      action: 'setting_changed',
      detail: 'Brand logo cleared (reverted to default)',
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: 'warning',
    })
    setFlash('লোগো মুছে ডিফল্ট "B" এ ফিরে গেছে')
  }

  /** §25 Export Settings — full btl.settings snapshot (real round-trip). */
  const exportSettings = () => {
    const snapshot = {
      exportedAt: new Date().toISOString(),
      exportedBy: user?.name ?? 'Admin',
      platform: { ...form },
      settings: { ...settings },
    }
    downloadText(
      `btl-settings-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(snapshot, null, 2),
      'application/json',
    )
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
              <Settings2 className="size-5 text-[#8ab4f8]" aria-hidden="true" />
              General Settings
            </h1>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-subtle">
              Platform-এর Global Configuration। Save করলেই persist হয় ও audit log-এ যায়।
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={exportSettings}>
              <Download className="size-4" /> Export Settings
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              aria-hidden="true"
              tabIndex={-1}
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void importSettings(file)
                event.target.value = ''
              }}
            />
            <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()}>
              <Download className="size-4" /> Import
            </Button>
            <Button size="sm" variant="outline" onClick={reset}>
              <RotateCcw className="size-4" /> Reset
            </Button>
            <Button size="sm" onClick={save} disabled={!dirty}>
              <Save className="size-4" /> Save
            </Button>
          </div>
        </div>

        {flash ? (
          <div
            role="status"
            className="animate-fade-in rounded-control border border-success/40 bg-success-soft px-4 py-2.5 text-sm text-[#7ee2a0]"
          >
            {flash}
          </div>
        ) : null}

        {/* Logo upload */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <ImagePlus className="size-4 text-[#ffd166]" aria-hidden="true" />
              Logo / Brand Mark
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-4 pt-3">
            <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-line bg-surface-raised">
              {settings.logoUrl ? (
                <img src={settings.logoUrl} alt={settings.platformName} className="size-full object-contain" />
              ) : (
                <span className="grid size-12 place-items-center rounded-xl bg-brand text-xl font-bold text-white">
                  {(settings.platformName.trim()[0] ?? 'B').toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0 max-w-md flex-1">
              <p className="text-xs font-semibold text-ink">Brand logo</p>
              <p className="mt-1 text-[10px] leading-relaxed text-ink-subtle">
                PNG/JPG, 1MB এর মধ্যে। অটো-কম্প্রেস হয়ে data-URI হিসেবে সেভ হয় (brand tile + favicon + og:image সব জায়গায় লাইভ আপডেট)।
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-control border border-line px-3 text-[11px] font-semibold text-ink-muted transition-colors hover:border-brand/50 hover:text-ink">
                  <ImagePlus className="size-3.5" aria-hidden="true" /> Logo আপলোড
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={onLogoPicked}
                  />
                </label>
                {settings.logoUrl ? (
                  <Button variant="ghost" size="sm" onClick={clearLogo}>
                    লোগো মুছুন
                  </Button>
                ) : null}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Globe className="size-4 text-[#8ab4f8]" aria-hidden="true" />
              Platform Identity
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 pt-3 sm:grid-cols-2">
            <Field label="Platform Name" htmlFor="platform-name">
              <Input id="platform-name" {...field('platformName')} maxLength={60} />
            </Field>
            <Field label="Platform Description" htmlFor="platform-description">
              <Input id="platform-description" {...field('platformDescription')} maxLength={120} />
            </Field>
            <Field label="Support Email" htmlFor="contact-email">
              <Input id="contact-email" type="email" {...field('contactEmail')} maxLength={120} />
            </Field>
            <Field label="Support URL" htmlFor="support-url">
              <Input id="support-url" type="url" {...field('supportUrl')} maxLength={200} />
            </Field>
            <Field label="Website URL" htmlFor="website-url">
              <Input id="website-url" type="url" {...field('websiteUrl')} maxLength={200} />
            </Field>
            <Field label="Instagram" htmlFor="instagram-url">
              <Input id="instagram-url" type="url" {...field('instagramUrl')} maxLength={200} />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <ShieldCheck className="size-4 text-success" aria-hidden="true" />
              Static Platform Facts (read-only এই build-এ)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3">
              {[
                ['Default Language', 'বাংলা (bn-BD)'],
                ['Time Zone', 'Asia/Dhaka (UTC+6)'],
                ['Default Theme', 'Dark (Facebook-style)'],
                ['Date Format', 'DD MMM YYYY (bn)'],
                ['Time Format', '12-hour'],
                ['Default Role', 'User'],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-control border border-line/60 bg-surface-raised px-3 py-2"
                >
                  <dt className="text-[10px] uppercase tracking-wide text-ink-subtle">{label}</dt>
                  <dd className="mt-0.5 text-[11px] text-ink">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-[10px] text-ink-subtle">
              Defaults editable করতে চাইলে localStorage keys — override via env (`VITE_*`) v1.1-এ আসবে।
            </p>
          </CardContent>
        </Card>

        {/* §25 spec map — works vs Coming Soon */}
        {/* Video posting permission — §17 addendum */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Clapperboard className="size-4 text-[#a78bfa]" aria-hidden="true" />
              ভিডিও পোস্টিং পারমিশন
              <span className="rounded-full border border-[#8b5cf6]/40 bg-[#7c5cf6]/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#c4b5fd]">§17</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-3">
            <div className="space-y-2 rounded-control border border-line/70 bg-surface-raised px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/70 pb-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink">কম্পিউটার থেকে ম্যানুয়াল আপলোড</p>
                  <p className="mt-0.5 max-w-md text-[10px] leading-relaxed text-ink-subtle">
                    গ্যালারি/কম্পিউটার থেকে সরাসরি ভিডিও ফাইল আপলোড — বন্ধ রাখলে কেউই ফাইল-ভিত্তিক ভিডিও দিতে পারবে না।
                  </p>
                </div>
                <Switch
                  checked={videoPolicy.modes.upload.enabled}
                  onCheckedChange={(value) => toggleVideoUpload(value)}
                  label="ম্যানুয়াল আপলোড চালু/বন্ধ"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink">লিংক দিয়ে ভিডিও যোগ (যেকোনো সাইট)</p>
                  <p className="mt-0.5 max-w-md text-[10px] leading-relaxed text-ink-subtle">
                    যেকোনো ওয়েব সাইটের সরাসরি media-file লিংক (.mp4, .webm, .ogg, .mov, .mkv) — BTL-এর নিজস্ব প্লেয়ারে চলবে। YouTube/Facebook-এর কোনো অংশ লাগে না।
                  </p>
                </div>
                <Switch
                  checked={videoPolicy.modes.link.enabled}
                  onCheckedChange={(value) => toggleVideoLink(value)}
                  label="লিংক ভিডিও চালু/বন্ধ"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink">তৃতীয়-পক্ষ এমবেড (YouTube / Facebook / Vimeo)</p>
                  <p className="mt-0.5 max-w-md text-[10px] leading-relaxed text-ink-subtle">
                    YouTube/Facebook পেজ লিংক দিলে ভিডিও BTL-এর ভেতরেই চলবে (অফিশিয়াল এমবেড-ফ্রেম, BTL-এর মডালে)। ডিফল্ট <span className="font-semibold text-ink">বন্ধ</span> — চালু করলে ওই সাইটের ভিডিও BTL-নির্ভর হয়। BTL প্লেয়ারে সম্ভব না (তাদের নিয়ম)।
                  </p>
                </div>
                <Switch
                  checked={videoPolicy.modes.platformEmbed.enabled}
                  onCheckedChange={(value) => toggleVideoPlatformEmbed(value)}
                  label="তৃতীয়-পক্ষ এমবেড চালু/বন্ধ"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink">"Watch on …" বাটন (তৃতীয়-পক্ষ সোর্স লিঙ্ক আউট)</p>
                  <p className="mt-0.5 max-w-md text-[10px] leading-relaxed text-ink-subtle">
                    লেশন পেজের হেডারে <span className="font-semibold">"Watch on YouTube ↗"</span> বাটন দেখাবে/লুকাবে। বন্ধ থাকলে শিক্ষার্থী প্ল্যাটফর্মের ভেতরেই সীমাবদ্ধ — কোনো বাটন দেখা যাবে না।
                  </p>
                </div>
                <Switch
                  checked={videoPolicy.modes.platformLinkOut.enabled}
                  onCheckedChange={(value) => toggleVideoPlatformLinkOut(value)}
                  label="Watch on … বাটন চালু/বন্ধ"
                />
              </div>
            </div>

            <div className="rounded-control border border-line/70 bg-surface px-4 py-3">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
                কাকে পোস্ট করার পারমিশন দেবেন?
              </p>
              <div className="grid gap-2 sm:grid-cols-3">
                {(
                  [
                    { key: 'admin', label: 'Admin', icon: ShieldCheck, note: 'সব কন্টেন্ট অনুমতিপ্রাপ্ত' },
                    { key: 'paid_student', label: 'Paid Student', icon: GraduationCap, note: 'পেইড কোর্স স্টুডেন্ট' },
                    { key: 'user', label: 'General User', icon: UserRound, note: 'সবার জন্য খোলা' },
                  ] as const
                ).map(({ key, label, icon: Icon, note }) => {
                  const granted = videoPolicy.roles[key]
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={granted}
                      onClick={() => toggleVideoRole(key)}
                      title={granted ? 'অনুমতিপ্রাপ্ত — বাটন চাপুন প্রত্যাহারে' : 'অনুমতি দিন'}
                      className={
                        'flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border px-3 py-3 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-50 ' +
                        (granted
                          ? 'border-[#8b5cf6]/60 bg-[#7c5cf6]/15 text-[#c4b5fd]'
                          : 'border-line/70 text-ink-muted hover:border-[#8b5cf6]/40 hover:text-ink')
                      }
                    >
                      <Icon className="size-6" aria-hidden="true" />
                      <span className="text-[11px] font-bold">{label}</span>
                      <span className="text-[9px] leading-tight text-ink-subtle">{note}</span>
                      <span className={
                        'mt-0.5 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ' +
                        (granted ? 'bg-[#7c5cf6] text-white' : 'bg-surface-raised text-ink-subtle')
                      }>
                        {granted ? 'Allowed' : 'Blocked'}
                      </span>
                    </button>
                  )
                })}
              </div>
              <p className="mt-2 text-[10px] leading-relaxed text-ink-subtle">
                ডিফল্ট: শুধু Admin (কারণ অযাচিত ভিডিও পোস্টে localStorage GB শেষ হয়)। সব রোল চালু করলে স্টোরেজ/কোটা ভাঙতে পারে। Production-এ Supabase Storage-এর সাহায্যে enforcement হবে — এখন এটি client-side।
              </p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <p className="text-[10px] text-ink-subtle">প্রয়োগ হচ্ছে: টাইপ-ভিত্তিক কম্পোজার/লিংক ফিল্ড দেখা + publish-এ আলাদা hard guard।</p>

                <button
                  type="button"
                  onClick={resetVideoPolicyToDefault}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-control border border-line px-2 py-1 text-[10px] font-semibold text-ink-muted transition-colors hover:border-brand/50 hover:text-ink"
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" /> ডিফল্টে ফিরুন (Admin-only)
                </button>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-card border border-success/30 bg-success-soft/30 p-3 text-[11px] leading-relaxed text-ink-muted">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#7ee2a0]">কাজ করে</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>Identity fields view/update (persisted + audit)</li>
              <li>Logo / Favicon / SEO meta — সব live (topbar + og:image + title)</li>
              <li>Footer + Privacy/Terms (/privacy, /terms)</li>
              <li>Export + Import Settings (JSON round-trip)</li>
              <li>Reset to defaults (audit-logged)</li>
            </ul>
          </div>
          <ComingSoonCard title="Homepage Configuration" body="CMS-driven landing (sections reorder/hide) — future page builder।" />
          <ComingSoonCard title="Custom Theme Toggle" body="Dark/light switch গ্লোবালি — dark only for now।" />
          <ComingSoonCard title="Default Currency / Time Zone" body="Currency (future payments) ও TZ config — future।" />
        </div>

        <p className="flex flex-wrap items-center justify-center gap-2 text-[10px] text-ink-subtle">
          <ComingSoonPill /> Version Control এই demo-তে নেই (settings store unversioned) · Realtime Settings sync v1.1-এ।{' '}
          <Link to="/admin/cms" className="font-semibold text-[#8ab4f8] hover:underline">
            CMS &amp; Settings →
          </Link>
          <Link to="/admin/maintenance" className="font-semibold text-[#8ab4f8] hover:underline">
            Maintenance Mode →
          </Link>
        </p>
      </div>
    </AppShell>
  )
}

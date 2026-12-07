/*
 * 15_Student_Dashboard.md — Part 7: Account Settings, Profile, Password &
 * Privacy.
 *
 * This page reuses the existing AuthContext/account store (profile + password),
 * the shared notification-preference store (Notifications page owns editing),
 * the existing deletion-request flow, and the existing security-event audit
 * trail. Nothing is duplicated or seeded just to make the page look complete.
 *
 * Demo limits are stated in the UI: profiles/photos are local to this browser,
 * email verification/MFA/session revocation are not provided by the demo
 * authentication layer, and privacy is enforced by the demo's own member
 * directory + global member search (not by a live RLS backend).
 */
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import {
  AlertTriangle,
  ArrowRight,
  AtSign,
  BadgeCheck,
  Bell,
  Camera,
  CheckCircle2,
  Clock,
  Globe,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Phone,
  Save,
  Settings2,
  ShieldCheck,
  Trash2,
  UserRound,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Field, Input, Textarea } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { securityEventStore, notificationPreferencesStore } from '@/lib/demo-store'
import {
  AVATAR_ACCEPT,
  AVATAR_PX,
  MAX_AVATAR_MB,
  downscaleAvatarToSquare,
  validateAvatarFile,
} from '@/lib/avatar-image'
import { actionLabelFor } from '@/lib/activity-labels'
import {
  PROFILE_BIO_MAX,
  PROFILE_NAME_MAX,
  PROFILE_USERNAME_MAX,
  firstProfileError,
  validateProfileInput,
  type ProfileErrors,
} from '@/lib/profile'
import { privacyPreferencesStore } from '@/lib/privacy-preferences'
import {
  passwordPolicyError,
  readSecurityPolicy,
} from '@/lib/security-local'
import { formatDateTime } from '@/lib/security'
import { cn, formatRelativeTime } from '@/lib/utils'
import {
  ROLE_LABEL,
  STATUS_LABEL,
  type NotificationKind,
  type SecurityEvent,
} from '@/types'

type TabId =
  | 'profile'
  | 'account'
  | 'security'
  | 'privacy'
  | 'notifications'
  | 'danger'

const TABS: Array<{ id: TabId; label: string; icon: LucideIcon }> = [
  { id: 'profile', label: 'Profile Information', icon: UserRound },
  { id: 'account', label: 'Account Information', icon: BadgeCheck },
  { id: 'security', label: 'Password & Security', icon: KeyRound },
  { id: 'privacy', label: 'Privacy Settings', icon: ShieldCheck },
  { id: 'notifications', label: 'Notification Preferences', icon: Bell },
  { id: 'danger', label: 'Account Lifecycle', icon: AlertTriangle },
]

const SECURITY_HISTORY_ACTIONS = new Set([
  'password_changed',
  'profile_updated',
  'privacy_updated',
  'deletion_requested',
])

const NOTIFICATION_PREF_LABEL: Record<NotificationKind, string> = {
  announcement: 'Course & platform announcements',
  comment: 'Comments on my posts',
  reply: 'Replies to my comments',
  reaction: 'Reactions to my posts',
  moderation: 'Moderation updates',
  system: 'Essential security & system notices',
}

interface ProfileForm {
  name: string
  username: string
  bio: string
  website: string
}

interface Notice {
  tone: 'success' | 'error'
  text: string
}

function NoticeBox({ notice }: { notice: Notice | null }) {
  if (!notice) return null
  return (
    <div
      role={notice.tone === 'error' ? 'alert' : 'status'}
      aria-live="polite"
      className={cn(
        'rounded-control border px-4 py-2.5 text-sm',
        notice.tone === 'error'
          ? 'border-danger/40 bg-danger-soft/10 text-[#ff9aa9]'
          : 'border-success/40 bg-success-soft px-4 text-[#7ee2a0]',
      )}
    >
      {notice.text}
    </div>
  )
}

function InfoRow({
  icon: Icon,
  label,
  value,
  note,
}: {
  icon: LucideIcon
  label: string
  value: ReactNode
  note?: string
}) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-control border border-line/60 bg-surface-raised/40 p-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-ink-subtle" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">
          {label}
        </p>
        <div className="mt-0.5 break-words text-sm text-ink">{value}</div>
        {note ? <p className="mt-1 text-[11px] text-ink-subtle">{note}</p> : null}
      </div>
    </div>
  )
}

export default function AccountSettingsPage() {
  const {
    user,
    isReady,
    updateProfile,
    changePassword,
    recordSecurityEvent,
    deletionRequests,
  } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const rawTab = searchParams.get('tab')
  const tab: TabId = TABS.some((item) => item.id === rawTab)
    ? (rawTab as TabId)
    : 'profile'

  const selectTab = (next: TabId) => {
    const params = new URLSearchParams(searchParams)
    if (next === 'profile') params.delete('tab')
    else params.set('tab', next)
    setSearchParams(params, { replace: true })
  }

  const onTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex = -1
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      nextIndex = (index + 1) % TABS.length
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + TABS.length) % TABS.length
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = TABS.length - 1
    }
    if (nextIndex < 0) return
    event.preventDefault()
    const next = TABS[nextIndex]
    selectTab(next.id)
    window.requestAnimationFrame(() => {
      document.getElementById(`settings-tab-${next.id}`)?.focus()
    })
  }

  const savedProfile = useMemo<ProfileForm>(
    () => ({
      name: user?.name ?? '',
      username: user?.username ?? '',
      bio: user?.bio ?? '',
      website: user?.website ?? '',
    }),
    [user?.bio, user?.name, user?.username, user?.website],
  )
  // The draft stays null until the member edits something, so external account
  // refreshes are reflected immediately without a state-syncing effect.
  const [profileDraft, setProfileDraft] = useState<ProfileForm | null>(null)
  const profileForm = profileDraft ?? savedProfile
  const [profileErrors, setProfileErrors] = useState<ProfileErrors>({})
  const [profileNotice, setProfileNotice] = useState<Notice | null>(null)
  const [profileSaving, setProfileSaving] = useState(false)
  const [pendingAvatar, setPendingAvatar] = useState<string | null | undefined>(
    undefined,
  )
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const previewAvatar =
    pendingAvatar === undefined
      ? user?.avatarUrl
      : pendingAvatar === null
        ? undefined
        : pendingAvatar

  const profileDirty =
    profileForm.name !== savedProfile.name ||
    profileForm.username !== savedProfile.username ||
    profileForm.bio !== savedProfile.bio ||
    profileForm.website !== savedProfile.website ||
    pendingAvatar !== undefined

  const setProfileField = (key: keyof ProfileForm, value: string) => {
    setProfileDraft((current) => ({
      ...(current ?? savedProfile),
      [key]: value,
    }))
    setProfileErrors((current) => ({ ...current, [key]: undefined }))
    setProfileNotice(null)
  }

  const onPickAvatar = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const fileError = validateAvatarFile(file)
    if (fileError) {
      setAvatarError(fileError)
      return
    }
    try {
      const dataUrl = await downscaleAvatarToSquare(file)
      setPendingAvatar(dataUrl)
      setAvatarError(null)
      setProfileNotice(null)
    } catch (error) {
      setAvatarError(
        error instanceof Error ? error.message : 'Image could not be processed.',
      )
    }
  }

  const saveProfile = async () => {
    if (!user || profileSaving) return
    const parsed = validateProfileInput(profileForm)
    if (firstProfileError(parsed.errors)) {
      setProfileErrors(parsed.errors)
      setProfileNotice({
        tone: 'error',
        text: 'Fix the highlighted fields before saving.',
      })
      return
    }
    if (!profileDirty) return
    setProfileSaving(true)
    setProfileNotice(null)
    try {
      await updateProfile({ ...parsed.values, avatarUrl: pendingAvatar })
      setProfileDraft(null)
      setProfileErrors({})
      setPendingAvatar(undefined)
      setProfileNotice({
        tone: 'success',
        text: 'Profile updated successfully.',
      })
    } catch (error) {
      setProfileNotice({
        tone: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'Unable to save your changes. Please try again.',
      })
    } finally {
      setProfileSaving(false)
    }
  }

  const cancelProfile = () => {
    setProfileDraft(null)
    setProfileErrors({})
    setPendingAvatar(undefined)
    setAvatarError(null)
    setProfileNotice(null)
  }

  const [passwordForm, setPasswordForm] = useState({
    current: '',
    next: '',
    confirm: '',
  })
  const [passwordErrors, setPasswordErrors] = useState<{
    current?: string
    next?: string
    confirm?: string
  }>({})
  const [passwordNotice, setPasswordNotice] = useState<Notice | null>(null)
  const [passwordSaving, setPasswordSaving] = useState(false)
  const policy = readSecurityPolicy()

  const setPasswordField = (
    key: 'current' | 'next' | 'confirm',
    value: string,
  ) => {
    setPasswordForm((current) => ({ ...current, [key]: value }))
    setPasswordErrors((current) => ({ ...current, [key]: undefined }))
    setPasswordNotice(null)
  }

  const savePassword = async () => {
    if (passwordSaving) return
    const errors: { current?: string; next?: string; confirm?: string } = {}
    if (!passwordForm.current) {
      errors.current = 'Enter your current password.'
    }
    if (!passwordForm.next) {
      errors.next = 'Enter a new password.'
    } else {
      const policyError = passwordPolicyError(passwordForm.next, policy)
      if (policyError) errors.next = policyError
      else if (passwordForm.next === passwordForm.current) {
        errors.next = 'The new password must be different from the current password.'
      }
    }
    if (!passwordForm.confirm) {
      errors.confirm = 'Confirm the new password.'
    } else if (passwordForm.next !== passwordForm.confirm) {
      errors.confirm = 'The password confirmation does not match.'
    }
    if (Object.keys(errors).length > 0) {
      setPasswordErrors(errors)
      setPasswordNotice({
        tone: 'error',
        text: 'Fix the highlighted fields before saving.',
      })
      return
    }

    setPasswordSaving(true)
    setPasswordNotice(null)
    try {
      await changePassword(passwordForm.current, passwordForm.next)
      setPasswordForm({ current: '', next: '', confirm: '' })
      setPasswordErrors({})
      setPasswordNotice({
        tone: 'success',
        text: 'Password updated successfully.',
      })
    } catch (error) {
      setPasswordNotice({
        tone: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'Unable to update your password. Please try again.',
      })
    } finally {
      setPasswordSaving(false)
    }
  }

  // Privacy uses the same draft-on-edit pattern. The persisted preference is
  // re-read every render, so a storage failure or another tab's update is
  // reflected without copying it into state via an effect.
  const storedDiscoverable = privacyPreferencesStore.list(
    user?.id ?? '',
  ).discoverable
  const [privacyDraft, setPrivacyDraft] = useState<boolean | null>(null)
  const discoverable = privacyDraft ?? storedDiscoverable
  const [privacyNotice, setPrivacyNotice] = useState<Notice | null>(null)
  const privacyDirty = discoverable !== storedDiscoverable
  const discoverabilityLocked = Boolean(user?.profileHiddenAt)

  const savePrivacy = () => {
    if (!user || !privacyDirty) return
    setPrivacyNotice(null)
    const saved = privacyPreferencesStore.save(user.id, { discoverable })
    setPrivacyDraft(null)
    if (saved.discoverable !== discoverable) {
      setPrivacyNotice({
        tone: 'error',
        text: 'Unable to save your privacy settings. Please try again.',
      })
      return
    }
    setPrivacyNotice({
      tone: 'success',
      text: 'Privacy settings updated successfully.',
    })
    recordSecurityEvent({
      action: 'privacy_updated',
      detail: `Profile discoverability ${saved.discoverable ? 'enabled' : 'disabled'}.`,
      actorId: user.id,
      actorName: user.name,
      tone: 'info',
    })
  }

  const hasUnsavedChanges = profileDirty || privacyDirty
  useEffect(() => {
    if (!hasUnsavedChanges) return
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [hasUnsavedChanges])

  if (!isReady || !user) {
    return (
      <AppShell>
        <div className="mx-auto max-w-4xl space-y-4">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-96 max-w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </AppShell>
    )
  }

  const securityHistory: SecurityEvent[] = securityEventStore
    .list()
    .filter(
      (event) =>
        event.actorId === user.id && SECURITY_HISTORY_ACTIONS.has(event.action),
    )
    .slice(0, 5)

  const notificationPrefs = notificationPreferencesStore.list(user.id)
  const deletionHistory = deletionRequests
    .filter((request) => request.userId === user.id)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
  const latestDeletion = deletionHistory[0]

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-4">
        <header>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
            <Settings2 className="size-5 text-[#8ab4f8]" aria-hidden="true" />
            Account Settings
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink-muted">
            Manage your profile, account security, and privacy preferences.
          </p>
        </header>

        <div className="grid min-w-0 gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
          <nav
            role="tablist"
            aria-label="Account settings sections"
            aria-orientation="vertical"
            className="grid grid-cols-2 gap-1 rounded-card border border-line/70 bg-surface p-2 sm:grid-cols-3 lg:grid-cols-1 lg:self-start"
          >
            {TABS.map((item, index) => {
              const Icon = item.icon
              const selected = tab === item.id
              return (
                <button
                  key={item.id}
                  id={`settings-tab-${item.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`settings-panel-${item.id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => selectTab(item.id)}
                  onKeyDown={(event) => onTabKeyDown(event, index)}
                  className={cn(
                    'flex min-w-0 cursor-pointer items-center gap-2 rounded-control px-3 py-2 text-left text-xs font-semibold transition-colors',
                    selected
                      ? 'bg-brand-soft text-[#8ab4f8]'
                      : 'text-ink-muted hover:bg-surface-hover hover:text-ink',
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span className="leading-snug">{item.label}</span>
                </button>
              )
            })}
          </nav>

          <div
            id={`settings-panel-${tab}`}
            role="tabpanel"
            aria-labelledby={`settings-tab-${tab}`}
            tabIndex={0}
            className="min-w-0 space-y-4 focus:outline-none"
          >
            {tab === 'profile' ? (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <UserRound className="size-4 text-[#8ab4f8]" aria-hidden="true" />
                      Profile Information
                    </CardTitle>
                    <CardDescription>
                      Your name, @handle, bio, website and profile photo. Email and
                      phone are identity fields and stay read-only.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5 pt-4">
                    <div className="flex flex-col gap-3 rounded-control border border-line/60 bg-surface-raised/40 p-4 sm:flex-row sm:items-center">
                      <Avatar
                        name={profileForm.name || user.name}
                        src={previewAvatar}
                        size="xl"
                        className="ring-2 ring-line/70"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink">Profile photo</p>
                        <p className="mt-1 text-[11px] leading-relaxed text-ink-subtle">
                          JPG/PNG/WebP · max {MAX_AVATAR_MB}MB · cropped to{' '}
                          {AVATAR_PX}×{AVATAR_PX}. Demo mode stores the image locally
                          in this browser; no server upload is performed.
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => fileRef.current?.click()}
                          >
                            <Camera className="size-4" /> Change photo
                          </Button>
                          {previewAvatar ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-[#ff9aa9]"
                              onClick={() => {
                                setPendingAvatar(null)
                                setAvatarError(null)
                                setProfileNotice(null)
                              }}
                            >
                              <Trash2 className="size-4" /> Remove photo
                            </Button>
                          ) : null}
                        </div>
                        <input
                          ref={fileRef}
                          type="file"
                          accept={AVATAR_ACCEPT}
                          onChange={onPickAvatar}
                          className="sr-only"
                          aria-label="Upload a profile photo"
                        />
                        {avatarError ? (
                          <p role="alert" className="mt-2 text-xs font-medium text-danger">
                            {avatarError}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field
                        label="Full name"
                        htmlFor="settings-name"
                        error={profileErrors.name}
                        hint={`${profileForm.name.length}/${PROFILE_NAME_MAX} characters`}
                      >
                        <Input
                          id="settings-name"
                          value={profileForm.name}
                          onChange={(event) =>
                            setProfileField('name', event.target.value)
                          }
                          autoComplete="name"
                          maxLength={PROFILE_NAME_MAX}
                        />
                      </Field>
                      <Field
                        label="Username"
                        htmlFor="settings-username"
                        error={profileErrors.username}
                        hint="Lowercase letters, numbers, hyphens and underscores."
                      >
                        <div className="relative">
                          <AtSign
                            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
                            aria-hidden="true"
                          />
                          <Input
                            id="settings-username"
                            value={profileForm.username}
                            onChange={(event) =>
                              setProfileField('username', event.target.value)
                            }
                            autoComplete="username"
                            autoCapitalize="none"
                            spellCheck={false}
                            maxLength={PROFILE_USERNAME_MAX}
                            className="pl-9"
                          />
                        </div>
                      </Field>
                    </div>

                    <Field
                      label="Bio"
                      htmlFor="settings-bio"
                      error={profileErrors.bio}
                      hint={`${profileForm.bio.length}/${PROFILE_BIO_MAX} characters`}
                    >
                      <Textarea
                        id="settings-bio"
                        value={profileForm.bio}
                        onChange={(event) =>
                          setProfileField('bio', event.target.value)
                        }
                        maxLength={PROFILE_BIO_MAX}
                        placeholder="A short introduction (optional)"
                        rows={3}
                      />
                    </Field>

                    <Field
                      label="Website"
                      htmlFor="settings-website"
                      error={profileErrors.website}
                      hint="Optional. http:// or https:// is required; a bare domain gets https://."
                    >
                      <div className="relative">
                        <Globe
                          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
                          aria-hidden="true"
                        />
                        <Input
                          id="settings-website"
                          value={profileForm.website}
                          onChange={(event) =>
                            setProfileField('website', event.target.value)
                          }
                          inputMode="url"
                          autoComplete="url"
                          placeholder="https://example.com"
                          className="pl-9"
                        />
                      </div>
                    </Field>

                    <NoticeBox notice={profileNotice} />

                    <div className="flex flex-wrap items-center gap-2 border-t border-line/60 pt-4">
                      <Button
                        onClick={() => void saveProfile()}
                        disabled={!profileDirty || profileSaving}
                      >
                        {profileSaving ? (
                          <>
                            <Loader2 className="size-4 animate-spin" /> Saving…
                          </>
                        ) : (
                          <>
                            <Save className="size-4" /> Save Changes
                          </>
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={cancelProfile}
                        disabled={profileSaving || !profileDirty}
                      >
                        Cancel
                      </Button>
                      {profileDirty ? (
                        <span className="text-[11px] font-medium text-[#ffd166]">
                          Unsaved changes
                        </span>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              </>
            ) : null}

            {tab === 'account' ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BadgeCheck className="size-4 text-success" aria-hidden="true" />
                    Account Information
                  </CardTitle>
                  <CardDescription>
                    Protected identity, role and status fields. These cannot be
                    changed through ordinary account settings.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 pt-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <InfoRow
                      icon={Mail}
                      label="Sign-in email"
                      value={user.email}
                      note="Read-only. A verified auth-provider email-change flow is not available in this demo."
                    />
                    <InfoRow
                      icon={Phone}
                      label="Phone number"
                      value={user.phone || '—'}
                      note="Read-only. Phone is linked to identity verification."
                    />
                    <InfoRow
                      icon={ShieldCheck}
                      label="Role"
                      value={ROLE_LABEL[user.role]}
                      note="Admin/subscription workflows control role changes."
                    />
                    <InfoRow
                      icon={BadgeCheck}
                      label="Account status"
                      value={STATUS_LABEL[user.status]}
                      note="System-managed; not editable from this page."
                    />
                    <InfoRow
                      icon={Clock}
                      label="Member since"
                      value={formatDateTime(user.createdAt)}
                    />
                    <InfoRow
                      icon={CheckCircle2}
                      label="Approved"
                      value={user.approvedAt ? formatDateTime(user.approvedAt) : '—'}
                    />
                    {user.batchName ? (
                      <InfoRow
                        icon={UserRound}
                        label="Batch"
                        value={user.batchName}
                        note="Admin-managed cohort field."
                      />
                    ) : null}
                    {user.teamRole ? (
                      <InfoRow
                        icon={ShieldCheck}
                        label="Team role"
                        value={user.teamRole.replace('_', ' ')}
                        note="Admin-managed team role."
                      />
                    ) : null}
                  </div>
                  {user.profileHiddenAt ? (
                    <div className="flex items-start gap-2 rounded-control border border-warning/40 bg-warning-soft/10 p-3 text-xs leading-relaxed text-[#ffd166]">
                      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      <p>
                        A moderator hid this profile on{' '}
                        {formatDateTime(user.profileHiddenAt)}. Privacy settings
                        cannot override a moderation decision.
                      </p>
                    </div>
                  ) : null}
                  <p className="text-[11px] leading-relaxed text-ink-subtle">
                    Role, status, email, phone and subscription data are protected
                    fields. No client-side value can grant extra privileges.
                  </p>
                </CardContent>
              </Card>
            ) : null}

            {tab === 'security' ? (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <KeyRound className="size-4 text-[#ffd166]" aria-hidden="true" />
                      Change Password
                    </CardTitle>
                    <CardDescription>
                      Your current password is required. The new password is stored
                      as a salted PBKDF2 hash in this demo — never as plain text.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-4">
                    <Field
                      label="Current password"
                      htmlFor="settings-current-password"
                      error={passwordErrors.current}
                    >
                      <PasswordInput
                        id="settings-current-password"
                        value={passwordForm.current}
                        onChange={(event) =>
                          setPasswordField('current', event.target.value)
                        }
                        autoComplete="current-password"
                      />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field
                        label="New password"
                        htmlFor="settings-new-password"
                        error={passwordErrors.next}
                      >
                        <PasswordInput
                          id="settings-new-password"
                          value={passwordForm.next}
                          onChange={(event) =>
                            setPasswordField('next', event.target.value)
                          }
                          autoComplete="new-password"
                        />
                      </Field>
                      <Field
                        label="Confirm new password"
                        htmlFor="settings-confirm-password"
                        error={passwordErrors.confirm}
                      >
                        <PasswordInput
                          id="settings-confirm-password"
                          value={passwordForm.confirm}
                          onChange={(event) =>
                            setPasswordField('confirm', event.target.value)
                          }
                          autoComplete="new-password"
                        />
                      </Field>
                    </div>
                    <div className="rounded-control border border-line/60 bg-surface-raised/40 p-3 text-[11px] leading-relaxed text-ink-muted">
                      <p className="font-semibold text-ink">Password policy</p>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4">
                        <li>At least {policy.minPasswordLength} characters</li>
                        {policy.requireUppercase ? <li>At least one uppercase letter</li> : null}
                        {policy.requireNumber ? <li>At least one number</li> : null}
                        {policy.requireSymbol ? <li>At least one symbol</li> : null}
                        <li>Cannot reuse one of your last five passwords</li>
                      </ul>
                    </div>
                    <NoticeBox notice={passwordNotice} />
                    <div className="flex flex-wrap items-center gap-2 border-t border-line/60 pt-4">
                      <Button
                        onClick={() => void savePassword()}
                        disabled={passwordSaving}
                      >
                        {passwordSaving ? (
                          <>
                            <Loader2 className="size-4 animate-spin" /> Updating…
                          </>
                        ) : (
                          <>
                            <Lock className="size-4" /> Update Password
                          </>
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setPasswordForm({ current: '', next: '', confirm: '' })
                          setPasswordErrors({})
                          setPasswordNotice(null)
                        }}
                        disabled={passwordSaving}
                      >
                        Clear
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <ShieldCheck className="size-4 text-[#8ab4f8]" aria-hidden="true" />
                      Security Overview
                    </CardTitle>
                    <CardDescription>
                      Only status this demo can actually observe is shown. Missing
                      provider features are labelled, never fabricated.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 pt-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <InfoRow
                        icon={Clock}
                        label="Password last changed"
                        value={
                          user.passwordChangedAt
                            ? formatDateTime(user.passwordChangedAt)
                            : 'Not recorded for this account'
                        }
                      />
                      <InfoRow
                        icon={Mail}
                        label="Email verification"
                        value={
                          <Badge tone="neutral">Not tracked in demo</Badge>
                        }
                        note="Demo sign-in uses admin approval, not a provider email-verification state."
                      />
                      <InfoRow
                        icon={ShieldCheck}
                        label="Multi-factor authentication"
                        value={<Badge tone="neutral">Not available</Badge>}
                        note="No MFA provider is connected in this demo."
                      />
                      <InfoRow
                        icon={KeyRound}
                        label="Active sessions"
                        value={<Badge tone="neutral">Not available</Badge>}
                        note="Only one local browser session exists; no revocation API is connected."
                      />
                    </div>

                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                        Recent security events
                      </h3>
                      {securityHistory.length === 0 ? (
                        <p className="mt-2 text-xs text-ink-muted">
                          No security events recorded yet.
                        </p>
                      ) : (
                        <ul className="mt-2 divide-y divide-line/60">
                          {securityHistory.map((event) => (
                            <li
                              key={event.id}
                              className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
                            >
                              <span className="font-medium text-ink">
                                {actionLabelFor(event.action)}
                              </span>
                              <time
                                dateTime={event.createdAt}
                                className="text-ink-subtle"
                                title={formatDateTime(event.createdAt)}
                              >
                                {formatRelativeTime(event.createdAt)}
                              </time>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </>
            ) : null}

            {tab === 'privacy' ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShieldCheck className="size-4 text-[#5eead4]" aria-hidden="true" />
                    Privacy Settings
                  </CardTitle>
                  <CardDescription>
                    These controls are enforced where the demo has a real surface.
                    They never override post-level visibility or moderation.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 pt-4">
                  <div className="flex flex-wrap items-start justify-between gap-4 rounded-control border border-line/60 bg-surface-raised/40 p-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink">
                        Show my profile in Members and global search
                      </p>
                      <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-muted">
                        When off, other members cannot find you in the Members
                        directory or the topbar member search. Admins still see the
                        account for moderation. Your own Profile page stays private
                        to you.
                      </p>
                      {discoverabilityLocked ? (
                        <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-[#ffd166]">
                          <AlertTriangle className="size-3.5" aria-hidden="true" />
                          A moderator hid this profile; this switch cannot re-enable
                          discovery.
                        </p>
                      ) : null}
                    </div>
                    <Switch
                      checked={discoverable}
                      onCheckedChange={(checked) => {
                        setPrivacyDraft(checked)
                        setPrivacyNotice(null)
                      }}
                      disabled={discoverabilityLocked}
                      label="Show my profile in Members and global search"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <InfoRow
                      icon={Clock}
                      label="Activity timeline"
                      value={<Badge tone="success">Private to you</Badge>}
                      note="Your activity history is owner-scoped and never shown to other members."
                    />
                    <InfoRow
                      icon={Mail}
                      label="Contact information"
                      value={<Badge tone="success">Protected</Badge>}
                      note="Email and phone are visible to you and authorized admins only."
                    />
                    <InfoRow
                      icon={Lock}
                      label="Post visibility"
                      value={<Badge tone="neutral">Unchanged</Badge>}
                      note="Privacy settings never bypass post audience rules."
                    />
                    <InfoRow
                      icon={UserRound}
                      label="Online status"
                      value={<Badge tone="neutral">Not implemented</Badge>}
                      note="No online-status feature exists, so no fake control is shown."
                    />
                  </div>

                  <NoticeBox notice={privacyNotice} />
                  <div className="flex flex-wrap items-center gap-2 border-t border-line/60 pt-4">
                    <Button
                      onClick={savePrivacy}
                      disabled={!privacyDirty || discoverabilityLocked}
                    >
                      <Save className="size-4" /> Save Privacy Settings
                    </Button>
                    {privacyDirty ? (
                      <span className="text-[11px] font-medium text-[#ffd166]">
                        Unsaved changes
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[11px] leading-relaxed text-ink-subtle">
                    Demo enforcement is client-side (localStorage) in this browser.
                    Live backend/RLS enforcement requires the separate Part 9
                    verification.
                  </p>
                </CardContent>
              </Card>
            ) : null}

            {tab === 'notifications' ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bell className="size-4 text-[#8ab4f8]" aria-hidden="true" />
                    Notification Preferences
                  </CardTitle>
                  <CardDescription>
                    One source of truth: editing lives on the Notifications page.
                    This screen shows the saved values so settings cannot drift.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 pt-4">
                  <ul className="divide-y divide-line/60 rounded-control border border-line/60">
                    {(Object.entries(NOTIFICATION_PREF_LABEL) as [
                      NotificationKind,
                      string,
                    ][]).map(([kind, label]) => {
                      const required = kind === 'system'
                      const enabled = required || notificationPrefs[kind]
                      return (
                        <li
                          key={kind}
                          className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-ink">{label}</p>
                            {required ? (
                              <p className="text-[11px] text-ink-subtle">
                                Required — cannot be disabled
                              </p>
                            ) : null}
                          </div>
                          <Badge tone={enabled ? 'success' : 'neutral'}>
                            {enabled ? 'On' : 'Off'}
                          </Badge>
                        </li>
                      )
                    })}
                  </ul>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to="/notifications?prefs=1"
                      className="inline-flex h-10 items-center gap-2 rounded-control bg-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
                    >
                      <Bell className="size-4" /> Manage notification preferences
                    </Link>
                    <span className="text-[11px] text-ink-subtle">
                      Email and browser push are not supported in this demo.
                    </span>
                  </div>
                </CardContent>
              </Card>
            ) : null}

            {tab === 'danger' ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="size-4 text-[#ff9aa9]" aria-hidden="true" />
                    Account Lifecycle
                  </CardTitle>
                  <CardDescription>
                    Deactivation is not implemented. Account deletion uses the
                    existing reviewed request flow and is never instant.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 pt-4">
                  {latestDeletion ? (
                    <div
                      className={cn(
                        'rounded-control border p-3 text-xs leading-relaxed',
                        latestDeletion.status === 'pending'
                          ? 'border-warning/40 bg-warning-soft/10 text-[#ffd166]'
                          : latestDeletion.status === 'approved'
                            ? 'border-danger/40 bg-danger-soft/10 text-[#ff9aa9]'
                            : 'border-line bg-surface-raised/40 text-ink-muted',
                      )}
                    >
                      <p className="font-semibold capitalize">
                        Latest deletion request: {latestDeletion.status}
                      </p>
                      <p className="mt-1">
                        Requested {formatDateTime(latestDeletion.createdAt)}
                        {latestDeletion.decidedAt
                          ? ` · decided ${formatDateTime(latestDeletion.decidedAt)}`
                          : ''}
                      </p>
                    </div>
                  ) : null}

                  <div className="rounded-control border border-danger/30 bg-danger-soft/5 p-4">
                    <p className="flex items-center gap-2 text-sm font-semibold text-[#ff9aa9]">
                      <Trash2 className="size-4" aria-hidden="true" /> Request account
                      deletion
                    </p>
                    <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-muted">
                      A deletion request requires your password and a deliberate
                      confirmation. An owner/admin reviews it before any account data
                      is removed. Related content follows the documented retention
                      policy.
                    </p>
                    <Link
                      to="/settings/delete-account"
                      className="mt-3 inline-flex h-9 items-center gap-2 rounded-control border border-danger/40 px-3 text-xs font-semibold text-[#ff9aa9] transition-colors hover:bg-danger-soft/20"
                    >
                      Open deletion request <ArrowRight className="size-3.5" />
                    </Link>
                  </div>
                  <p className="text-[11px] leading-relaxed text-ink-subtle">
                    Account deactivation, sign-out-all-sessions and immediate
                    deletion are not available in this demo and are not shown as
                    working controls.
                  </p>
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      </div>
    </AppShell>
  )
}

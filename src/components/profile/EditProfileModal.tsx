/**
 * Profile customization — edit the signed-in user's name and profile photo.
 * Photo is downscaled client-side to a 256×256 JPEG (data URL) so demo-mode
 * localStorage stays small and fast; the same path feeds every surface that
 * renders `user.avatarUrl`.
 */
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Camera, Loader2, Trash2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import {
  AVATAR_ACCEPT,
  AVATAR_PX,
  MAX_AVATAR_MB,
  downscaleAvatarToSquare,
  validateAvatarFile,
} from '@/lib/avatar-image'
import { PROFILE_NAME_MIN } from '@/lib/profile'

export function EditProfileModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean
  onClose: () => void
  onSaved: () => void
}) {
  const { user, updateProfile } = useAuth()
  const [name, setName] = useState(user?.name ?? '')
  const [pendingAvatar, setPendingAvatar] = useState<string | null | undefined>(
    undefined,
  )
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  // Re-seed the form each time the modal opens.
  useEffect(() => {
    if (open && user) {
      setName(user.name)
      setPendingAvatar(undefined)
      setError(null)
      setSaving(false)
    }
  }, [open, user])

  const previewSrc =
    pendingAvatar === undefined
      ? user?.avatarUrl
      : pendingAvatar === null
        ? undefined
        : pendingAvatar

  const onPickImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const fileError = validateAvatarFile(file)
    if (fileError) {
      setError(fileError)
      return
    }
    try {
      const dataUrl = await downscaleAvatarToSquare(file)
      setPendingAvatar(dataUrl)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image could not be processed.')
    }
  }

  const save = async () => {
    if (saving) return
    const trimmedName = name.trim()
    if (trimmedName.length < PROFILE_NAME_MIN) {
      setError('নাম কমপক্ষে ৩ অক্ষর হতে হবে।')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await updateProfile({ name: trimmedName, avatarUrl: pendingAvatar })
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'প্রোফাইল সেভ হয়নি।')
    } finally {
      setSaving(false)
    }
  }

  if (!user) return null

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="প্রোফাইল এডিট করো"
      description="পুরো নাম আর ছবি বদলাতে পারো। ইমেইল ও ফোন পরিচয় যাচাইয়ের সাথে যুক্ত — এখান থেকে বদলানো যাবে না।"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            বাতিল
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="size-4 animate-spin" /> সেভ হচ্ছে…
              </>
            ) : (
              'সেভ করো'
            )}
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center gap-3">
        <Avatar
          name={user.name}
          src={previewSrc}
          size="xl"
          className="ring-2 ring-line/70"
        />
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-control border border-line px-3 text-xs font-semibold text-ink-muted transition-colors hover:border-brand hover:text-ink"
          >
            <Camera className="size-4" /> ছবি পরিবর্তন করো
          </button>
          {previewSrc ? (
            <button
              type="button"
              onClick={() => setPendingAvatar(null)}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-control border border-danger/40 px-3 text-xs font-semibold text-[#ff9aa9] transition-colors hover:bg-danger-soft"
            >
              <Trash2 className="size-4" /> ছবি সরাও
            </button>
          ) : null}
          <input
            ref={fileRef}
            type="file"
            accept={AVATAR_ACCEPT}
            onChange={onPickImage}
            className="sr-only"
            aria-label="Upload a profile photo"
          />
        </div>
        <p className="text-[11px] text-ink-subtle">
          JPG/PNG/WebP · max {MAX_AVATAR_MB}MB · cropped to {AVATAR_PX}×{AVATAR_PX}
        </p>

        <div className="w-full">
          <label htmlFor="profile-name" className="text-xs font-medium text-ink-muted">
            পুরো নাম
          </label>
          <Input
            id="profile-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="তোমার নাম"
            autoComplete="name"
            maxLength={60}
            className="mt-1.5"
          />
        </div>

        {error ? (
          <p role="alert" className="w-full text-xs font-medium text-danger">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  )
}

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  CalendarClock,
  CalendarX2,
  Eye,
  FileText,
  Globe2,
  Image as ImageIcon,
  Info,
  Link2,
  Loader2,
  Lock,
  RefreshCw,
  Save,
  Send,
  Sparkles,
  Target,
  Upload,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { apiEnabled } from '@/lib/api-flags'
import { canUploadVideo, canLinkVideo, readVideoPolicy } from '@/lib/video-policy'
import { VideoComposerSection } from '@/components/CreateVideoSection'
import type { PostVideo } from '@/types'
import { AppShell } from '@/components/layout/AppShell'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button, buttonClasses } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { RichTextEditor } from '@/components/ui/RichTextEditor'
import { Select } from '@/components/ui/select'
import { Modal } from '@/components/ui/modal'
import { ErrorState } from '@/components/ui/state'
import { CategoryCombobox } from '@/components/ui/CategoryPicker'
import { formatRelativeTime } from '@/lib/utils'

// Emoji insertion now lives on the editor toolbar (Media group, 2026-11-15).
import { PostCard } from '@/components/feed/PostCard'
import { addPost, accountStore, logSecurityEvent, postStore } from '@/lib/demo-store'
import { sanitizeRichHtml, htmlToPlainText } from '@/lib/sanitize'
import { rateLimitStatus, recordRateLimit } from '@/lib/rate-limit'
import { validatePostDraft, POST_BODY_MAX } from '@/lib/validation'
import { canSelectAudience } from '@/lib/visibility'
import {
  canSeeDraft,
  draftStore,
  migrateLegacyDraft,
  type DraftMedia,
  type DraftRecord,
} from '@/lib/drafts'
import { ROLE_LABEL, type Post, type Role, type Visibility } from '@/types'
import {
  compressImage,
  extensionOf,
  fileToDataUrl,
  formatBytes,
  localStorageUsageBytes,
  makeThumbnail,
  sniffImageMagic,
  validateFile,
  MAX_ATTACHMENTS,
  MAX_IMAGES,
} from '@/lib/media'
import {
  hashFileBytes,
  isDuplicateUpload,
  recordUpload,
  sniffAttachmentMagic,
} from '@/lib/upload-registry'

/** ISO → `YYYY-MM-DDTHH:mm` (local) for <input type="datetime-local" />. Empty/missing → undefined. */
const toLocalInputValue = (iso: string | undefined): string | undefined => {
  if (!iso) return undefined
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return undefined
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** `YYYY-MM-DDTHH:mm` (local) → ISO. Empty → undefined. */
const fromLocalInputValue = (value: string): string | undefined => {
  const trimmed = value.trim()
  if (!trimmed) return undefined
  const d = new Date(trimmed)
  if (Number.isNaN(d.getTime())) return undefined
  return d.toISOString()
}

const visibilityOptions: Array<{
  value: Visibility
  label: string
  adminOnly?: boolean
}> = [
  { value: 'public', label: '🌐 Public — সবাই দেখতে পাবে' },
  { value: 'private', label: '🔒 Private — শুধু নিজের রোল ও অ্যাডমিন' },
  { value: 'unlisted', label: '🔗 Unlisted — শুধু লিংক থাকলে' },
  { value: 'admin_only', label: '🛡️ Only Admin', adminOnly: true },
  { value: 'paid_students', label: '🎓 Paid Students', adminOnly: true },
  { value: 'users', label: '👤 Users', adminOnly: true },
  { value: 'selected_users', label: '🎯 Selected Users', adminOnly: true },
]

const TEMPLATES = [
  {
    id: 'daily',
    label: '📅 Daily Plan',
    title: 'আজকের প্ল্যান — ',
    body: '- আজকে যা শিখবো বা করবো:\n- সময়:\n- শেষ হলে চেক করবো:\n- ',
    category: 'Daily Plan',
    tags: ['DailyPlan'],
  },
  {
    id: 'study',
    label: '📖 Study Plan',
    title: 'স্টাডি প্ল্যান — ',
    body: '- বিষয়:\n- লক্ষ্য:\n- সময়:\n- আজকের টাস্ক:\n- ',
    category: 'Learning',
    tags: ['StudyPlan'],
  },
  {
    id: 'freelance',
    label: '💼 Freelancing Goal',
    title: 'ফ্রিল্যান্সিং লক্ষ্য — ',
    body: '- এই মাসের লক্ষ্য:\n- ক্লায়েন্ট টার্গেট:\n- ডেলিভারেবল:\n- সময়:\n- ',
    category: 'Freelancing',
    tags: ['Freelancing', 'Goal'],
  },
  {
    id: 'weekly',
    label: '🎯 Weekly Target',
    title: 'এই সপ্তাহের টার্গেট',
    body: '- এই সপ্তাহে করবো:\n- ১. \n- ২. \n- ৩. \n- ',
    category: 'Goals',
    tags: ['WeeklyGoal'],
  },
  {
    id: 'monthly',
    label: '📈 Monthly Progress',
    title: 'মাসিক প্রোগ্রেস — ',
    body: '- এই মাসে কী শিখলাম:\n- কী করলাম:\n- কী বাকি:\n- পরের মাসের লক্ষ্য:\n- ',
    category: 'Learning',
    tags: ['MonthlyProgress'],
  },
  {
    id: 'meeting',
    label: '📝 Meeting Notes',
    title: 'Meeting Notes — ',
    body: '- আলোচ্য বিষয়:\n- সিদ্ধান্ত:\n- পরবর্তী পদক্ষেপ:\n- তারিখ:\n- ',
    category: 'Notes',
    tags: ['Meeting', 'Notes'],
  },
  {
    id: 'project',
    label: '🚀 Project Update',
    title: 'Project Update — ',
    body: '- কী করলাম আজকে:\n- কী বাকি:\n- সমস্যা:\n- সমাধান:\n- ',
    category: 'Programming',
    tags: ['ProjectUpdate'],
  },
  {
    id: 'summary',
    label: '📚 Learning Summary',
    title: 'Learning Summary — ',
    body: '- বিষয়:\n- কী শিখলাম:\n- মনে রাখার মতো বিষয়:\n- পরের ধাপ:\n- ',
    category: 'Learning',
    tags: ['LearningSummary'],
  },
]

const TITLE_MAX = 150
const BODY_MAX = POST_BODY_MAX
const TAG_MAX = 10
const TAG_LENGTH = 30

interface MediaItem {
  id: string
  kind: 'image' | 'attachment'
  name: string
  size: number
  mimeType: string
  dataUrl: string
  thumbDataUrl?: string
  width?: number
  height?: number
  progress: number
  status: 'processing' | 'ready' | 'error'
  error?: string
  /** Set when this content hash was uploaded before (advisory). */
  duplicate?: boolean
  /** Kept so error items can be retried in-session (not persisted to drafts). */
  sourceFile?: File
  alt?: string
}

const LOCALSTORAGE_WARN_BYTES = 4.2 * 1024 * 1024

/** Draft-ready media projection (drops in-flight/errored rows, keeps order). */
const toDraftMedia = (items: MediaItem[]): DraftMedia[] =>
  items
    .filter((m) => m.status === 'ready')
    .map((m) => ({
      kind: m.kind,
      name: m.name,
      size: m.size,
      mimeType: m.mimeType,
      dataUrl: m.dataUrl,
      thumbDataUrl: m.thumbDataUrl,
      width: m.width,
      height: m.height,
      alt: m.alt,
    }))

/**
 * Snapshot of the composer into a registry draft. Preserves `createdAt` for
 * drafts that already exist; stamps a fresh id otherwise.
 */
function buildDraftRecord(
  id: string | null,
  user: { id: string; name: string; role: Role },
  fields: {
    title: string
    body: string
    tags: string[]
    category: string
    visibility: Visibility
    audienceUserIds?: string[]
    scheduledAt?: string
    expiresAt?: string
  },
  media: MediaItem[],
): DraftRecord {
  const now = new Date().toISOString()
  const existing = id ? draftStore.get(id) : null
  return {
    id: id ?? `draft-${crypto.randomUUID().slice(0, 10)}`,
    authorId: user.id,
    authorName: user.name,
    authorRole: user.role,
    title: fields.title,
    body: fields.body,
    tags: fields.tags,
    category: fields.category,
    visibility: fields.visibility,
    audienceUserIds: fields.audienceUserIds,
    scheduledAt: fields.scheduledAt,
    expiresAt: fields.expiresAt,
    media: toDraftMedia(media),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  }
}

export default function CreatePostPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const editId = searchParams.get('edit')
  const draftIdParam = searchParams.get('draft')
  const duplicateIdParam = searchParams.get('duplicate')

  const editTarget = useMemo(
    () =>
      editId
        ? (postStore.list().find((post) => post.id === editId) ?? null)
        : null,
    [editId],
  )
  const editing = editId !== null

  const duplicateTarget = useMemo(
    () =>
      duplicateIdParam
        ? (postStore.list().find((post) => post.id === duplicateIdParam) ?? null)
        : null,
    [duplicateIdParam],
  )
  const duplicating = duplicateIdParam !== null
  const canDuplicate =
    duplicating &&
    !!duplicateTarget &&
    !duplicateTarget.deletedAt &&
    !!user &&
    (duplicateTarget.authorId === user.id || user.role === 'admin')

  /** Seed source for prefilling the form — edit target, duplicate target or nothing. */
  const seedTarget = editTarget ?? duplicateTarget

  const draftTarget = useMemo(
    () => (draftIdParam ? draftStore.get(draftIdParam) : null),
    [draftIdParam],
  )
  const drafting = draftIdParam !== null
  const canEditDraft =
    drafting && !!draftTarget && !!user && canSeeDraft(draftTarget, user)
  const canEdit =
    editing &&
    !!editTarget &&
    !editTarget.deletedAt &&
    !!user &&
    (editTarget.authorId === user.id || user.role === 'admin')

  // Registry draft owned by this session — null until the first autosave of a
  // brand-new post; for ?draft=<id> it's the loaded draft's id.
  const [sessionDraftId, setSessionDraftId] = useState<string | null>(
    draftTarget?.id ?? null,
  )
  const [autosaveState, setAutosaveState] = useState<
    'idle' | 'saving' | 'saved' | 'error'
  >('idle')
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null)

  // One-time migration of the legacy single-slot autosave into the registry.
  useEffect(() => {
    if (user) migrateLegacyDraft(user)
    // run once per mount — idempotent
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [title, setTitle] = useState(
    editTarget?.title ??
      (duplicateTarget ? `${duplicateTarget.title} — কপি` : undefined) ??
      draftTarget?.title ??
      '',
  )
  const [body, setBody] = useState(
    editTarget?.body ?? duplicateTarget?.body ?? draftTarget?.body ?? '',
  )
  const [tags, setTags] = useState<string[]>(
    editTarget?.tags ?? duplicateTarget?.tags ?? draftTarget?.tags ?? [],
  )
  const [tagInput, setTagInput] = useState('')
  const [category, setCategory] = useState(
    editTarget?.category ?? duplicateTarget?.category ?? draftTarget?.category ?? '',
  )
  const [visibility, setVisibility] = useState<Visibility>(
    editTarget?.visibility ?? duplicateTarget?.visibility ?? draftTarget?.visibility ?? 'public',
  )
  const [scheduledAt, setScheduledAt] = useState<string>(
    toLocalInputValue(editTarget?.scheduledAt) ??
      toLocalInputValue(draftTarget?.scheduledAt) ??
      '',
  )
  const [expiresAt, setExpiresAt] = useState<string>(
    toLocalInputValue(editTarget?.expiresAt) ??
      toLocalInputValue(draftTarget?.expiresAt) ??
      '',
  )
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>(
    editTarget?.audienceUserIds ?? duplicateTarget?.audienceUserIds ?? draftTarget?.audienceUserIds ?? [],
  )
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [previewCreatedAt] = useState(() => new Date().toISOString())
  const [notice, setNotice] = useState<string | null>(null)
  const [templateOpen, setTemplateOpen] = useState(false)
  const [pendingTemplate, setPendingTemplate] = useState<
    (typeof TEMPLATES)[number] | null
  >(null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [video, setVideo] = useState<PostVideo | null>(() => seedTarget?.video ?? null)
  const [media, setMedia] = useState<MediaItem[]>(() => {
    if (draftTarget) {
      return (draftTarget.media ?? []).map((m, i) => ({
        ...m,
        id: `restored-${i}`,
        progress: 100 as const,
        status: 'ready' as const,
      }))
    }
    if (!seedTarget) return []
    const items: MediaItem[] = []
    seedTarget.imageUrls?.forEach((url, i) =>
      items.push({
        id: `p-img-${i}`,
        kind: 'image',
        name: `image-${i + 1}.jpg`,
        size: 0,
        mimeType: 'image/jpeg',
        dataUrl: url,
        width: 800,
        height: 600,
        progress: 100,
        status: 'ready',
        alt: seedTarget.imageAlts?.[i],
      }),
    )
    seedTarget.attachments?.forEach((att, i) =>
      items.push({
        id: `p-att-${i}`,
        kind: 'attachment',
        name: att.name,
        size: att.size,
        mimeType: att.mimeType ?? 'application/octet-stream',
        dataUrl: att.dataUrl ?? '',
        progress: 100,
        status: 'ready',
      }),
    )
    return items
  })
  const fileInputRef = useRef<HTMLInputElement>(null)


  const setMediaItem = (id: string, patch: Partial<MediaItem>) =>
    setMedia((current) =>
      current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    )

  const removeMedia = (id: string) =>
    setMedia((current) => current.filter((item) => item.id !== id))

  const moveMedia = (id: string, direction: 'up' | 'down') =>
    setMedia((current) => {
      const idx = current.findIndex((item) => item.id === id)
      if (idx === -1) return current
      const next = [...current]
      const target = direction === 'up' ? idx - 1 : idx + 1
      if (target < 0 || target >= next.length) return current
      ;[next[idx], next[target]] = [next[target], next[idx]]
      return next
    })

  const processFiles = async (files: File[]) => {
    if (files.length === 0) return
    // Running tallies so the MAX_* limits hold across a multi-file batch.
    // Classification uses validateFile's own decision (extension OR MIME) —
    // NOT raw `type.startsWith('image')`, which miscounts files whose MIME is
    // empty/generic but whose extension says image (and vice versa).
    let stagedImages = media.filter((item) => item.kind === 'image').length
    let stagedAttachments = media.filter((item) => item.kind === 'attachment').length
    for (const file of files) {
      const validation = validateFile(file)
      const id = `m-${crypto.randomUUID().slice(0, 10)}`

      if (!validation.ok || !validation.kind) {
        setMedia((current) => [
          ...current,
          {
            id,
            kind: 'attachment',
            name: file.name,
            size: file.size,
            mimeType: file.type || 'application/octet-stream',
            dataUrl: '',
            progress: 100,
            status: 'error',
            error: validation.reason ?? 'এই ফাইলটি সমর্থিত নয়।',
            sourceFile: file,
          },
        ])
        continue
      }

      // Attachment format verification — PDF/ZIP/RAR/7Z must carry matching
      // magic bytes; plain-text formats (txt/md/csv/json) pass unconditionally.
      const ext = extensionOf(file.name)
      if (['pdf', 'zip', 'rar', '7z'].includes(ext)) {
        const magic = await sniffAttachmentMagic(file)
        if (magic !== ext) {
          setMedia((current) => [
            ...current,
            {
              id,
              kind: 'attachment',
              name: file.name,
              size: file.size,
              mimeType: file.type || 'application/octet-stream',
              dataUrl: '',
              progress: 100,
              status: 'error',
              error: 'ফাইলের মূল ফরম্যাট মেলেনি — এটি আসলে PDF/ZIP/RAR/7Z নয় (sniff mismatch)।',
              sourceFile: file,
            },
          ])
          continue
        }
      }

      if (validation.kind === 'image') {
        if (stagedImages >= MAX_IMAGES) {
          setNotice(`সর্বোচ্চ ${MAX_IMAGES}টি ছবি দেওয়া যাবে।`)
          continue
        }
        stagedImages += 1
        setMedia((current) => [
          ...current,
          {
            id,
            kind: 'image',
            name: file.name,
            size: file.size,
            mimeType: file.type || 'image/jpeg',
            dataUrl: '',
            progress: 20,
            status: 'processing',
            sourceFile: file,
          },
        ])
        try {
          if (localStorageUsageBytes() > LOCALSTORAGE_WARN_BYTES) {
            setMediaItem(id, {
              progress: 100,
              status: 'error',
              error: 'লোকাল স্টোরেজ পূর্ণ — আর ফাইল রাখা যাবে না।',
            })
            continue
          }
          const sniffed = await sniffImageMagic(file)
          if (!sniffed) {
            setMediaItem(id, {
              progress: 100,
              status: 'error',
              error: 'ছবির আসল ফরম্যাট শনাক্ত করা যায়নি বা ফাইলটি করাপ্টেড — আপলোড বাতিল।',
            })
            continue
          }
          const fileHash = await hashFileBytes(file).catch(() => null)
          const duplicate = fileHash !== null && isDuplicateUpload(fileHash)
          if (duplicate) {
            setNotice('এই ফাইলটি আগে আপলোড করেছো বলে মনে হচ্ছে — স্ক্যান করা হয়েছে, আপলোড চলবে।')
          }
          setMediaItem(id, { progress: 45 })
          const { dataUrl, width, height, size } = await compressImage(
            file,
            1600,
            0.72,
          )
          setMediaItem(id, { progress: 78 })
          const thumbDataUrl = await makeThumbnail(dataUrl, 320)
          // Accurate post-process quota check — GIFs keep their original bytes,
          // so a single huge file can slip past the cheap pre-check. UTF-16 ×2.
          const projected =
            localStorageUsageBytes() + (dataUrl.length + thumbDataUrl.length) * 2
          if (projected > LOCALSTORAGE_WARN_BYTES) {
            setMediaItem(id, {
              progress: 100,
              status: 'error',
              error: 'লোকাল স্টোরেজ পূর্ণ — এই ছবিটি রাখা গেল না।',
            })
            continue
          }
          if (fileHash) recordUpload(fileHash)
          setMediaItem(id, { progress: 100, status: 'ready', dataUrl, thumbDataUrl, width, height, size, duplicate })
        } catch (error) {
          setMediaItem(id, {
            progress: 100,
            status: 'error',
            error: error instanceof Error ? error.message : 'ছবি প্রসেস করা যায়নি।',
          })
        }
      } else {
        if (stagedAttachments >= MAX_ATTACHMENTS) {
          setNotice(`সর্বোচ্চ ${MAX_ATTACHMENTS}টি অ্যাটাচমেন্ট দেওয়া যাবে।`)
          continue
        }
        stagedAttachments += 1
        setMedia((current) => [
          ...current,
          {
            id,
            kind: 'attachment',
            name: file.name,
            size: file.size,
            mimeType: file.type || 'application/octet-stream',
            dataUrl: '',
            progress: 30,
            status: 'processing',
            sourceFile: file,
          },
        ])
        try {
          if (localStorageUsageBytes() > LOCALSTORAGE_WARN_BYTES) {
            setMediaItem(id, {
              progress: 100,
              status: 'error',
              error: 'লোকাল স্টোরেজ পূর্ণ — আর ফাইল রাখা যাবে না।',
            })
            continue
          }
          const fileHash = await hashFileBytes(file).catch(() => null)
          const duplicate = fileHash !== null && isDuplicateUpload(fileHash)
          if (duplicate) {
            setNotice('এই ফাইলটি আগে আপলোড করেছো বলে মনে হচ্ছে — স্ক্যান করা হয়েছে, আপলোড চলবে।')
          }
          const dataUrl = await fileToDataUrl(file)
          if (fileHash) recordUpload(fileHash)
          setMediaItem(id, { progress: 100, status: 'ready', dataUrl, size: file.size, duplicate })
        } catch (error) {
          setMediaItem(id, {
            progress: 100,
            status: 'error',
            error: error instanceof Error ? error.message : 'ফাইল পড়া যায়নি।',
          })
        }
      }
    }
  }

  const retryMedia = (item: MediaItem) => {
    const file = item.sourceFile
    if (!file) return
    // Re-run the exact same validation + pipeline from scratch.
    removeMedia(item.id)
    void processFiles([file])
  }

  const addFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    void processFiles(Array.from(fileList))
  }

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    addFiles(event.dataTransfer?.files ?? null)
  }

  // Latest own draft, surfaced only for the new-post composer (not for ?edit= / ?draft=).
  const [pendingDraft, setPendingDraft] = useState<DraftRecord | null>(() => {
    if (typeof window === 'undefined' || !user) return null
    if (editing || draftIdParam || duplicating) return null
    return draftStore.list().find((draft) => draft.authorId === user.id) ?? null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  })

  // Autosave → draft registry (debounced 1.2 s) with visible save status.
  useEffect(() => {
    if (editing || duplicating) return
    if (
      !title &&
      !body &&
      tags.length === 0 &&
      !category &&
      media.length === 0
    )
      return
    setAutosaveState('saving')
    const timer = window.setTimeout(() => {
      if (!user) return
      try {
        const record = draftStore.upsert(
          buildDraftRecord(
            sessionDraftId,
            user,
            {
              title,
              body,
              tags,
              category,
              visibility,
              audienceUserIds: visibility === 'selected_users' ? selectedUserIds : undefined,
              scheduledAt: fromLocalInputValue(scheduledAt),
              expiresAt: fromLocalInputValue(expiresAt),
            },
            media,
          ),
        )
        if (!sessionDraftId) setSessionDraftId(record.id)
        setAutosaveState('saved')
        setLastSavedAt(record.updatedAt)
      } catch {
        setAutosaveState('error')
      }
    }, 1200)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, body, tags, category, visibility, media, editing, selectedUserIds, scheduledAt, expiresAt])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 2800)
    return () => window.clearTimeout(timer)
  }, [notice])

  // Paste images/files straight onto the composer (Ctrl+V / Cmd+V).
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const files = event.clipboardData?.files
      if (!files || files.length === 0) return
      event.preventDefault()
      addFiles(files as unknown as FileList)
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const clearDraft = () => {
    if (sessionDraftId) {
      draftStore.remove(sessionDraftId)
      setSessionDraftId(null)
    }
  }

  const restoreDraft = () => {
    if (!pendingDraft) return
    setTitle(pendingDraft.title)
    setBody(pendingDraft.body)
    setTags(pendingDraft.tags)
    setCategory(pendingDraft.category)
    setVisibility(pendingDraft.visibility)
    setMedia(
      pendingDraft.media.map((m, i) => ({
        ...m,
        id: `restored-${i}`,
        progress: 100 as const,
        status: 'ready' as const,
      })),
    )
    setSessionDraftId(pendingDraft.id)
    setPendingDraft(null)
    setAutosaveState('saved')
    setLastSavedAt(pendingDraft.updatedAt)
    setNotice('খসড়া ফিরিয়ে আনা হয়েছে।')
  }

  const saveDraft = () => {
    if (!user) return
    try {
      const record = draftStore.upsert(
        buildDraftRecord(
          sessionDraftId,
          user,
          { title, body, tags, category, visibility },
          media,
        ),
      )
      if (!sessionDraftId) setSessionDraftId(record.id)
      logSecurityEvent({
        action: 'draft_saved',
        detail: title.trim() || '(শিরোনামবিহীন খসড়া)',
        actorId: user.id,
        actorName: user.name,
        tone: 'info',
        targetId: record.id,
        targetName: title.trim() || undefined,
      })
      setAutosaveState('saved')
      setLastSavedAt(record.updatedAt)
      setNotice('খসড়া সেভ হয়েছে — সব ড্রাফ্ট পাবে /drafts-এ।')
    } catch {
      setAutosaveState('error')
      setNotice('খসড়া সেভ করা যায়নি — স্টোরেজ পূর্ণ।')
    }
  }

  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          postStore
            .list()
            .map((post) => post.category)
            .filter((value): value is string => Boolean(value)),
        ),
      ).sort((a, b) => a.localeCompare(b, 'bn')),
    [],
  )

  /** §33 Selected Users — approved demo accounts other than the author. */
  const selectableAccounts = useMemo(
    () =>
      accountStore
        .list()
        .filter((account) => account.status === 'approved' && account.id !== user?.id)
        .sort((a, b) => a.name.localeCompare(b.name, 'bn')),
    [user?.id],
  )

  const storeTags = useMemo(
    () =>
      Array.from(
        new Set(postStore.list().flatMap((post) => post.tags ?? [])),
      ).sort((a, b) => a.localeCompare(b, 'bn')),
    [],
  )

  const tagSuggestions = useMemo(() => {
    const q = tagInput.trim().toLowerCase()
    if (!q) return []
    return storeTags
      .filter(
        (tag) =>
          tag.toLowerCase().includes(q) &&
          !tags.some((item) => item.toLowerCase() === tag.toLowerCase()),
      )
      .slice(0, 6)
  }, [tagInput, storeTags, tags])

  const addTag = (raw: string) => {
    const cleaned = raw
      .trim()
      .replace(/^#+/, '')
      .slice(0, TAG_LENGTH)
    if (!cleaned) return
    if (
      tags.some((tag) => tag.toLowerCase() === cleaned.toLowerCase())
    ) {
      setNotice('এই ট্যাগ ইতিমধ্যে যোগ হয়েছে।')
      setTagInput('')
      return
    }
    if (tags.length >= TAG_MAX) {
      setNotice(`সর্বোচ্চ ${TAG_MAX}টি ট্যাগ দেওয়া যায়।`)
      return
    }
    setTags((current) => [...current, cleaned])
    setTagInput('')
  }

  const removeTag = (name: string) =>
    setTags((current) => current.filter((tag) => tag !== name))

  const handleInsertImage = async (file: File) => {
    const validation = validateFile(file)
    if (!validation.ok || validation.kind !== 'image') {
      setNotice(validation.reason ?? 'শুধু ছবি ফরম্যাট (JPEG/PNG/GIF/WebP/AVIF) সমর্থিত।')
      return null
    }
    try {
      const sniffed = await sniffImageMagic(file)
      if (!sniffed) {
        setNotice('ছবির আসল ফরম্যাট শনাক্ত করা যায়নি — ইনসার্ট বাতিল।')
        return null
      }
      const { dataUrl } = await compressImage(file, 1600, 0.72)
      return { dataUrl, alt: file.name.replace(/\.[^.]+$/, '') }
    } catch {
      setNotice('ছবি কম্প্রেস করা যায়নি।')
      return null
    }
  }

  const handleAddAttachment = async (file: File) => {
    const validation = validateFile(file)
    if (!validation.ok || validation.kind !== 'attachment') {
      setNotice(validation.reason ?? 'শুধু নথি ফরম্যাট সমর্থিত (PDF/DOC/PPT/XLS/TXT/ZIP/RAR/JSON/MD).')
      return
    }
    if (media.filter((item) => item.kind === 'attachment').length >= MAX_ATTACHMENTS) {
      setNotice(`সর্বোচ্চ ${MAX_ATTACHMENTS}টি অ্যাটাচমেন্ট দেওয়া যাবে।`)
      return
    }
    try {
      if (localStorageUsageBytes() > LOCALSTORAGE_WARN_BYTES) {
        setNotice('লোকাল স্টোরেজ পূর্ণ — আর ফাইল রাখা যাবে না।')
        return
      }
      const fileHash = await hashFileBytes(file).catch(() => null)
      if (fileHash && isDuplicateUpload(fileHash)) {
        setNotice('এই ফাইলটি আগে আপলোড করেছো বলে মনে হচ্ছে — রাখা হচ্ছে।')
      }
      const magic = await sniffAttachmentMagic(file)
      if (['pdf', 'zip', 'rar', '7z'].includes((extensionOf(file.name) ?? '').toLowerCase()) &&
          magic !== extensionOf(file.name).toLowerCase()) {
        setNotice('ফাইলের মূল ফরম্যাট মেলেনি — অ্যাটাচমেন্ট বাতিল।')
        return
      }
      const dataUrl = await fileToDataUrl(file)
      if (fileHash) recordUpload(fileHash)
      setMedia((current) => [
        ...current,
        {
          id: `m-${crypto.randomUUID().slice(0, 10)}`,
          kind: 'attachment',
          name: file.name,
          size: file.size,
          mimeType: file.type || 'application/octet-stream',
          dataUrl,
          progress: 100,
          status: 'ready',
        },
      ])
    } catch {
      setNotice('ফাইল পড়া যায়নি।')
    }
  }

  const applyTemplate = (template: (typeof TEMPLATES)[number]) => {
    setTitle(template.title)
    setBody(template.body)
    setCategory(template.category)
    setTags(template.tags)
    setTemplateOpen(false)
    setPendingTemplate(null)
    setNotice(`টেমপ্লেট "${template.label}" লাগানো হয়েছে।`)
  }

  const onTemplateClick = (template: (typeof TEMPLATES)[number]) => {
    if (title.trim() || body.trim()) {
      setPendingTemplate(template)
      setTemplateOpen(false)
      return
    }
    applyTemplate(template)
  }

  // Extracted so the editor's Ctrl/Cmd+Enter shortcut (§46) can trigger the
  // exact same publish path the form's submit button uses.
  const publish = () => {
    if (!user) return
    if (!apiEnabled('Posts API')) {
      setError('অ্যাডমিন Posts API বন্ধ করেছেন — প্রকাশ করা যাচ্ছে না।')
      return
    }
    const needsUploadMode = video?.kind === 'upload'
    const needsLinkMode = video?.kind === 'link'
    if (video && needsUploadMode && !canUploadVideo(user, readVideoPolicy())) {
      setError('ম্যানুয়াল ভিডিও আপলোড বন্ধ — পারমিশন বদলাতে Admin-এর সাথে কথা বলুন।')
      return
    }
    if (video && needsLinkMode && !canLinkVideo(user, readVideoPolicy())) {
      setError('লিংক ভিডিও যোগ বন্ধ — পারমিশন বদলাতে Admin-এর সাথে কথা বলুন।')
      return
    }
    // Sanitize on write — defense in depth behind the render-time check too.
    const cleanBody = sanitizeRichHtml(body)

    const validation = validatePostDraft({
      title: title.trim(),
      body: cleanBody,
      visibility,
      tags,
      category,
      authorId: user.id,
      audienceUserIds: visibility === 'selected_users' ? selectedUserIds : undefined,
      scheduledAt: fromLocalInputValue(scheduledAt),
      expiresAt: fromLocalInputValue(expiresAt),
      ignorePostId: editing ? editTarget?.id : undefined,
    })
    if (!validation.ok) {
      setError(validation.errors[0])
      if (validation.blocked) {
        logSecurityEvent({
          action: 'publish_blocked',
          detail: `ডুপ্লিকেট: ${title.trim().slice(0, 80)}`,
          actorId: user.id,
          actorName: user.name,
          tone: 'warning',
          targetName: title.trim().slice(0, 60),
        })
      }
      return
    }
    if (!editing) {
      const limit = rateLimitStatus('postCreate', user.id)
      if (!limit.allowed) {
        setError(
          `অনেক বেশি পোস্ট করা হয়েছে — ${Math.ceil(limit.retryAfterSeconds / 60)} মিনিট পর চেষ্টা করো।`,
        )
        logSecurityEvent({
          action: 'rate_limited',
          detail: 'পোস্ট রেট লিমিট (৮/ঘণ্টা)',
          actorId: user.id,
          actorName: user.name,
          tone: 'warning',
        })
        return
      }
    }

    const readyImages = media.filter((m) => m.kind === 'image' && m.status === 'ready')
    const readyAttachments = media.filter(
      (m) => m.kind === 'attachment' && m.status === 'ready',
    )
    const hasProblems = media.some(
      (m) => m.status === 'processing' || m.status === 'error',
    )
    if (hasProblems) {
      setError(
        media.some((m) => m.status === 'processing')
          ? 'মিডিয়া প্রসেস হচ্ছে — শেষ হওয়ার আগে সাবমিট করবেন না।'
          : 'কিছু ফাইলে সমস্যা আছে — লাল ব্যাজ থাকা ফাইলগুলো সরান বা ঠিক করুন।',
      )
      return
    }

    // Spam/HTML-likeness warnings — advisory only, surfaced non-blocking.
    if (validation.warnings.length > 0) {
      setNotice(`⚠ ${validation.warnings[0]}`)
    }

    // Projected quota check — the demo store is rewritten wholesale on save,
    // so without this a too-full store would fail silently and the post would
    // be lost after navigating to /feed.
    const videoBytes = video?.url ? Math.round((video.url.length * 3) / 4) : 0
    const newMediaBytes = [...readyImages, ...readyAttachments].reduce(
      (sum, item) => sum + (item.dataUrl?.length ?? 0) + (item.thumbDataUrl?.length ?? 0),
      0,
    ) * 2 + videoBytes
    if (localStorageUsageBytes() + newMediaBytes > LOCALSTORAGE_WARN_BYTES) {
      setError(
        'লোকাল স্টোরেজ পূর্ণ — পোস্টটি সেভ করা যাচ্ছে না। কিছু মিডিয়া সরিয়ে আবার চেষ্টা করুন।',
      )
      return
    }

    setSaving(true)

    if (editing) {
      if (!canEdit || !editTarget) return
      const updated: Post = {
        ...editTarget,
        title: title.trim(),
        body: cleanBody,
        visibility,
        audienceUserIds: visibility === 'selected_users' ? selectedUserIds : undefined,
        scheduledAt: fromLocalInputValue(scheduledAt),
        expiresAt: fromLocalInputValue(expiresAt),
        tags,
        category: category.trim() || undefined,
        imageUrls: readyImages.map((m) => m.dataUrl),
        imageAlts: readyImages.map((m) => m.alt?.trim() ?? ''),
        attachments: readyAttachments.map((m) => ({
          name: m.name,
          size: m.size,
          mimeType: m.mimeType,
          dataUrl: m.dataUrl,
        })),
        video: video ?? undefined,
        editedAt: new Date().toISOString(),
      }
      postStore.save(
        postStore
          .list()
          .map((post) => (post.id === editTarget.id ? updated : post)),
      )
      // §32 "Visibility Changed" / "Audience Changed" — spec's audit events.
      if (editTarget.visibility !== visibility) {
        logSecurityEvent({
          action:
            editTarget.visibility === 'admin_only' ||
            editTarget.visibility === 'paid_students' ||
            editTarget.visibility === 'users' ||
            editTarget.visibility === 'selected_users' ||
            visibility === 'admin_only' ||
            visibility === 'paid_students' ||
            visibility === 'users' ||
            visibility === 'selected_users'
              ? 'audience_changed'
              : 'visibility_changed',
          detail: `visibility: ${editTarget.visibility} → ${visibility}`,
          actorId: user.id,
          actorName: user.name,
          tone: 'info',
          targetId: editTarget.id,
          targetName: title.trim(),
        })
      }
      logSecurityEvent({
        action: 'post_edited',
        detail: `${title.trim()} · visibility: ${visibility} · ${tags.length}টি ট্যাগ`,
        actorId: user.id,
        actorName: user.name,
        tone: 'info',
        targetId: editTarget.id,
        targetName: title.trim(),
      })
      navigate(`/feed?post=${editTarget.id}`)
      return
    }

    recordRateLimit('postCreate', user.id)
    try {
      addPost(
        { id: user.id, name: user.name, role: user.role },
        {
          title: title.trim(),
          body: cleanBody,
          visibility,
          audienceUserIds: visibility === 'selected_users' ? selectedUserIds : undefined,
          scheduledAt: fromLocalInputValue(scheduledAt),
          expiresAt: fromLocalInputValue(expiresAt),
          tags,
          category: category.trim() || undefined,
          imageUrls: readyImages.map((m) => m.dataUrl),
          imageAlts: readyImages.map((m) => m.alt?.trim() ?? ''),
          attachments: readyAttachments.map((m) => ({
            name: m.name,
            size: m.size,
            mimeType: m.mimeType,
            dataUrl: m.dataUrl,
          })),
          video: video ?? undefined,
        },
      )
    } catch (publishError) {
      setError(
        publishError instanceof Error
          ? publishError.message
          : 'পোস্ট করা যাচ্ছে না — আবার চেষ্টা করুন।',
      )
      return
    }
    clearDraft()
    navigate('/feed')
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    publish()
  }

  const options = visibilityOptions.filter(
    (option) => !option.adminOnly || canSelectAudience(user?.role),
  )

  if (duplicating && !duplicateTarget) {
    return (
      <AppShell>
        <div className="mx-auto flex max-w-lg justify-center pt-10">
          <ErrorState
            code="404"
            title="পোস্টটা খুঁজে পাওয়া যায়নি"
            body="সম্ভবত এটি মুছে ফেলা হয়েছে অথবা লিংকটি ভুল।"
            action={
              <Link to="/feed" className={buttonClasses({ size: 'sm' })}>
                ফিডে ফিরে যাও
              </Link>
            }
          />
        </div>
      </AppShell>
    )
  }

  if (duplicating && !canDuplicate) {
    return (
      <AppShell>
        <div className="mx-auto flex max-w-lg justify-center pt-10">
          <ErrorState
            code="403"
            title="এই পোস্ট ডুপ্লিকেট করার অনুমতি নেই"
            body="নিজের পোস্ট ছাড়া শুধু অ্যাডমিন ডুপ্লিকেট করতে পারে; মুছে ফেলা পোস্ট ডুপ্লিকেট করা যায় না।"
            action={
              <Link
                to={duplicateTarget ? `/feed?post=${duplicateTarget.id}` : '/feed'}
                className={buttonClasses({ size: 'sm' })}
              >
                পোস্টে ফিরে যাও
              </Link>
            }
          />
        </div>
      </AppShell>
    )
  }

  if (editing && !editTarget) {
    return (
      <AppShell>
        <div className="mx-auto flex max-w-lg justify-center pt-10">
          <ErrorState
            code="404"
            title="পোস্টটা খুঁজে পাওয়া যায়নি"
            body="সম্ভবত এটি মুছে ফেলা হয়েছে অথবা লিংকটি ভুল।"
            action={
              <Link to="/feed" className={buttonClasses({ size: 'sm' })}>
                ফিডে ফিরে যাও
              </Link>
            }
          />
        </div>
      </AppShell>
    )
  }

  if (editing && editTarget && !canEdit) {
    return (
      <AppShell>
        <div className="mx-auto flex max-w-lg justify-center pt-10">
          <ErrorState
            code="403"
            title="এই পোস্ট এডিট করার অনুমতি নেই"
            body="নিজের পোস্ট ছাড়া শুধু অ্যাডমিন এডিট করতে পারে; মুছে ফেলা পোস্ট এডিট করা যায় না।"
            action={
              <Link
                to={editTarget ? `/feed?post=${editTarget.id}` : '/feed'}
                className={buttonClasses({ size: 'sm' })}
              >
                পোস্টে ফিরে যাও
              </Link>
            }
          />
        </div>
      </AppShell>
    )
  }

  if (drafting && !draftTarget) {
    return (
      <AppShell>
        <div className="mx-auto flex max-w-lg justify-center pt-10">
          <ErrorState
            code="404"
            title="খসড়াটা খুঁজে পাওয়া যায়নি"
            body="সম্ভবত এটি পোস্ট হয়ে গেছে অথবা মুছে ফেলা হয়েছে।"
            action={
              <Link to="/drafts" className={buttonClasses({ size: 'sm' })}>
                খসড়াগুলোতে ফিরে যাও
              </Link>
            }
          />
        </div>
      </AppShell>
    )
  }

  if (drafting && draftTarget && !canEditDraft) {
    return (
      <AppShell>
        <div className="mx-auto flex max-w-lg justify-center pt-10">
          <ErrorState
            code="403"
            title="এই খসড়া দেখার অনুমতি নেই"
            body="খসড়া শুধু মালিক এবং অ্যাডমিন দেখতে পারে।"
            action={
              <Link to="/drafts" className={buttonClasses({ size: 'sm' })}>
                আমার খসড়াগুলো
              </Link>
            }
          />
        </div>
      </AppShell>
    )
  }

  const visibilityIcon =
    visibility === 'public' ? (
      <Globe2 className="size-3.5" />
    ) : visibility === 'private' ? (
      <Lock className="size-3.5" />
    ) : visibility === 'unlisted' ? (
      <Link2 className="size-3.5" />
    ) : visibility === 'selected_users' ? (
      <Target className="size-3.5" />
    ) : (
      <Users className="size-3.5" />
    )

  /** §07 Visibility Preview — friendly, localized label instead of the raw enum. */
  const visibilityPreview =
    visibility === 'public'
      ? '🌐 Public — সবাই দেখতে পাবে'
      : visibility === 'private'
        ? '🔒 Private — শুধু নিজের রোল + Admin'
        : visibility === 'unlisted'
          ? '🔗 Unlisted — শুধু লিংক থাকলেই দেখা যাবে'
          : visibility === 'admin_only'
            ? '🛡️ Only Admin — শুধু অ্যাডমিনরা'
            : visibility === 'paid_students'
              ? '🎓 Paid Students — পেইড স্টুডেন্টরা'
              : visibility === 'users'
                ? '👤 Users — সাধারণ ইউজাররা'
                : `🎯 Selected Users — ${selectedUserIds.length} জন সিলেক্টেড`

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-4">
        <Link
          to={
            editing && editTarget
              ? `/feed?post=${editTarget.id}`
              : duplicating && duplicateTarget
                ? `/feed?post=${duplicateTarget.id}`
                : drafting
                  ? '/drafts'
                  : '/feed'
          }
          className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="size-4" /> ফিডে ফিরে যাও
        </Link>

        {notice ? (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-card border border-success/30 bg-success-soft/10 px-4 py-2.5 text-xs text-[#7ee2a0]"
          >
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="বার্তা মুছো"
              className="cursor-pointer rounded-md px-1.5 py-1 hover:bg-success-soft/30"
            >
              ✕
            </button>
          </div>
        ) : null}

        {pendingDraft ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-warning/30 bg-warning-soft/10 px-4 py-3 text-xs text-[#ffd166]"
          >
            <span className="min-w-0">
              ⚠️ আগের অসমাপ্ত পোস্ট পাওয়া গেছে —{' '}
              <span className="font-semibold">
                “{(pendingDraft.title || htmlToPlainText(pendingDraft.body)).slice(0, 60)}”
              </span>
            </span>
            <span className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={restoreDraft}
                className="cursor-pointer rounded-md bg-warning-soft/20 px-3 py-1.5 font-semibold transition-colors hover:bg-warning-soft/40"
              >
                ফিরিয়ে আনো
              </button>
              <Link
                to="/drafts"
                className="cursor-pointer rounded-md px-3 py-1.5 font-semibold transition-colors hover:bg-surface-hover"
              >
                সব ড্রাফ্ট
              </Link>
            </span>
          </div>
        ) : null}

        <Card>
          <CardContent className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/70 pb-4">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={user?.name ?? 'Guest'} src={user?.avatarUrl} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    {user?.name}
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <Badge tone={user?.role === 'admin' ? 'brand' : 'success'}>
                      {user ? ROLE_LABEL[user.role] : ''}
                    </Badge>
                    <span className="text-xs text-ink-subtle">
                      {editing ? 'পোস্ট সম্পাদনা' : duplicating ? 'পোস্ট ডুপ্লিকেট' : 'নতুন ওয়ার্ক প্ল্যান'}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setTemplateOpen(true)}
                  aria-haspopup="dialog"
                  className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-semibold text-ink-muted transition-colors hover:border-brand hover:text-ink"
                >
                  <Sparkles className="size-4 text-[#ffd166]" />
                  টেমপ্লেট
                </button>
              </div>
            </div>

            <form onSubmit={submit} className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="title" className="text-sm font-medium text-ink">
                    শিরোনাম
                  </label>
                  <span
                    className="text-[11px] tabular-nums text-ink-subtle"
                    aria-live="polite"
                  >
                    {title.length}/{TITLE_MAX}
                  </span>
                </div>
                <Input
                  id="title"
                  autoFocus
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="যেমন: আজকের স্টাডি প্ল্যান — Day 43"
                  maxLength={TITLE_MAX}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="body"
                  className="text-sm font-medium text-ink"
                >
                  বর্ণনা
                </label>
                <RichTextEditor
                  id="body"
                  aria-label="বর্ণনা"
                  value={body}
                  onChange={setBody}
                  editorContext="post"
                  maxLength={BODY_MAX}
                  exportName={title.trim() || undefined}
                  onSubmitShortcut={publish}
                  onInsertImage={handleInsertImage}
                  onAddAttachment={handleAddAttachment}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="visibility" className="text-sm font-medium text-ink">
                    কে দেখতে পাবে
                  </label>
                  <Select
                    id="visibility"
                    value={visibility}
                    onChange={(event) =>
                      setVisibility(event.target.value as Visibility)
                    }
                  >
                    {options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <span className="text-sm font-medium text-ink">ক্যাটাগরি (ঐচ্ছিক)</span>
                  <CategoryCombobox
                    value={category}
                    onChange={setCategory}
                    storeCategories={categories}
                  />
                </div>
              </div>

              {/* §33 Scheduled / Temporary visibility */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="scheduledAt"
                    className="flex items-center gap-1.5 text-sm font-medium text-ink"
                  >
                    <CalendarClock className="size-4 text-ink-subtle" aria-hidden="true" />
                    নির্ধারিত সময়ে প্রকাশ{' '}
                    <span className="text-[11px] font-normal text-ink-subtle">(ঐচ্ছিক)</span>
                  </label>
                  <Input
                    id="scheduledAt"
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(event) => setScheduledAt(event.currentTarget.value)}
                    aria-describedby="scheduledAt-help"
                    className="text-xs"
                  />
                  <p id="scheduledAt-help" className="text-[10px] text-ink-subtle">
                    এই সময়ের আগে পোস্ট কেউ দেখতে পাবে না (author ও admin ছাড়া) — সময় হলে স্বয়ংক্রিয়ভাবে দেখা যাবে।
                  </p>
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="expiresAt"
                    className="flex items-center gap-1.5 text-sm font-medium text-ink"
                  >
                    <CalendarX2 className="size-4 text-ink-subtle" aria-hidden="true" />
                    মেয়াদ শেষ{' '}
                    <span className="text-[11px] font-normal text-ink-subtle">(ঐচ্ছিক)</span>
                  </label>
                  <Input
                    id="expiresAt"
                    type="datetime-local"
                    value={expiresAt}
                    min={toLocalInputValue(new Date(Date.now() + 60_000).toISOString())}
                    onChange={(event) => setExpiresAt(event.currentTarget.value)}
                    aria-describedby="expiresAt-help"
                    className="text-xs"
                  />
                  <p id="expiresAt-help" className="text-[10px] text-ink-subtle">
                    এই সময়ের পর পোস্টটি লুকিয়ে যাবে (author ও admin ছাড়া)।
                  </p>
                </div>
              </div>

              {/* §33 Selected Users audience — admin only */}
              {visibility === 'selected_users' ? (
                <fieldset className="space-y-2 rounded-control border border-line bg-surface-raised p-3">
                  <legend className="px-1 text-xs font-semibold text-ink">
                    🎯 সিলেক্টেড ইউজার — {selectedUserIds.length} জন
                  </legend>
                  <p className="text-[11px] text-ink-subtle">
                    শুধু এদের টিক দেয়া থাকলেই তারা (এবং Admin) পোস্টটি দেখতে পারবে।
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectableAccounts.map((account) => {
                      const checked = selectedUserIds.includes(account.id)
                      return (
                        <button
                          key={account.id}
                          type="button"
                          onClick={() =>
                            setSelectedUserIds((current) =>
                              checked
                                ? current.filter((id) => id !== account.id)
                                : [...current, account.id],
                            )
                          }
                          aria-pressed={checked}
                          aria-label={`${account.name} সিলেক্ট করো`}
                          className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                            checked
                              ? 'border-brand bg-brand-soft text-[#8ab4f8]'
                              : 'border-line bg-surface text-ink-muted hover:border-brand hover:text-ink'
                          }`}
                        >
                          <span className="grid size-5 place-items-center rounded-full bg-canvas text-[9px] font-bold text-ink">
                            {account.name
                              .split(' ')
                              .map((w) => w[0])
                              .slice(0, 2)
                              .join('')}
                          </span>
                          {account.name}
                          <Badge tone={account.role === 'paid_student' ? 'success' : 'neutral'}>
                            {ROLE_LABEL[account.role]}
                          </Badge>
                        </button>
                      )
                    })}
                  </div>
                </fieldset>
              ) : null}

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="tags" className="text-sm font-medium text-ink">
                    ট্যাগ (ঐচ্ছিক)
                  </label>
                  <span
                    className="text-[11px] tabular-nums text-ink-subtle"
                    aria-live="polite"
                  >
                    {tags.length}/{TAG_MAX}
                  </span>
                </div>
                {tags.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 rounded-control border border-line bg-surface-raised px-3 py-2">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-full bg-surface-hover px-2.5 py-1 text-[11px] font-medium text-ink-muted"
                      >
                        #{tag}
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          aria-label={`ট্যাগ ${tag} সরান`}
                          className="cursor-pointer rounded-full p-0.5 text-ink-subtle transition-colors hover:bg-surface-hover hover:text-ink"
                        >
                          <X className="size-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : null}
                <div className="relative">
                  <Input
                    id="tags"
                    value={tagInput}
                    onChange={(event) => setTagInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ',') {
                        event.preventDefault()
                        addTag(tagInput)
                      } else if (
                        event.key === 'Backspace' &&
                        tagInput.length === 0 &&
                        tags.length > 0
                      ) {
                        removeTag(tags[tags.length - 1])
                      }
                    }}
                    onBlur={() => tagInput.trim() && addTag(tagInput)}
                    placeholder="React, DailyPlan — কমা দিয়ে আলাদা করো"
                    maxLength={TAG_LENGTH + 5}
                  />
                  {tagSuggestions.length > 0 ? (
                    <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-line bg-surface-raised shadow-pop">
                      {tagSuggestions.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onMouseDown={(event) => {
                            event.preventDefault()
                            addTag(tag)
                          }}
                          onClick={() => addTag(tag)}
                          className="block w-full cursor-pointer px-3.5 py-2 text-left text-sm text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-sm font-medium text-ink">
                  মিডিয়া ও ফাইল (ঐচ্ছিক)
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.rar,.json,.md"
                  className="hidden"
                  onChange={(event) => {
                    addFiles(event.target.files)
                    event.target.value = ''
                  }}
                />
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      fileInputRef.current?.click()
                    }
                  }}
                  onDrop={handleDrop}
                  onDragOver={(event) => event.preventDefault()}
                  className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-surface-raised px-4 py-6 text-center transition-colors hover:border-brand hover:bg-surface-hover/40 focus:border-brand focus:outline-none"
                >
                  <Upload className="size-7 text-ink-muted" />
                  <p className="text-sm font-medium text-ink">
                    ছবি বা ফাইল টেনে আনুন, অথবা এখানে ক্লিক করুন
                  </p>
                  <p className="text-[11px] leading-relaxed text-ink-subtle">
                    JPG · PNG · WebP · GIF · AVIF ছবি (সর্বোচ্চ {MAX_IMAGES}টি, প্রতিটি ≤10 MB) ·
                    PDF · DOCX · XLSX · PPT · TXT · CSV · ZIP · RAR · JSON · MD (সর্বোচ্চ {MAX_ATTACHMENTS}টি, প্রতিটি ≤5 MB) ·
                    পেস্ট (Ctrl+V) কাজ করবে
                  </p>
                </div>

                <VideoComposerSection
                  user={user ?? null}
                  video={video}
                  onVideoChange={setVideo}
                />

                {media.length > 0 ? (
                  <ul className="mt-2 space-y-2">
                    {media.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center gap-3 rounded-xl border border-line/70 bg-surface-raised p-2"
                      >
                        <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-surface-hover">
                          {item.kind === 'image' && item.status === 'ready' ? (
                            <img
                              src={item.thumbDataUrl ?? item.dataUrl}
                              alt={item.name}
                              className="size-full object-cover"
                            />
                          ) : item.kind === 'image' ? (
                            <ImageIcon className="size-6 text-ink-muted" />
                          ) : (
                            <FileText className="size-6 text-ink-muted" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-ink" title={item.name}>
                            {item.name}
                            {item.duplicate ? (
                              <span
                                className="ml-1.5 rounded-full bg-warning-soft px-1.5 py-0.5 align-middle text-[9px] font-semibold text-[#ffd166]"
                                title="এই ফাইলটি আগেও আপলোড হয়েছে"
                              >
                                🔁 আগে আপলোড করা
                              </span>
                            ) : null}
                          </p>
                          <p className="mt-0.5 text-[10px] text-ink-subtle">
                            {formatBytes(item.size)} · {item.mimeType || 'unknown'}
                          </p>
                          {item.kind === 'image' ? (
                            <input
                              type="text"
                              value={item.alt ?? ''}
                              onChange={(event) =>
                                setMediaItem(item.id, { alt: event.target.value })
                              }
                              maxLength={80}
                              placeholder="alt — ছবির বিকল্প লেখা (ঐচ্ছিক)"
                              aria-label={`${item.name}-এর alt টেক্সট`}
                              className="mt-1 h-7 w-full min-w-0 rounded-md border border-line/70 bg-canvas/60 px-2 text-[10px] text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
                            />
                          ) : null}
                          {item.status === 'processing' ? (
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-hover">
                              <div
                                className="h-full bg-brand transition-all duration-300"
                                style={{ width: `${item.progress}%` }}
                              />
                            </div>
                          ) : item.status === 'error' ? (
                            <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-medium text-danger">
                              ⚠ {item.error}
                              {item.sourceFile ? (
                                <button
                                  type="button"
                                  onClick={() => retryMedia(item)}
                                  aria-label={`${item.name} আবার চেষ্টা করুন`}
                                  className="flex cursor-pointer items-center gap-1 rounded-md bg-danger-soft/10 px-2 py-1 text-[9px] font-semibold text-[#ffb3c1] transition-colors hover:bg-danger-soft/25"
                                >
                                  <RefreshCw className="size-3" /> আবার চেষ্টা করো
                                </button>
                              ) : null}
                            </p>
                          ) : (
                            <p className="mt-1 text-[10px] font-semibold text-success">
                              ✓ প্রস্তুত
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 flex-col items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveMedia(item.id, 'up')}
                            aria-label="উপরে নিন"
                            className="cursor-pointer rounded p-1 text-ink-subtle transition-colors hover:bg-surface-hover hover:text-ink"
                          >
                            <ArrowUp className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveMedia(item.id, 'down')}
                            aria-label="নিচে নিন"
                            className="cursor-pointer rounded p-1 text-ink-subtle transition-colors hover:bg-surface-hover hover:text-ink"
                          >
                            <ArrowDown className="size-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeMedia(item.id)}
                          aria-label="এই ফাইল সরান"
                          className="cursor-pointer shrink-0 rounded p-1.5 text-ink-subtle transition-colors hover:bg-danger-soft hover:text-[#ff9aa9]"
                        >
                          <X className="size-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <div className="flex items-start gap-2 rounded-control border border-line/70 bg-surface-raised px-3.5 py-3 text-xs leading-relaxed text-ink-muted">
                <Info className="mt-0.5 size-4 shrink-0 text-[#8ab4f8]" />
                {editing
                  ? 'এডিট করলে পোস্টে "Edited" লেবেল যুক্ত হবে। Like/comment কাউন্ট অপরিবর্তিত থাকবে।'
                  : 'খসড়া অটোসেভ হয় (১.২ সেকেন্ড)। এই ফেজে পোস্ট লোকাল ডেমো স্টোরে সেভ হচ্ছে।'}
              </div>

              {error ? (
                <p role="alert" className="text-sm font-medium text-danger">
                  {error}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-4">
                <span className="flex flex-col gap-1 text-xs text-ink-subtle">
                  <span className="flex items-center gap-1.5">
                    {visibilityIcon}
                    নির্বাচিত: {visibilityPreview}
                  </span>
                  {!editing && autosaveState !== 'idle' ? (
                    <span
                      role="status"
                      aria-live="polite"
                      className={
                        autosaveState === 'error'
                          ? 'flex items-center gap-1.5 font-medium text-danger'
                          : 'flex items-center gap-1.5 text-ink-subtle'
                      }
                    >
                      {autosaveState === 'saving' ? (
                        '🟡 সেভ হচ্ছে…'
                      ) : autosaveState === 'error' ? (
                        <>
                          🔴 সেভ হয়নি —
                          <button
                            type="button"
                            onClick={saveDraft}
                            className="cursor-pointer font-semibold text-danger underline underline-offset-2 hover:brightness-110"
                          >
                            আবার চেষ্টা করো
                          </button>
                        </>
                      ) : lastSavedAt ? (
                        `🟢 সেভ হয়েছে (${formatRelativeTime(lastSavedAt)})`
                      ) : (
                        '🟢 সেভ হয়েছে'
                      )}
                    </span>
                  ) : null}
                </span>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setPreviewOpen(true)}
                    aria-label="পোস্টের পূর্বরূপ দেখুন"
                  >
                    <Eye className="size-4" /> প্রিভিউ
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={saveDraft}
                    aria-label="খসড়া সেভ করুন"
                    disabled={editing || duplicating}
                    className={editing || duplicating ? 'cursor-not-allowed opacity-50' : undefined}
                    title={editing || duplicating ? 'ডুপ্লিকেট/এডিট মোডে খসড়া সেভ হবে না' : undefined}
                  >
                    <Save className="size-4" /> খসড়া সেভ
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      navigate(
                        editing && editTarget
                          ? `/feed?post=${editTarget.id}`
                          : duplicating && duplicateTarget
                            ? `/feed?post=${duplicateTarget.id}`
                            : drafting
                              ? '/drafts'
                              : '/feed',
                      )
                    }
                  >
                    বাতিল
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? (
                      <>
                        <Loader2 className="size-4 animate-spin" /> পোস্ট হচ্ছে...
                      </>
                    ) : editing ? (
                      <>
                        <Send className="size-4" /> আপডেট করো
                      </>
                    ) : (
                      <>
                        <Send className="size-4" /> পোস্ট করো
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <Modal
        open={templateOpen || pendingTemplate !== null}
        onClose={() => {
          if (pendingTemplate) {
            setPendingTemplate(null)
          } else {
            setTemplateOpen(false)
          }
        }}
        title={pendingTemplate ? 'টেমপ্লেট লাগাবেন?' : 'টেমপ্লেট বাছাই করুন'}
        description={
          pendingTemplate
            ? `"${pendingTemplate.label}" লাগালে বর্তমান শিরোনাম/বর্ণনা প্রতিস্থাপিত হবে। এটি আগের কন্টেন্ট মুছে দেবে।`
            : undefined
        }
        footer={
          pendingTemplate ? (
            <>
              <button
                type="button"
                onClick={() => setPendingTemplate(null)}
                className={buttonClasses({ variant: 'ghost', size: 'sm' })}
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => applyTemplate(pendingTemplate)}
                className={buttonClasses({ size: 'sm' })}
              >
                ওভাররাইট করো
              </button>
            </>
          ) : undefined
        }
      >
        {pendingTemplate ? null : (
          <div className="grid gap-2 sm:grid-cols-2">
            {TEMPLATES.map((template) => (
              <button
                key={template.id}
                type="button"
                onClick={() => onTemplateClick(template)}
                className="cursor-pointer rounded-xl border border-line px-4 py-3 text-left text-sm text-ink-muted transition-colors hover:border-brand hover:text-ink"
              >
                {template.label}
              </button>
            ))}
          </div>
        )}
      </Modal>

      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="পোস্টের পূর্বরূপ"
        description="ফিডে ঠিক যেমন দেখা যাবে — যেমন আছে তেমনই।"
        footer={
          <button
            type="button"
            onClick={() => setPreviewOpen(false)}
            className={buttonClasses({ size: 'sm' })}
          >
            বন্ধ করুন
          </button>
        }
      >
        <div className="max-h-[70vh] overflow-y-auto">
          <PostCard
            postId="preview"
            authorName={user?.name ?? 'Guest'}
            authorRole={user?.role ?? 'user'}
            authorId={user?.id}
            title={title.trim() || '(শিরোনাম লেখা হয়নি)'}
            body={body.trim() || '(বর্ণনা লেখা হয়নি)'}
            visibility={visibility}
            createdAt={previewCreatedAt}
            scheduledAt={fromLocalInputValue(scheduledAt)}
            expiresAt={fromLocalInputValue(expiresAt)}
            audienceUserIds={visibility === 'selected_users' ? selectedUserIds : undefined}
            likeCount={0}
            commentCount={0}
            tags={tags.length > 0 ? tags : undefined}
            imageUrls={media.filter((m) => m.kind === 'image' && m.status === 'ready').map((m) => m.dataUrl)}
            imageAlts={media.filter((m) => m.kind === 'image' && m.status === 'ready').map((m) => m.alt?.trim() ?? '')}
            attachments={media.filter((m) => m.kind === 'attachment' && m.status === 'ready').map((m) => ({
              name: m.name,
              size: m.size,
              mimeType: m.mimeType,
              dataUrl: m.dataUrl,
            }))}
            video={video ?? undefined}
            canEdit={false}
            canDelete={false}
            canAdmin={false}
            canReport={false}
            canCopy={false}
            canShare={false}
          />
        </div>
      </Modal>
    </AppShell>
  )
}

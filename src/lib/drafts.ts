/**
 * Demo-mode draft registry — multi-draft, owner+admin scoped, localStorage.
 *
 * Spec (`07_Post_Creation.md` Part D / raw chat §26–27):
 * - Drafts never appear in feed/search/notifications (they live here, not in `postStore`).
 * - Only the owner and admin may see/edit a draft (enforced at the route + page).
 * - Publish flow converts a draft into a real post and removes it from the registry.
 *
 * The registry replaces the v1.2.1 single-slot `btl.composer-draft` autosave;
 * a one-time migration carries any existing legacy draft over.
 */

import { readStorage, writeStorage } from '@/lib/storage'
import { logSecurityEvent } from '@/lib/demo-store'
import type { Role, User, Visibility } from '@/types'

export interface DraftMedia {
  kind: 'image' | 'attachment'
  name: string
  size: number
  mimeType: string
  dataUrl: string
  thumbDataUrl?: string
  width?: number
  height?: number
  alt?: string
}

export interface DraftRecord {
  id: string
  authorId: string
  authorName: string
  authorRole: Role
  title: string
  body: string
  tags: string[]
  category: string
  visibility: Visibility
  /** §33 Scheduled visibility — kept across reloads/autosaves. */
  scheduledAt?: string
  /** §33 Temporary visibility — kept across reloads/autosaves. */
  expiresAt?: string
  /** §33 Selected Users audience — kept across reloads/autosaves. */
  audienceUserIds?: string[]
  media: DraftMedia[]
  createdAt: string
  updatedAt: string
}

const LEGACY_KEY = 'btl.composer-draft'

export const draftStore = {
  list(): DraftRecord[] {
    try {
      const items = readStorage<DraftRecord[]>('drafts', [])
      return [...items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    } catch {
      return []
    }
  },
  get(id: string): DraftRecord | null {
    return this.list().find((draft) => draft.id === id) ?? null
  },
  upsert(draft: DraftRecord): DraftRecord {
    const items = this.list()
    const idx = items.findIndex((item) => item.id === draft.id)
    const next =
      idx === -1
        ? [draft, ...items]
        : items.map((item) => (item.id === draft.id ? draft : item))
    writeStorage('drafts', next)
    return draft
  },
  remove(id: string): DraftRecord | null {
    const items = this.list()
    const target = items.find((item) => item.id === id) ?? null
    if (!target) return null
    writeStorage(
      'drafts',
      items.filter((item) => item.id !== id),
    )
    return target
  },
}

export function myDraftCount(userId: string): number {
  return draftStore.list().filter((draft) => draft.authorId === userId).length
}

/** Owner or admin may see a draft. */
export function canSeeDraft(
  draft: DraftRecord,
  user: Pick<User, 'id' | 'role'> | null,
): boolean {
  if (!user) return false
  return draft.authorId === user.id || user.role === 'admin'
}

/** Drafts the viewer is allowed to see, most-recently-updated first. */
export function visibleDrafts(
  user: Pick<User, 'id' | 'role'> | null,
): DraftRecord[] {
  if (!user) return []
  const all = draftStore.list()
  return user.role === 'admin'
    ? all
    : all.filter((draft) => draft.authorId === user.id)
}

/** Silent removal used by the publish path — publishing consumes the draft. */
export function consumeDraft(id: string): DraftRecord | null {
  return draftStore.remove(id)
}

export function deleteDraft(
  id: string,
  actor: Pick<User, 'id' | 'name'>,
): DraftRecord | null {
  const removed = draftStore.remove(id)
  if (removed) {
    logSecurityEvent({
      action: 'draft_deleted',
      detail: removed.title.trim() || '(শিরোনামবিহীন খসড়া)',
      actorId: actor.id,
      actorName: actor.name,
      tone: 'warning',
      targetId: removed.id,
      targetName: removed.authorName,
    })
  }
  return removed
}

/**
 * One-time migration of the legacy single-slot composer autosave draft.
 * Returns the migrated draft id (or null). Safe to call repeatedly.
 */
export function migrateLegacyDraft(
  user: Pick<User, 'id' | 'name' | 'role'>,
): string | null {
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(LEGACY_KEY)
  } catch {
    return null
  }
  if (!raw) return null
  try {
    window.localStorage.removeItem(LEGACY_KEY)
  } catch {
    // best effort
  }
  try {
    const parsed = JSON.parse(raw) as {
      title?: string
      body?: string
      tags?: string[]
      category?: string
      visibility?: Visibility
      updatedAt?: string
      media?: DraftMedia[]
    }
    const hasContent =
      Boolean(parsed.title?.trim() || parsed.body?.trim() || parsed.tags?.length)
    if (!hasContent) return null
    const now = new Date().toISOString()
    const draft = draftStore.upsert({
      id: `draft-${crypto.randomUUID().slice(0, 10)}`,
      authorId: user.id,
      authorName: user.name,
      authorRole: user.role,
      title: parsed.title ?? '',
      body: parsed.body ?? '',
      tags: Array.isArray(parsed.tags) ? parsed.tags : [],
      category: parsed.category ?? '',
      visibility: parsed.visibility ?? 'public',
      media: Array.isArray(parsed.media) ? parsed.media : [],
      createdAt: parsed.updatedAt ?? now,
      updatedAt: parsed.updatedAt ?? now,
    })
    return draft.id
  } catch {
    return null
  }
}

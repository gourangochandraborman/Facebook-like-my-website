/**
 * §17 addendum — per-user lesson state for video posts:
 *   - My Notes  (btl.video-notes)
 *   - Bookmarks (btl.video-bookmarks)
 * Local-first, audit not required (user's own content), scoped by
 * (postId, userId). Timestamps stored as seconds, display mm:ss.
 */
export interface LessonNote {
  id: string
  postId: string
  userId: string
  timeSeconds: number | null
  text: string
  createdAt: string
  updatedAt: string
}

export interface LessonBookmark {
  id: string
  postId: string
  userId: string
  timeSeconds: number
  note: string
  createdAt: string
}

const NOTES_KEY = 'btl.video-notes'
const BOOKMARKS_KEY = 'btl.video-bookmarks'

function readAll<T>(key: string): T[] {
  try {
    const raw = window.localStorage.getItem(key)
    const parsed = raw ? (JSON.parse(raw) as T[]) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}
function writeAll<T>(key: string, items: T[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(items))
  } catch {
    /* quota */
  }
}

const newId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Date.now()))

/** mm:ss or h:mm:ss or raw seconds → seconds. NaN-safe (clamps to 0). */
export function parseTimeInput(raw: string): number {
  const clean = raw.trim()
  if (!clean) return 0
  if (/^\d+$/.test(clean)) return Math.max(0, Number(clean))
  const parts = clean.split(':').map((part) => Number(part.trim()))
  if (parts.some((part) => !Number.isFinite(part) || part < 0)) return 0
  if (parts.length === 2) return parts[0] * 60 + Math.min(59, parts[1])
  if (parts.length === 3) return parts[0] * 3600 + Math.min(59, parts[1]) * 60 + Math.min(59, parts[2])
  return 0
}

export function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const s = Math.floor(seconds)
  const minutes = Math.floor(s / 60)
  const rest = s % 60
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60)
    return `${hours}:${String(minutes % 60).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
  }
  return `${minutes}:${String(rest).padStart(2, '0')}`
}

export function listNotes(postId: string, userId: string): LessonNote[] {
  return readAll<LessonNote>(NOTES_KEY)
    .filter((note) => note.postId === postId && note.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function addNote(postId: string, userId: string, text: string, timeSeconds: number | null): LessonNote | null {
  const clean = text.trim().slice(0, 2000)
  if (clean.length < 1) return null
  const now = new Date().toISOString()
  const note: LessonNote = {
    id: `note-${newId()}`,
    postId,
    userId,
    timeSeconds,
    text: clean,
    createdAt: now,
    updatedAt: now,
  }
  writeAll(NOTES_KEY, [note, ...readAll<LessonNote>(NOTES_KEY)])
  return note
}

export function deleteNote(id: string, userId: string): void {
  writeAll(
    NOTES_KEY,
    readAll<LessonNote>(NOTES_KEY).filter((note) => !(note.id === id && note.userId === userId)),
  )
}

export function listBookmarks(postId: string, userId: string): LessonBookmark[] {
  return readAll<LessonBookmark>(BOOKMARKS_KEY)
    .filter((bookmark) => bookmark.postId === postId && bookmark.userId === userId)
    .sort((a, b) => a.timeSeconds - b.timeSeconds || a.createdAt.localeCompare(b.createdAt))
}

export function addBookmark(postId: string, userId: string, timeSeconds: number, note: string): LessonBookmark {
  const bookmark: LessonBookmark = {
    id: `bm-${newId()}`,
    postId,
    userId,
    timeSeconds: Math.max(0, Math.floor(timeSeconds)),
    note: note.trim().slice(0, 500),
    createdAt: new Date().toISOString(),
  }
  writeAll(BOOKMARKS_KEY, [...readAll<LessonBookmark>(BOOKMARKS_KEY), bookmark])
  return bookmark
}

export function deleteBookmark(id: string, userId: string): void {
  writeAll(
    BOOKMARKS_KEY,
    readAll<LessonBookmark>(BOOKMARKS_KEY).filter((bookmark) => !(bookmark.id === id && bookmark.userId === userId)),
  )
}

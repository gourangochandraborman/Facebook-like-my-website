/**
 * §17 addendum — lesson completion tracking for the Course Player.
 * Local-first (demo), per user per post. Drives the "Progress: N%" meter
 * and the ✓ marks in the Course Content sidebar.
 */
import { postStore } from '@/lib/demo-store'
import { canSeePost } from '@/lib/visibility'

const KEY = 'btl.video-completions'

interface CompletionRow {
  userId: string
  postId: string
  completedAt: string
}

function readAll(): CompletionRow[] {
  try {
    const raw = window.localStorage.getItem(KEY)
    const parsed = raw ? (JSON.parse(raw) as CompletionRow[]) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeAll(rows: CompletionRow[]): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(rows))
  } catch {
    /* quota */
  }
}

export function isLessonCompleted(userId: string, postId: string): boolean {
  return readAll().some((row) => row.userId === userId && row.postId === postId)
}

export function setLessonCompleted(userId: string, postId: string, completed: boolean): void {
  const rows = readAll()
  const without = rows.filter((row) => !(row.userId === userId && row.postId === postId))
  writeAll(
    completed ? [...without, { userId, postId, completedAt: new Date().toISOString() }] : without,
  )
}

/** Video lessons visible to this user on the feed (deleted excluded, visibility respected). */
export function visibleVideoLessons(
  user: import('@/types').User | null,
): ReturnType<typeof postStore.list> {
  return postStore
    .list()
    .filter((post) => Boolean(post.video))
    .filter((post) => canSeePost(post, { user, isAdmin: user?.role === 'admin' }))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

/** Honest progress: completed / total video lessons visible to this user. */
export function lessonProgress(user: import('@/types').User | null): {
  completed: number
  total: number
  percent: number
} {
  if (!user) return { completed: 0, total: 0, percent: 0 }
  const lessons = visibleVideoLessons(user)
  const completed = lessons.filter((lesson) => isLessonCompleted(user.id, lesson.id)).length
  const total = lessons.length
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100)
  return { completed, total, percent }
}

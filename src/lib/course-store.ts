/**
 * §17 addendum (v2) — hierarchical course structure.
 *
 * Part → Milestone → Module → Lesson. Lessons are VIDEO POSTS (postStore);
 * structure rows only reference them via postId — the feed, reactions,
 * comments etc. keep working untouched.
 *
 * Existing flat "category = module" libraries migrate on first read into
 * Part 1 / New Milestone / one module per category (ordered by first
 * appearance), lessons in creation order. After migration the structure is
 * the source of truth for the course player; posts keep their `category`
 * string (renamed along when a module is renamed) for the feed chips.
 *
 * Everything is local-first (localStorage) like the rest of the demo.
 */
import type { Post, User } from '@/types'
import {
  addPost,
  postStore,
  renameCategoryEverywhere,
} from '@/lib/demo-store'
import { canSeePost, type VisibilityContext } from '@/lib/visibility'
import { canAccessCategory } from '@/lib/category-access'
import { isLessonCompleted } from '@/lib/lesson-completions'
import { detectVideoUrl } from '@/lib/video-links'

const KEY = 'btl.course-structure'

export interface CoursePart {
  id: string
  title: string
  order: number
}
export interface CourseMilestone {
  id: string
  partId: string
  title: string
  subtitle?: string
  order: number
}
export interface CourseModule {
  id: string
  milestoneId: string
  title: string
  order: number
}
export interface CourseLessonRow {
  id: string
  moduleId: string
  postId: string
  order: number
}
export interface CourseStructure {
  parts: CoursePart[]
  milestones: CourseMilestone[]
  modules: CourseModule[]
  lessons: CourseLessonRow[]
}

const uid = (prefix: string) => `${prefix}-${crypto.randomUUID()}`
const byOrder = <T extends { order: number }>(a: T, b: T) => a.order - b.order

export function readStructure(): CourseStructure | null {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<CourseStructure>
    if (!parsed || !Array.isArray(parsed.parts) || !Array.isArray(parsed.milestones) || !Array.isArray(parsed.modules) || !Array.isArray(parsed.lessons)) {
      return null
    }
    return {
      parts: parsed.parts,
      milestones: parsed.milestones,
      modules: parsed.modules,
      lessons: parsed.lessons,
    }
  } catch {
    return null
  }
}

export function writeStructure(next: CourseStructure): CourseStructure {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* quota */
  }
  return next
}

/** One-time migration from the flat "video post per lesson, category = module" model. */
function migrate(): CourseStructure {
  const videoPosts = postStore
    .list()
    .filter((post) => Boolean(post.video))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))

  const partId = uid('part')
  const milestoneId = uid('ms')
  const structure: CourseStructure = {
    parts: [{ id: partId, title: 'Part 1', order: 0 }],
    milestones: [{ id: milestoneId, partId, title: 'New Milestone', order: 0 }],
    modules: [],
    lessons: [],
  }

  const moduleByCategory = new Map<string, string>()
  let moduleOrder = 0
  for (const post of videoPosts) {
    const key = post.category?.trim() || 'সাধারণ'
    let moduleId = moduleByCategory.get(key)
    if (!moduleId) {
      moduleId = uid('mod')
      moduleByCategory.set(key, moduleId)
      structure.modules.push({ id: moduleId, milestoneId, title: key, order: moduleOrder++ })
    }
  }

  let lessonOrder = 0
  for (const post of videoPosts) {
    const key = post.category?.trim() || 'সাধারণ'
    structure.lessons.push({
      id: uid('les'),
      moduleId: moduleByCategory.get(key) as string,
      postId: post.id,
      order: lessonOrder++,
    })
  }
  return writeStructure(structure)
}

export function ensureStructure(): CourseStructure {
  return readStructure() ?? migrate()
}

/* ─── Outline selectors (visible lessons only, per viewer) ─── */

export interface OutlineLesson {
  id: string
  post: Post
  title: string
  durationSeconds?: number
  done: boolean
}
export interface OutlineModule {
  id: string
  title: string
  lessons: OutlineLesson[]
  totalSeconds: number
  doneCount: number
}
export interface OutlineMilestone {
  id: string
  title: string
  modules: OutlineModule[]
  lessonCount: number
  doneCount: number
  totalSeconds: number
}
export interface OutlinePart {
  id: string
  title: string
  milestones: OutlineMilestone[]
  lessonCount: number
  doneCount: number
  totalSeconds: number
}
export interface CourseOutline {
  parts: OutlinePart[]
  /** Visible video posts not placed in any module yet. */
  unassigned: OutlineLesson[]
  total: number
  done: number
  totalSeconds: number
}

const visibilityContext = (user: User | null): VisibilityContext => ({
  user,
  isAdmin: user?.role === 'admin',
})

function visibleVideoPosts(user: User | null): Post[] {
  const ctx = visibilityContext(user)
  return postStore
    .list()
    .filter((post) => Boolean(post.video))
    .filter((post) => canSeePost(post, ctx))
    .filter((post) => canAccessCategory(user?.role, post.category))
}

export function courseOutline(user: User | null): CourseOutline {
  const structure = ensureStructure()
  const posts = visibleVideoPosts(user)
  const postById = new Map(posts.map((post) => [post.id, post]))
  const lessonFor = (post: Post, id: string): OutlineLesson => ({
    id,
    post,
    title: post.title,
    durationSeconds: post.video?.durationSeconds,
    done: user ? isLessonCompleted(user.id, post.id) : false,
  })
  const linked = new Set<string>()

  const parts: OutlinePart[] = []
  for (const part of [...structure.parts].sort(byOrder)) {
    const partMilestones = structure.milestones.filter((milestone) => milestone.partId === part.id)
    const milestones: OutlineMilestone[] = []
    for (const milestone of [...partMilestones].sort(byOrder)) {
      const milestoneModules = structure.modules.filter((module) => module.milestoneId === milestone.id)
      const modules: OutlineModule[] = []
      for (const module of [...milestoneModules].sort(byOrder)) {
        const rows = [...structure.lessons]
          .filter((lesson) => lesson.moduleId === module.id)
          .sort(byOrder)
        const lessons = rows.flatMap((row) => {
          const post = postById.get(row.postId)
          if (!post) return []
          linked.add(post.id)
          return [lessonFor(post, row.id)]
        })
        modules.push({
          id: module.id,
          title: module.title,
          lessons,
          totalSeconds: lessons.reduce((sum, lesson) => sum + (lesson.durationSeconds ?? 0), 0),
          doneCount: lessons.filter((lesson) => lesson.done).length,
        })
      }
      milestones.push({
        id: milestone.id,
        title: milestone.title,
        modules,
        lessonCount: modules.reduce((sum, module) => sum + module.lessons.length, 0),
        doneCount: modules.reduce((sum, module) => sum + module.doneCount, 0),
        totalSeconds: modules.reduce((sum, module) => sum + module.totalSeconds, 0),
      })
    }
    parts.push({
      id: part.id,
      title: part.title,
      milestones,
      lessonCount: milestones.reduce((sum, milestone) => sum + milestone.lessonCount, 0),
      doneCount: milestones.reduce((sum, milestone) => sum + milestone.doneCount, 0),
      totalSeconds: milestones.reduce((sum, milestone) => sum + milestone.totalSeconds, 0),
    })
  }

  const unassigned = posts
    .filter((post) => !linked.has(post.id))
    .map((post) => lessonFor(post, `unlinked-${post.id}`))

  const lessonsFlat = [
    ...parts.flatMap((part) => part.milestones.flatMap((ms) => ms.modules.flatMap((m) => m.lessons))),
    ...unassigned,
  ]
  return {
    parts,
    unassigned,
    total: lessonsFlat.length,
    done: lessonsFlat.filter((lesson) => lesson.done).length,
    totalSeconds: lessonsFlat.reduce((sum, lesson) => sum + (lesson.durationSeconds ?? 0), 0),
  }
}

/** Flat ordered list of visible lesson post ids — used for Previous/Next navigation. */
export function outlineLessonPosts(user: User | null): Post[] {
  const outline = courseOutline(user)
  return [
    ...outline.parts.flatMap((part) =>
      part.milestones.flatMap((ms) => ms.modules.flatMap((m) => m.lessons.map((l) => l.post))),
    ),
    ...outline.unassigned.map((lesson) => lesson.post),
  ]
}

/* ─── Mutations (structure only — posts are never silently deleted) ─── */

export function addPart(title: string): CourseStructure {
  const structure = ensureStructure()
  const max = structure.parts.reduce((m, part) => Math.max(m, part.order), -1)
  return writeStructure({
    ...structure,
    parts: [...structure.parts, { id: uid('part'), title: title.trim() || 'Part', order: max + 1 }],
  })
}

export function renamePart(id: string, title: string): CourseStructure {
  const structure = ensureStructure()
  const clean = title.trim() || 'Part'
  return writeStructure({
    ...structure,
    parts: structure.parts.map((part) => (part.id === id ? { ...part, title: clean } : part)),
  })
}

export function removePart(id: string): CourseStructure {
  const structure = ensureStructure()
  const milestoneIds = structure.milestones.filter((ms) => ms.partId === id).map((ms) => ms.id)
  return removeMilestones(milestoneIds, structure, new Set([id]))
}

function removeMilestones(
  milestoneIds: string[],
  structure: CourseStructure,
  dropParts: Set<string>,
): CourseStructure {
  const idSet = new Set(milestoneIds)
  const moduleIds = structure.modules
    .filter((module) => idSet.has(module.milestoneId))
    .map((module) => module.id)
  const moduleSet = new Set(moduleIds)
  return writeStructure({
    parts: structure.parts.filter((part) => !dropParts.has(part.id)),
    milestones: structure.milestones.filter((ms) => !idSet.has(ms.id)),
    modules: structure.modules.filter((module) => !moduleSet.has(module.id)),
    lessons: structure.lessons.filter((lesson) => !moduleSet.has(lesson.moduleId)),
  })
}

export function addMilestone(partId: string, title: string): CourseStructure {
  const structure = ensureStructure()
  const max = structure.milestones
    .filter((ms) => ms.partId === partId)
    .reduce((m, ms) => Math.max(m, ms.order), -1)
  return writeStructure({
    ...structure,
    milestones: [
      ...structure.milestones,
      { id: uid('ms'), partId, title: title.trim() || 'New Milestone', order: max + 1 },
    ],
  })
}

export function renameMilestone(id: string, title: string): CourseStructure {
  const structure = ensureStructure()
  const clean = title.trim() || 'New Milestone'
  return writeStructure({
    ...structure,
    milestones: structure.milestones.map((ms) => (ms.id === id ? { ...ms, title: clean } : ms)),
  })
}

export function removeMilestone(id: string): CourseStructure {
  const structure = ensureStructure()
  return removeMilestones([id], structure, new Set())
}

export function addModule(milestoneId: string, title: string): CourseStructure {
  const structure = ensureStructure()
  const max = structure.modules
    .filter((module) => module.milestoneId === milestoneId)
    .reduce((m, module) => Math.max(m, module.order), -1)
  return writeStructure({
    ...structure,
    modules: [
      ...structure.modules,
      { id: uid('mod'), milestoneId, title: title.trim() || 'New Module', order: max + 1 },
    ],
  })
}

export function renameModule(
  id: string,
  title: string,
  actor: Pick<User, 'id' | 'name'>,
): CourseStructure {
  const structure = ensureStructure()
  const module = structure.modules.find((item) => item.id === id)
  const clean = title.trim() || 'Module'
  if (module && module.title.trim() !== clean) {
    // Keep the feed category chips consistent with the module title.
    renameCategoryEverywhere(module.title, clean, actor)
  }
  return writeStructure({
    ...structure,
    modules: structure.modules.map((item) => (item.id === id ? { ...item, title: clean } : item)),
  })
}

export function removeModule(id: string): CourseStructure {
  const structure = ensureStructure()
  return writeStructure({
    ...structure,
    modules: structure.modules.filter((module) => module.id !== id),
    lessons: structure.lessons.filter((lesson) => lesson.moduleId !== id),
  })
}

export function linkLesson(moduleId: string, postId: string): CourseStructure {
  const structure = ensureStructure()
  if (structure.lessons.some((lesson) => lesson.postId === postId)) {
    // Move to the target module instead of duplicating the link.
    return writeStructure({
      ...structure,
      lessons: structure.lessons.map((lesson) =>
        lesson.postId === postId ? { ...lesson, moduleId } : lesson,
      ),
    })
  }
  const max = structure.lessons
    .filter((lesson) => lesson.moduleId === moduleId)
    .reduce((m, lesson) => Math.max(m, lesson.order), -1)
  return writeStructure({
    ...structure,
    lessons: [
      ...structure.lessons,
      { id: uid('les'), moduleId, postId, order: max + 1 },
    ],
  })
}

export function unlinkLesson(rowId: string): CourseStructure {
  const structure = ensureStructure()
  return writeStructure({
    ...structure,
    lessons: structure.lessons.filter((lesson) => lesson.id !== rowId),
  })
}

/** Reorder a sibling row one step up/down. */
export function moveSibling(
  kind: 'part' | 'milestone' | 'module' | 'lesson',
  id: string,
  direction: -1 | 1,
): CourseStructure {
  const structure = ensureStructure()
  const move = <T extends { id: string; order: number }>(rows: T[], scope: (row: T) => boolean) => {
    const siblings = rows.filter(scope).sort(byOrder)
    const index = siblings.findIndex((row) => row.id === id)
    if (index < 0) return rows
    const target = siblings[index + direction]
    if (!target) return rows
    const mine = siblings[index]
    return rows.map((row) => {
      if (row.id === mine.id) return { ...row, order: target.order }
      if (row.id === target.id) return { ...row, order: mine.order }
      return row
    })
  }

  switch (kind) {
    case 'part':
      return writeStructure({ ...structure, parts: move(structure.parts, () => true) })
    case 'milestone': {
      const anchor = structure.milestones.find((ms) => ms.id === id)
      return writeStructure({
        ...structure,
        milestones: anchor
          ? move(structure.milestones, (row) => row.partId === anchor.partId)
          : structure.milestones,
      })
    }
    case 'module': {
      const anchor = structure.modules.find((module) => module.id === id)
      return writeStructure({
        ...structure,
        modules: anchor
          ? move(structure.modules, (row) => row.milestoneId === anchor.milestoneId)
          : structure.modules,
      })
    }
    case 'lesson': {
      const anchor = structure.lessons.find((lesson) => lesson.id === id)
      return writeStructure({
        ...structure,
        lessons: anchor
          ? move(structure.lessons, (row) => row.moduleId === anchor.moduleId)
          : structure.lessons,
      })
    }
  }
}

/** Create a lesson post from a URL and link it into a module. */
export function createLesson(
  input: { title: string; url: string; notes: string; visibility: Post['visibility']; moduleId: string },
  author: Pick<User, 'id' | 'name' | 'role'>,
): { ok: true; post: Post } | { ok: false; reason: string } {
  const url = input.url.trim()
  const detected = detectVideoUrl(url)
  if (!detected) return { ok: false, reason: 'সঠিক http(s) ভিডিও লিংক দিন।' }
  const module = ensureStructure().modules.find((item) => item.id === input.moduleId)
  if (!module) return { ok: false, reason: 'মডিউল পাওয়া যায়নি।' }

  const isDirect = detected.provider === 'direct'
  const provider = isDirect ? 'direct' : detected.provider
  const providerName =
    provider === 'youtube' ? 'YouTube'
    : provider === 'facebook' ? 'Facebook'
    : provider === 'vimeo' ? 'Vimeo'
    : provider === 'dailymotion' ? 'Dailymotion'
    : provider === 'direct' ? 'Direct video'
    : 'Other site'

  const thumbnailUrl =
    provider === 'youtube' && detected.id
      ? `https://i.ytimg.com/vi/${detected.id}/hqdefault.jpg`
      : undefined

  const post = addPost(author, {
    title: input.title.trim() || detected.id || detected.domain || 'নতুন লেসন',
    body: input.notes.trim() || '<p>এই লেসনের জন্য এখনো কোনো নোট লেখা হয়নি।</p>',
    visibility: input.visibility,
    tags: [],
    category: module.title,
    video: {
      kind: 'link',
      url: detected.url,
      provider,
      domain: detected.domain,
      providerName,
      thumbnailUrl,
      durationSeconds: undefined,
    },
  })
  linkLesson(module.id, post.id)
  return { ok: true, post }
}

/** Delete a lesson — soft-deletes the underlying video post (feed handles it as deleted). */
export function deleteLessonAndPost(rowId: string): { removed: number } {
  const structure = ensureStructure()
  const row = structure.lessons.find((lesson) => lesson.id === rowId)
  if (!row) return { removed: 0 }
  postStore.save(
    postStore.list().map((post) =>
      post.id === row.postId ? { ...post, deletedAt: new Date().toISOString() } : post,
    ),
  )
  writeStructure({
    ...structure,
    lessons: structure.lessons.filter((lesson) => lesson.id !== rowId),
  })
  return { removed: 1 }
}

/** Delete just the structure link; the video post stays (feed etc. unaffected). */
export function unlinkLessonKeepPost(rowId: string): { removed: number } {
  const structure = ensureStructure()
  writeStructure({ ...structure, lessons: structure.lessons.filter((lesson) => lesson.id !== rowId) })
  return { removed: 1 }
}

export function updateLessonPost(
  rowId: string,
  patch: {
    title?: string
    notes?: string
    url?: string
    visibility?: Post['visibility']
    order?: number
    moduleId?: string
  },
): { ok: boolean; reason?: string } {
  const structure = ensureStructure()
  const row = structure.lessons.find((lesson) => lesson.id === rowId)
  if (!row) return { ok: false, reason: 'লেসন পাওয়া যায়নি।' }
  const posts = postStore.list()
  const post = posts.find((item) => item.id === row.postId)
  if (!post) return { ok: false, reason: 'ভিডিও পোস্ট পাওয়া যায়নি।' }

  const nextPost: Post = { ...post }
  if (patch.title !== undefined) nextPost.title = patch.title.trim()
  if (patch.notes !== undefined) nextPost.body = patch.notes
  if (patch.visibility !== undefined) nextPost.visibility = patch.visibility
  if (patch.url !== undefined && patch.url.trim() && patch.url.trim() !== post.video?.url) {
    const detected = detectVideoUrl(patch.url.trim())
    if (!detected) return { ok: false, reason: 'সঠিক http(s) ভিডিও লিংক দিন।' }
    const provider = detected.provider === 'direct' ? 'direct' : detected.provider
    const thumbnailUrl =
      provider === 'youtube' && detected.id
        ? `https://i.ytimg.com/vi/${detected.id}/hqdefault.jpg`
        : undefined
    nextPost.video = {
      ...post.video,
      url: detected.url,
      provider,
      domain: detected.domain,
      thumbnailUrl,
    } as NonNullable<Post['video']>
  }
  postStore.save(posts.map((item) => (item.id === post.id ? nextPost : item)))

  let lessons = structure.lessons
  if (patch.moduleId && patch.moduleId !== row.moduleId) {
    lessons = lessons.map((lesson) =>
      lesson.id === rowId ? { ...lesson, moduleId: patch.moduleId as string } : lesson,
    )
  }
  if (patch.order !== undefined && Number.isFinite(patch.order)) {
    lessons = lessons.map((lesson) =>
      lesson.id === rowId ? { ...lesson, order: Math.max(0, Math.floor(patch.order as number)) } : lesson,
    )
  }
  writeStructure({ ...structure, lessons })
  return { ok: true }
}

/** Counts for the manager header. */
export function structureCounts(): { parts: number; milestones: number; modules: number; lessons: number } {
  const structure = ensureStructure()
  return {
    parts: structure.parts.length,
    milestones: structure.milestones.length,
    modules: structure.modules.length,
    lessons: structure.lessons.length,
  }
}

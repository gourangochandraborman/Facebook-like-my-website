/*
 * §17 addendum — Course Content Manager (admin-only).
 * Full hierarchy CRUD for Parts → Milestones → Modules → Lessons.
 * Opened from the admin's Profile page (NOT from the feed) as a full-screen
 * modal — thousands of videos stay manageable via search, collapse/expand
 * and two-step deletes. Lessons are video posts; structure rows reference them.
 */
import { useMemo, useState } from 'react'
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ChevronsDown,
  ChevronsUp,
  Pencil,
  GraduationCap,
  Link2,
  Play,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { cn } from '@/lib/utils'
import { postStore } from '@/lib/demo-store'
import {
  addMilestone,
  addModule,
  addPart,
  createLesson,
  deleteLessonAndPost,
  ensureStructure,
  linkLesson,
  moveSibling,
  removeMilestone,
  removeModule,
  removePart,
  renameMilestone,
  renameModule,
  renamePart,
  structureCounts,
  unlinkLessonKeepPost,
  updateLessonPost,
} from '@/lib/course-store'
import { detectVideoUrl } from '@/lib/video-links'
import type { Post, Visibility } from '@/types'
import { VISIBILITY_LABEL } from '@/types'

const mmss = (seconds: number | null | undefined): string => {
  if (seconds == null || !Number.isFinite(seconds)) return '—'
  const s = Math.max(0, Math.floor(seconds))
  if (s >= 3600) {
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    return `${h}h ${String(m).padStart(2, '0')}m`
  }
  const m = Math.floor(s / 60)
  const rest = s % 60
  return `${m}:${String(rest).padStart(2, '0')}`
}

type DeleteTarget =
  | { kind: 'part' | 'milestone' | 'module'; id: string; title: string }
  | { kind: 'lesson-row' | 'lesson-post'; id: string; title: string }

type InlineEdit =
  | { kind: 'part' | 'milestone' | 'module'; id: string; title: string }
  | null

type CreateInline =
  | { kind: 'milestone'; partId: string; title: string }
  | { kind: 'module'; milestoneId: string; title: string }
  | { kind: 'part'; title: string }
  | null

interface LessonEditorState {
  mode: 'create' | 'edit'
  moduleId: string
  rowId?: string
  title: string
  url: string
  notes: string
  visibility: Visibility
  order: number
}

export function CourseManagerModal({ onClose }: { onClose: () => void }) {
  const { user } = useAuth()
  const [version, setVersion] = useState(0)
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null)
  const [inlineEdit, setInlineEdit] = useState<InlineEdit>(null)
  const [createInline, setCreateInline] = useState<CreateInline>(null)
  const [lessonEditor, setLessonEditor] = useState<LessonEditorState | null>(null)
  const [error, setError] = useState<string | null>(null)

  const bump = () => setVersion((value) => value + 1)

  const structure = useMemo(() => ensureStructure(), [version])
  const counts = useMemo(() => structureCounts(), [version])
  const query = search.trim().toLowerCase()

  // ids of all parts/milestones/modules (for expand/collapse all)
  const allGroupIds = useMemo(
    () => [
      ...structure.parts.map((part) => part.id),
      ...structure.milestones.map((milestone) => milestone.id),
      ...structure.modules.map((module) => module.id),
    ],
    [structure],
  )

  // Default: everything expanded
  const effectiveExpanded = useMemo(() => {
    if (expanded.size > 0) return expanded
    return new Set(allGroupIds)
  }, [expanded, allGroupIds])

  const visiblePosts = useMemo(() => postStore.list().filter((post) => Boolean(post.video) && !post.deletedAt), [version])
  const postById = useMemo(() => new Map(visiblePosts.map((post) => [post.id, post])), [visiblePosts])
  const linkedPostIds = useMemo(() => new Set(structure.lessons.map((lesson) => lesson.postId)), [structure])
  const unassigned = visiblePosts.filter((post) => !linkedPostIds.has(post.id))

  const toggleGroup = (id: string) => {
    setExpanded((current) => {
      const base = current.size > 0 ? new Set(current) : new Set(allGroupIds)
      if (base.has(id)) base.delete(id)
      else base.add(id)
      return base
    })
  }
  const expandAll = () => setExpanded(new Set(allGroupIds))
  const collapseAll = () => setExpanded(new Set(['__collapsed__']))

  const matchesQuery = (title: string) => !query || title.toLowerCase().includes(query)

  const lessonRowsFor = (moduleId: string) =>
    structure.lessons
      .filter((lesson) => lesson.moduleId === moduleId)
      .sort((a, b) => a.order - b.order)
      .flatMap((row) => {
        const post = postById.get(row.postId)
        if (!post) return []
        if (!matchesQuery(post.title)) return []
        return [{ row, post }]
      })

  const moduleHasMatches = (moduleId: string) =>
    !query || lessonRowsFor(moduleId).length > 0

  const milestoneVisible = (milestoneId: string) =>
    !query ||
    structure.modules
      .filter((module) => module.milestoneId === milestoneId)
      .some((module) => moduleHasMatches(module.id))

  const partVisible = (partId: string) =>
    !query ||
    structure.milestones
      .filter((milestone) => milestone.partId === partId)
      .some((milestone) => milestoneVisible(milestone.id))

  const expandForSearch = query.length > 0
  const isOpen = (id: string) => expandForSearch || effectiveExpanded.has(id)

  const handleCreateLesson = () => {
    if (!lessonEditor) return
    setError(null)
    const result = createLesson(
      {
        title: lessonEditor.title,
        url: lessonEditor.url,
        notes: lessonEditor.notes,
        visibility: lessonEditor.visibility,
        moduleId: lessonEditor.moduleId,
      },
      { id: user?.id ?? 'admin', name: user?.name ?? 'Admin', role: user?.role ?? 'admin' },
    )
    if (!result.ok) {
      setError(result.reason)
      return
    }
    setLessonEditor(null)
    bump()
  }

  const handleUpdateLesson = () => {
    if (!lessonEditor || !lessonEditor.rowId) return
    setError(null)
    const result = updateLessonPost(lessonEditor.rowId, {
      title: lessonEditor.title,
      notes: lessonEditor.notes,
      url: lessonEditor.url,
      visibility: lessonEditor.visibility,
      order: lessonEditor.order,
      moduleId: lessonEditor.moduleId,
    })
    if (!result.ok) {
      setError(result.reason ?? 'সেভ করা যায়নি।')
      return
    }
    setLessonEditor(null)
    bump()
  }

  const commitInlineEdit = () => {
    if (!inlineEdit) return
    const { kind, id, title } = inlineEdit
    if (kind === 'part') renamePart(id, title)
    else if (kind === 'milestone') renameMilestone(id, title)
    else if (user) renameModule(id, title, { id: user.id, name: user.name })
    setInlineEdit(null)
    bump()
  }

  const commitCreateInline = () => {
    if (!createInline) return
    if (createInline.kind === 'part') addPart(createInline.title)
    else if (createInline.kind === 'milestone') addMilestone(createInline.partId, createInline.title)
    else if (createInline.kind === 'module') addModule(createInline.milestoneId, createInline.title)
    setCreateInline(null)
    bump()
  }

  const performDelete = () => {
    if (!deleteTarget) return
    setError(null)
    if (deleteTarget.kind === 'part') removePart(deleteTarget.id)
    else if (deleteTarget.kind === 'milestone') removeMilestone(deleteTarget.id)
    else if (deleteTarget.kind === 'module') removeModule(deleteTarget.id)
    else if (deleteTarget.kind === 'lesson-row') unlinkLessonKeepPost(deleteTarget.id)
    else if (deleteTarget.kind === 'lesson-post') deleteLessonAndPost(deleteTarget.id)
    setDeleteTarget(null)
    bump()
  }

  if (user?.role !== 'admin') {
    return (
      <div className="fixed inset-0 z-[80] grid place-items-center bg-black/70 p-4 text-center">
        <div>
          <p className="text-sm font-semibold text-ink">শুধু অ্যাডমিন এই পেজটি দেখতে পারবেন।</p>
          <button type="button" onClick={onClose} className="mt-3 cursor-pointer rounded-control border border-line px-4 py-2 text-xs text-ink-muted hover:text-ink">
            বন্ধ করুন
          </button>
        </div>
      </div>
    )
  }

  const btn =
    'grid size-7 shrink-0 cursor-pointer place-items-center rounded-md border border-white/8 text-white/45 transition-all duration-150 hover:border-[#8b5cf6]/50 hover:text-white'
  const iconBtn =
    'inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-[#8b5cf6]/40 bg-[#8b5cf6]/15 px-2 text-[10px] font-bold text-[#c4b5fd] transition-all duration-150 hover:border-[#8b5cf6]/70 hover:bg-[#8b5cf6]/25 hover:text-white'

  const renderLessonRow = ({ row, post }: { row: { id: string; order: number; postId: string }; post: Post }) => (
    <div
      key={row.id}
      className="group flex items-center gap-2 rounded-lg border border-transparent px-2 py-1.5 transition-all duration-150 hover:border-white/8 hover:bg-white/[0.03]"
    >
      <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-md bg-[#8b5cf6]/20">
        <Play className="size-3 fill-[#c4b5fd] text-[#c4b5fd]" />
      </span>
      <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-white/75" title={post.title}>
        {post.title}
      </span>
      <span className="w-10 shrink-0 text-right text-[9px] tabular-nums text-white/35">
        {mmss(post.video?.durationSeconds)}
      </span>
      <span className="hidden w-14 shrink-0 text-[8.5px] font-semibold uppercase tracking-wide text-white/30 min-[560px]:block">
        {VISIBILITY_LABEL[post.visibility].split(' ')[0]}
      </span>
      <div className="flex shrink-0 items-center gap-1 opacity-70 transition-opacity duration-150 group-hover:opacity-100">
        <button type="button" className={btn} aria-label="লেসন উপরের অরে সরান" title="উপরে" onClick={() => { moveSibling('lesson', row.id, -1); bump() }}>
          <ChevronUp className="size-3.5" />
        </button>
        <button type="button" className={btn} aria-label="লেসন নিচের অরে সরান" title="নিচে" onClick={() => { moveSibling('lesson', row.id, 1); bump() }}>
          <ChevronDown className="size-3.5" />
        </button>
        <button
          type="button"
          className={btn}
          aria-label="লেসন এডিট করুন"
          title="এডিট"
          onClick={() =>
            setLessonEditor({
              mode: 'edit',
              moduleId: rowModuleId(structure, row.id),
              rowId: row.id,
              title: post.title,
              url: post.video?.url ?? '',
              notes: post.body,
              visibility: post.visibility,
              order: row.order,
            })
          }
        >
          <Pencil className="size-3.5 rotate-45" />
        </button>
        <button
          type="button"
          className={cn(btn, 'hover:border-[#f87171]/50 hover:text-[#fca5a5]')}
          aria-label="লেসন মুছুন"
          title="মুছুন"
          onClick={() => setDeleteTarget({ kind: 'lesson-post', id: row.id, title: post.title })}
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>
    </div>
  )

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Course Content Manager"
      className="fixed inset-0 z-[80] flex items-stretch justify-center bg-black/70 p-2 backdrop-blur-sm sm:p-4"
    >
      <div className="flex h-full w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#8b5cf6]/30 bg-[#0e0e18] shadow-[0_0_80px_-20px_rgba(139,92,246,0.4)]">
        {/* ─── Header ─── */}
        <div className="flex flex-wrap items-center gap-3 border-b border-white/5 px-4 py-3">
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#8b5cf6] via-[#a855f7] to-[#d946ef] shadow-[0_0_18px_rgba(168,85,247,0.5)]">
            <GraduationCap className="size-5 text-white" />
          </span>
          <div className="min-w-0 leading-tight">
            <p className="text-[13px] font-extrabold tracking-tight text-white">Course Content Manager</p>
            <p className="mt-0.5 text-[9.5px] font-medium uppercase tracking-[0.18em] text-[#c4b5fd]/70">
              Parts → Milestones → Modules → Lessons
            </p>
          </div>
          <span className="hidden h-6 w-px bg-white/10 min-[560px]:block" aria-hidden="true" />
          <p className="hidden text-[10px] tabular-nums text-white/35 min-[560px]:block">
            {counts.parts} Parts · {counts.milestones} Milestones · {counts.modules} Modules · {counts.lessons} Lessons
          </p>
          <div className="ml-auto flex items-center gap-1.5">
            <button type="button" onClick={expandAll} title="সব খুলুন" aria-label="সব খুলুন" className="grid size-8 cursor-pointer place-items-center rounded-lg border border-white/8 text-white/50 transition-colors hover:text-white">
              <ChevronsDown className="size-4" />
            </button>
            <button type="button" onClick={collapseAll} title="সব বন্ধ করুন" aria-label="সব বন্ধ করুন" className="grid size-8 cursor-pointer place-items-center rounded-lg border border-white/8 text-white/50 transition-colors hover:text-white">
              <ChevronsUp className="size-4" />
            </button>
            <button type="button" onClick={() => setCreateInline({ kind: 'part', title: '' })} className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-r from-[#8b5cf6] to-[#d946ef] px-3 text-[11px] font-bold text-white transition-all duration-150 hover:brightness-110">
              <Plus className="size-4" /> Part
            </button>
            <button type="button" onClick={onClose} aria-label="বন্ধ করুন" className="grid size-8 cursor-pointer place-items-center rounded-lg border border-white/8 text-white/50 transition-colors hover:text-white">
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* ─── Search ─── */}
        <div className="border-b border-white/5 px-4 py-2.5">
          <label className="flex h-9 items-center gap-2 rounded-lg border border-white/8 bg-[#15151f] px-3 transition-colors focus-within:border-[#8b5cf6]/60">
            <Search className="size-4 shrink-0 text-white/35" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="লেসন/মডিউল খুঁজুন… (হাজারো ভিডিওর মধ্যে এক ক্লিকে)"
              aria-label="লেসন খুঁজুন"
              className="h-full w-full bg-transparent text-[12px] text-white/85 outline-none placeholder:text-white/30"
            />
          </label>
          {error ? <p role="alert" className="mt-2 rounded-md border border-danger/40 bg-danger-soft px-3 py-1.5 text-[11px] text-[#ffb3c1]">{error}</p> : null}
        </div>

        {/* ─── Body ─── */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
          {/* Create Part inline row */}
          {createInline?.kind === 'part' ? (
            <div className="mb-2 flex items-center gap-2 rounded-xl border border-[#8b5cf6]/40 bg-[#8b5cf6]/10 p-2">
              <Plus className="size-4 shrink-0 text-[#c4b5fd]" aria-hidden="true" />
              <input
                autoFocus
                value={createInline.title}
                onChange={(event) => setCreateInline({ kind: 'part', title: event.target.value })}
                onKeyDown={(event) => { if (event.key === 'Enter') commitCreateInline(); if (event.key === 'Escape') setCreateInline(null) }}
                placeholder="Part-এর নাম (যেমন: Part 2)…"
                aria-label="নতুন Part-এর নাম"
                className="h-8 w-full rounded-md border border-white/10 bg-[#15151f] px-2 text-[12px] text-white outline-none focus:border-[#8b5cf6]"
              />
              <button type="button" onClick={commitCreateInline} className="grid size-8 cursor-pointer place-items-center rounded-md bg-[#8b5cf6] text-white hover:bg-[#7c3aed]" aria-label="Part যোগ করুন"><Check className="size-4" /></button>
              <button type="button" onClick={() => setCreateInline(null)} className="grid size-8 cursor-pointer place-items-center rounded-md border border-white/10 text-white/50 hover:text-white" aria-label="বাতিল"><X className="size-4" /></button>
            </div>
          ) : null}

          {structure.parts.length === 0 ? (
            <p className="rounded-xl border border-dashed border-white/10 px-4 py-10 text-center text-xs text-white/35">
              এখনো কোনো Part নেই — উপরে "+ Part" বাটন চেপে শুরু করুন।
            </p>
          ) : null}

          {[...structure.parts]
            .sort((a, b) => a.order - b.order)
            .filter((part) => partVisible(part.id))
            .map((part) => {
              const openPart = isOpen(part.id)
              const milestones = structure.milestones
                .filter((milestone) => milestone.partId === part.id)
                .sort((a, b) => a.order - b.order)
                .filter((milestone) => milestoneVisible(milestone.id))
              const partLessons = milestones.reduce(
                (sum, milestone) =>
                  sum +
                  structure.modules
                    .filter((module) => module.milestoneId === milestone.id)
                    .reduce((modSum, module) => modSum + lessonRowsFor(module.id).length, 0),
                0,
              )
              return (
                <div key={part.id} className="mb-2 overflow-hidden rounded-xl border border-white/8 bg-[#12121c]">
                  {/* Part header */}
                  <div className="flex flex-wrap items-center gap-2 border-b border-white/5 bg-gradient-to-r from-[#8b5cf6]/10 to-transparent px-2 py-2">
                    <button type="button" onClick={() => toggleGroup(part.id)} aria-expanded={openPart} aria-label={openPart ? 'Part বন্ধ করুন' : 'Part খুলুন'} className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-md text-white/55 hover:text-white">
                      {openPart ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                    </button>
                    <span className="shrink-0 rounded-md bg-[#d946ef]/20 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-widest text-[#ff8ae2]">Part</span>
                    {inlineEdit?.kind === 'part' && inlineEdit.id === part.id ? (
                      <input
                        autoFocus
                        value={inlineEdit.title}
                        onChange={(event) => setInlineEdit({ ...inlineEdit, title: event.target.value })}
                        onKeyDown={(event) => { if (event.key === 'Enter') commitInlineEdit(); if (event.key === 'Escape') setInlineEdit(null) }}
                        aria-label="Part-এর নাম সম্পাদনা"
                        className="h-8 min-w-0 flex-1 rounded-md border border-[#8b5cf6]/60 bg-[#15151f] px-2 text-[12px] font-semibold text-white outline-none"
                      />
                    ) : (
                      <p className="min-w-0 flex-1 truncate text-[13px] font-bold text-white/90">{part.title}</p>
                    )}
                    <span className="text-[9px] tabular-nums text-white/30">{partLessons} lessons</span>
                    <div className="flex shrink-0 items-center gap-1">
                      <button type="button" className={iconBtn} onClick={() => setCreateInline({ kind: 'milestone', partId: part.id, title: '' })} title="Milestone যোগ করুন">
                        <Plus className="size-3.5" /> Milestone
                      </button>
                      {inlineEdit?.kind === 'part' && inlineEdit.id === part.id ? (
                        <button type="button" className={btn} onClick={commitInlineEdit} aria-label="সংরক্ষণ"><Check className="size-4" /></button>
                      ) : (
                        <button type="button" className={btn} aria-label="Part সম্পাদনা" title="এডিট" onClick={() => setInlineEdit({ kind: 'part', id: part.id, title: part.title })}>
                          <Pencil className="size-3.5 rotate-45" />
                        </button>
                      )}
                      <button type="button" className={btn} aria-label="Part উপরে সরান" title="উপরে" onClick={() => { moveSibling('part', part.id, -1); bump() }}><ChevronUp className="size-3.5" /></button>
                      <button type="button" className={btn} aria-label="Part নিচে সরান" title="নিচে" onClick={() => { moveSibling('part', part.id, 1); bump() }}><ChevronDown className="size-3.5" /></button>
                      <button type="button" className={cn(btn, 'hover:border-[#f87171]/50 hover:text-[#fca5a5]')} aria-label="Part মুছুন" title="মুছুন" onClick={() => setDeleteTarget({ kind: 'part', id: part.id, title: part.title })}><Trash2 className="size-4" /></button>
                    </div>
                  </div>

                  {/* Milestones */}
                  {openPart ? (
                    <div className="p-2">
                      {createInline?.kind === 'milestone' && createInline.partId === part.id ? (
                        <div className="mb-2 flex items-center gap-2 rounded-lg border border-[#8b5cf6]/40 bg-[#8b5cf6]/10 p-1.5">
                          <Plus className="size-4 shrink-0 text-[#c4b5fd]" aria-hidden="true" />
                          <input
                            autoFocus
                            value={createInline.title}
                            onChange={(event) => setCreateInline({ ...createInline, title: event.target.value })}
                            onKeyDown={(event) => { if (event.key === 'Enter') commitCreateInline(); if (event.key === 'Escape') setCreateInline(null) }}
                            placeholder="Milestone-এর নাম (যেমন: Milestone 2)…"
                            aria-label="নতুন Milestone-এর নাম"
                            className="h-8 w-full rounded-md border border-white/10 bg-[#15151f] px-2 text-[11px] text-white outline-none focus:border-[#8b5cf6]"
                          />
                          <button type="button" onClick={commitCreateInline} className="grid size-7 cursor-pointer place-items-center rounded-md bg-[#8b5cf6] text-white" aria-label="Milestone যোগ করুন"><Check className="size-4" /></button>
                          <button type="button" onClick={() => setCreateInline(null)} className="grid size-7 cursor-pointer place-items-center rounded-md border border-white/10 text-white/50" aria-label="বাতিল"><X className="size-4" /></button>
                        </div>
                      ) : null}
                      {milestones.length === 0 ? (
                        <p className="px-3 py-3 text-[10.5px] text-white/30">কোনো Milestone নেই — "+ Milestone" চাপুন।</p>
                      ) : null}
                      {milestones.map((milestone) => {
                        const openMilestone = isOpen(milestone.id)
                        const modules = structure.modules
                          .filter((module) => module.milestoneId === milestone.id)
                          .sort((a, b) => a.order - b.order)
                          .filter((module) => moduleHasMatches(module.id))
                        return (
                          <div key={milestone.id} className="mb-2 overflow-hidden rounded-lg border border-white/6 bg-[#14141f]">
                            {/* Milestone header */}
                            <div className="flex flex-wrap items-center gap-2 border-b border-white/5 px-2 py-1.5">
                              <button type="button" onClick={() => toggleGroup(milestone.id)} aria-expanded={openMilestone} aria-label={openMilestone ? 'Milestone বন্ধ করুন' : 'Milestone খুলুন'} className="grid size-6 shrink-0 cursor-pointer place-items-center rounded text-white/50 hover:text-white">
                                {openMilestone ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                              </button>
                              <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-gradient-to-br from-[#8b5cf6] to-[#d946ef]" />
                              {inlineEdit?.kind === 'milestone' && inlineEdit.id === milestone.id ? (
                                <input
                                  autoFocus
                                  value={inlineEdit.title}
                                  onChange={(event) => setInlineEdit({ ...inlineEdit, title: event.target.value })}
                                  onKeyDown={(event) => { if (event.key === 'Enter') commitInlineEdit(); if (event.key === 'Escape') setInlineEdit(null) }}
                                  aria-label="Milestone-এর নাম সম্পাদনা"
                                  className="h-7 min-w-0 flex-1 rounded-md border border-[#8b5cf6]/60 bg-[#15151f] px-2 text-[11.5px] font-semibold text-white outline-none"
                                />
                              ) : (
                                <p className="min-w-0 flex-1 truncate text-[11.5px] font-bold text-[#d9c9ff]">{milestone.title}</p>
                              )}
                              <div className="flex shrink-0 items-center gap-1">
                                <button type="button" className={iconBtn} onClick={() => setCreateInline({ kind: 'module', milestoneId: milestone.id, title: '' })} title="Module যোগ করুন">
                                  <Plus className="size-3.5" /> Module
                                </button>
                                {inlineEdit?.kind === 'milestone' && inlineEdit.id === milestone.id ? (
                                  <button type="button" className={btn} onClick={commitInlineEdit} aria-label="সংরক্ষণ"><Check className="size-4" /></button>
                                ) : (
                                  <button type="button" className={btn} aria-label="Milestone সম্পাদনা" title="এডিট" onClick={() => setInlineEdit({ kind: 'milestone', id: milestone.id, title: milestone.title })}>
                                    <Pencil className="size-3.5 rotate-45" />
                                  </button>
                                )}
                                <button type="button" className={btn} aria-label="Milestone উপরে সরান" title="উপরে" onClick={() => { moveSibling('milestone', milestone.id, -1); bump() }}><ChevronUp className="size-3.5" /></button>
                                <button type="button" className={btn} aria-label="Milestone নিচে সরান" title="নিচে" onClick={() => { moveSibling('milestone', milestone.id, 1); bump() }}><ChevronDown className="size-3.5" /></button>
                                <button type="button" className={cn(btn, 'hover:border-[#f87171]/50 hover:text-[#fca5a5]')} aria-label="Milestone মুছুন" title="মুছুন" onClick={() => setDeleteTarget({ kind: 'milestone', id: milestone.id, title: milestone.title })}><Trash2 className="size-4" /></button>
                              </div>
                            </div>

                            {/* Modules */}
                            {openMilestone ? (
                              <div className="p-1.5">
                                {createInline?.kind === 'module' && createInline.milestoneId === milestone.id ? (
                                  <div className="mb-1.5 flex items-center gap-2 rounded-lg border border-[#8b5cf6]/40 bg-[#8b5cf6]/10 p-1.5">
                                    <Plus className="size-4 shrink-0 text-[#c4b5fd]" aria-hidden="true" />
                                    <input
                                      autoFocus
                                      value={createInline.title}
                                      onChange={(event) => setCreateInline({ ...createInline, title: event.target.value })}
                                      onKeyDown={(event) => { if (event.key === 'Enter') commitCreateInline(); if (event.key === 'Escape') setCreateInline(null) }}
                                      placeholder="Module-এর নাম (যেমন: Module 1)…"
                                      aria-label="নতুন Module-এর নাম"
                                      className="h-8 w-full rounded-md border border-white/10 bg-[#15151f] px-2 text-[11px] text-white outline-none focus:border-[#8b5cf6]"
                                    />
                                    <button type="button" onClick={commitCreateInline} className="grid size-7 cursor-pointer place-items-center rounded-md bg-[#8b5cf6] text-white" aria-label="Module যোগ করুন"><Check className="size-4" /></button>
                                    <button type="button" onClick={() => setCreateInline(null)} className="grid size-7 cursor-pointer place-items-center rounded-md border border-white/10 text-white/50" aria-label="বাতিল"><X className="size-4" /></button>
                                  </div>
                                ) : null}
                                {modules.length === 0 ? (
                                  <p className="px-3 py-2 text-[10.5px] text-white/30">কোনো Module নেই — "+ Module" চাপুন।</p>
                                ) : null}
                                {modules.map((module) => {
                                  const openModule = isOpen(module.id)
                                  const rows = lessonRowsFor(module.id)
                                  const secs = rows.reduce((sum, { post }) => sum + (post.video?.durationSeconds ?? 0), 0)
                                  return (
                                    <div key={module.id} className="mb-1.5 overflow-hidden rounded-lg border border-white/6 bg-[#181824]">
                                      {/* Module header */}
                                      <div className="flex flex-wrap items-center gap-2 border-b border-white/5 px-2 py-1.5">
                                        <button type="button" onClick={() => toggleGroup(module.id)} aria-expanded={openModule} aria-label={openModule ? 'Module বন্ধ করুন' : 'Module খুলুন'} className="grid size-6 shrink-0 cursor-pointer place-items-center rounded text-white/50 hover:text-white">
                                          {openModule ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                                        </button>
                                        {inlineEdit?.kind === 'module' && inlineEdit.id === module.id ? (
                                          <input
                                            autoFocus
                                            value={inlineEdit.title}
                                            onChange={(event) => setInlineEdit({ ...inlineEdit, title: event.target.value })}
                                            onKeyDown={(event) => { if (event.key === 'Enter') commitInlineEdit(); if (event.key === 'Escape') setInlineEdit(null) }}
                                            aria-label="Module-এর নাম সম্পাদনা"
                                            className="h-7 min-w-0 flex-1 rounded-md border border-[#8b5cf6]/60 bg-[#15151f] px-2 text-[11px] font-semibold text-white outline-none"
                                          />
                                        ) : (
                                          <p className="min-w-0 flex-1 truncate text-[11px] font-semibold text-white/85">{module.title}</p>
                                        )}
                                        <span className="text-[8.5px] tabular-nums text-white/30">{rows.length} lessons · {mmss(secs).replace(/^0:00$/, '0m')}</span>
                                        <div className="flex shrink-0 items-center gap-1">
                                          <button type="button" className={iconBtn} onClick={() => setLessonEditor({ mode: 'create', moduleId: module.id, title: '', url: '', notes: '', visibility: 'paid_students', order: rows.length })} title="লেসন যোগ করুন">
                                            <Plus className="size-3.5" /> Lesson
                                          </button>
                                          {inlineEdit?.kind === 'module' && inlineEdit.id === module.id ? (
                                            <button type="button" className={btn} onClick={commitInlineEdit} aria-label="সংরক্ষণ"><Check className="size-4" /></button>
                                          ) : (
                                            <button type="button" className={btn} aria-label="Module সম্পাদনা" title="এডিট" onClick={() => setInlineEdit({ kind: 'module', id: module.id, title: module.title })}>
                                              <Pencil className="size-3.5 rotate-45" />
                                            </button>
                                          )}
                                          <button type="button" className={btn} aria-label="Module উপরে সরান" title="উপরে" onClick={() => { moveSibling('module', module.id, -1); bump() }}><ChevronUp className="size-3.5" /></button>
                                          <button type="button" className={btn} aria-label="Module নিচে সরান" title="নিচে" onClick={() => { moveSibling('module', module.id, 1); bump() }}><ChevronDown className="size-3.5" /></button>
                                          <button type="button" className={cn(btn, 'hover:border-[#f87171]/50 hover:text-[#fca5a5]')} aria-label="Module মুছুন" title="মুছুন" onClick={() => setDeleteTarget({ kind: 'module', id: module.id, title: module.title })}><Trash2 className="size-4" /></button>
                                        </div>
                                      </div>

                                      {/* Lessons */}
                                      {openModule ? (
                                        <div className="p-1.5">
                                          {rows.length === 0 ? (
                                            <p className="px-3 py-2 text-[10.5px] text-white/30">
                                              খালি — "Lesson" বাটন চেপে ভিডিও যোগ করুন।
                                            </p>
                                          ) : (
                                            rows.map(renderLessonRow)
                                          )}
                                        </div>
                                      ) : null}
                                    </div>
                                  )
                                })}
                              </div>
                            ) : null}
                          </div>
                        )
                      })}
                    </div>
                  ) : null}
                </div>
              )
            })}

          {/* Unassigned video posts */}
          {unassigned.length > 0 && !query ? (
            <div className="mt-3 rounded-xl border border-dashed border-white/10 p-3">
              <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-white/35">
                <Link2 className="size-3.5" aria-hidden="true" /> Unsorted ভিডিও পোস্ট ({unassigned.length})
              </p>
              <p className="mt-1 text-[10px] text-white/30">এগুলো কোনো মডিউলে যোগ করা হয়নি — নিচের ড্রপডাউন থেকে মডিউল বেছে নিন।</p>
              <ul className="mt-2 space-y-1">
                {unassigned.map((post) => (
                  <li key={post.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-white/6 bg-[#12121c] px-2 py-1.5">
                    <Play className="size-3 shrink-0 fill-[#c4b5fd] text-[#c4b5fd]" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate text-[11px] text-white/70" title={post.title}>{post.title}</span>
                    <select
                      defaultValue=""
                      onChange={(event) => {
                        if (!event.target.value) return
                        linkLesson(event.target.value, post.id)
                        bump()
                      }}
                      aria-label={`${post.title} কোন মডিউলে যোগ হবে`}
                      className="h-8 max-w-56 cursor-pointer rounded-md border border-white/10 bg-[#15151f] px-2 text-[10.5px] text-white/75 outline-none focus:border-[#8b5cf6]"
                    >
                      <option value="">মডিউলে যোগ করুন…</option>
                      {structure.modules.map((module) => (
                        <option key={module.id} value={module.id}>
                          {modulePath(structure, module.id)}
                        </option>
                      ))}
                    </select>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        {/* ─── Delete confirm strip ─── */}
        {deleteTarget ? (
          <div className="border-t border-[#f87171]/25 bg-[#2a1218]/80 px-4 py-2.5 backdrop-blur">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-[#fca5a5]">
                <span className="font-bold">{deleteTarget.title}</span> — মুছে ফেলবেন?
                {deleteTarget.kind === 'lesson-post' ? ' (ভিডিও পোস্টটিও soft-delete হবে)' : ' (ভিতরে থাকা lesson/module links সরে যাবে; পোস্ট থাকবে)'}
              </p>
              <span className="flex shrink-0 gap-1.5">
                <button type="button" onClick={() => setDeleteTarget(null)} className="h-8 cursor-pointer rounded-md border border-white/10 px-3 text-[11px] font-semibold text-white/70 hover:text-white">
                  রাখি
                </button>
                <button type="button" onClick={performDelete} className="h-8 cursor-pointer rounded-md bg-[#dc2626] px-3 text-[11px] font-bold text-white hover:bg-[#b91c1c]">
                  মুছে ফেলুন
                </button>
              </span>
            </div>
          </div>
        ) : null}
      </div>

      {/* ─── Lesson editor (nested modal) ─── */}
      {lessonEditor ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lessonEditor.mode === 'create' ? 'নতুন লেসন' : 'লেসন এডিট'}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm"
        >
          <div className="flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#8b5cf6]/30 bg-[#12121c] shadow-[0_0_60px_-15px_rgba(139,92,246,0.5)]">
            <div className="flex items-center justify-between border-b border-white/5 px-4 py-3">
              <p className="text-[13px] font-bold text-white">
                {lessonEditor.mode === 'create' ? 'নতুন লেসন যোগ করুন' : 'লেসন এডিট করুন'}
              </p>
              <button type="button" onClick={() => setLessonEditor(null)} aria-label="বন্ধ করুন" className="grid size-8 cursor-pointer place-items-center rounded-lg text-white/50 hover:text-white">
                <X className="size-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
              <label className="block text-[10px] font-semibold uppercase tracking-wide text-white/40">
                লেসনের নাম
                <input
                  autoFocus
                  value={lessonEditor.title}
                  onChange={(event) => setLessonEditor({ ...lessonEditor, title: event.target.value })}
                  placeholder="যেমন: Chrome Setup — Class 1"
                  className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-[#181824] px-3 text-[12px] text-white outline-none placeholder:text-white/30 focus:border-[#8b5cf6]"
                />
              </label>
              <label className="block text-[10px] font-semibold uppercase tracking-wide text-white/40">
                ভিডিও URL (YouTube / Vimeo / mp4)
                <input
                  value={lessonEditor.url}
                  onChange={(event) => setLessonEditor({ ...lessonEditor, url: event.target.value })}
                  placeholder="https://www.youtube.com/watch?v=… অথবা https://…/video.mp4"
                  className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-[#181824] px-3 font-mono text-[11px] text-white outline-none placeholder:text-white/30 focus:border-[#8b5cf6]"
                />
              </label>
              {lessonEditor.url.trim() ? (
                <p className="text-[10px] text-white/40">
                  {detectVideoUrl(lessonEditor.url.trim())
                    ? `✓ ডিটেক্টেড: ${providerNameOf(detectVideoUrl(lessonEditor.url.trim())?.provider)}`
                    : '⚠ এই URL-টি চেনা যাচ্ছে না — ঠিক URL দিন'}
                </p>
              ) : null}
              <label className="block text-[10px] font-semibold uppercase tracking-wide text-white/40">
                নোট / কন্টেন্ট (Markdown নয় — সাধারণ লেখা বা HTML)
                <textarea
                  value={lessonEditor.notes}
                  onChange={(event) => setLessonEditor({ ...lessonEditor, notes: event.target.value })}
                  rows={4}
                  placeholder="এই লেসনের সারাংশ, রিসোর্স, নির্দেশাবলী…"
                  className="mt-1 w-full rounded-lg border border-white/10 bg-[#181824] px-3 py-2 text-[12px] leading-relaxed text-white outline-none placeholder:text-white/30 focus:border-[#8b5cf6]"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block text-[10px] font-semibold uppercase tracking-wide text-white/40">
                  মডিউল
                  <select
                    value={lessonEditor.moduleId}
                    onChange={(event) => setLessonEditor({ ...lessonEditor, moduleId: event.target.value })}
                    className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-white/10 bg-[#181824] px-2 text-[11px] text-white outline-none focus:border-[#8b5cf6]"
                  >
                    {structure.modules.map((module) => (
                      <option key={module.id} value={module.id}>
                        {modulePath(structure, module.id)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-[10px] font-semibold uppercase tracking-wide text-white/40">
                  দৃশ্যমানতা
                  <select
                    value={lessonEditor.visibility}
                    onChange={(event) => setLessonEditor({ ...lessonEditor, visibility: event.target.value as Visibility })}
                    className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-white/10 bg-[#181824] px-2 text-[11px] text-white outline-none focus:border-[#8b5cf6]"
                  >
                    <option value="paid_students">Paid Students</option>
                    <option value="public">Public</option>
                    <option value="admin_only">Admin Only</option>
                  </select>
                </label>
              </div>
              {lessonEditor.mode === 'edit' ? (
                <label className="block text-[10px] font-semibold uppercase tracking-wide text-white/40">
                  অরডার (ইচ্ছেমতো বড়/ছোট সংখ্যা)
                  <input
                    type="number"
                    min={0}
                    value={lessonEditor.order}
                    onChange={(event) => setLessonEditor({ ...lessonEditor, order: Number(event.target.value) || 0 })}
                    className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-[#181824] px-3 text-[12px] tabular-nums text-white outline-none focus:border-[#8b5cf6]"
                  />
                </label>
              ) : null}
              {error ? <p role="alert" className="rounded-md border border-danger/40 bg-danger-soft px-3 py-1.5 text-[11px] text-[#ffb3c1]">{error}</p> : null}
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-white/5 px-4 py-3">
              <button type="button" onClick={() => setLessonEditor(null)} className="h-9 cursor-pointer rounded-lg border border-white/10 px-4 text-[11px] font-semibold text-white/70 hover:text-white">
                বাতিল
              </button>
              <button
                type="button"
                onClick={lessonEditor.mode === 'create' ? handleCreateLesson : handleUpdateLesson}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#8b5cf6] to-[#d946ef] px-4 text-[11px] font-bold text-white transition-all duration-150 hover:brightness-110"
              >
                <Check className="size-4" /> {lessonEditor.mode === 'create' ? 'লেসন যোগ করুন' : 'সংরক্ষণ করুন'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

type StructureForPath = ReturnType<typeof ensureStructure>

function rowModuleId(structure: StructureForPath, rowId: string): string {
  return structure.lessons.find((lesson) => lesson.id === rowId)?.moduleId ?? ''
}

function modulePath(structure: StructureForPath, moduleId: string): string {
  const module = structure.modules.find((item) => item.id === moduleId)
  if (!module) return 'Module'
  const milestone = structure.milestones.find((item) => item.id === module.milestoneId)
  const part = milestone ? structure.parts.find((item) => item.id === milestone.partId) : null
  return [part?.title, milestone?.title, module.title].filter(Boolean).join(' · ')
}

function providerNameOf(provider?: string): string {
  switch (provider) {
    case 'youtube': return 'YouTube'
    case 'facebook': return 'Facebook'
    case 'vimeo': return 'Vimeo'
    case 'dailymotion': return 'Dailymotion'
    case 'direct': return 'Direct mp4/webm'
    default: return provider ?? 'Unknown'
  }
}

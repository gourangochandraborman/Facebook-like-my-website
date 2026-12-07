import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bell,
  BellRing,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  Lock,
  FolderPlus,
  GitMerge,
  GraduationCap,
  Megaphone,
  MonitorPlay,
  LayoutDashboard,
  Award,
  LifeBuoy,
  Pencil,
  Search,
  Settings2,
  Tags,
  Trash2,
  TriangleAlert,
  Upload,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useSettings } from '@/context/SettingsContext'
import { AppShell } from '@/components/layout/AppShell'
import { CategoryBadge } from '@/components/ui/CategoryPicker'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, Input } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { Switch } from '@/components/ui/switch'
import {
  accountStore,
  addBatch,
  addCustomCategory,
  collectTaxonomy,
  customCategoryStore,
  deleteBatch,
  deleteCategoryEverywhere,
  deleteTagEverywhere,
  listBatches,
  postStore,
  renameBatch,
  renameCategoryEverywhere,
  renameTagEverywhere,
  requestStore,
} from '@/lib/demo-store'
import { ROLE_LABEL, type CoursePlayerNavbarConfig, type CoursePlayerNavbarLink, type Role } from '@/types'
import { SPEC_CATEGORIES } from '@/lib/taxonomy'
import {
  categoryAccessSummary,
  readCategoryAccess,
  setCategoryRoles as applyCategoryRoles,
} from '@/lib/category-access'
import {
  applyCategoryOrder,
  isCategoryHidden,
  isTagHidden,
  readCategoryOrder,
  readTaxonomyVisibility,
  setCategoryHidden,
  setTagHidden,
  writeCategoryOrder,
  type TaxonomyVisibility,
} from '@/lib/taxonomy-visibility'
import { ComingSoonCard } from '@/components/ui/coming-soon'
import { cn } from '@/lib/utils'

type Tab = 'categories' | 'tags' | 'settings' | 'batches' | 'courseplayer'

/** Lesson Player (Course Player page) visibility keys — all boolean PlatformSettings. */
type LessonPlayerKey =
  | 'coursePlayerSidebar'
  | 'lessonShowTitle'
  | 'lessonShowLessonMeta'
  | 'lessonShowMarkComplete'
  | 'lessonShowTools'
  | 'lessonTabNotes'
  | 'lessonTabMyNotes'
  | 'lessonTabBookmarks'
  | 'lessonTabCopyright'
  | 'lessonTabResources'
  | 'lessonTabAssistant'
  | 'lessonTabQuiz'

type ActionModal =
  | { type: 'rename-tag'; from: string; value: string }
  | { type: 'delete-tag'; tag: string }
  | { type: 'merge-tag'; from: string; into: string }
  | { type: 'rename-category'; from: string; value: string }
  | { type: 'delete-category'; name: string }
  | { type: 'rename-batch'; from: string; value: string }
  | { type: 'delete-batch'; name: string }

/** demo-slug for display/export (tags/categories are stored name-only). */
const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0980-\u09ff]+/g, '-')
    .replace(/(^-+|-+$)/g, '') ||
  value.trim().toLowerCase().replace(/\s+/g, '-')

function downloadCsv(filename: string, header: string[], rows: string[][]) {
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`
  const csv = [header, ...rows].map((row) => row.map(escape).join(',')).join('\r\n')
  const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

const inputClasses =
  'h-10 w-full rounded-control border border-line bg-surface-raised px-3 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none'

const TAG_REGISTRY_KEY = 'btl.tag-registry'
function readTagRegistry(): string[] {
  try {
    const raw = window.localStorage.getItem(TAG_REGISTRY_KEY)
    const parsed = raw ? (JSON.parse(raw) as string[]) : []
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string' && item.trim()) : []
  } catch {
    return []
  }
}
function writeTagRegistry(names: string[]): void {
  try {
    window.localStorage.setItem(TAG_REGISTRY_KEY, JSON.stringify([...new Set(names)]))
  } catch {
    /* quota */
  }
}

/** Lesson Player layout rows — ADMIN CMS → Lesson Player. */
const LESSON_LAYOUT_ROWS: Array<{ key: LessonPlayerKey; title: string; desc: string }> = [
  {
    key: 'coursePlayerSidebar',
    title: 'Course Content sidebar ("Running Module")',
    desc: 'ডান পাশের মডিউল/লেকচার তালিকা — বন্ধ করলে লেশন পেজে শুধু ভিডিও (পুরো প্রস্থ জুড়ে) দেখাবে।',
  },
  {
    key: 'lessonShowTitle',
    title: 'Title',
    desc: 'ভিডিওর নিচের বড় শিরোনাম (যেমন: HSC Economics CQ…)।',
  },
  {
    key: 'lessonShowLessonMeta',
    title: 'Lesson (Lesson pill + "BTL Connect Admin · Lesson 1/1")',
    desc: 'শিরোনামের নিচে "Lesson" ব্যাজ এবং লেখক · লেসন নম্বর (যেমন: BTL Connect Admin · Lesson 1/1) লাইন — দুটো একসাথে টগল হবে।',
  },
  {
    key: 'lessonShowMarkComplete',
    title: 'Mark Complete',
    desc: 'ভিডিওর নিচের ডানে গ্রেডিয়েন্ট "Mark Complete" বাটন। বন্ধ করলে বাটনটি দেখা যাবে না।',
  },
  {
    key: 'lessonShowTools',
    title: 'Lesson Tools',
    desc: 'পুরো লেশন টুলস প্যানেল (নিচের সব ট্যাবসহ)। বন্ধ করলে ট্যাব স্যুইচগুলো নিষ্ক্রিয় হয়ে যাবে।',
  },
]

/** Lesson Player tab rows — Lesson Tools এর ভেতরের প্রতিটি ট্যাব আলাদাভাবে টগল করা যায়। */
const LESSON_TAB_ROWS: Array<{ key: LessonPlayerKey; title: string; desc: string }> = [
  { key: 'lessonTabNotes', title: 'Notes', desc: 'লেসনের মূল লেখা (post body) — SafeHtml স্যানিটাইজড।' },
  { key: 'lessonTabMyNotes', title: 'My Notes', desc: 'ব্যবহারকারীর ব্যক্তিগত নোট (টাইমকোড সহ, localStorage-এ)।' },
  { key: 'lessonTabBookmarks', title: 'Bookmarks', desc: 'টাইমকোড সহ বুকমার্ক ও কাস্টম নোট।' },
  { key: 'lessonTabCopyright', title: 'Copyright Warning', desc: 'কপিরাইট নোটিশ + "পড়েছি" acknowledgment বাটন।' },
  { key: 'lessonTabResources', title: 'Resources', desc: 'পোস্টে অ্যাটাচ করা ফাইল/ডাউনলোড।' },
  { key: 'lessonTabAssistant', title: 'AI Assistant', desc: 'লেশন টেক্সট থেকে উদ্ধৃত Q&A, flashcards ও summary।' },
  { key: 'lessonTabQuiz', title: 'Quiz', desc: '৩টি খোলা প্রশ্ন + উত্তর ইঙ্গিত (self-grade)।' },
]

/** Course Player navbar rows — ADMIN CMS → Lesson Player → Navbar. */
const NAVBAR_ROWS: Array<{
  id: keyof CoursePlayerNavbarConfig
  title: string
  desc: string
  placeholder: string
  icon: typeof LayoutDashboard
}> = [
  {
    id: 'dashboard',
    title: 'Dashboard',
    desc: 'ড্যাশবোর্ড লিংকের লেবেল ও ঠিকানা (ডিফল্ট /feed)।',
    placeholder: '/feed অথবা https://…',
    icon: LayoutDashboard,
  },
  {
    id: 'courses',
    title: 'My Courses',
    desc: 'কোর্স/লেসন তালিকার লিংক (ডিফল্ট /feed)। খালি রাখলে নিষ্ক্রিয়।',
    placeholder: '/feed অথবা https://…',
    icon: GraduationCap,
  },
  {
    id: 'certificates',
    title: 'Certificates',
    desc: 'সার্টিফিকেট পেজের লিংক। খালি রাখলে লিংক নিষ্ক্রিয় (“শীঘ্রই”) থাকবে।',
    placeholder: 'যেমন: https://…/certificates (খালি = নিষ্ক্রিয়)',
    icon: Award,
  },
  {
    id: 'support',
    title: 'Support',
    desc: 'সাপোর্ট লিংক — mailto: অথবা যেকোনো https:// ঠিকানা।',
    placeholder: 'mailto:support@besttimelearn.com অথবা https://…',
    icon: LifeBuoy,
  },
]

export default function AdminCmsPage() {
  const { user, recordSecurityEvent } = useAuth()
  const {
    registrationOpen,
    announcementBroadcast,
    commentNotifications,
    reactionNotifications,
    setPlatformToggle,
    setFields,
    coursePlayerSidebar,
    lessonShowTitle,
    lessonShowLessonMeta,
    lessonShowMarkComplete,
    lessonShowTools,
    lessonTabNotes,
    lessonTabMyNotes,
    lessonTabBookmarks,
    lessonTabCopyright,
    lessonTabResources,
    lessonTabAssistant,
    lessonTabQuiz,
    coursePlayerNavbar,
  } = useSettings()

  const [tab, setTab] = useState<Tab>('categories')
  const [posts, setPosts] = useState(() => postStore.list())
  const [customNames, setCustomNames] = useState<string[]>(() =>
    customCategoryStore.list().map((item) => item.name),
  )
  const [batches, setBatches] = useState(() => listBatches())
  const [newBatch, setNewBatch] = useState('')
  const [query, setQuery] = useState('')
  const [newCategory, setNewCategory] = useState('')
  const [modal, setModal] = useState<ActionModal | null>(null)
  const [flash, setFlash] = useState<string | null>(null)
  const [selectedTags, setSelectedTags] = useState<Set<string>>(new Set())
  const [mergeTarget, setMergeTarget] = useState('')
  const [taxonomyVis, setTaxonomyVis] = useState<TaxonomyVisibility>(() => readTaxonomyVisibility())
  const [categoryOrder, setCategoryOrder] = useState<string[]>(() => readCategoryOrder())
  const [tagRegistry, setTagRegistry] = useState<string[]>(() => readTagRegistry())
  const [importState, setImportState] = useState<null | { kind: 'categories' | 'tags'; text: string }>(null)
  const [createTagOpen, setCreateTagOpen] = useState(false)
  const [createTagName, setCreateTagName] = useState('')
  const [categoryRoles, setCategoryRoles] = useState<Record<string, Role[]>>(() => readCategoryAccess())
  const [roleModal, setRoleModal] = useState<string | null>(null)

  const taxonomy = useMemo(() => collectTaxonomy(posts), [posts])
  const actor = useMemo(
    () => ({ id: user?.id ?? 'admin', name: user?.name ?? 'Admin' }),
    [user],
  )

  const refresh = () => {
    setPosts(postStore.list())
    setCustomNames(customCategoryStore.list().map((item) => item.name))
    setBatches(listBatches())
  }

  useEffect(() => {
    if (!flash) return
    const timer = window.setTimeout(() => setFlash(null), 3200)
    return () => window.clearTimeout(timer)
  }, [flash])

  // ---- categories table -----------------------------------------------
  const categoryRows = useMemo(() => {
    const map = new Map<
      string,
      { name: string; count: number; source: 'built-in' | 'custom' | 'in-use' }
    >()
    for (const spec of SPEC_CATEGORIES) {
      map.set(spec.name, { name: spec.name, count: 0, source: 'built-in' })
    }
    for (const [name, count] of taxonomy.categories) {
      if (map.has(name)) {
        map.get(name)!.count = count
      } else {
        map.set(name, {
          name,
          count,
          source: customNames.some((c) => c.toLowerCase() === name.toLowerCase())
            ? 'custom'
            : 'in-use',
        })
      }
    }
    for (const name of customNames) {
      if (!map.has(name)) map.set(name, { name, count: 0, source: 'custom' })
    }
    const base = [...map.values()].sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'bn'),
    )
    return applyCategoryOrder(
      base.map((row) => ({ ...row, hidden: isCategoryHidden(row.name, taxonomyVis) })),
      categoryOrder,
    )
  }, [taxonomy, customNames, taxonomyVis, categoryOrder])

  const filteredCategories = useMemo(
    () =>
      categoryRows.filter((row) =>
        row.name.toLowerCase().includes(query.trim().toLowerCase()),
      ),
    [categoryRows, query],
  )

  const allTags = useMemo(() => {
    const merged = new Map<string, number>(taxonomy.tags)
    for (const name of tagRegistry) {
      if (!merged.has(name)) merged.set(name, 0)
    }
    return [...merged].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'bn'))
  }, [taxonomy, tagRegistry])

  const filteredTags = useMemo(
    () =>
      allTags.filter(([tag]) =>
        tag.toLowerCase().includes(query.trim().toLowerCase()),
      ),
    [allTags, query],
  )

  const inUseTags = useMemo(() => new Set(taxonomy.tags.map(([tag]) => tag)), [taxonomy])

  const filteredBatches = useMemo(
    () =>
      batches.filter((batch) =>
        batch.name.toLowerCase().includes(query.trim().toLowerCase()),
      ),
    [batches, query],
  )

  /** Real usage counts for the "ব্যাচ সমূহ" tab — from the stored applications & accounts. */
  const batchUsage = useMemo(() => {
    const map = new Map<string, { applications: number; accounts: number }>()
    for (const request of requestStore.list()) {
      const key = (request.batchName ?? '').trim().toLowerCase()
      if (!key) continue
      const entry = map.get(key) ?? { applications: 0, accounts: 0 }
      entry.applications += 1
      map.set(key, entry)
    }
    for (const account of accountStore.list()) {
      const key = (account.batchName ?? '').trim().toLowerCase()
      if (!key) continue
      const entry = map.get(key) ?? { applications: 0, accounts: 0 }
      entry.accounts += 1
      map.set(key, entry)
    }
    return map
    // batches in the dep list so renames/deletes re-count against fresh names
  }, [batches])

  const affectedPostsFor = (tag?: string, category?: string): number =>
    posts.filter((post) =>
      tag
        ? (post.tags ?? []).some((item) => item.toLowerCase() === tag.toLowerCase())
        : post.category?.toLowerCase() === category?.toLowerCase(),
    ).length

  // ---- actions ---------------------------------------------------------
  const moveCategory = (name: string, delta: -1 | 1) => {
    const names = applyCategoryOrder(categoryRows, categoryOrder).map((row) => row.name)
    const idx = names.indexOf(name)
    const next = idx + delta
    if (idx < 0 || next < 0 || next >= names.length) return
    ;[names[idx], names[next]] = [names[next], names[idx]]
    writeCategoryOrder(names)
    setCategoryOrder(names)
    recordSecurityEvent({
      action: 'category_reordered',
      detail: `${name} → #${next + 1}`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      targetName: name,
      tone: 'info',
    })
    setFlash('ক্রম আপডেট হয়েছে')
  }
  const toggleCategoryHidden = (name: string) => {
    const currentlyHidden = isCategoryHidden(name, taxonomyVis)
    setTaxonomyVis(setCategoryHidden(name, !currentlyHidden))
    recordSecurityEvent({
      action: currentlyHidden ? 'category_restored' : 'category_hidden',
      detail: name,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      targetName: name,
      tone: 'warning',
    })
    setFlash(currentlyHidden ? 'ক্যাটেগরি ফেরত আনা হয়েছে' : 'ক্যাটেগরি লুকানো হয়েছে')
  }

  const toggleCategoryRole = (name: string, role: Role, value: boolean) => {
    const key = name.trim().toLowerCase()
    const current = categoryRoles[key] ?? ['admin', 'paid_student', 'user']
    const next = value ? [...new Set([...current, role])] : current.filter((item) => item !== role)
    setCategoryRoles(applyCategoryRoles(name, next))
    const summary =
      next.length === 0
        ? 'শুধু Admin'
        : next.length >= 3
          ? 'সবাই'
          : next
              .map((item) => (item === 'admin' ? 'Admin' : item === 'paid_student' ? 'Paid' : 'General'))
              .join(' + ')
    recordSecurityEvent({
      action: 'setting_changed',
      detail: `ক্যাটাগরি "${name}" অ্যাক্সেস → ${summary}`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: value ? 'success' : 'warning',
    })
    setFlash(`"${name}" — অ্যাক্সেস: ${summary}`)
  }
  const toggleTagHidden = (name: string) => {
    const currentlyHidden = isTagHidden(name, taxonomyVis)
    setTaxonomyVis(setTagHidden(name, !currentlyHidden))
    recordSecurityEvent({
      action: currentlyHidden ? 'tag_restored' : 'tag_hidden',
      detail: name,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      targetName: name,
      tone: 'warning',
    })
    setFlash(currentlyHidden ? 'ট্যাগ ফেরত আনা হয়েছে' : 'ট্যাগ লুকানো হয়েছে')
  }
  const importNames = (raw: string, kind: 'categories' | 'tags') => {
    const rows = raw
      .split(/\r?\n/)
      .map((line) => line.split(',')[0].trim().replace(/^["'#]+/, '').replace(/["']+$/, '').trim())
      .filter((name) => name.length > 0)
    if (rows.length === 0) {
      setFlash('কোনো নাম পাওয়া যায়নি — এক লাইনে একটি করে নাম দিন')
      return
    }
    const actor = { id: user?.id ?? 'admin', name: user?.name ?? 'Admin' }
    let imported = 0
    const errors: string[] = []
    if (kind === 'categories') {
      for (const name of rows) {
        const result = addCustomCategory(name, actor)
        if (result.ok) imported += 1
        else errors.push(`${name}: ${result.reason}`)
      }
      setCustomNames((current) => [...new Set([...listCustomCategoriesLocal(), ...current])])
    } else {
      const registry = readTagRegistry()
      const next = new Set(registry)
      for (const name of rows) next.add(name)
      writeTagRegistry([...next])
      setTagRegistry([...next])
      imported = next.size - registry.length
    }
    recordSecurityEvent({
      action: kind === 'categories' ? 'category_imported' : 'tag_imported',
      detail: `${imported} imported / ${rows.length} given`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: 'info',
    })
    setPosts(postStore.list())
    setImportState(null)
    setFlash(
      errors.length > 0
        ? `${imported} imported, ${errors.length} skipped (duplicate/invalid)`
        : `${imported}টি ${kind === 'categories' ? 'ক্যাটেগরি' : 'ট্যাগ'} ইমপোর্ট হয়েছে`,
    )
  }
  const listCustomCategoriesLocal = () => customCategoryStore.list().map((item) => item.name)

  const deleteRegistryTag = (name: string) => {
    const next = readTagRegistry().filter((n) => n.toLowerCase() !== name.toLowerCase())
    writeTagRegistry(next)
    setTagRegistry(next)
    recordSecurityEvent({
      action: 'tag_removed',
      detail: `${name} (registry)`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      targetName: name,
      tone: 'warning',
    })
    setFlash(`#${name} registry থেকে সরানো হয়েছে`)
  }

  const createRegistryTag = (name: string) => {
    const clean = name.trim().replace(/^#+/, '').slice(0, 30)
    if (clean.length < 2) {
      setFlash('ট্যাগের নাম অন্তত ২ অক্ষর হতে হবে')
      return
    }
    const next = [...new Set([...readTagRegistry(), clean])]
    writeTagRegistry(next)
    setTagRegistry(next)
    recordSecurityEvent({
      action: 'tag_created',
      detail: clean,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      targetName: clean,
      tone: 'success',
    })
    setCreateTagName('')
    setCreateTagOpen(false)
    setFlash(`#${clean} ট্যাগ তৈরি হয়েছে`)
  }

  const submitNewCategory = () => {
    const result = addCustomCategory(newCategory, actor)
    if (!result.ok) {
      setFlash(`⚠ ${result.reason}`)
      return
    }
    setNewCategory('')
    setFlash(`"${result.name}" ক্যাটাগরি যোগ হয়েছে — কম্পোজারে দেখা যাবে।`)
    refresh()
  }

  const submitNewBatch = () => {
    const result = addBatch(newBatch, actor)
    if (!result.ok) {
      setFlash(`⚠ ${result.reason}`)
      return
    }
    setNewBatch('')
    setFlash(`"${result.name}" ব্যাচ যোগ হয়েছে — রেজিস্ট্রেশন ফর্মে দেখা যাবে।`)
    refresh()
  }

  const submitModal = () => {
    if (!modal) return
    switch (modal.type) {
      case 'rename-tag': {
        const count = renameTagEverywhere(modal.from, modal.value, actor)
        setFlash(`#${modal.from} → #${modal.value.trim()} (${count}টি পোস্ট)`)
        break
      }
      case 'delete-tag': {
        const count = deleteTagEverywhere(modal.tag, actor)
        setFlash(`#${modal.tag} — ${count}টি পোস্ট থেকে সরানো হয়েছে।`)
        break
      }
      case 'rename-category': {
        const count = renameCategoryEverywhere(modal.from, modal.value, actor)
        setFlash(`${modal.from} → ${modal.value.trim()} (${count}টি পোস্ট)`)
        break
      }
      case 'delete-category': {
        const count = deleteCategoryEverywhere(modal.name, actor)
        setFlash(`${modal.name} — ${count}টি পোস্ট থেকে ক্যাটাগরি সরানো হয়েছে।`)
        break
      }
      case 'merge-tag': {
        const count = renameTagEverywhere(modal.from, modal.into, actor)
        setFlash(`#${modal.from} → #${modal.into} মার্জ হয়েছে (${count}টি পোস্ট)`)
        setSelectedTags((current) => {
          const next = new Set(current)
          next.delete(modal.from)
          return next
        })
        break
      }
      case 'rename-batch': {
        const result = renameBatch(modal.from, modal.value, actor)
        if (!result.ok) {
          setFlash(`⚠ ${result.reason}`)
          setModal(null)
          return
        }
        setFlash(
          `${modal.from} → ${modal.value.trim()} — ${result.affected}টি রেকর্ড আপডেট।`,
        )
        break
      }
      case 'delete-batch': {
        const result = deleteBatch(modal.name, actor)
        setFlash(
          `${modal.name} — রেজিস্ট্রি থেকে সরানো হয়েছে (${result.affected}টি স্ন্যাপশট অপরিবর্তিত)।`,
        )
        break
      }
    }
    setModal(null)
    refresh()
  }

  // ---- §18 / §19 exports + bulk tag ops -------------------------------
  const exportCategoriesCsv = () => {
    downloadCsv(
      `btl-categories-${new Date().toISOString().slice(0, 10)}.csv`,
      ['name', 'slug', 'source', 'posts'],
      categoryRows.map((row) => [
        row.name,
        slugify(row.name),
        row.source,
        String(row.count),
      ]),
    )
    setFlash(`${categoryRows.length}টি ক্যাটাগরি CSV-তে এক্সপোর্ট হয়েছে`)
  }

  const exportTagsCsv = () => {
    downloadCsv(
      `btl-tags-${new Date().toISOString().slice(0, 10)}.csv`,
      ['tag', 'slug', 'posts'],
      taxonomy.tags.map(([tag, count]) => [tag, slugify(tag), String(count)]),
    )
    setFlash(`${taxonomy.tags.length}টি ট্যাগ CSV-তে এক্সপোর্ট হয়েছে`)
  }

  const toggleSelectTag = (tag: string) => {
    setSelectedTags((current) => {
      const next = new Set(current)
      if (next.has(tag)) next.delete(tag)
      else next.add(tag)
      return next
    })
  }

  const bulkDeleteTags = () => {
    if (selectedTags.size === 0) return
    let totalPosts = 0
    for (const tag of selectedTags) totalPosts += deleteTagEverywhere(tag, actor)
    setSelectedTags(new Set())
    refresh()
    setFlash(`${selectedTags.size}টি ট্যাগ ডিলিট হয়েছে (${totalPosts}টি পোস্ট থেকে removed, audit-logged)`)
  }

  const bulkMergeTags = () => {
    const target = mergeTarget.trim()
    if (!target || selectedTags.size === 0) return
    let totalPosts = 0
    let merged = 0
    for (const tag of selectedTags) {
      if (tag.toLowerCase() === target.toLowerCase()) continue
      totalPosts += renameTagEverywhere(tag, target, actor)
      merged += 1
    }
    setSelectedTags(new Set())
    setMergeTarget('')
    refresh()
    setFlash(`${merged}টি ট্যাগ #${target}-এ মার্জ হয়েছে (${totalPosts}টি পোস্ট আপডেট, audit-logged)`)
  }

  const togglePlatform = (
    key: 'announcementBroadcast' | 'commentNotifications' | 'reactionNotifications',
    label: string,
    value: boolean,
  ) => {
    setPlatformToggle(key, value)
    recordSecurityEvent({
      action: 'setting_changed',
      detail: `${label} → ${value ? 'চালু' : 'বন্ধ'}`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: value ? 'success' : 'warning',
    })
    setFlash(`${label} ${value ? 'চালু' : 'বন্ধ'} করা হয়েছে।`)
  }

  const toggleLessonSetting = (key: LessonPlayerKey, label: string, value: boolean) => {
    setFields({ [key]: value })
    recordSecurityEvent({
      action: 'setting_changed',
      detail: `${label} -> ${value ? 'shown' : 'hidden'}`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: value ? 'success' : 'warning',
    })
    setFlash(`${label} ${value ? 'shown' : 'hidden'}`)
  }

  const lessonValues: Record<LessonPlayerKey, boolean> = {
    coursePlayerSidebar,
    lessonShowTitle,
    lessonShowLessonMeta,
    lessonShowMarkComplete,
    lessonShowTools,
    lessonTabNotes,
    lessonTabMyNotes,
    lessonTabBookmarks,
    lessonTabCopyright,
    lessonTabResources,
    lessonTabAssistant,
    lessonTabQuiz,
  }

  const updateNavbarLink = (
    id: keyof CoursePlayerNavbarConfig,
    patch: Partial<CoursePlayerNavbarLink>,
  ) => {
    const next: CoursePlayerNavbarConfig = {
      dashboard: { ...coursePlayerNavbar.dashboard },
      courses: { ...coursePlayerNavbar.courses },
      certificates: { ...coursePlayerNavbar.certificates },
      support: { ...coursePlayerNavbar.support },
      [id]: { ...coursePlayerNavbar[id], ...patch },
    }
    setFields({ coursePlayerNavbar: next })
  }

  const toggleNavbarAudience = (
    id: keyof CoursePlayerNavbarConfig,
    audience: 'paid' | 'free',
    title: string,
    value: boolean,
  ) => {
    updateNavbarLink(id, audience === 'paid' ? { showForPaid: value } : { showForFree: value })
    recordSecurityEvent({
      action: 'setting_changed',
      detail: `Navbar ${title} -> ${audience === 'paid' ? 'Paid/Admin' : 'General users'} ${value ? 'enabled' : 'disabled'}`,
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: value ? 'success' : 'warning',
    })
    setFlash(
      `${title} — ${audience === 'paid' ? 'Paid students ও admins' : 'General users'}-এর জন্য ${value ? 'চালু' : 'বন্ধ'} করা হয়েছে`,
    )
  }

  const modalTitle = !modal
    ? ''
    : modal.type === 'rename-tag' ||
        modal.type === 'rename-category' ||
        modal.type === 'rename-batch'
      ? 'নাম পরিবর্তন করুন'
      : modal.type === 'merge-tag'
        ? 'ট্যাগ মার্জ করুন'
        : 'রিমুভ করবেন কিনা নিশ্চিত করুন'

  const modalDescription = (() => {
    if (!modal) return ''
    switch (modal.type) {
      case 'merge-tag':
        return `#${modal.from} -> #${modal.into} মার্জ হবে — সব ${affectedPostsFor(modal.from)}টি পোস্টের ট্যাগ #${modal.into} হয়ে যাবে (renameTagEverywhere)। এটিই demo-মার্জ পথ`
      case 'rename-tag':
        return `#${modal.from} এর নতুন নাম — সব ${affectedPostsFor(modal.from)}টি পোস্টে প্রযোজ্য হবে।`
      case 'delete-tag':
        return `#${modal.tag} — ${affectedPostsFor(modal.tag)}টি পোস্ট থেকে এই ট্যাগ সরানো হবে। এই কাজটি ফিরিয়ে আনা যাবে না।`
      case 'rename-category':
        return `${modal.from} এর নতুন নাম — সব ${affectedPostsFor(undefined, modal.from)}টি পোস্টে প্রযোজ্য হবে।`
      case 'delete-category':
        return `${modal.name} — ${affectedPostsFor(undefined, modal.name)}টি পোস্টের ক্যাটাগরি ফাঁকা হয়ে যাবে। কাস্টম রেজিস্ট্রি থেকেও সরানো হবে।`
      case 'rename-batch':
        return `${modal.from} এর নতুন নাম — পূর্বের আবেদন ও অ্যাকাউন্টের ব্যাচ নামও একই সাথে আপডেট হবে।`
      case 'delete-batch':
        return `${modal.name} — রেজিস্ট্রেশন ড্রপডাউন থেকে সরানো হবে। পুরনো আবেদন/অ্যাকাউন্টের ব্যাচ নামটি অপরিবর্তিত থাকবে।`
    }
  })()

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
            <Settings2 className="size-5 text-[#8ab4f8]" /> CMS &amp; Settings
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            ক্যাটাগরি ও ট্যাগ রেজিস্ট্রি, BTLDIT ব্যাচ তালিকা, প্ল্যাটফর্ম সেটিংস —
            প্রতিটি পরিবর্তন অডিট লগে লেখা হয়।
          </p>
        </div>

        {flash ? (
          <div
            role="status"
            className="animate-fade-in rounded-control border border-success/40 bg-success-soft px-4 py-2.5 text-sm text-[#7ee2a0]"
          >
            {flash}
          </div>
        ) : null}

        <div className="flex min-w-0 flex-wrap gap-2">
          {(
            [
              { id: 'categories', label: 'ক্যাটাগরি', icon: Tags },
              { id: 'tags', label: 'ট্যাগ', icon: Tags },
              { id: 'batches', label: 'ব্যাচ সমূহ', icon: GraduationCap },
              { id: 'settings', label: 'সেটিংস', icon: Settings2 },
              { id: 'courseplayer', label: 'Lesson Player', icon: MonitorPlay },
            ] as Array<{ id: Tab; label: string; icon: typeof Tags }>
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              aria-pressed={tab === id}
              className={cn(
                'flex shrink-0 cursor-pointer items-center gap-1.5 rounded-control border px-4 py-2 text-xs font-semibold transition-colors',
                tab === id
                  ? 'border-brand/60 bg-brand-soft text-[#8ab4f8]'
                  : 'border-line text-ink-muted hover:border-[#4e5052] hover:text-ink',
              )}
            >
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </div>

        {tab !== 'settings' ? (
          <div className="flex items-center gap-2 rounded-control border border-line/70 bg-surface px-3 py-2">
            <Search className="size-4 shrink-0 text-ink-subtle" />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={
                tab === 'categories'
                  ? 'ক্যাটাগরি খুঁজুন…'
                  : tab === 'tags'
                    ? 'ট্যাগ খুঁজুন…'
                    : 'ব্যাচ খুঁজুন…'
              }
              aria-label={
                tab === 'categories'
                  ? 'ক্যাটাগরি খুঁজুন'
                  : tab === 'tags'
                    ? 'ট্যাগ খুঁজুন'
                    : 'ব্যাচ খুঁজুন'
              }
              className="h-8 min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
            />
          </div>
        ) : null}

        {tab === 'categories' ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FolderPlus className="size-4 text-success" /> নতুন ক্যাটাগরি
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-3">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={newCategory}
                  onChange={(event) => setNewCategory(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') submitNewCategory()
                  }}
                  placeholder="যেমন: Career Guidance"
                  maxLength={30}
                  aria-label="নতুন ক্যাটাগরির নাম"
                  className={inputClasses}
                />
                <Button size="sm" className="h-10 shrink-0 whitespace-nowrap px-5" onClick={submitNewCategory}>
                  <Check className="size-4" /> যোগ করো
                </Button>
              </div>
              <p className="text-[11px] text-ink-subtle">
                Built-in ক্যাটাগরি রিনেম/ডিলিট করা যায় না। Rest সব রিনেম/ডিলিট করলে
                পোস্টগুলোও সাথে সাথে আপডেট হয়।
              </p>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-line/70 text-xs uppercase tracking-wide text-ink-subtle">
                      <th scope="col" className="pb-2 font-medium">ক্যাটাগরি</th>
                      <th scope="col" className="pb-2 font-medium">সোর্স</th>
                      <th scope="col" className="pb-2 font-medium">অ্যাক্সেস</th>
                      <th scope="col" className="pb-2 text-right font-medium">পোস্ট</th>
                      <th scope="col" className="pb-2 text-right font-medium">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/70">
                    {filteredCategories.map((row) => (
                      <tr key={row.name}>
                        <td className="py-2.5">
                          <CategoryBadge name={row.name} />
                          {row.hidden ? (
                            <Badge tone="warning" className="ml-1 align-middle">Hidden</Badge>
                          ) : null}
                          {row.name === 'Announcements' ? (
                            <span
                              className="ml-1 inline-flex cursor-help items-center gap-0.5 rounded-full bg-[#f7b928]/15 px-1.5 py-0.5 align-middle text-[9px] font-bold text-[#ffd166]"
                              title="Announcements-এ শুধু অ্যাডমিন পোস্ট করতে পারবেন (স্থির নিয়ম)"
                            >
                              <Lock className="size-3" aria-hidden="true" /> Admin-only post
                            </span>
                          ) : null}
                          <span className="mt-0.5 block text-[10px] tabular-nums text-ink-subtle">/{slugify(row.name)}</span>
                        </td>
                        <td className="py-2.5">
                          {(() => {
                            const roles = categoryRoles[row.name.trim().toLowerCase()]
                            const summary = categoryAccessSummary(row.name, categoryRoles)
                            const restricted = Boolean(roles)
                            const empty = restricted && roles!.length === 0
                            return (
                              <button
                                type="button"
                                onClick={() => setRoleModal(row.name)}
                                title={`অ্যাক্সেস: ${summary} — বিস্তারিত`}
                                aria-label={`${row.name} — অ্যাক্সেস সেট করুন (${summary})`}
                                data-testid={`category-access-${slugify(row.name)}`}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/8 px-2 py-1 text-[10px] font-semibold text-ink-subtle transition-colors hover:border-brand/50 hover:text-ink"
                              >
                                <Eye
                                  className={cn(
                                    'size-4',
                                    empty ? 'text-[#ff9aa9]' : restricted ? 'text-[#fbbf24]' : 'text-[#8ab4f8]',
                                  )}
                                  aria-hidden="true"
                                />
                                {empty ? 'শুধু Admin' : restricted ? 'সীমিত' : 'সবার'}
                              </button>
                            )
                          })()}
                        </td>
                        <td className="py-2.5">
                          <Badge
                            tone={
                              row.source === 'built-in'
                                ? 'neutral'
                                : row.source === 'custom'
                                  ? 'info'
                                  : 'warning'
                            }
                          >
                            {row.source === 'built-in'
                              ? 'built-in'
                              : row.source === 'custom'
                                ? 'custom'
                                : 'in-use'}
                          </Badge>
                        </td>
                        <td className="py-2.5 text-right font-semibold text-ink">
                          {row.count}
                        </td>
                        <td className="py-2.5">
                          <span className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => moveCategory(row.name, -1)}
                              aria-label="উপরে সরান"
                              title="উপরে সরান"
                            >
                              <ChevronUp className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => moveCategory(row.name, 1)}
                              aria-label="নিচে সরান"
                              title="নিচে সরান"
                            >
                              <ChevronDown className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleCategoryHidden(row.name)}
                              aria-label={row.hidden ? 'Restore' : 'Hide'}
                              title={row.hidden ? 'রিস্টোর' : 'লুকান (Pick করা যাবে না)'}
                            >
                              {row.hidden ? <EyeOff className="size-4 text-[#fbbf24]" /> : <Eye className="size-4" />}
                            </Button>
                            {row.source === 'built-in' ? (
                              <span className="inline-flex w-8 items-center justify-center text-center text-xs text-ink-subtle">—</span>
                            ) : (
                              <>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    setModal({ type: 'rename-category', from: row.name, value: row.name })
                                  }
                                >
                                  <Pencil className="size-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-[#ff9aa9]"
                                  onClick={() =>
                                    setModal({ type: 'delete-category', name: row.name })
                                  }
                                >
                                  <Trash2 className="size-4" />
                                </Button>
                              </>
                            )}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredCategories.length === 0 ? (
                  <p className="py-4 text-center text-sm text-ink-muted">কিছু পাওয়া যায়নি।</p>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-3">
                <p className="text-[11px] text-ink-subtle">
                  Spec §18 — Slug দেখানো হচ্ছে (auto-generated, display-only)। Export: নাম·slug·source·পোস্ট সংখ্যা।
                </p>
                <span className="flex shrink-0 items-center gap-1.5">
                  <Button size="sm" variant="outline" onClick={() => setImportState({ kind: 'categories', text: '' })}>
                    <Upload className="size-4" /> Import
                  </Button>
                  <Button size="sm" variant="outline" onClick={exportCategoriesCsv}>
                    <Download className="size-4" /> Export CSV
                  </Button>
                </span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="rounded-card border border-success/30 bg-success-soft/30 p-3 text-[11px] leading-relaxed text-ink-muted">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[#7ee2a0]">Live now</p>
                  Hide/Restore (per-row eye — hidden items disappear from the picker), <strong>Role-based access (অ্যাক্সেস কলামের চোখের বোতাম — Admin / Paid / সাধারণ ইউজার)</strong>, order via arrows, merge (rename onto an existing name), and CSV import above. Announcements: শুধু অ্যাডমিন পোস্ট করতে পারবেন।
                </div>
                <div className="rounded-card border border-line/70 bg-surface-raised p-3 text-[10px] leading-relaxed text-ink-subtle">
                  Deliberately absent: per-field Description/Icon/Status columns (needs a DB migration) and drag-to-reorder (arrows cover a11y).
                </div>
              </div>
              <p className="text-[10px] leading-relaxed text-ink-subtle">
                Category ID · Description · Visibility · Status · Created/Updated — এই ফিল্ডগুলো demo-তে সংরক্ষিত নয় (Coming Soon)। ব্যবহার: Posts · Search · Filters · Dashboard · Reports · Future Courses।
              </p>
            </CardContent>
          </Card>
        ) : null}

        {tab === 'tags' ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Tags className="size-4 text-[#ffd166]" /> ট্যাগ ম্যানেজমেন্ট{' '}
                <Badge tone="neutral">{taxonomy.tags.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <p className="min-w-0 flex-1 text-[11px] leading-relaxed text-ink-subtle">
                  Slug auto-generated। অ্যাকশন: rename · merge · bulk delete। Create Tag = Coming Soon (ট্যাগ পোস্টে ব্যবহৃত হলে তালিকায় আসে)।
                </p>
                <span className="flex shrink-0 items-center gap-1.5">
                  <Button size="sm" variant="outline" onClick={() => setCreateTagOpen(true)}>
                    <Tags className="size-4" /> Create
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setImportState({ kind: 'tags', text: '' })}>
                    <Upload className="size-4" /> Import
                  </Button>
                  <Button size="sm" variant="outline" onClick={exportTagsCsv}>
                    <Download className="size-4" /> Export CSV
                  </Button>
                </span>
              </div>
              {selectedTags.size > 0 ? (
                <div className="flex animate-fade-in flex-wrap items-center gap-2 rounded-control border border-brand/40 bg-brand-soft/10 px-3 py-2">
                  <CheckSquare className="size-4 text-[#8ab4f8]" aria-hidden="true" />
                  <span className="text-xs font-semibold text-ink">
                    {selectedTags.size}টি সিলেক্টেড
                  </span>
                  <div className="ml-auto flex flex-wrap items-center gap-2">
                    <select
                      value={mergeTarget}
                      onChange={(event) => setMergeTarget(event.target.value)}
                      aria-label="মার্জ টার্গেট"
                      className="h-9 rounded-control border border-line bg-surface-raised px-2 text-xs text-ink focus:border-brand focus:outline-none"
                    >
                      <option value="">মার্জ টার্গেট…</option>
                      {taxonomy.tags
                        .map(([tag]) => tag)
                        .filter((tag) => !selectedTags.has(tag))
                        .map((tag) => (
                          <option key={tag} value={tag}>
                            #{tag}
                          </option>
                        ))}
                    </select>
                    <Button size="sm" variant="outline" onClick={bulkMergeTags} disabled={!mergeTarget}>
                      <GitMerge className="size-4" /> Merge
                    </Button>
                    <Button size="sm" variant="danger" onClick={bulkDeleteTags}>
                      <Trash2 className="size-4" /> Delete
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setSelectedTags(new Set())}>
                      ছাড়ুন
                    </Button>
                  </div>
                </div>
              ) : null}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-line/70 text-xs uppercase tracking-wide text-ink-subtle">
                      <th scope="col" className="w-8 pb-2">
                        <span className="sr-only">সিলেক্ট</span>
                      </th>
                      <th scope="col" className="pb-2 font-medium">ট্যাগ</th>
                      <th scope="col" className="pb-2 font-medium">Slug</th>
                      <th scope="col" className="pb-2 text-right font-medium">পোস্ট</th>
                      <th scope="col" className="pb-2 text-right font-medium">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/70">
                    {filteredTags.map(([tag, count]) => (
                      <tr key={tag}>
                        <td className="py-2.5">
                          <input
                            type="checkbox"
                            className="size-4 cursor-pointer accent-[#1877f2]"
                            aria-label={`সিলেক্ট: #${tag}`}
                            checked={selectedTags.has(tag)}
                            onChange={() => toggleSelectTag(tag)}
                          />
                        </td>
                        <td className="py-2.5 font-medium text-ink">#{tag}{isTagHidden(tag, taxonomyVis) ? (<Badge tone="warning" className="ml-1 align-middle">Hidden</Badge>) : null}</td>
                        <td className="py-2.5 text-[11px] tabular-nums text-ink-subtle">
                          /{slugify(tag)}
                        </td>
                        <td className="py-2.5 text-right font-semibold text-ink">{count}</td>
                        <td className="py-2.5">
                          <span className="flex justify-end gap-1.5">
                            <Button variant="ghost" size="sm" onClick={() => toggleTagHidden(tag)} aria-label={isTagHidden(tag, taxonomyVis) ? 'রিস্টোর' : 'লুকান'} title={isTagHidden(tag, taxonomyVis) ? 'রিস্টোর' : 'লুকান (picker-এ উঠবে না)'}>
                              {isTagHidden(tag, taxonomyVis) ? <EyeOff className="size-4 text-[#fbbf24]" /> : <Eye className="size-4" />}
                            </Button>
                            {inUseTags.has(tag) ? (<>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                const firstOther =
                                  taxonomy.tags.map(([item]) => item).find((item) => item !== tag) ?? ''
                                setModal({ type: 'merge-tag', from: tag, into: firstOther })
                              }}
                              aria-label={`#${tag} মার্জ`}
                              title="Merge into another tag"
                            >
                              <GitMerge className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setModal({ type: 'rename-tag', from: tag, value: tag })}
                              aria-label={`#${tag} edit`}
                            >
                              <Pencil className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-[#ff9aa9]"
                              onClick={() => setModal({ type: 'delete-tag', tag })}
                              aria-label={`#${tag} রিমুভ`}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </>) : (<Button
                              variant="ghost"
                              size="sm"
                              className="text-[#ff9aa9]"
                              onClick={() => deleteRegistryTag(tag)}
                              aria-label={`#${tag} রিমুভ`}
                              title="Registry থেকে মুছুন"
                            >
                              <Trash2 className="size-4" />
                            </Button>)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredTags.length === 0 ? (
                  <p className="py-4 text-center text-sm text-ink-muted">কোনো ম্যাচিং ট্যাগ পাওয়া যায়নি।</p>
                ) : null}
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <div className="rounded-card border border-success/30 bg-success-soft/30 p-3 text-[11px] leading-relaxed text-ink-muted"><p className="text-[10px] font-semibold uppercase tracking-wide text-[#7ee2a0]">Live now</p>Create/Import + per-row লুকান/রিস্টোর (রেজিস্ট্রি থেকেও সম্ভব)।</div>
                <div className="rounded-card border border-success/30 bg-success-soft/30 p-3 text-[11px] leading-relaxed text-ink-muted"><p className="text-[10px] font-semibold uppercase tracking-wide text-[#7ee2a0]">কাজ করে</p>সিলেক্ট → Merge/Delete — renameTagEverywhere/deleteTagEverywhere দিয়ে।</div>
                <ComingSoonCard title="Suggested / Trending / AI Tags" body="Spec-Future: AI suggested, trending ranking, related tags — এই build-এ নেই।" />
              </div>
              <p className="text-[10px] leading-relaxed text-ink-subtle">
                Tag ID · Created/Updated · Status — demo-তে সংরক্ষিত নয়। Rules: unique (case-insensitive, rename-লক্ষ্য match) · Soft delete (সব পোস্ট থেকে removed) · Audit (tag_renamed / tag_removed)।
              </p>
            </CardContent>
          </Card>
        ) : null}

        {tab === 'settings' ? (
          <div className="space-y-3">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Megaphone className="size-4 text-[#fbbf24]" /> অ্যাডমিন পোস্ট ব্রডকাস্ট
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-between gap-4 pt-3">
                <div>
                  <p className="text-sm font-semibold text-ink">
                    অ্যাডমিন পোস্ট করলে সবাইকে "নতুন ঘোষণা" notification
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    বন্ধ থাকলে অ্যাডমিনের পোস্টও সাধারণ পোস্টের মতো ফিডে যাবে — কোনো
                    নোটিফিকেশন ফ্যানআউট হবে না (`addPost()`-এ যাচাই হয়)।
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <Switch
                    checked={announcementBroadcast}
                    onCheckedChange={(value) =>
                      togglePlatform('announcementBroadcast', 'অ্যাডমিন ব্রডকাস্ট', value)
                    }
                    label="অ্যাডমিন ব্রডকাস্ট"
                  />
                  <span className="text-[10px] font-medium text-ink-subtle">
                    {announcementBroadcast ? 'চালু আছে' : 'বন্ধ আছে'}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BellRing className="size-4 text-[#5eead4]" /> কমেন্ট নোটিফিকেশন
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-between gap-4 pt-3">
                <div>
                  <p className="text-sm font-semibold text-ink">
                    কমেন্ট করলে পোস্ট owner-কে notification
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    বন্ধ থাকলে কেউ কমেন্ট করলেও পোস্ট owner-এর বেলে ব্যাজ বাড়বে না
                    (`addComment()`-এ যাচাই হয়)।
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <Switch
                    checked={commentNotifications}
                    onCheckedChange={(value) =>
                      togglePlatform('commentNotifications', 'কমেন্ট নোটিফিকেশন', value)
                    }
                    label="কমেন্ট নোটিফিকেশন"
                  />
                  <span className="text-[10px] font-medium text-ink-subtle">
                    {commentNotifications ? 'চালু আছে' : 'বন্ধ আছে'}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BellRing className="size-4 text-[#fda4af]" /> রিঅ্যাকশন নোটিফিকেশন
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-between gap-4 pt-3">
                <div>
                  <p className="text-sm font-semibold text-ink">
                    নতুন রিঅ্যাকশনে পোস্ট owner-কে notification
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    বন্ধ থাকলে কেউ রিঅ্যাকশন দিলেও পোস্ট owner-এর বেলে ব্যাজ বাড়বে না
                    (`setReaction()`-এ যাচাই হয়)।
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <Switch
                    checked={reactionNotifications}
                    onCheckedChange={(value) =>
                      togglePlatform('reactionNotifications', 'রিঅ্যাকশন নোটিফিকেশন', value)
                    }
                    label="রিঅ্যাকশন নোটিফিকেশন"
                  />
                  <span className="text-[10px] font-medium text-ink-subtle">
                    {reactionNotifications ? 'চালু আছে' : 'বন্ধ আছে'}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="size-4 text-ink-subtle" /> রেজিস্ট্রেশন তালা (Main Lock)
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-3">
                <div>
                  <p className="text-sm font-semibold text-ink">
                    {registrationOpen ? 'নতুন আবেদন খোলা আছে' : 'নতুন আবেদন বন্ধ আছে'}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    এটি Owner-only সেটিং — Admin Panel থেকে Owner পরিবর্তন করতে পারবেন।
                  </p>
                </div>
                <Link
                  to="/admin"
                  className="rounded-control border border-line px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-ink"
                >
                  Admin Panel-এ যাও
                </Link>
              </CardContent>
            </Card>
          </div>
        ) : null}

        {tab === 'courseplayer' ? (
          <div className="space-y-3">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MonitorPlay className="size-4 text-[#c4b5fd]" /> Course Player — কী কী দেখাবে
                </CardTitle>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  ফিড থেকে ভিডিও খুললে যে লেশন প্লেয়ার পেজ দেখা যায়, সেটির ভেতরের প্রতিটি অংশ এখান থেকে চালু/বন্ধ করা যায়।
                  পরিবর্তন তাৎক্ষণিক — /lesson/:postId পেজে সাথে সাথে প্রয়োগ হবে। লুকানো অংশগুলো ব্যবহারকারীদের কাছে দেখা যাবে না।
                </p>
              </CardHeader>
              <CardContent className="divide-y divide-line/60 pt-1">
                {LESSON_LAYOUT_ROWS.map(({ key, title, desc }) => {
                  const value = lessonValues[key]
                  return (
                    <div key={key} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0 max-w-2xl">
                        <p className="text-sm font-semibold text-ink">{title}</p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">{desc}</p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <Switch
                          checked={value}
                          onCheckedChange={(next) => toggleLessonSetting(key, title, next)}
                          label={title}
                        />
                        <span className="text-[10px] font-medium text-ink-subtle">{value ? 'দেখানো হচ্ছে' : 'লুকানো আছে'}</span>
                      </div>
                    </div>
                  )
                })}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MonitorPlay className="size-4 text-[#8be9fd]" /> Lesson Tools — ট্যাব সমূহ
                </CardTitle>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  "Lesson Tools" চালু থাকলে কোন কোন ট্যাব দেখা যাবে তা এখান থেকে বেছে নিন। Discussion ট্যাব সবসময় চালু থাকে
                  (কমেন্ট সিস্টেম) — এটি বন্ধ করা যায় না।
                  {!lessonShowTools ? (
                    <span className="mt-1 block font-semibold text-[#ffd166]">Lesson Tools বর্তমানে বন্ধ — তাই এই ট্যাব স্যুইচগুলোর কোনো প্রভাব থাকবে না।</span>
                  ) : null}
                </p>
              </CardHeader>
              <CardContent className="divide-y divide-line/60 pt-1">
                {LESSON_TAB_ROWS.map(({ key, title, desc }) => {
                  const value = lessonValues[key]
                  return (
                    <div key={key} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0 max-w-2xl">
                        <p className="text-sm font-semibold text-ink">{title}</p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">{desc}</p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <Switch
                          checked={value}
                          disabled={!lessonShowTools}
                          onCheckedChange={(next) => toggleLessonSetting(key, title, next)}
                          label={title}
                        />
                        <span className="text-[10px] font-medium text-ink-subtle">{value ? 'দেখানো হচ্ছে' : 'লুকানো আছে'}</span>
                      </div>
                    </div>
                  )
                })}
                <p className="py-3 text-[10px] leading-relaxed text-ink-subtle">
                  Discussion ট্যাব সর্বদা উপলব্ধ। প্রতিটি পরিবর্তনের সাথে সাথে প্রয়োগ হয় এবং অডিট লগে (setting_changed) লেখা হয়।
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <LayoutDashboard className="size-4 text-[#8be9fd]" /> Navbar — Dashboard / My Courses / Certificates / Support
                </CardTitle>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  লেসন পেজের উপরের নেভিগেশনের চারটি সেকশন। অ্যাডমিন ও Paid Students (role = paid_student) যে লিংকগুলোর
                  "Paid &amp; Admin" সুইচ চালু থাকবে সেগুলো দেখবে; সাধারণ ইউজার শুধু "General users" সুইচ চালু থাকা
                  লিংকগুলো দেখবে — বাকিরা লেসন পেজে শুধু ভিডিও দেখতে পারবেন। URL খালি রাখলে লিংক নিষ্ক্রিয়
                  ("শীঘ্রই") থাকবে। "My Courses"-এ /feed অথবা আপনার কোর্স প্ল্যাটফর্মের যেকোনো লিংক দিন। পরিবর্তন সাথে সাথে প্রয়োগ হয়।
                </p>
              </CardHeader>
              <CardContent className="space-y-3 pt-1">
                {NAVBAR_ROWS.map(({ id, title, desc, placeholder, icon: Icon }) => {
                  const cfg = coursePlayerNavbar[id]
                  return (
                    <div key={id} className="rounded-xl border border-line/60 bg-surface-raised p-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#8b5cf6]/15">
                            <Icon className="size-4 text-[#c4b5fd]" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-ink">{title}</p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">{desc}</p>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <Input
                                value={cfg.label}
                                onChange={(event) => updateNavbarLink(id, { label: event.target.value })}
                                placeholder="লেবেল"
                                maxLength={40}
                                aria-label={`${title} — লেবেল`}
                                className="h-9 w-36 text-xs"
                              />
                              <Input
                                value={cfg.url}
                                onChange={(event) => updateNavbarLink(id, { url: event.target.value.trim() })}
                                placeholder={placeholder}
                                maxLength={300}
                                aria-label={`${title} — লিংক`}
                                className="h-9 min-w-48 flex-1 font-mono text-[11px]"
                              />
                            </div>
                          </div>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1.5">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-semibold text-ink-subtle">Paid &amp; Admin</span>
                            <Switch
                              checked={cfg.showForPaid}
                              onCheckedChange={(value) => toggleNavbarAudience(id, 'paid', title, value)}
                              label={`${title} — Paid students ও admins`}
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-semibold text-ink-subtle">General users</span>
                            <Switch
                              checked={cfg.showForFree}
                              onCheckedChange={(value) => toggleNavbarAudience(id, 'free', title, value)}
                              label={`${title} — General users`}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
                <p className="text-[10px] leading-relaxed text-ink-subtle">
                  "General users" বন্ধ থাকলে (ডিফল্ট) সাধারণ ইউজাররা লেসন ভিডিও ছাড়া আর কিছু দেখতে পাবেন না। Paid-এ উন্নীত
                  করতে: Admin Panel → Users → যেকোনো ইউজারের "ভূমিকা"-তে "Paid Student" বেছে নিন, অথবা নিচে "Paid-এ উন্নীত" বাটন চাপুন।
                  পরিবর্তনের সাথে সাথে অডিট লগে (setting_changed) লেখা হয়।
                </p>
              </CardContent>
            </Card>
          </div>
        ) : null}

        {tab === 'batches' ? (
          <div className="space-y-3">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <GraduationCap className="size-4 text-[#fbbf24]" /> BTLDIT ব্যাচ সমূহ
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-3">
                <p className="text-xs leading-relaxed text-ink-muted">
                  রেজিস্ট্রেশন ফর্মের “কোন ব্যাচের স্টুডেন্ট?” ড্রপডাউন এই তালিকা
                  থেকে যায়। ব্যাচ যোগ, নাম বদলাও বা মুছো — রেজিস্ট্রেশনে সাথে সাথে
                  প্রতিফলিত হবে। নাম বদলালে পুরনো আবেদন ও অ্যাকাউন্টের ব্যাচ নামও
                  একই সাথে আপডেট হয়; মুছে ফেললে পুরনো রেকর্ডের স্ন্যাপশট অপরিবর্তিত
                  থাকে।
                </p>
                <div className="mt-3 flex gap-2">
                  <Input
                    id="new-batch"
                    value={newBatch}
                    onChange={(event) => setNewBatch(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') submitNewBatch()
                    }}
                    placeholder="যেমন: Batch 3"
                    maxLength={40}
                    aria-label="নতুন ব্যাচের নাম"
                  />
                  <Button onClick={submitNewBatch}>
                    <FolderPlus className="size-4" /> যোগ করো
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  ব্যাচ তালিকা
                  <Badge tone="outline">{filteredBatches.length}টি</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-line/60 pt-3">
                {filteredBatches.length === 0 ? (
                  <p className="rounded-control border border-dashed border-line px-4 py-6 text-center text-xs text-ink-muted">
                    {batches.length === 0
                      ? 'কোনো ব্যাচ নেই। উপরের ফর্ম থেকে প্রথম ব্যাচ যোগ করো।'
                      : 'খোঁজার সাথে মিলেছে এমন কোনো ব্যাচ নেই।'}
                  </p>
                ) : (
                  filteredBatches.map((batch) => {
                    const usage = batchUsage.get(batch.name.trim().toLowerCase())
                    return (
                      <div
                        key={batch.id}
                        className="flex flex-wrap items-center gap-3 py-3"
                      >
                        <span
                          aria-hidden="true"
                          className="grid size-9 shrink-0 place-items-center rounded-lg bg-warning-soft text-lg"
                        >
                          🎓
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink">
                            {batch.name}
                          </p>
                          <p className="text-[11px] text-ink-subtle">
                            {usage?.applications ?? 0}টি আবেদন ·{' '}
                            {usage?.accounts ?? 0}টি অ্যাকাউন্ট এই ব্যাচে
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setModal({ type: 'rename-batch', from: batch.name, value: batch.name })
                            }
                            aria-label={`${batch.name} — নাম বদল করো`}
                            title="নাম বদল করো"
                            className="grid size-9 cursor-pointer place-items-center rounded-lg text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
                          >
                            <Pencil className="size-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setModal({ type: 'delete-batch', name: batch.name })
                            }
                            aria-label={`${batch.name} — মুছে ফেলো`}
                            title="মুছে ফেলো"
                            className="grid size-9 cursor-pointer place-items-center rounded-lg text-ink-muted transition-colors hover:bg-danger-soft hover:text-[#ff9aa9]"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </div>
                    )
                  })
                )}
              </CardContent>
            </Card>
          </div>
        ) : null}
      </div>

      <Modal
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        title={modalTitle}
        description={modalDescription}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModal(null)}>
              বাতিল
            </Button>
            {modal &&
            (modal.type === 'rename-tag' ||
              modal.type === 'rename-category' ||
              modal.type === 'rename-batch' ||
              modal.type === 'merge-tag') ? (
              <Button onClick={submitModal}>
                <Check className="size-4" /> সেভ করো
              </Button>
            ) : (
              <Button variant="danger" onClick={submitModal}>
                <Trash2 className="size-4" /> মুছে ফেলো
              </Button>
            )}
          </>
        }
      >
        {modal &&
        (modal.type === 'rename-tag' ||
          modal.type === 'rename-category' ||
          modal.type === 'rename-batch') ? (
          <Field label="নতুন নাম" htmlFor="rename-target">
            <Input
              id="rename-target"
              value={modal.value}
              onChange={(event) =>
                setModal({ ...modal, value: event.target.value })
              }
              maxLength={modal.type === 'rename-batch' ? 40 : 30}
              autoFocus
            />
          </Field>
        ) : modal && modal.type === 'merge-tag' ? (
          <Field label="Merge into" htmlFor="merge-target-select">
            <select
              id="merge-target-select"
              value={modal.into}
              onChange={(event) => setModal({ ...modal, into: event.target.value })}
              className={inputClasses}
            >
              {taxonomy.tags
                .map(([tag]) => tag)
                .filter((tag) => tag !== modal.from)
                .map((tag) => (
                  <option key={tag} value={tag}>
                    #{tag}
                  </option>
                ))}
            </select>
          </Field>
        ) : (
          <p className="flex items-start gap-2 rounded-control border border-danger/40 bg-danger-soft px-3 py-2 text-xs leading-relaxed text-[#ffb3c1]">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" /> এই পরিবর্তন সব পোস্টে
            একবারে প্রযোজ্য হবে।
          </p>
        )}
      </Modal>
      {/* Import modal (categories & tags) */}
      <Modal
        open={importState !== null}
        onClose={() => setImportState(null)}
        title={importState?.kind === 'tags' ? 'Import Tags' : 'Import Categories'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setImportState(null)}>Cancel</Button>
            <Button onClick={() => importState && importNames(importState.text, importState.kind)}>Import</Button>
          </>
        }
      >
        <Field label="এক লাইনে একটি নাম (CSV প্রথম কলাম নেওয়া হয়; quotes/hash বাদ দেওয়া হয়)" htmlFor="import-list">
          <textarea
            id="import-list"
            className={`${inputClasses} h-40 py-2 font-mono text-xs leading-relaxed`}
            value={importState?.text ?? ''}
            onChange={(event) =>
              setImportState((current) => (current ? { ...current, text: event.target.value } : current))
            }
            placeholder={
              importState?.kind === 'tags'
                ? 'exam-preparation\nchapter-4-notes\nstudy-routine'
                : 'Exam Tips\nLive Class\nDoubt Solver'
            }
            autoFocus
          />
        </Field>
        <p className="mt-2 text-[10px] leading-relaxed text-ink-subtle">
          Demo-safe path: duplicates (case-insensitive) skip হয়। Categories: custom registry-তে add হয় (merged posts live)। Tags: tag registry-তে add হয় — ব্যবহার শুরু না হলে count 0 দেখাবে।
        </p>
      </Modal>

      {/* Category access modal — role-based visibility */}
      <Modal
        open={roleModal !== null}
        onClose={() => setRoleModal(null)}
        title={roleModal ? `ক্যাটাগরি অ্যাক্সেস — ${roleModal}` : 'ক্যাটাগরি অ্যাক্সেস'}
        description="এই ক্যাটাগরির পোস্ট কোন কোন রোলের সদস্যরা দেখতে পারবেন বেছে নিন। Admin সবসময় সব ক্যাটাগরি দেখেন।"
        footer={
          <Button onClick={() => setRoleModal(null)}>
            <Check className="size-4" /> সম্পন্ন
          </Button>
        }
      >
        {roleModal ? (
          <div className="space-y-2">
            {(['admin', 'paid_student', 'user'] as Role[]).map((role) => {
              const key = roleModal.trim().toLowerCase()
              const allowed = categoryRoles[key] ?? ['admin', 'paid_student', 'user']
              const isAdminRole = role === 'admin'
              return (
                <div
                  key={role}
                  className="flex items-center justify-between gap-3 rounded-control border border-line/70 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">{ROLE_LABEL[role]}</p>
                    <p className="mt-0.5 text-[11px] text-ink-subtle">
                      {isAdminRole
                        ? 'অ্যাডমিন — সবসময় অ্যাক্সেস পান'
                        : role === 'paid_student'
                          ? 'Paid স্টুডেন্টরা এই ক্যাটাগরির পোস্ট দেখবে'
                          : 'সাধারণ ইউজাররা এই ক্যাটাগরির পোস্ট দেখবে'}
                    </p>
                  </div>
                  <Switch
                    checked={isAdminRole ? true : allowed.includes(role)}
                    disabled={isAdminRole}
                    onCheckedChange={(value) => toggleCategoryRole(roleModal, role, value)}
                    label={`${roleModal} — ${ROLE_LABEL[role]}`}
                  />
                </div>
              )
            })}
            <p className="pt-1 text-[10px] leading-relaxed text-ink-subtle">
              সব বন্ধ রাখলে শুধু Admin দেখবেন। সীমিত থাকলে ফিড, সার্চ, সেভড ও লেসন তালিকা কোথাও সাধারণ সদস্যদের কাছে দেখা যাবে না।
              Announcements-এ পোস্ট করা সবসময় অ্যাডমিন-অনাইলি।
            </p>
          </div>
        ) : null}
      </Modal>

      {/* Create Tag modal (registry) */}
      <Modal
        open={createTagOpen}
        onClose={() => setCreateTagOpen(false)}
        title="Create Tag"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreateTagOpen(false)}>Cancel</Button>
            <Button onClick={() => createRegistryTag(createTagName)}>Create</Button>
          </>
        }
      >
        <Field label="ট্যাগের নাম (# ছাড়া)" htmlFor="new-tag">
          <Input
            id="new-tag"
            value={createTagName}
            onChange={(event) => setCreateTagName(event.target.value)}
            placeholder="যেমন: study-routine"
            autoFocus
            maxLength={30}
          />
        </Field>
        <p className="mt-2 text-[10px] leading-relaxed text-ink-subtle">
          Registry tag — কেউ ব্যবহার না করা পর্যন্ত count 0। ব্যবহার শুরু হলে গণনা আপনা-আপনি যোগ হবে।
        </p>
      </Modal>
    </AppShell>
  )
}

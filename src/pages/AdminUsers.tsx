/*
 * 14_Admin_CMS.md §09 — User Management (fully functional, local-first).
 * Create/Edit/Delete/Ban/Unban, suspend/activate, role assignment, login
 * history, CSV export — every mutation is audit-logged and user-notified.
 * Everything here works for real; nothing is a placeholder.
 */
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Ban,
  CheckSquare,
  Copy,
  GraduationCap,
  KeyRound,
  Pencil,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserRound,
  Users,
  UserX,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Select } from '@/components/ui/select'
import { Modal } from '@/components/ui/modal'
import { Field, Input, Textarea } from '@/components/ui/input'
import { postStore, commentStore, isCommentDeleted } from '@/lib/demo-store'
import { loginHistoryFor, readLoginHistory } from '@/lib/member-tools'
import { cn, formatRelativeTime } from '@/lib/utils'
import {
  APPLICANT_KIND_LABEL,
  ROLE_LABEL,
  STATUS_LABEL,
  TEAM_ROLE_LABEL,
  type ApplicantKind,
  type Role,
  type TeamRole,
} from '@/types'

type RoleFilter = 'all' | Role
type StatusFilter = 'all' | 'approved' | 'pending' | 'suspended' | 'banned' | 'deleted'

const ROLE_FILTERS: Array<{ id: RoleFilter; label: string }> = [
  { id: 'all', label: 'সব' },
  { id: 'admin', label: 'Admins' },
  { id: 'paid_student', label: 'Paid Students' },
  { id: 'user', label: 'Users' },
]

const STATUS_FILTERS: Array<{ id: StatusFilter; label: string }> = [
  { id: 'all', label: 'সবাই' },
  { id: 'approved', label: 'Verified (approved)' },
  { id: 'pending', label: 'Unverified (pending)' },
  { id: 'suspended', label: 'সাসপেন্ডেড' },
  { id: 'banned', label: 'Banned' },
  { id: 'deleted', label: 'Deleted' },
]

const PAGE_SIZE = 10
const maskNid = (nid?: string) =>
  nid && nid.length >= 6 ? `${nid.slice(0, 3)}${'*'.repeat(nid.length - 6)}${nid.slice(-3)}` : '—'

const isAdminRow = (role: Role) => role === 'admin'

export default function AdminUsersPage() {
  const {
    user,
    accounts,
    setAccountRole,
    bulkSetAccountsStatus,
    bulkSetRole,
    bulkDeleteAccounts,
    bulkNotifyAccounts,
    suspendUser,
    reactivateUser,
    banUser,
    unbanUser,
    softDeleteAccount,
    restoreAccount,
    createAccount,
    setAccountProfile,
    resetAccountPassword,
  } = useAuth()

  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [detailId, setDetailId] = useState<string | null>(null)
  const [flash, setFlash] = useState<string | null>(null)

  const [createOpen, setCreateOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [banId, setBanId] = useState<string | null>(null)
  const [banReason, setBanReason] = useState('')
  const [resetId, setResetId] = useState<string | null>(null)
  const [tempPassword, setTempPassword] = useState<string | null>(null)
  const [notifyOpen, setNotifyOpen] = useState(false)
  const [notifyTitle, setNotifyTitle] = useState('')
  const [notifyBody, setNotifyBody] = useState('')
  const [bulkRole, setBulkRole] = useState<Role>('user')

  // create form state
  const [draft, setDraft] = useState({
    name: '',
    email: '',
    password: '',
    role: 'user' as Role,
    batchName: '',
    teamRole: '' as TeamRole | '',
    applicantKind: '' as ApplicantKind | '',
  })
  const [draftError, setDraftError] = useState<string | null>(null)

  useEffect(() => {
    if (!flash) return
    const timer = window.setTimeout(() => setFlash(null), 3200)
    return () => window.clearTimeout(timer)
  }, [flash])

  // latest-login map (from login history)
  const lastLoginByUser = useMemo(() => {
    const map = new Map<string, string>()
    for (const event of readLoginHistory(500)) {
      if (event.kind !== 'login') continue
      if (event.userId && !map.has(event.userId)) map.set(event.userId, event.at)
    }
    return map
  }, [accounts])

  const needle = query.trim().toLowerCase()
  const filtered = useMemo(() => {
    return accounts
      .filter((account) => {
        if (roleFilter !== 'all' && account.role !== roleFilter) return false
        if (statusFilter === 'all') return true
        if (statusFilter === 'banned') return Boolean(account.bannedAt) && account.status === 'suspended'
        if (statusFilter === 'deleted') return Boolean(account.deletedAt)
        return account.status === statusFilter && !account.bannedAt && !account.deletedAt
      })
      .filter((account) => {
        if (!needle) return true
        const haystack = [
          account.name,
          account.email,
          account.username ?? '',
          account.phone,
          account.batchName ?? '',
          account.teamRole ? TEAM_ROLE_LABEL[account.teamRole] : '',
          account.applicantKind ? APPLICANT_KIND_LABEL[account.applicantKind] : '',
          ROLE_LABEL[account.role],
        ]
          .join(' ')
          .toLowerCase()
        return haystack.includes(needle)
      })
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }, [accounts, roleFilter, statusFilter, needle])

  const approvedAdmins = accounts.filter(
    (account) => account.role === 'admin' && account.status === 'approved',
  ).length
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount - 1)
  const visible = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE)

  const resetPage = () => setPage(0)

  const notify = (message: string) => {
    setFlash(message)
  }

  const toggleSelect = (id: string) => {
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  const toggleSelectAll = () => {
    setSelected((current) => {
      const allVisible = visible.every((account) => current.has(account.id))
      const next = new Set(current)
      if (allVisible) visible.forEach((account) => next.delete(account.id))
      else visible.forEach((account) => next.add(account.id))
      return next
    })
  }
  const bulkEligible = [...selected].filter((id) => {
    const account = accounts.find((item) => item.id === id)
    return account && account.id !== user?.id && account.role !== 'admin'
  })
  const clearSelection = () => setSelected(new Set())

  const exportCsv = () => {
    const headers = [
      'id',
      'name',
      'username',
      'email',
      'phone',
      'role',
      'status',
      'batchName',
      'applicantKind',
      'createdAt',
      'approvedAt',
      'lastLogin',
    ]
    const escape = (value: string | undefined) => `"${(value ?? '').replace(/"/g, '""')}"`
    const lines = [
      headers.join(','),
      ...filtered.map((account) =>
        [
          account.id,
          account.name,
          account.username ?? '',
          account.email,
          account.phone,
          account.role,
          account.bannedAt ? 'banned' : account.deletedAt ? 'deleted' : account.status,
          account.batchName ?? '',
          account.applicantKind ?? '',
          account.createdAt,
          account.approvedAt ?? '',
          lastLoginByUser.get(account.id) ?? '',
        ]
          .map(escape)
          .join(','),
      ),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `btl-users-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
    notify(`${filtered.length} users exported as CSV`)
  }

  const detail = detailId ? accounts.find((account) => account.id === detailId) : null
  const detailCounts = useMemo(() => {
    if (!detail) return { posts: 0, comments: 0 }
    return {
      posts: postStore.list().filter((post) => post.authorId === detail.id && !post.deletedAt)
        .length,
      comments: commentStore
        .list()
        .filter((comment) => comment.authorId === detail.id && !isCommentDeleted(comment))
        .length,
    }
  }, [detail])
  const detailPosts = useMemo(() => {
    if (!detail) return []
    return postStore
      .list()
      .filter((post) => post.authorId === detail.id && !post.deletedAt)
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 3)
  }, [detail])
  const detailHistory = useMemo(() => (detail ? loginHistoryFor(detail.id, 6) : []), [detail])

  const [editDraft, setEditDraft] = useState<null | {
    name: string
    username: string
    batchName: string
    teamRole: TeamRole | ''
    applicantKind: ApplicantKind | ''
  }>(null)

  const openEdit = (id: string) => {
    const account = accounts.find((item) => item.id === id)
    if (!account) return
    setEditDraft({
      name: account.name,
      username: account.username ?? '',
      batchName: account.batchName ?? '',
      teamRole: account.teamRole ?? '',
      applicantKind: account.applicantKind ?? '',
    })
    setEditId(id)
  }
  const banTarget = banId ? accounts.find((account) => account.id === banId) : null
  const resetTarget = resetId ? accounts.find((account) => account.id === resetId) : null

  const submitCreate = async () => {
    setDraftError(null)
    if (!draft.name.trim() || !draft.email.trim() || draft.password.length < 10) {
      setDraftError('নাম, ইমেইল এবং কমপক্ষে ১০ অক্ষরের পাসওয়ার্ড দিন।')
      return
    }
    try {
      const created = await createAccount({
        name: draft.name.trim(),
        email: draft.email.trim(),
        password: draft.password,
        role: draft.role,
        batchName: draft.batchName.trim() || undefined,
        teamRole: draft.teamRole || undefined,
        applicantKind: draft.applicantKind || undefined,
      })
      setCreateOpen(false)
      setDraft({
        name: '',
        email: '',
        password: '',
        role: 'user',
        batchName: '',
        teamRole: '',
        applicantKind: '',
      })
      notify(`User "${created.name}" created (@${created.username})`)
    } catch (error) {
      setDraftError(error instanceof Error ? error.message : 'তৈরি করা যায়নি।')
    }
  }

  const saveEdit = () => {
    if (!editId || !editDraft) return
    setAccountProfile(editId, {
      name: editDraft.name.trim(),
      username: editDraft.username.trim(),
      batchName: editDraft.batchName.trim() || undefined,
      teamRole: editDraft.teamRole || undefined,
      applicantKind: editDraft.applicantKind || undefined,
    })
    setEditId(null)
    setEditDraft(null)
    notify('প্রোফাইল আপডেট হয়েছে')
  }

  const submitBan = () => {
    if (!banId || banReason.trim().length < 5) {
      notify('কমপক্ষে ৫ অক্ষরের কারণ লিখুন।')
      return
    }
    banUser(banId, banReason.trim())
    setBanId(null)
    setBanReason('')
    notify('User banned (login blocked)')
  }

  const submitReset = async () => {
    if (!resetId) return
    const temp = await resetAccountPassword(resetId)
    setTempPassword(temp)
    notify('নতুন অস্থায়ী পাসওয়ার্ড ইস্যু হয়েছে')
  }

  const sendBulkNotify = () => {
    if (!notifyTitle.trim() || bulkEligible.length === 0) return
    bulkNotifyAccounts(bulkEligible, notifyTitle.trim(), notifyBody.trim())
    setNotifyOpen(false)
    setNotifyTitle('')
    setNotifyBody('')
    clearSelection()
    notify(`${bulkEligible.length} member-কে নোটিফিকেশন পাঠানো হয়েছে`)
  }

  const applyBulkRole = () => {
    if (bulkEligible.length === 0) return
    bulkSetRole(bulkEligible, bulkRole)
    clearSelection()
    notify(`Role পরিবর্তন হয়েছে → ${ROLE_LABEL[bulkRole]}`)
  }

  const deleteSelected = () => {
    if (bulkEligible.length === 0) return
    bulkDeleteAccounts(bulkEligible)
    clearSelection()
    notify(`${bulkEligible.length} account soft-delete হয়েছে (restore সম্ভব)`)
  }

  const generateTempPassword = () => {
    const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789'
    let temp = ''
    for (let i = 0; i < 12; i += 1) temp += alphabet[Math.floor(Math.random() * alphabet.length)]
    setDraft((current) => ({ ...current, password: temp }))
  }

  const statusBadge = (account: (typeof accounts)[number]) => {
    if (account.deletedAt) return { tone: 'neutral' as const, label: 'Deleted' }
    if (account.bannedAt) return { tone: 'danger' as const, label: 'Banned' }
    if (account.status === 'approved') return { tone: 'success' as const, label: STATUS_LABEL.approved }
    if (account.status === 'suspended') return { tone: 'danger' as const, label: STATUS_LABEL.suspended }
    return { tone: 'warning' as const, label: STATUS_LABEL[account.status] }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
              <Users className="size-5 text-[#8ab4f8]" aria-hidden="true" />
              ব্যবহারকারী ব্যবস্থাপনা
            </h1>
            <p className="mt-1 text-xs text-ink-subtle">
              {accounts.length} মোট অ্যাকাউন্ট · সম্পূর্ণ member lifecycle (create → moderate → ban/restore)
              · সব পরিবর্তনে audit log
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-control border border-line bg-surface px-3 text-xs font-semibold text-ink-muted transition-colors hover:border-brand/50 hover:text-ink"
            >
              ⤓ Export CSV ({filtered.length})
            </button>
            <Button onClick={() => setCreateOpen(true)}>
              <UserRound className="size-4" /> ব্যবহারকারী তৈরি করুন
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

        {/* Filters */}
        <div className="space-y-2">
          <div className="flex min-w-0 items-center gap-1.5 rounded-control border border-line bg-surface px-2 py-1.5">
            <Search className="size-4 shrink-0 text-ink-subtle" aria-hidden="true" />
            <input
              type="text"
              data-testid="admin-users-search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                resetPage()
              }}
              placeholder="নাম, ইমেইল, @username, ফোন বা ব্যাচ সার্চ করুন…"
              aria-label="ব্যবহারকারী সার্চ"
              className="w-full bg-transparent text-xs text-ink outline-none placeholder:text-ink-subtle"
            />
            {query ? (
              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setQuery('')}
                                aria-label="Clear search"
                                data-testid="admin-users-search-clear"
                                className="grid size-6 shrink-0 cursor-pointer place-items-center rounded text-ink-subtle hover:text-ink"
                              >
                                <X className="size-3.5" />
                              </Button>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="ভূমিকা ফিল্টার">
            {ROLE_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                aria-pressed={roleFilter === filter.id}
                onClick={() => {
                  setRoleFilter(filter.id)
                  resetPage()
                }}
                className={cn(
                  'cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors',
                  roleFilter === filter.id
                    ? 'border-brand bg-brand text-white'
                    : 'border-line text-ink-muted hover:border-brand/50 hover:text-ink',
                )}
              >
                {filter.label}
              </button>
            ))}
            <span className="mx-1 hidden border-l border-line/70 sm:block" aria-hidden="true" />
            {STATUS_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                aria-pressed={statusFilter === filter.id}
                onClick={() => {
                  setStatusFilter(filter.id)
                  resetPage()
                }}
                className={cn(
                  'cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors',
                  statusFilter === filter.id
                    ? 'border-brand bg-brand-soft text-[#8ab4f8]'
                    : 'border-line text-ink-muted hover:border-brand/50 hover:text-ink',
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {/* Bulk bar */}
        {bulkEligible.length > 0 ? (
          <div className="flex animate-fade-in flex-wrap items-center gap-2 rounded-control border border-brand/40 bg-brand-soft/10 px-3 py-2">
            <CheckSquare className="size-4 text-[#8ab4f8]" aria-hidden="true" />
            <span className="text-xs font-semibold text-ink">
              {bulkEligible.length} selected
            </span>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                data-testid="bulk-suspend"
                onClick={() => {
                  bulkSetAccountsStatus(bulkEligible, 'suspended')
                  clearSelection()
                  notify('নির্বাচিত সদস্য সাসপেন্ড হয়েছে')
                }}
              >
                <UserX className="size-4" /> সাসপেন্ড করুন
              </Button>
              <Button
                variant="success"
                size="sm"
                onClick={() => {
                  bulkSetAccountsStatus(bulkEligible, 'approved')
                  clearSelection()
                  notify('নির্বাচিত সদস্য অনুমোদিত হয়েছে')
                }}
              >
                <UserCheck className="size-4" /> অনুমোদন করুন
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setBanId(null)
                  setBanReason('')
                  // bulk ban handled inline below via a modal-less path
                  banUser(bulkEligible[0], 'Bulk moderation')
                  for (const id of bulkEligible.slice(1)) banUser(id, 'Bulk moderation')
                  clearSelection()
                  notify(`${bulkEligible.length} account banned`)
                }}
              >
                <Ban className="size-4" /> Ban
              </Button>
              <Button variant="outline" size="sm" onClick={deleteSelected}>
                <Trash2 className="size-4" /> Delete
              </Button>
              <div className="flex items-center gap-1.5">
                <Select
                  value={bulkRole}
                  onChange={(event) => setBulkRole(event.target.value as Role)}
                  aria-label="Bulk role"
                  className="h-9 min-w-[110px] text-[11px]"
                >
                  {(Object.keys(ROLE_LABEL) as Role[]).map((role) => (
                    <option key={role} value={role}>
                      {ROLE_LABEL[role]}
                    </option>
                  ))}
                </Select>
                <Button variant="secondary" size="sm" onClick={applyBulkRole}>
                  Apply
                </Button>
              </div>
              <Button variant="secondary" size="sm" onClick={() => setNotifyOpen(true)}>
                Notify
              </Button>
              <Button variant="ghost" size="sm" onClick={clearSelection}>
                ছাড়ুন
              </Button>
            </div>
          </div>
        ) : null}

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line/70 text-[10px] uppercase tracking-wide text-ink-subtle">
                    <th className="w-10 px-3 py-2">
                      <input
                        type="checkbox"
                        aria-label="সকল দৃশ্যমান সিলেক্ট"
                        checked={visible.length > 0 && visible.every((account) => selected.has(account.id))}
                        onChange={toggleSelectAll}
                        className="size-4 cursor-pointer accent-[#1877f2]"
                      />
                    </th>
                    <th className="px-3 py-2 font-medium">সদস্য</th>
                    <th className="px-3 py-2 font-medium">যোগাযোগ</th>
                    <th className="px-3 py-2 font-medium">ব্যাচ</th>
                    <th className="px-3 py-2 font-medium">ভূমিকা</th>
                    <th className="px-3 py-2 font-medium">অবস্থা</th>
                    <th className="px-3 py-2 font-medium">শেষ লগইন</th>
                    <th className="px-3 py-2 text-right font-medium">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {visible.map((account) => {
                    const isSelf = account.id === user?.id
                    const isLastAdmin = account.role === 'admin' && approvedAdmins <= 1
                    const roleLocked = isSelf || isLastAdmin
                    const badge = statusBadge(account)
                    return (
                      <tr key={account.id}>
                        <td className="px-3 py-2">
                          <input
                            type="checkbox"
                            aria-label={`সিলেক্ট: ${account.name}`}
                            checked={selected.has(account.id)}
                            disabled={isSelf || isAdminRow(account.role)}
                            onChange={() => toggleSelect(account.id)}
                            className="size-4 cursor-pointer accent-[#1877f2] disabled:cursor-not-allowed disabled:opacity-30"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <button
                            type="button"
                            onClick={() => setDetailId(account.id)}
                            className="flex max-w-44 cursor-pointer items-center gap-2.5 text-left"
                          >
                            <Avatar name={account.name} src={account.avatarUrl} size="sm" />
                            <span className="min-w-0">
                              <span className="block truncate text-xs font-semibold text-ink hover:underline">
                                {account.name}
                                {isSelf ? ' (আপনি)' : ''}
                              </span>
                              <span className="block truncate text-[10px] text-ink-subtle">
                                {account.username ? `@${account.username}` : '—'}
                              </span>
                            </span>
                          </button>
                        </td>
                        <td className="px-3 py-2">
                          <span className="block max-w-44 truncate text-[11px] text-ink-muted">
                            {account.email}
                          </span>
                          <span className="block text-[10px] tabular-nums text-ink-subtle">
                            {account.phone || '—'}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-[11px] text-ink-muted">
                          {account.batchName ?? '—'}
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-1.5">
                            <Select
                              value={account.role}
                              data-testid="role-select"
                              disabled={roleLocked}
                              title={roleLocked ? 'আপনার নিজের ভূমিকা পরিবর্তন করা যাবে না' : 'ভূমিকা পরিবর্তন করুন'}
                              onChange={(event) =>
                                setAccountRole(account.id, event.target.value as Role)
                              }
                              aria-label={`ভূমিকা: ${account.name}`}
                              className="h-8 min-w-[108px] text-[11px]"
                            >
                              {(Object.keys(ROLE_LABEL) as Role[]).map((role) => (
                                <option key={role} value={role}>
                                  {ROLE_LABEL[role]}
                                </option>
                              ))}
                            </Select>
                            {account.role === 'user' && !roleLocked ? (
                              <button
                                type="button"
                                onClick={() => setAccountRole(account.id, 'paid_student')}
                                title="এই General ইউজারকে Paid Student-এ উন্নীত করুন — Paid ফিচার ও Navbar লিংকগুলো পাবেন"
                                aria-label={`${account.name} কে Paid Student-এ উন্নীত করুন`}
                                data-testid="upgrade-to-paid"
                                className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-md border border-[#a78bfa]/45 bg-gradient-to-r from-[#7c3aed]/30 to-[#22d3ee]/20 px-2 text-[10px] font-bold text-[#c4b5fd] transition-all duration-200 hover:border-[#a78bfa] hover:from-[#7c3aed]/45 hover:to-[#22d3ee]/30 hover:text-white"
                              >
                                <GraduationCap className="size-3.5" aria-hidden="true" /> Paid-এ উন্নীত
                              </button>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-3 py-2">
                          <Badge tone={badge.tone}>{badge.label}</Badge>
                        </td>
                        <td className="px-3 py-2 text-[10px] text-ink-subtle">
                          {lastLoginByUser.get(account.id)
                            ? formatRelativeTime(lastLoginByUser.get(account.id)!)
                            : 'কখনো না'}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <div className="flex shrink-0 items-center justify-end gap-1">
                            {account.deletedAt ? (
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                  restoreAccount(account.id)
                                  notify('অ্যাকাউন্ট রিস্টোর হয়েছে')
                                }}
                                aria-label="Restore account"
                                title="Restore account"
                              >
                                <UserCheck className="size-4" />
                              </Button>
                            ) : account.bannedAt ? (
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                  unbanUser(account.id)
                                  notify('Ban তুলে নেওয়া হয়েছে')
                                }}
                                aria-label="Unban account"
                                title="Unban account"
                              >
                                <ShieldCheck className="size-4" />
                              </Button>
                            ) : (
                              <>
                                {account.status === 'suspended' ? (
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => reactivateUser(account.id)}
                                    aria-label="Reactivate account"
                                    title="অনুমোদন করুন"
                                  >
                                    <UserCheck className="size-4" />
                                  </Button>
                                ) : account.status === 'approved' ? (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => suspendUser(account.id)}
                                    aria-label="Suspend account"
                                    title="সাসপেন্ড করুন"
                                  >
                                    <UserX className="size-4" />
                                  </Button>
                                ) : (
                                  <Link
                                    to="/admin/security/verification"
                                    className="text-[11px] font-semibold text-[#8ab4f8] hover:underline"
                                  >
                                    পর্যালোচনা →
                                  </Link>
                                )}
                              </>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEdit(account.id)}
                              aria-label="Edit profile"
                              title="Edit profile"
                            >
                              <Pencil className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setResetId(account.id)}
                              aria-label="Reset password"
                              title="Reset password"
                            >
                              <KeyRound className="size-4" />
                            </Button>
                            {!account.bannedAt ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setBanId(account.id)}
                                aria-label="Ban account"
                                title="Ban account"
                                className="text-[#ffd166]"
                              >
                                <Ban className="size-4" />
                              </Button>
                            ) : null}
                            {account.deletedAt ? null : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  softDeleteAccount(account.id)
                                  notify('Account soft-delete হয়েছে')
                                }}
                                aria-label="Delete account"
                                title="Delete account (soft)"
                                className="text-[#ff9aa9]"
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                  {visible.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-sm text-ink-muted">
                        কোনো মিলে যাওয়া ব্যবহারকারী নেই
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/60 px-4 py-2 text-[11px] text-ink-subtle">
              <span>
                {filtered.length} জন (পৃষ্ঠা {safePage + 1}/{pageCount})
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={safePage === 0}
                  onClick={() => setPage((page) => Math.max(0, page - 1))}
                  className="cursor-pointer rounded-control border border-line px-2.5 py-1 font-semibold text-ink-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                >
                  আগে
                </button>
                <button
                  type="button"
                  disabled={safePage >= pageCount - 1}
                  onClick={() => setPage((page) => page + 1)}
                  className="cursor-pointer rounded-control border border-line px-2.5 py-1 font-semibold text-ink-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                >
                  পরে
                </button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Detail modal */}
        <Modal
          open={detail !== null}
          onClose={() => setDetailId(null)}
          title={detail ? detail.name : 'প্রোফাইল'}
          description={detail ? `User ID: ${detail.id}` : undefined}
        >
          {detail ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Avatar name={detail.name} src={detail.avatarUrl} size="xl" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-ink">{detail.name}</p>
                  <p className="text-[11px] text-ink-subtle">{detail.username ? `@${detail.username}` : ''}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <Badge tone={detail.role === 'admin' ? 'brand' : 'neutral'}>
                      {ROLE_LABEL[detail.role]}
                    </Badge>
                    <Badge tone={statusBadge(detail).tone}>{statusBadge(detail).label}</Badge>
                  </div>
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                {[
                  ['ইমেইল', detail.email],
                  ['ফোন', detail.phone || '—'],
                  ['ব্যাচ', detail.batchName ?? '—'],
                  ['ধরণ', detail.applicantKind ? APPLICANT_KIND_LABEL[detail.applicantKind] : '—'],
                  ['টিমের ভূমিকা', detail.teamRole ? TEAM_ROLE_LABEL[detail.teamRole] : '—'],
                  ['NID', maskNid(detail.nidNumber)],
                  ['যোগদানের তারিখ', new Date(detail.createdAt).toLocaleDateString('bn-BD')],
                  [
                    'অনুমোদনের তারিখ',
                    detail.approvedAt ? new Date(detail.approvedAt).toLocaleDateString('bn-BD') : '—',
                  ],
                  [
                    'শেষ লগইন',
                    lastLoginByUser.get(detail.id)
                      ? formatRelativeTime(lastLoginByUser.get(detail.id)!)
                      : 'কখনো না',
                  ],
                  ['পোস্ট / কমেন্ট', `${detailCounts.posts} / ${detailCounts.comments}`],
                ].map(([label, value]) => (
                  <div key={label as string} className="rounded-control border border-line/60 bg-surface-raised px-3 py-2">
                    <dt className="text-[10px] uppercase tracking-wide text-ink-subtle">{label}</dt>
                    <dd className="mt-0.5 break-all text-[11px] text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
              {detail.bannedReason ? (
                <p className="rounded-control border border-danger/40 bg-danger-soft px-3 py-2 text-[11px] text-[#ffb3c1]">
                  <strong>Ban কারণ:</strong> {detail.bannedReason}
                </p>
              ) : null}
              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
                  লগইন ইতিহাস (সাম্প্রতিক)
                </p>
                {detailHistory.length === 0 ? (
                  <p className="rounded-control border border-dashed border-line px-3 py-4 text-center text-[11px] text-ink-subtle">
                    এখনো কোনো লগইন রেকর্ড নেই
                  </p>
                ) : (
                  <ul className="divide-y divide-line/60">
                    {detailHistory.map((event) => (
                      <li key={event.id} className="flex items-center justify-between gap-2 py-1.5 text-[11px]">
                        <span className={cn('font-semibold', event.kind === 'login' ? 'text-[#7ee2a0]' : 'text-[#ff9aa9]')}>
                          {event.kind === 'login' ? 'লগইন' : 'ব্যর্থ'}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-ink-subtle" title={event.userAgent}>
                          {new Date(event.at).toLocaleString('bn-BD')}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {detailPosts.length > 0 ? (
                <div>
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
                    সাম্প্রতিক পোস্ট
                  </p>
                  <ul className="divide-y divide-line/60">
                    {detailPosts.map((post) => (
                      <li key={post.id}>
                        <Link
                          to={`/feed?post=${post.id}`}
                          className="block truncate rounded px-1 py-1.5 text-[11px] text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
                        >
                          {post.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <div className="flex flex-wrap gap-2 border-t border-line/60 pt-3">
                <Button size="sm" variant="outline" onClick={() => setEditId(detail.id)}>
                  <Pencil className="size-4" /> Edit
                </Button>
                <Button size="sm" variant="outline" onClick={() => setResetId(detail.id)}>
                  <KeyRound className="size-4" /> Reset Password
                </Button>
                {!detail.bannedAt && !detail.deletedAt ? (
                  <Button size="sm" variant="outline" className="text-[#ffd166]" onClick={() => setBanId(detail.id)}>
                    <Ban className="size-4" /> Ban
                  </Button>
                ) : detail.bannedAt ? (
                  <Button size="sm" variant="secondary" onClick={() => unbanUser(detail.id)}>
                    <ShieldCheck className="size-4" /> Unban
                  </Button>
                ) : null}
                {detail.deletedAt ? (
                  <Button size="sm" variant="secondary" onClick={() => restoreAccount(detail.id)}>
                    <UserCheck className="size-4" /> Restore
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" className="text-[#ff9aa9]" onClick={() => softDeleteAccount(detail.id)}>
                    <Trash2 className="size-4" /> Delete
                  </Button>
                )}
              </div>
            </div>
          ) : null}
        </Modal>

        {/* Create modal */}
        <Modal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          title="নতুন ব্যবহারকারী তৈরি"
          description="নতুন অ্যাকাউন্ট অনুমোদিত অবস্থায় সক্রিয় হবে (KYC ছাড়াই)। লগিন ক্রেডেনশিয়ালগুলো সদস্যকে আলাদাভাবে জানান।"
          footer={
            <>
              <Button variant="ghost" onClick={() => setCreateOpen(false)}>
                বাতিল
              </Button>
              <Button onClick={submitCreate}>
                <UserRound className="size-4" /> তৈরি করুন
              </Button>
            </>
          }
        >
          {draftError ? (
            <p role="alert" className="mb-2 rounded-control border border-danger/40 bg-danger-soft px-3 py-2 text-xs text-[#ffb3c1]">
              {draftError}
            </p>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="পূর্ণ নাম" htmlFor="create-name">
              <Input id="create-name" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} maxLength={80} placeholder="Santun Ray" />
            </Field>
            <Field label="ইমেইল" htmlFor="create-email">
              <Input id="create-email" type="email" value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} maxLength={120} placeholder="member@besttimelearn.com" />
            </Field>
            <Field label="অস্থায়ী পাসওয়ার্ড" htmlFor="create-password">
              <div className="flex gap-2">
                <Input
                  id="create-password"
                  value={draft.password}
                  onChange={(event) => setDraft({ ...draft, password: event.target.value })}
                  maxLength={60}
                  placeholder="কমপক্ষে ১০ অক্ষর"
                  autoComplete="off"
                />
                <Button variant="outline" size="sm" onClick={generateTempPassword} title="Generate password" aria-label="Generate password">
                  <KeyRound className="size-4" />
                </Button>
              </div>
            </Field>
            <Field label="ভূমিকা" htmlFor="create-role">
              <Select id="create-role" value={draft.role} onChange={(event) => setDraft({ ...draft, role: event.target.value as Role })} className="h-10">
                {(Object.keys(ROLE_LABEL) as Role[]).map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABEL[role]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="ব্যাচ (ঐচ্ছিক)" htmlFor="create-batch">
              <Input id="create-batch" value={draft.batchName} onChange={(event) => setDraft({ ...draft, batchName: event.target.value })} maxLength={40} placeholder="Batch 2" />
            </Field>
            <Field label="টিমের ভূমিকা (ঐচ্ছিক)" htmlFor="create-team-role">
              <Select id="create-team-role" value={draft.teamRole} onChange={(event) => setDraft({ ...draft, teamRole: event.target.value as TeamRole | '' })} className="h-10">
                <option value="">—</option>
                {(['mentor', 'teacher', 'support_mentor'] as TeamRole[]).map((teamRole) => (
                  <option key={teamRole} value={teamRole}>
                    {TEAM_ROLE_LABEL[teamRole]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="ধরণ" htmlFor="create-kind">
              <Select id="create-kind" value={draft.applicantKind} onChange={(event) => setDraft({ ...draft, applicantKind: event.target.value as ApplicantKind | '' })} className="h-10">
                <option value="">—</option>
                {(['btldit_student', 'btldit_team', 'external'] as ApplicantKind[]).map((kind) => (
                  <option key={kind} value={kind}>
                    {APPLICANT_KIND_LABEL[kind]}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </Modal>

        {/* Edit modal */}
        <Modal
          open={editId !== null}
          onClose={() => { setEditId(null); setEditDraft(null) }}
          title="প্রোফাইল এডিট করুন"
          footer={
            <>
              <Button variant="ghost" onClick={() => { setEditId(null); setEditDraft(null) }}>
                বাতিল
              </Button>
              <Button onClick={saveEdit}>
                সংরক্ষণ করুন
              </Button>
            </>
          }
        >
          {editDraft ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="পূর্ণ নাম" htmlFor="edit-name">
                <Input
                  id="edit-name"
                  value={editDraft.name}
                  onChange={(event) => setEditDraft({ ...editDraft, name: event.target.value })}
                  maxLength={80}
                />
              </Field>
              <Field label="ইউজারনেম (@)" htmlFor="edit-username">
                <Input
                  id="edit-username"
                  value={editDraft.username}
                  onChange={(event) => setEditDraft({ ...editDraft, username: event.target.value })}
                  maxLength={32}
                />
              </Field>
              <Field label="ব্যাচ" htmlFor="edit-batch">
                <Input
                  id="edit-batch"
                  value={editDraft.batchName}
                  onChange={(event) => setEditDraft({ ...editDraft, batchName: event.target.value })}
                  maxLength={40}
                />
              </Field>
              <Field label="টিমের ভূমিকা" htmlFor="edit-team-role">
                <Select
                  id="edit-team-role"
                  value={editDraft.teamRole}
                  onChange={(event) =>
                    setEditDraft({ ...editDraft, teamRole: event.target.value as TeamRole | '' })
                  }
                  className="h-10"
                >
                  <option value="">—</option>
                  {(['mentor', 'teacher', 'support_mentor'] as TeamRole[]).map((teamRole) => (
                    <option key={teamRole} value={teamRole}>
                      {TEAM_ROLE_LABEL[teamRole]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="ধরণ" htmlFor="edit-kind">
                <Select
                  id="edit-kind"
                  value={editDraft.applicantKind}
                  onChange={(event) =>
                    setEditDraft({ ...editDraft, applicantKind: event.target.value as ApplicantKind | '' })
                  }
                  className="h-10"
                >
                  <option value="">—</option>
                  {(['btldit_student', 'btldit_team', 'external'] as ApplicantKind[]).map((kind) => (
                    <option key={kind} value={kind}>
                      {APPLICANT_KIND_LABEL[kind]}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          ) : null}
          <p className="mt-2 text-[10px] leading-relaxed text-ink-subtle">
            প্রতিটি পরিবর্তন তাৎক্ষণিকভাবে সংরক্ষিত ও audit-logged। ইমেইল পরিবর্তনের ক্ষেত্রে
            নতুন যাচাই প্রয়োজন — সাপোর্ট থেকে ইমেইল অপাও সেকশন খুলুন।
          </p>
        </Modal>

        {/* Ban modal */}
        <Modal
          open={banId !== null}
          onClose={() => {
            setBanId(null)
            setBanReason('')
          }}
          title="অ্যাকাউন্ট Ban করুন"
          description={`${banTarget?.name ?? ''} — Ban করলে লগইন স্থায়ীভাবে বন্ধ হবে যতক্ষণ না আপনি Unban করেন। কারণ দেখা যাবে অ্যাডমিন প্যানেলে।`}
          footer={
            <>
              <Button variant="ghost" onClick={() => setBanId(null)}>
                বাতিল
              </Button>
              <Button variant="danger" onClick={submitBan}>
                <Ban className="size-4" /> Ban করুন
              </Button>
            </>
          }
        >
          <Field label="Ban-এর কারণ (কমপক্ষে ৫ অক্ষর)" htmlFor="ban-reason">
            <Textarea
              id="ban-reason"
              value={banReason}
              onChange={(event) => setBanReason(event.target.value)}
              maxLength={300}
              placeholder="যেমন: বারবার স্প্যাম/অপব্যবহার"
              className="min-h-24"
            />
          </Field>
        </Modal>

        {/* Reset password modal */}
        <Modal
          open={resetId !== null}
          onClose={() => {
            setResetId(null)
            setTempPassword(null)
          }}
          title="পাসওয়ার্ড রিসেট"
          description={tempPassword ? 'নিচের অস্থায়ী পাসওয়ার্ডটি সদস্যকে নিরাপদে জানান। এটি শুধু এই একবারই দেখানো হচ্ছে।' : `${resetTarget?.name ?? ''}-এর পাসওয়ার্ড নতুন অস্থায়ী পাসওয়ার্ডে রিসেট করতে নিশ্চিত করুন।`}
          footer={
            <>
              <Button variant="ghost" onClick={() => {
                setResetId(null)
                setTempPassword(null)
              }}>
                বন্ধ করুন
              </Button>
              {!tempPassword ? (
                <Button variant="danger" onClick={submitReset}>
                  <KeyRound className="size-4" /> রিসেট করুন
                </Button>
              ) : null}
            </>
          }
        >
          {tempPassword ? (
            <div className="flex flex-wrap items-center gap-2 rounded-control border border-success/30 bg-success-soft/20 px-4 py-3">
              <code className="min-w-0 flex-1 break-all text-sm font-bold text-[#7ee2a0]">
                {tempPassword}
              </code>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  navigator.clipboard?.writeText(tempPassword)
                  notify('পাসওয়ার্ড কপি হয়েছে')
                }}
                aria-label="Copy temp password"
              >
                <Copy className="size-4" /> কপি
              </Button>
            </div>
          ) : (
            <p className="text-[11px] leading-relaxed text-ink-subtle">
              রিসেট করলে পুরোনো পাসওয়ার্ড সাথে সাথে কাজ করা বন্ধ হয়ে যাবে।
            </p>
          )}
        </Modal>

        {/* Bulk notify modal */}
        <Modal
          open={notifyOpen}
          onClose={() => setNotifyOpen(false)}
          title={`${bulkEligible.length} সদস্যকে নোটিফিকেশন পাঠান`}
          footer={
            <>
              <Button variant="ghost" onClick={() => setNotifyOpen(false)}>
                বাতিল
              </Button>
              <Button onClick={sendBulkNotify} disabled={!notifyTitle.trim()}>
                পাঠান
              </Button>
            </>
          }
        >
          <div className="space-y-3">
            <Field label="শিরোনাম" htmlFor="notify-title">
              <Input id="notify-title" value={notifyTitle} onChange={(event) => setNotifyTitle(event.target.value)} maxLength={120} placeholder="উদাহরণ: জরুরি ঘোষণা" />
            </Field>
            <Field label="বিবরণ" htmlFor="notify-body">
              <Textarea id="notify-body" value={notifyBody} onChange={(event) => setNotifyBody(event.target.value)} maxLength={500} placeholder="বার্তা লিখুন…" className="min-h-20" />
            </Field>
          </div>
        </Modal>

        <p className="text-center text-[10px] text-ink-subtle">
          প্রতিটি পরিবর্তনের সাথে audit event লগ হয় ·{' '}
          <Link to="/admin/security/audit" className="font-semibold text-[#8ab4f8] hover:underline">
            Activity Log →
          </Link>
        </p>
      </div>
    </AppShell>
  )
}

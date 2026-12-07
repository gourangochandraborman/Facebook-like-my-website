/*
 * 14_Admin_CMS.md §11 — Profile Management (fully functional).
 * View/manage every member profile: edit display fields, avatar/cover
 * upload (validated + compressed), hide/restore (discovery ban), soft
 * delete/restore, verification queue handoff — all audit-logged.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Eye,
  EyeOff,
  ImagePlus,
  Pencil,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Field, Input, Textarea } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Modal } from '@/components/ui/modal'
import { postStore, commentStore, isCommentDeleted } from '@/lib/demo-store'
import { compressImage } from '@/lib/media'
import { cn } from '@/lib/utils'
import {
  ROLE_LABEL,
  STATUS_LABEL,
  TEAM_ROLE_LABEL,
  type Role,
} from '@/types'

type ProfileFilter = 'all' | 'visible' | 'hidden' | 'pending' | 'deleted'

const FILTERS: Array<{ id: ProfileFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'visible', label: 'Visible' },
  { id: 'hidden', label: 'Hidden (discovery ban)' },
  { id: 'pending', label: 'Pending verification' },
  { id: 'deleted', label: 'Deleted' },
]

export default function AdminProfilesPage() {
  const { user, accounts, recordSecurityEvent, setAccountProfile, softDeleteAccount, restoreAccount } =
    useAuth()
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<'all' | Role>('all')
  const [filter, setFilter] = useState<ProfileFilter>('all')
  const [flash, setFlash] = useState<string | null>(null)
  const [editId, setEditId] = useState<string | null>(null)
  const [hideId, setHideId] = useState<string | null>(null)
  const [hideReason, setHideReason] = useState('')
  const [draft, setDraft] = useState({
    name: '',
    username: '',
    bio: '',
    website: '',
    batchName: '',
  })
  const [uploadTarget, setUploadTarget] = useState<{ id: string; kind: 'avatar' | 'cover' } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!flash) return
    const timer = window.setTimeout(() => setFlash(null), 3200)
    return () => window.clearTimeout(timer)
  }, [flash])

  const needle = query.trim().toLowerCase()
  const visible = useMemo(
    () =>
      accounts
        .filter((account) => {
          if (roleFilter !== 'all' && account.role !== roleFilter) return false
          if (filter === 'visible') return !account.profileHiddenAt && !account.deletedAt
          if (filter === 'hidden') return Boolean(account.profileHiddenAt)
          if (filter === 'pending') return account.status === 'pending'
          if (filter === 'deleted') return Boolean(account.deletedAt)
          return true
        })
        .filter((account) => {
          if (!needle) return true
          return [
            account.name,
            account.username ?? '',
            account.email,
            account.batchName ?? '',
            ROLE_LABEL[account.role],
            TEAM_ROLE_LABEL[account.teamRole ?? 'mentor'],
          ]
            .join(' ')
            .toLowerCase()
            .includes(needle)
        })
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [accounts, roleFilter, filter, needle],
  )

  const stats = useMemo(() => {
    const live = accounts.filter((account) => !account.deletedAt)
    return {
      total: accounts.length,
      active: live.filter((account) => !account.profileHiddenAt && account.status === 'approved').length,
      hidden: live.filter((account) => account.profileHiddenAt).length,
      pending: live.filter((account) => account.status === 'pending').length,
      deleted: accounts.filter((account) => account.deletedAt).length,
    }
  }, [accounts])

  const openEdit = (id: string) => {
    const account = accounts.find((item) => item.id === id)
    if (!account) return
    setDraft({
      name: account.name,
      username: account.username ?? '',
      bio: account.bio ?? '',
      website: account.website ?? '',
      batchName: account.batchName ?? '',
    })
    setEditId(id)
  }

  const saveEdit = () => {
    if (!editId) return
    setAccountProfile(editId, { ...draft, batchName: draft.batchName.trim() || undefined, bio: draft.bio.trim() || undefined, website: draft.website.trim() || undefined })
    setEditId(null)
    setFlash('প্রোফাইল সেভ হয়েছে (audit-logged)')
  }

  const toggleHide = (id: string) => {
    const account = accounts.find((item) => item.id === id)
    if (!account) return
    if (account.profileHiddenAt) {
      setAccountProfile(id, { profileHiddenAt: undefined, profileHiddenReason: undefined })
      recordSecurityEvent({
        action: 'profile_restored',
        detail: `Profile restored for ${account.name}`,
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        targetId: id,
        targetName: account.name,
        tone: 'success',
      })
      setFlash('প্রোফাইল আবার দৃশ্যমান হয়েছে')
      return
    }
    setHideId(id)
    setHideReason('')
  }

  const confirmHide = () => {
    if (!hideId || hideReason.trim().length < 5) {
      setFlash('কমপক্ষে ৫ অক্ষরের কারণ লিখুন')
      return
    }
    const account = accounts.find((item) => item.id === hideId)
    setAccountProfile(hideId, {
      profileHiddenAt: new Date().toISOString(),
      profileHiddenReason: hideReason.trim(),
    })
    recordSecurityEvent({
      action: 'profile_hidden',
      detail: hideReason.trim(),
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      targetId: hideId,
      targetName: account?.name,
      tone: 'warning',
    })
    setHideId(null)
    setHideReason('')
    setFlash('প্রোফাইল hidden করা হয়েছে (discovery ban)')
  }

  const removeAccount = (id: string) => {
    const account = accounts.find((item) => item.id === id)
    softDeleteAccount(id)
    recordSecurityEvent({
      action: 'profile_deleted',
      detail: 'Profile soft-deleted by admin (restorable)',
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      targetId: id,
      targetName: account?.name,
      tone: 'danger',
    })
    setFlash('প্রোফাইল soft-delete হয়েছে')
  }

  const restoreAccountRow = (id: string) => {
    restoreAccount(id)
    setFlash('প্রোফাইল রিস্টোর হয়েছে')
  }

  const onFilePicked = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !uploadTarget) return
    try {
      const compressed = await compressImage(file, uploadTarget.kind === 'avatar' ? 800 : 1600, 0.78)
      setAccountProfile(uploadTarget.id, { [uploadTarget.kind === 'avatar' ? 'avatarUrl' : 'coverUrl']: compressed.dataUrl })
      recordSecurityEvent({
        action: uploadTarget.kind === 'avatar' ? 'avatar_updated' : 'cover_updated',
        detail: `${uploadTarget.kind} image updated (${compressed.width}×${compressed.height}, ${Math.round(compressed.size / 1024)} KB)`,
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        targetId: uploadTarget.id,
        targetName: accounts.find((item) => item.id === uploadTarget.id)?.name,
        tone: 'info',
      })
      setFlash(`${uploadTarget.kind === 'avatar' ? 'Avatar' : 'Cover'} আপডেট হয়েছে`)
    } catch (error) {
      setFlash(error instanceof Error ? error.message : 'ইমেজ প্রসেস ব্যর্থ হয়েছে')
    } finally {
      setUploadTarget(null)
    }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
            <UserRound className="size-5 text-[#8ab4f8]" aria-hidden="true" />
            প্রোফাইল ব্যবস্থাপনা
          </h1>
          <p className="mt-1 text-xs text-ink-subtle">
            {stats.total} মোট · {stats.active} সক্রিয় · {stats.pending} pending · {stats.hidden} hidden · {stats.deleted} deleted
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

        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <div className="flex min-w-48 flex-1 items-center gap-1.5 rounded-control border border-line bg-surface px-2 py-1.5">
            <Search className="size-4 shrink-0 text-ink-subtle" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="নাম, @username, ইমেইল বা ব্যাচ সার্চ করুন…"
              aria-label="প্রোফাইল সার্চ"
              className="w-full bg-transparent text-xs text-ink outline-none placeholder:text-ink-subtle"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="grid size-6 shrink-0 cursor-pointer place-items-center rounded text-ink-subtle hover:text-ink"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>
          <div className="flex items-center gap-1.5">
            <Users className="size-4 shrink-0 text-ink-subtle" aria-hidden="true" />
            <Select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value as 'all' | Role)}
              aria-label="ভূমিকা ফিল্টার"
              className="h-9 min-w-[130px] text-[11px]"
            >
              <option value="all">All roles</option>
              {(Object.keys(ROLE_LABEL) as Role[]).map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABEL[role]}
                </option>
              ))}
            </Select>
          </div>
          {FILTERS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              className={cn(
                'cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors',
                filter === id
                  ? 'border-brand bg-brand-soft text-[#8ab4f8]'
                  : 'border-line text-ink-muted hover:border-brand/50 hover:text-ink',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onFilePicked}
          aria-hidden="true"
          tabIndex={-1}
        />

        {visible.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-sm text-ink-muted">কোনো মিল নেই — ফিল্টার পরিবর্তন করুন।</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((account) => {
              const hidden = Boolean(account.profileHiddenAt)
              const deleted = Boolean(account.deletedAt)
              const posts = postStore.list().filter((post) => post.authorId === account.id && !post.deletedAt).length
              const comments = commentStore.list().filter((comment) => comment.authorId === account.id && !isCommentDeleted(comment)).length
              return (
                <Card
                  key={account.id}
                  className={cn(
                    hidden && 'border-warning/40 opacity-80',
                    deleted && 'border-danger/30 opacity-70',
                  )}
                >
                  <CardContent className="p-4">
                    <div className="relative">
                      {account.coverUrl ? (
                        <img
                          src={account.coverUrl}
                          alt=""
                          className="h-20 w-full rounded-t-xl border-b border-line/70 object-cover"
                        />
                      ) : (
                        <div className="h-20 w-full rounded-t-xl border-b border-line/70 bg-surface-raised" />
                      )}
                      <div className="-mt-7 flex items-end gap-3 px-2">
                        <Avatar name={account.name} src={account.avatarUrl} size="xl" className="ring-4 ring-surface" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ink">{account.name}</p>
                          <p className="truncate text-[10px] text-ink-subtle">{account.username ? `@${account.username}` : account.email}</p>
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <Badge tone={account.role === 'admin' ? 'brand' : 'neutral'}>
                        {ROLE_LABEL[account.role]}
                      </Badge>
                      <Badge
                        tone={
                          account.status === 'approved'
                            ? 'success'
                            : account.status === 'pending'
                              ? 'warning'
                              : 'danger'
                        }
                      >
                        {STATUS_LABEL[account.status]}
                      </Badge>
                      {hidden ? <Badge tone="warning">Hidden</Badge> : null}
                      {deleted ? <Badge tone="neutral">Deleted</Badge> : null}
                    </div>
                    <p className="mt-2 text-[11px] text-ink-muted">
                      {posts} পোস্ট · {comments} কমেন্ট
                      {account.batchName ? ` · ${account.batchName}` : ''}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line/60 pt-3">
                      <Button variant="outline" size="sm" onClick={() => openEdit(account.id)} aria-label="Edit profile" title="Edit profile">
                        <Pencil className="size-4" /> Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setUploadTarget({ id: account.id, kind: 'avatar' })
                          fileRef.current?.click()
                        }}
                        aria-label="Upload avatar"
                        title="Upload avatar"
                      >
                        <ImagePlus className="size-4" /> Avatar
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setUploadTarget({ id: account.id, kind: 'cover' })
                          fileRef.current?.click()
                        }}
                        aria-label="Upload cover"
                        title="Upload cover"
                      >
                        <ImagePlus className="size-4" /> Cover
                      </Button>
                      <Link to="/admin/security/verification">
                        <Button variant="ghost" size="sm" aria-label="Verification" title="Verification queue">
                          <ShieldCheck className="size-4" /> Verify
                        </Button>
                      </Link>
                      {account.profileHiddenAt ? (
                        <Button variant="secondary" size="sm" onClick={() => toggleHide(account.id)} aria-label="Restore profile" title="Restore profile">
                          <Eye className="size-4" /> Restore
                        </Button>
                      ) : (
                        <Button variant="ghost" size="sm" onClick={() => toggleHide(account.id)} aria-label="Hide profile" title="Hide profile" className="text-[#ffd166]">
                          <EyeOff className="size-4" /> Hide
                        </Button>
                      )}
                      {deleted ? (
                        <Button variant="secondary" size="sm" onClick={() => restoreAccountRow(account.id)} aria-label="Restore account" title="Restore">
                          <ShieldCheck className="size-4" /> Restore
                        </Button>
                      ) : (
                        <Button variant="ghost" size="sm" onClick={() => removeAccount(account.id)} aria-label="Delete profile" title="Delete profile" className="text-[#ff9aa9]">
                          <Trash2 className="size-4" />
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}

        <p className="text-center text-[10px] text-ink-subtle">
          সব পরিবর্তনে audit log ·{' '}
          <Link to="/admin/security/audit" className="font-semibold text-[#8ab4f8] hover:underline">
            Activity Log →
          </Link>
        </p>
      </div>

      {/* Edit modal */}
      <Modal
        open={editId !== null}
        onClose={() => setEditId(null)}
        title="প্রোফাইল এডিট"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditId(null)}>
              বাতিল
            </Button>
            <Button onClick={saveEdit}>
              <ShieldCheck className="size-4" /> সেভ করুন
            </Button>
          </>
        }
      >
        <div className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="পূর্ণ নাম" htmlFor="p-name">
              <Input id="p-name" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} maxLength={80} />
            </Field>
            <Field label="ইউজারনেম (@)" htmlFor="p-username">
              <Input id="p-username" value={draft.username} onChange={(event) => setDraft({ ...draft, username: event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })} maxLength={32} />
            </Field>
          </div>
          <Field label="বায়ো (ঐচ্ছিক)" htmlFor="p-bio">
            <Textarea id="p-bio" value={draft.bio} onChange={(event) => setDraft({ ...draft, bio: event.target.value })} maxLength={160} className="min-h-20" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="ওয়েবসাইট" htmlFor="p-website">
              <Input id="p-website" type="url" value={draft.website} onChange={(event) => setDraft({ ...draft, website: event.target.value })} maxLength={200} />
            </Field>
            <Field label="ব্যাচ" htmlFor="p-batch">
              <Input id="p-batch" value={draft.batchName} onChange={(event) => setDraft({ ...draft, batchName: event.target.value })} maxLength={40} />
            </Field>
          </div>
        </div>
      </Modal>

      {/* Hide with reason modal */}
      <Modal
        open={hideId !== null}
        onClose={() => {
          setHideId(null)
          setHideReason('')
        }}
        title="প্রোফাইল Hidden করুন"
        description="Discovery ban — সদস্য লিস্ট, সার্চ ও প্রোফাইল ভিউ থেকে লুকিয়ে যাবে। অ্যাকাউন্ট ও পোস্ট অপরিবর্তিত থাকবে।"
        footer={
          <>
            <Button variant="ghost" onClick={() => setHideId(null)}>
              বাতিল
            </Button>
            <Button variant="danger" onClick={confirmHide}>
              <EyeOff className="size-4" /> Hide করুন
            </Button>
          </>
        }
      >
        <Field label="Hidden-এর কারণ (কমপক্ষে ৫ অক্ষর)" htmlFor="hide-reason">
          <Textarea
            id="hide-reason"
            value={hideReason}
            onChange={(event) => setHideReason(event.target.value)}
            maxLength={300}
            placeholder="যেমন: বারবার আপত্তিকর প্রোফাইল"
            className="min-h-24"
          />
        </Field>
      </Modal>
    </AppShell>
  )
}

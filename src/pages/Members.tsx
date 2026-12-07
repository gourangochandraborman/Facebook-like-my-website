/*
 * §21 Profile Search (demo-grade) — member discovery for BTL Connect.
 * Live search across name / role / batch / team + admin-only email (mirrors
 * the global dropdown's privacy rule). Approved members are visible to
 * everyone; suspended members stay admin-only with a status badge; pending
 * and rejected applications never appear here — they live in the admin queues.
 *
 * Note: the demo dataset has no bio/skills/profession fields yet — batch,
 * team role and applicant kind are the "profile information" available.
 */
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Search, Users, X } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/state'
import { useAuth } from '@/context/AuthContext'
import { postStore } from '@/lib/demo-store'
import { publicMembers } from '@/lib/accounts'
import { isDiscoverable } from '@/lib/privacy-preferences'
import { cn, formatRelativeTime } from '@/lib/utils'
import {
  APPLICANT_KIND_LABEL,
  ROLE_LABEL,
  STATUS_LABEL,
  TEAM_ROLE_LABEL,
  type Role,
} from '@/types'

type RoleFilter = 'all' | Role

const ROLE_FILTERS: Array<{ id: RoleFilter; label: string }> = [
  { id: 'all', label: 'সব' },
  { id: 'admin', label: ROLE_LABEL.admin },
  { id: 'paid_student', label: ROLE_LABEL.paid_student },
  { id: 'user', label: ROLE_LABEL.user },
]

export default function MembersPage() {
  const { user, accounts, isAdmin } = useAuth()
  const [query, setQuery] = useState('')
  const [role, setRole] = useState<RoleFilter>('all')

  // PII-free member pool (no email/phone/NID — admins resolve emails from
  // the accounts context, which is itself admin-gated there).
  // Part 7 privacy: a member can opt out of discovery; admins keep the full
  // moderation view and the member still sees their own row.
  const members = useMemo(
    () =>
      publicMembers().filter(
        (member) =>
          isAdmin || member.id === user?.id || isDiscoverable(member.id),
      ),
    [isAdmin, user?.id],
  )
  const adminEmailById = useMemo(() => {
    const map = new Map<string, string>()
    if (isAdmin) for (const account of accounts) map.set(account.id, account.email)
    return map
  }, [accounts, isAdmin])

  const postCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const post of postStore.list()) {
      if (post.deletedAt) continue
      counts.set(post.authorId, (counts.get(post.authorId) ?? 0) + 1)
    }
    return counts
  }, [])

  const visibleMembers = useMemo(
    () =>
      members.filter((member) =>
        isAdmin
          ? true // admins also see suspended rows, flagged with a badge
          : member.status === 'approved',
      ),
    [members, isAdmin],
  )

  const needle = query.trim().toLowerCase()
  const filtered = useMemo(
    () =>
      visibleMembers
        .filter((member) => {
          if (role !== 'all' && member.role !== role) return false
          if (!needle) return true
          const haystack = [
            member.name,
            ROLE_LABEL[member.role],
            member.batchName ?? '',
            member.teamRole ? TEAM_ROLE_LABEL[member.teamRole] : '',
            member.applicantKind ? APPLICANT_KIND_LABEL[member.applicantKind] : '',
            isAdmin ? adminEmailById.get(member.id) ?? '' : '',
          ]
            .join(' ')
            .toLowerCase()
          return haystack.includes(needle)
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'bn')),
    [visibleMembers, role, needle, isAdmin, adminEmailById],
  )

  const approvedCount = visibleMembers.filter((member) => member.status === 'approved').length

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
              <Users className="size-5 text-[#8ab4f8]" aria-hidden="true" />
              সদস্য খুঁজুন
            </h1>
            <p className="mt-1 text-xs text-ink-subtle">
              {approvedCount} জন অনুমোদিত সদস্য — নাম, ব্যাচ, টিম রোল দিয়ে খুঁজুন।
              {isAdmin ? ' (অ্যাডমিন — ইমেইলসহ)' : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-control border border-line bg-surface px-2 py-1.5">
            <Search className="size-4 shrink-0 text-ink-subtle" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="নাম, ব্যাচ বা টিম রোল খোঁজো…"
              aria-label="সদস্য খুঁজুন"
              autoFocus
              className="w-full bg-transparent text-xs text-ink outline-none placeholder:text-ink-subtle"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="মুছুন"
                className="grid size-6 shrink-0 cursor-pointer place-items-center rounded text-ink-subtle hover:text-ink"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>
          <div
            className="flex flex-wrap items-center gap-1 rounded-full border border-line/60 bg-surface p-0.5"
            role="group"
            aria-label="রোল ফিল্টার"
          >
            {ROLE_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                aria-pressed={role === filter.id}
                onClick={() => setRole(filter.id)}
                className={cn(
                  'cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors',
                  role === filter.id
                    ? 'bg-brand text-white'
                    : 'text-ink-muted hover:text-ink',
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title="কোনো সদস্য মিলল না"
            body="নাম, ব্যাচ বা রোল বদলে আবার চেষ্টা করো।"
          />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {filtered.map((member) => {
              const posts = postCounts.get(member.id) ?? 0
              const meta = [
                member.batchName,
                member.teamRole ? TEAM_ROLE_LABEL[member.teamRole] : null,
              ]
                .filter(Boolean)
                .join(' · ')
              return (
                <li key={member.id}>
                  <Card className="h-full">
                    <CardContent className="flex h-full flex-col gap-3 p-4">
                      <div className="flex items-start gap-3">
                        <Avatar name={member.name} src={member.avatarUrl ?? undefined} size="lg" className="shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink">
                            {member.name}
                            {member.id === user?.id ? (
                              <span className="text-ink-subtle"> (তুমি)</span>
                            ) : null}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <Badge tone={member.role === 'admin' ? 'brand' : 'neutral'}>
                              {ROLE_LABEL[member.role]}
                            </Badge>
                            {member.status === 'suspended' ? (
                              <Badge tone="danger">{STATUS_LABEL.suspended}</Badge>
                            ) : null}
                          </div>
                          {meta ? (
                            <p className="mt-1 truncate text-[11px] text-ink-subtle">{meta}</p>
                          ) : null}
                          {isAdmin ? (
                            <p className="mt-0.5 truncate text-[11px] text-ink-subtle">
                              {adminEmailById.get(member.id) ?? ''}
                            </p>
                          ) : null}
                        </div>
                      </div>
                      <div className="mt-auto flex items-center justify-between gap-2 border-t border-line/60 pt-3">
                        <p className="text-[11px] tabular-nums text-ink-subtle">
                          <span className="font-semibold text-ink-muted">{posts}</span> পোস্ট ·
                          যোগ দিয়েছেন {formatRelativeTime(member.createdAt)}
                        </p>
                        <Link
                          to={`/feed?q=${encodeURIComponent(member.name)}`}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink-muted transition-colors hover:border-brand/50 hover:text-ink"
                        >
                          পোস্ট দেখো
                          <ArrowRight className="size-3" aria-hidden="true" />
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </AppShell>
  )
}

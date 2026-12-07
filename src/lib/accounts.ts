/**
 * Account identity resolver — single source of truth for names, roles and
 * avatars rendered anywhere in the app. Denormalized strings stored in
 * localStorage rows (posts, comments, reactions, audit events, notifications)
 * are SNAPSHOTS from the moment the row was written and go stale the moment
 * the owner renames themselves or changes their picture. Every place that
 * renders a user's identity must resolve through here instead.
 */
import { accountStore } from '@/lib/demo-store'
import type { Role, AccountStatus, TeamRole, ApplicantKind } from '@/types'

export interface PublicIdentity {
  id: string
  name: string
  role: Role
  avatarUrl?: string | null
}

const FALLBACK: PublicIdentity = {
  id: '',
  name: 'Unknown',
  role: 'user',
}

/** Resolve current identity of any known account; fall back to a friendly name for deleted/unknown ids. */
export function identityById(id: string | undefined | null): PublicIdentity {
  if (!id) return FALLBACK
  const account = accountStore
    .list()
    .find((item) => item.id === id)
  if (!account) return FALLBACK
  return {
    id: account.id,
    name: account.name,
    role: account.role,
    avatarUrl: account.avatarUrl,
  }
}

/** Bulk resolver for lists — call once per render and memoize yourself when needed. */
export function identitiesById(): Map<string, PublicIdentity> {
  const map = new Map<string, PublicIdentity>()
  for (const account of accountStore.list()) {
    map.set(account.id, {
      id: account.id,
      name: account.name,
      role: account.role,
      avatarUrl: account.avatarUrl,
    })
  }
  return map
}

export interface PublicMember {
  id: string
  name: string
  role: Role
  avatarUrl?: string | null
  status: AccountStatus
  batchName?: string
  teamRole?: TeamRole
  applicantKind?: ApplicantKind
  createdAt: string
}

/** Member-discovery projection for Profile Search (§21) and User Search (§20).
 *  Projects approved + suspended rows only (pending/rejected never leak out)
 *  and NEVER carries email/phone/NID. Non-PII fields around batch/team/kind
 *  are included so callers can render badges; non-admin UIs should still
 *  stick to name/role/avatar and let admins resolve the rest via the
 *  accounts context. Callers must filter: members is approved-only for
 *  regular users. */
export function publicMembers(): PublicMember[] {
  return accountStore
    .list()
    .filter(
      (item) =>
        (item.status === 'approved' || item.status === 'suspended') &&
        !item.profileHiddenAt,
    )
    .map((item) => ({
      id: item.id,
      name: item.name,
      role: item.role,
      avatarUrl: item.avatarUrl,
      status: item.status,
      batchName: item.batchName,
      teamRole: item.teamRole,
      applicantKind: item.applicantKind,
      createdAt: item.createdAt,
    }))
}

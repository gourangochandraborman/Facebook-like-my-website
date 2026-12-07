/**
 * Demo security helpers — real client-side enforcement, no backend:
 *   - Brute-force login throttle (lockout after N failures, configured via
 *     `btl.security-policy` on the Auth Settings page)
 *   - Blocked emails list (btl.blocked-users) — demo has no IP, so blocking
 *     is the meaningful control we can actually enforce
 *   - Password reuse prevention (verify candidate against the last-5 salted
 *     hashes, btl.password-history)
 */
import { verifyPassword } from '@/lib/hash'

const POLICY_KEY = 'btl.security-policy'
const THROTTLE_KEY = 'btl.login-throttle'
const BLOCKED_KEY = 'btl.blocked-users'
const HISTORY_KEY = 'btl.password-history'

export interface SecurityPolicy {
  minPasswordLength: number
  requireUppercase: boolean
  requireNumber: boolean
  requireSymbol: boolean
  maxLoginAttempts: number
  lockoutMinutes: number
  sessionTimeoutMinutes: number
}

export const DEFAULT_SECURITY_POLICY: SecurityPolicy = {
  minPasswordLength: 10,
  requireUppercase: true,
  requireNumber: true,
  requireSymbol: false,
  maxLoginAttempts: 5,
  lockoutMinutes: 15,
  sessionTimeoutMinutes: 60,
}

export function readSecurityPolicy(): SecurityPolicy {
  try {
    const raw = window.localStorage.getItem(POLICY_KEY)
    if (!raw) return DEFAULT_SECURITY_POLICY
    return { ...DEFAULT_SECURITY_POLICY, ...(JSON.parse(raw) as Partial<SecurityPolicy>) }
  } catch {
    return DEFAULT_SECURITY_POLICY
  }
}

/**
 * Provider-style password policy check shared by sign-up/change-password flows.
 * Returns a user-facing message or null. Never includes the password itself.
 */
export function passwordPolicyError(
  password: string,
  policy: SecurityPolicy = readSecurityPolicy(),
): string | null {
  if (password.length < policy.minPasswordLength) {
    return `Password must be at least ${policy.minPasswordLength} characters.`
  }
  if (policy.requireUppercase && !/[A-Z]/.test(password)) {
    return 'Password must include an uppercase letter.'
  }
  if (policy.requireNumber && !/[0-9]/.test(password)) {
    return 'Password must include a number.'
  }
  if (policy.requireSymbol && !/[^A-Za-z0-9]/.test(password)) {
    return 'Password must include a symbol.'
  }
  return null
}

// ---------- Login throttle ----------

interface ThrottleEntry {
  count: number
  lockedUntil: number | null
}

function readThrottle(): Record<string, ThrottleEntry> {
  try {
    return (JSON.parse(window.localStorage.getItem(THROTTLE_KEY) ?? '{}') ?? {}) as Record<string, ThrottleEntry>
  } catch {
    return {}
  }
}

function writeThrottle(map: Record<string, ThrottleEntry>): void {
  try {
    window.localStorage.setItem(THROTTLE_KEY, JSON.stringify(map))
  } catch {
    /* quota */
  }
}

export interface ThrottleState {
  blocked: boolean
  attempts: number
  /** Milliseconds until the lock clears. */
  remainingMs: number
}

export function loginThrottleState(email: string): ThrottleState {
  const entry = readThrottle()[email.trim().toLowerCase()]
  if (!entry) return { blocked: false, attempts: 0, remainingMs: 0 }
  if (entry.lockedUntil && entry.lockedUntil > Date.now()) {
    return { blocked: true, attempts: entry.count, remainingMs: entry.lockedUntil - Date.now() }
  }
  return { blocked: false, attempts: entry.count, remainingMs: 0 }
}

export function loginThrottleFail(email: string): ThrottleState {
  const emailKey = email.trim().toLowerCase()
  const policy = readSecurityPolicy()
  const map = readThrottle()
  const entry = map[emailKey] ?? { count: 0, lockedUntil: null }
  // If a previous lock expired, restart the counter
  if (entry.lockedUntil && entry.lockedUntil <= Date.now()) {
    entry.count = 0
    entry.lockedUntil = null
  }
  entry.count += 1
  if (entry.count >= policy.maxLoginAttempts) {
    entry.lockedUntil = Date.now() + policy.lockoutMinutes * 60 * 1000
  }
  map[emailKey] = entry
  writeThrottle(map)
  return loginThrottleState(email)
}

export function loginThrottleReset(email: string): void {
  const map = readThrottle()
  delete map[email.trim().toLowerCase()]
  writeThrottle(map)
}

// ---------- Blocked emails ----------

export function readBlockedEmails(): string[] {
  try {
    const raw = window.localStorage.getItem(BLOCKED_KEY)
    const parsed = raw ? (JSON.parse(raw) as string[]) : []
    return Array.isArray(parsed) ? parsed.map((e) => e.toLowerCase()) : []
  } catch {
    return []
  }
}

function writeBlockedEmails(emails: string[]): void {
  try {
    window.localStorage.setItem(BLOCKED_KEY, JSON.stringify([...new Set(emails)]))
  } catch {
    /* quota */
  }
}

export function blockEmail(email: string): void {
  writeBlockedEmails([...readBlockedEmails(), email.trim().toLowerCase()])
}

export function unblockEmail(email: string): void {
  writeBlockedEmails(readBlockedEmails().filter((item) => item !== email.trim().toLowerCase()))
}

export function isBlockedEmail(email: string): boolean {
  return readBlockedEmails().includes(email.trim().toLowerCase())
}

// ---------- Password reuse prevention ----------

interface HistoryEntry {
  salt: string
  hash: string
  at: string
}

function readHistory(): Record<string, HistoryEntry[]> {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY)
    const parsed = raw ? (JSON.parse(raw) as Record<string, HistoryEntry[]>) : {}
    return typeof parsed === 'object' && parsed !== null ? parsed : {}
  } catch {
    return {}
  }
}

function writeHistory(map: Record<string, HistoryEntry[]>): void {
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(map))
  } catch {
    /* quota */
  }
}

/** True if `password` matches any of the account's last-5 stored hashes. */
export async function isPasswordReused(
  email: string,
  password: string,
): Promise<boolean> {
  const history = readHistory()[email.trim().toLowerCase()] ?? []
  for (const entry of history.slice(-5)) {
    if (await verifyPassword(password, entry.salt, entry.hash)) return true
  }
  return false
}

/** Push the entry to the ring (keeps the most recent 5). */
export function pushPasswordHistory(
  email: string,
  entry: { salt: string; hash: string },
): void {
  const key = email.trim().toLowerCase()
  const map = readHistory()
  // De-duplicate the exact hash so re-recording the current password (for
  // example when a seeded account changes it) does not waste a history slot.
  const previous = (map[key] ?? []).filter(
    (item) => item.salt !== entry.salt || item.hash !== entry.hash,
  )
  const next = [...previous, { ...entry, at: new Date().toISOString() }].slice(-5)
  map[key] = next
  writeHistory(map)
}

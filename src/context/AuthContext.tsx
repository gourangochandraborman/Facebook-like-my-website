import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  ROLE_LABEL,
  type ApplicantKind,
  type ApplicationStatusResult,
  type DeletionRequest,
  type Notification,
  type RegistrationRequest,
  type ResubmissionDraft,
  type Role,
  type SecurityEvent,
  type TeamRole,
  type User,
  type VerificationDocType,
} from '@/types'
import {
  accountStore,
  deletionStore,
  logSecurityEvent,
  notificationPreferencesStore,
  notificationStore,
  requestStore,
  securityEventStore,
  seedStore,
  type DemoAccount,
} from '@/lib/demo-store'
import { isOwnerEmail } from '@/lib/config'
import { createSalt, hashPassword, verifyPassword } from '@/lib/hash'
import { isSafeAvatarDataUrl } from '@/lib/avatar-image'
import { firstProfileError, validateProfileInput } from '@/lib/profile'
import { isBlockedEmail, isPasswordReused, loginThrottleFail, loginThrottleReset, loginThrottleState, passwordPolicyError, pushPasswordHistory } from '@/lib/security-local'
import { ensureAccountUsernames, logLoginEvent, slugifyUsername } from '@/lib/member-tools'
import { readStorage, removeStorage, writeStorage } from '@/lib/storage'
import { isSupabaseConfigured } from '@/lib/supabase'
import { applicationCode } from '@/lib/security'

export interface RegisterInput {
  name: string
  email: string
  phone: string
  password: string
  nidNumber: string
  passportFileName: string
  videoFileName: string
  message?: string
  role?: Role
  docType?: VerificationDocType
  nidFrontFileName?: string
  nidBackFileName?: string
  videoDurationSeconds?: number
  consentAt?: string
  applicantKind?: ApplicantKind
  batchName?: string
  teamRole?: TeamRole
}

export interface ResubmissionInput
  extends Omit<RegisterInput, 'email' | 'phone' | 'password'> {
  reference: string
  phone: string
}

interface AuthContextValue {
  user: User | null
  accounts: User[]
  requests: RegistrationRequest[]
  deletionRequests: DeletionRequest[]
  securityEvents: SecurityEvent[]
  isAdmin: boolean
  isOwner: boolean
  isReady: boolean
  pendingCount: number
  backendMode: 'demo' | 'supabase'
  lookupApplicationStatus: (
    reference: string,
    phone: string,
  ) => ApplicationStatusResult | null
  getResubmissionDraft: (
    reference: string,
    phone: string,
  ) => ResubmissionDraft | null
  resubmitApplication: (
    input: ResubmissionInput,
  ) => Promise<RegistrationRequest>
  login: (email: string, password: string) => Promise<void>
  register: (input: RegisterInput) => Promise<RegistrationRequest>
  updateProfile: (input: {
    name: string
    avatarUrl?: string | null
    username?: string
    bio?: string
    website?: string
  }) => Promise<void>
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>
  logout: () => void
  approveRequest: (requestId: string, note?: string) => void
  rejectRequest: (requestId: string, note?: string) => void
  requestResubmission: (requestId: string, note: string) => void
  recordSecurityEvent: (event: Omit<SecurityEvent, 'id' | 'createdAt'>) => void
  suspendUser: (userId: string) => void
  reactivateUser: (userId: string) => void
  banUser: (userId: string, reason: string) => void
  unbanUser: (userId: string) => void
  softDeleteAccount: (userId: string) => void
  restoreAccount: (userId: string) => void
  createAccount: (input: {
    name: string
    email: string
    password: string
    role?: Role
    batchName?: string
    teamRole?: TeamRole
    applicantKind?: ApplicantKind
  }) => Promise<User>
  setAccountProfile: (
    userId: string,
    patch: Partial<{
      name: string
      username: string
      batchName: string | undefined
      teamRole: TeamRole | undefined
      applicantKind: ApplicantKind | undefined
      avatarUrl: string | undefined
      coverUrl: string | undefined
      bio: string | undefined
      website: string | undefined
      profileHiddenAt: string | undefined
      profileHiddenReason: string | undefined
    }>,
  ) => void
  bulkSetRole: (userIds: string[], role: Role) => void
  bulkDeleteAccounts: (userIds: string[]) => void
  bulkNotifyAccounts: (userIds: string[], title: string, body: string) => void
  resetAccountPassword: (userId: string) => Promise<string | null>
  setAccountRole: (userId: string, role: Role) => void
  bulkSetAccountsStatus: (
    userIds: string[],
    status: 'approved' | 'suspended',
  ) => void
  requestDeletion: (reason: string, password: string) => Promise<void>
  approveDeletion: (requestId: string, note?: string) => void
  rejectDeletion: (requestId: string, note?: string) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function toPublicUser(account: DemoAccount): User {
  const { passwordHash, passwordSalt, ...user } = account
  void passwordHash
  void passwordSalt
  return user
}

function findApplicationByReference(
  reference: string,
  phone: string,
): RegistrationRequest | undefined {
  const ref = reference.trim().toLowerCase()
  const digits = phone.replace(/\D/g, '')
  if (!ref || !digits) return undefined

  return requestStore.list().find((request) => {
    const code = applicationCode(request.id).toLowerCase()
    const rawId = request.id.toLowerCase()
    const requestDigits = request.phone.replace(/\D/g, '')
    return (ref === code || ref === rawId) && requestDigits.endsWith(digits)
  })
}

type NotificationKindLocal =
  | 'announcement'
  | 'comment'
  | 'reply'
  | 'reaction'
  | 'moderation'
  | 'system'

function inferNotificationKind(title: string): NotificationKindLocal {
  if (title.includes('কমেন্ট')) return 'comment'
  if (title.includes('উত্তর')) return 'reply'
  if (title.includes('রিঅ্যাকশন')) return 'reaction'
  if (title.includes('লুকানো') || title.includes('দেখাও') || title.includes('জমা হয়েছে')) return 'moderation'
  if (title.includes('অনুমোদিত') || title.includes('গ্রহণ')) return 'moderation'
  if (title.includes('ঘোষণা')) return 'announcement'
  return 'system'
}

function inferNotificationPriority(
  kind: NotificationKindLocal,
  tone: Notification['tone'],
): Notification['priority'] {
  if (tone === 'danger') return 'critical'
  if (kind === 'moderation') return 'high'
  if (kind === 'reaction') return 'low'
  return 'normal'
}

function notifyStoredUser(
  input: Omit<Notification, 'id' | 'createdAt' | 'read'>,
) {
  const kind = input.type ?? inferNotificationKind(input.title)
  const priority = input.priority ?? inferNotificationPriority(kind, input.tone)
  const notification: Notification = {
    ...input,
    id: `ntf-${crypto.randomUUID()}`,
    createdAt: new Date().toISOString(),
    read: false,
    type: kind,
    priority,
  }
  // Honour per-user preferences (only if the recipient has one — admins
  // broadcasting to the public skip preference checks).
  if (input.userId) {
    const prefs = notificationPreferencesStore.list(input.userId)
    if (kind !== 'system' && prefs[kind] === false) return notification
  }
  notificationStore.save([notification, ...notificationStore.list()])
  return notification
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [accounts, setAccounts] = useState<DemoAccount[]>([])
  const [requests, setRequests] = useState<RegistrationRequest[]>([])
  const [deletionRequests, setDeletionRequests] = useState<DeletionRequest[]>([])
  const [securityEvents, setSecurityEvents] = useState<SecurityEvent[]>([])
  const [user, setUser] = useState<User | null>(null)
  const [isReady, setIsReady] = useState(false)

  const recordSecurityEvent = useCallback(
    (event: Omit<SecurityEvent, 'id' | 'createdAt'>) => {
      logSecurityEvent(event)
      setSecurityEvents(securityEventStore.list())
    },
    [],
  )

  const load = useCallback(async () => {
    await seedStore()
    const nextAccounts = ensureAccountUsernames(accountStore.list(), (updated) =>
      accountStore.save(updated),
    )
    const nextRequests = requestStore.list()
    setAccounts(nextAccounts)
    setRequests(nextRequests)
    setDeletionRequests(deletionStore.list())
    setSecurityEvents(securityEventStore.list())

    const sessionId = readStorage<string | null>('session', null)
    const sessionUser = nextAccounts.find((item) => item.id === sessionId)
    setUser(sessionUser ? toPublicUser(sessionUser) : null)
    setIsReady(true)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const login = useCallback(async (email: string, password: string) => {
    const normalized = email.trim().toLowerCase()
    try {
      const throttle = loginThrottleState(normalized)
      if (throttle.blocked) {
        throw new Error(
          'Too many failed attempts — locked by security policy. Try again later.',
        )
      }
      if (isBlockedEmail(normalized)) {
        recordSecurityEvent({
          action: 'login_blocked',
          detail: `Blocked account attempted login: ${normalized}`,
          actorName: 'System',
          tone: 'danger',
        })
        throw new Error('This account is blocked. Contact the administrator.')
      }

      const account = accountStore
        .list()
        .find((item) => item.email.toLowerCase() === normalized)

      if (
        !account ||
        !(await verifyPassword(password, account.passwordSalt, account.passwordHash))
      ) {
        const next = loginThrottleFail(normalized)
        if (next.blocked) {
          throw new Error(
            'Too many failed attempts — locked by security policy. Try again later.',
          )
        }
        throw new Error('Email or password did not match.')
      }

      if (account.deletedAt) {
        throw new Error('এই অ্যাকাউন্টটি রিমোভ করা হয়েছে। সমস্যা হলে সাপোর্টে যোগাযোগ করুন।')
      }
      if (account.status === 'pending') {
      throw new Error(
        'আপনার অ্যাকাউন্ট এখনো অ্যাডমিন অ্যাপ্রুভালের অপেক্ষায় আছে।',
      )
    }
    if (account.status === 'rejected') {
      throw new Error(
        'আপনার আবেদন গ্রহণ করা হয়নি। বিস্তারিত জানতে সাপোর্টে যোগাযোগ করুন।',
      )
    }
    if (account.status === 'suspended') {
      throw new Error(
        'আপনার অ্যাকাউন্ট সাময়িকভাবে বন্ধ আছে। অ্যাডমিনের সাথে যোগাযোগ করুন।',
      )
    }

    loginThrottleReset(normalized)
      writeStorage('session', account.id)
      setUser(toPublicUser(account))
      logLoginEvent(normalized, account.id, 'login')
    } catch (error) {
      logLoginEvent(normalized, undefined, 'failed')
      throw error
    }
  }, [recordSecurityEvent])

  const register = useCallback(async (input: RegisterInput) => {
    const email = input.email.trim().toLowerCase()
    const allAccounts = accountStore.list()
    const allRequests = requestStore.list()

    if (allAccounts.some((item) => item.email.toLowerCase() === email)) {
      throw new Error('এই ইমেইল দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট আছে।')
    }
    if (allRequests.some((item) => item.email.toLowerCase() === email)) {
      throw new Error('এই ইমেইল দিয়ে একটি আবেদন আগেই জমা হয়েছে।')
    }

    const createdAt = new Date().toISOString()
    const request: RegistrationRequest = {
      id: `req-${crypto.randomUUID()}`,
      name: input.name.trim(),
      email,
      phone: input.phone.trim(),
      nidNumber: input.nidNumber.trim(),
      passportFileName: input.passportFileName,
      videoFileName: input.videoFileName,
      message: input.message?.trim(),
      status: 'pending',
      createdAt,
      docType: input.docType ?? 'nid',
      nidFrontFileName: input.nidFrontFileName,
      nidBackFileName: input.nidBackFileName,
      videoDurationSeconds: input.videoDurationSeconds,
      consentAt: input.consentAt ?? createdAt,
      reviewState: 'pending',
      applicantKind: input.applicantKind,
      batchName: input.batchName,
      teamRole: input.teamRole,
    }
    requestStore.save([request, ...allRequests])
    recordSecurityEvent({
      action: 'registration_submitted',
      detail: 'New application received and queued for manual review.',
      actorName: 'System',
      targetId: request.id,
      targetName: request.name,
      tone: 'info',
    })

    const passwordSalt = createSalt()
if (await isPasswordReused(email, input.password)) {
      throw new Error('This password was used before — choose a different one.')
    }
        const passwordHash = await hashPassword(input.password, passwordSalt)
      pushPasswordHistory(email, { salt: passwordSalt, hash: passwordHash })

    const account: DemoAccount = {
      id: `usr-${crypto.randomUUID()}`,
      name: request.name,
      email,
      phone: request.phone,
      role: input.role ?? 'user',
      status: 'pending',
      nidNumber: request.nidNumber,
      passportFileName: request.passportFileName,
      videoFileName: request.videoFileName,
      createdAt,
      applicantKind: request.applicantKind,
      batchName: request.batchName,
      teamRole: request.teamRole,
      passwordHash,
      passwordSalt,
    }
    accountStore.save([...allAccounts, account])
    setAccounts(accountStore.list())
    setRequests(requestStore.list())
    notifyStoredUser({
      userId: account.id,
      title: 'আবেদন জমা হয়েছে',
      body: 'আপনার আবেদন ম্যানুয়াল রিভিউয়ের অপেক্ষায় আছে। Approve না করা পর্যন্ত কমিউনিটি অ্যাক্সেস সক্রিয় হবে না।',
      tone: 'warning',
      targetId: request.id,
    })
    return request
  }, [recordSecurityEvent])

  const logout = useCallback(() => {
    removeStorage('session')
    setUser(null)
  }, [])

  const updateProfile = useCallback(
    async (input: {
      name: string
      avatarUrl?: string | null
      username?: string
      bio?: string
      website?: string
    }) => {
      if (!user) throw new Error('লগইন করা নেই।')
      const parsed = validateProfileInput(input)
      const firstError = firstProfileError(parsed.errors)
      if (firstError) throw new Error(firstError)
      const { values } = parsed

      const current = accountStore.list()
      const me = current.find((account) => account.id === user.id)
      if (!me) throw new Error('অ্যাকাউন্টটি পাওয়া যায়নি।')

      if (values.username !== undefined) {
        const taken = current.some(
          (account) =>
            account.id !== user.id &&
            (account.username ?? '').toLowerCase() === values.username,
        )
        if (taken) {
          throw new Error('That username is already taken. Choose another one.')
        }
      }

      if (
        input.avatarUrl !== undefined &&
        input.avatarUrl !== null &&
        !isSafeAvatarDataUrl(input.avatarUrl)
      ) {
        throw new Error('That profile photo format is not supported.')
      }

      const nextAvatar =
        input.avatarUrl === undefined
          ? me.avatarUrl
          : input.avatarUrl === null
            ? undefined
            : input.avatarUrl

      const changes: string[] = []
      if (me.name !== values.name) changes.push('name')
      if (values.username !== undefined && me.username !== values.username) {
        changes.push('username')
      }
      if (input.bio !== undefined && me.bio !== values.bio) changes.push('bio')
      if (input.website !== undefined && me.website !== values.website) {
        changes.push('website')
      }
      if (nextAvatar !== me.avatarUrl) changes.push('photo')

      accountStore.save(
        current.map((account) =>
          account.id !== user.id
            ? account
            : {
                ...account,
                name: values.name,
                avatarUrl: nextAvatar,
                ...(values.username !== undefined
                  ? { username: values.username }
                  : {}),
                ...(input.bio !== undefined ? { bio: values.bio } : {}),
                ...(input.website !== undefined
                  ? { website: values.website }
                  : {}),
              },
        ),
      )
      const updated = accountStore.list().find((account) => account.id === user.id)
      if (updated) setUser(toPublicUser(updated))
      setAccounts(accountStore.list())

      if (changes.length > 0) {
        recordSecurityEvent({
          action: 'profile_updated',
          detail: `Profile updated: ${changes.join(', ')}`,
          actorId: user.id,
          actorName: values.name,
          tone: 'info',
        })
      }
    },
    [recordSecurityEvent, user],
  )

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!user) throw new Error('লগইন করা নেই।')
      const account = accountStore
        .list()
        .find((item) => item.id === user.id)
      if (!account) throw new Error('অ্যাকাউন্টটি পাওয়া যায়নি।')

      if (
        !(await verifyPassword(
          currentPassword,
          account.passwordSalt,
          account.passwordHash,
        ))
      ) {
        throw new Error('Current password is incorrect.')
      }
      if (currentPassword === newPassword) {
        throw new Error('The new password must be different from the current password.')
      }
      const policyError = passwordPolicyError(newPassword)
      if (policyError) throw new Error(policyError)
      if (await isPasswordReused(account.email, newPassword)) {
        throw new Error('This password was used before — choose a different one.')
      }

      // Record the current password too: seeded demo accounts do not have a
      // registration-time history entry, so without this the password they
      // just replaced could be reused immediately.
      pushPasswordHistory(account.email, {
        salt: account.passwordSalt,
        hash: account.passwordHash,
      })

      const passwordSalt = createSalt()
      const passwordHash = await hashPassword(newPassword, passwordSalt)
      const passwordChangedAt = new Date().toISOString()
      accountStore.save(
        accountStore
          .list()
          .map((item) =>
            item.id === user.id
              ? {
                  ...item,
                  passwordSalt,
                  passwordHash,
                  passwordChangedAt,
                }
              : item,
          ),
      )
      pushPasswordHistory(account.email, { salt: passwordSalt, hash: passwordHash })
      const updated = accountStore.list().find((item) => item.id === user.id)
      if (updated) setUser(toPublicUser(updated))
      setAccounts(accountStore.list())
      recordSecurityEvent({
        action: 'password_changed',
        detail: 'Account password changed through the authenticated session.',
        actorId: user.id,
        actorName: user.name,
        tone: 'success',
      })
    },
    [recordSecurityEvent, user],
  )

  const getResubmissionDraft = useCallback(
    (reference: string, phone: string): ResubmissionDraft | null => {
      const match = findApplicationByReference(reference, phone)
      if (!match) return null

      const state = match.reviewState ??
        (match.status === 'rejected' ? 'rejected' : 'pending')
      if (state !== 'rejected' && state !== 'resubmission') return null

      const account = accountStore
        .list()
        .find(
          (item) => item.email.toLowerCase() === match.email.toLowerCase(),
        )

      return {
        id: match.id,
        name: match.name,
        email: match.email,
        phone: match.phone,
        message: match.message,
        role: account?.role === 'paid_student' ? 'paid_student' : 'user',
        docType: match.docType ?? 'nid',
        applicantKind: match.applicantKind,
        batchName: match.batchName,
        teamRole: match.teamRole,
      }
    },
    [],
  )

  const resubmitApplication = useCallback(
    async (input: ResubmissionInput) => {
      const target = findApplicationByReference(input.reference, input.phone)
      if (!target) {
        throw new Error('আবেদনটি পাওয়া যায়নি অথবা ফোন নম্বর মিলেনি।')
      }

      const state = target.reviewState ??
        (target.status === 'rejected' ? 'rejected' : 'pending')
      if (state !== 'rejected' && state !== 'resubmission') {
        throw new Error('এই আবেদনটি এখন পুনরায় জমা দেওয়ার যোগ্য নয়।')
      }

      const consentAt = input.consentAt ?? new Date().toISOString()
      const updatedRequest: RegistrationRequest = {
        ...target,
        name: input.name.trim(),
        phone: target.phone,
        nidNumber: input.nidNumber.trim(),
        passportFileName: input.passportFileName,
        videoFileName: input.videoFileName,
        message: input.message?.trim(),
        status: 'pending',
        reviewState: 'pending',
        reviewedBy: undefined,
        reviewedAt: undefined,
        reviewNote: undefined,
        docType: input.docType ?? 'nid',
        nidFrontFileName: input.nidFrontFileName,
        nidBackFileName: input.nidBackFileName,
        videoDurationSeconds: input.videoDurationSeconds,
        consentAt,
        applicantKind: input.applicantKind ?? target.applicantKind,
        batchName: input.batchName ?? target.batchName,
        teamRole: input.teamRole ?? target.teamRole,
      }
      requestStore.save(
        requestStore
          .list()
          .map((item) => (item.id === target.id ? updatedRequest : item)),
      )

      const targetAccount = accountStore
        .list()
        .find(
          (item) => item.email.toLowerCase() === target.email.toLowerCase(),
        )
      if (targetAccount) {
        accountStore.save(
          accountStore.list().map((item) =>
            item.id === targetAccount.id
              ? {
                  ...item,
                  name: updatedRequest.name,
                  role: input.role ?? item.role,
                  status: 'pending' as const,
                  nidNumber: updatedRequest.nidNumber,
                  passportFileName: updatedRequest.passportFileName,
                  videoFileName: updatedRequest.videoFileName,
                  reviewNote: undefined,
                  approvedAt: undefined,
                  applicantKind: updatedRequest.applicantKind,
                  batchName: updatedRequest.batchName,
                  teamRole: updatedRequest.teamRole,
                }
              : item,
          ),
        )
      }

      setRequests(requestStore.list())
      setAccounts(accountStore.list())
      if (targetAccount) {
        notifyStoredUser({
          userId: targetAccount.id,
          title: 'Resubmission জমা হয়েছে',
          body: 'আপনার সংশোধিত আবেদন আবার ম্যানুয়াল রিভিউয়ের অপেক্ষায় আছে।',
          tone: 'warning',
          targetId: updatedRequest.id,
        })
      }
      recordSecurityEvent({
        action: 'registration_resubmitted',
        detail: 'Applicant resubmitted the requested identity corrections.',
        actorName: 'Applicant',
        targetId: updatedRequest.id,
        targetName: updatedRequest.name,
        tone: 'info',
      })
      return updatedRequest
    },
    [recordSecurityEvent],
  )

  const lookupApplicationStatus = useCallback(
    (reference: string, phone: string): ApplicationStatusResult | null => {
      const match = findApplicationByReference(reference, phone)
      if (!match) return null

      const firstName = match.name.trim().split(/\s+/)[0] ?? 'আবেদনকারী'
      return {
        id: match.id,
        name: firstName,
        status: match.status,
        createdAt: match.createdAt,
        consentAt: match.consentAt,
        reviewNote: match.reviewNote,
        reviewState: match.reviewState,
      }
    },
    [],
  )

  const approveRequest = useCallback(
    (requestId: string, note?: string) => {
      const allRequests = requestStore.list()
      const target = allRequests.find((item) => item.id === requestId)
      if (!target) return
      const reviewedAt = new Date().toISOString()
      const reviewNote = note?.trim() || undefined
      const targetAccount = accountStore
        .list()
        .find((item) => item.email.toLowerCase() === target.email.toLowerCase())

      requestStore.save(
        allRequests.map((item) =>
          item.id === requestId
            ? {
                ...item,
                status: 'approved' as const,
                reviewState: 'approved' as const,
                reviewedBy: user?.name ?? 'Admin',
                reviewedAt,
                reviewNote,
              }
            : item,
        ),
      )

      accountStore.save(
        accountStore
          .list()
          .map((item) =>
            item.email.toLowerCase() === target.email.toLowerCase()
              ? {
                  ...item,
                  status: 'approved' as const,
                  approvedAt: reviewedAt,
                  reviewNote,
                }
              : item,
          ),
      )

      setRequests(requestStore.list())
      setAccounts(accountStore.list())
      if (targetAccount) {
        notifyStoredUser({
          userId: targetAccount.id,
          title: 'আবেদন অনুমোদিত হয়েছে',
          body: 'আপনার পরিচয় যাচাই সম্পন্ন হয়েছে। এখন আপনি কমিউনিটি ফিড ব্যবহার করতে পারবেন।',
          tone: 'success',
          targetId: requestId,
        })
      }
      recordSecurityEvent({
        action: 'approve_registration',
        detail: 'Identity documents and video approved; community access granted.',
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        targetId: requestId,
        targetName: target.name,
        tone: 'success',
      })
    },
    [recordSecurityEvent, user],
  )

  const rejectRequest = useCallback(
    (requestId: string, note?: string) => {
      const allRequests = requestStore.list()
      const target = allRequests.find((item) => item.id === requestId)
      if (!target) return
      const reviewedAt = new Date().toISOString()
      const reviewNote = note?.trim() || undefined
      const targetAccount = accountStore
        .list()
        .find((item) => item.email.toLowerCase() === target.email.toLowerCase())

      requestStore.save(
        allRequests.map((item) =>
          item.id === requestId
            ? {
                ...item,
                status: 'rejected' as const,
                reviewState: 'rejected' as const,
                reviewedBy: user?.name ?? 'Admin',
                reviewedAt,
                reviewNote,
              }
            : item,
        ),
      )

      accountStore.save(
        accountStore
          .list()
          .map((item) =>
            item.email.toLowerCase() === target.email.toLowerCase()
              ? { ...item, status: 'rejected' as const, reviewNote }
              : item,
          ),
      )

      setRequests(requestStore.list())
      setAccounts(accountStore.list())
      if (targetAccount) {
        notifyStoredUser({
          userId: targetAccount.id,
          title: 'আবেদন বাতিল হয়েছে',
          body: reviewNote
            ? `আপনার আবেদন বাতিল হয়েছে। কারণ: ${reviewNote}`
            : 'আপনার আবেদন বাতিল হয়েছে। বিস্তারিত জানতে Admin-এর সাথে যোগাযোগ করুন।',
          tone: 'danger',
          targetId: requestId,
        })
      }
      recordSecurityEvent({
        action: 'reject_registration',
        detail: note || 'Application rejected.',
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        targetId: requestId,
        targetName: target.name,
        tone: 'danger',
      })
    },
    [recordSecurityEvent, user],
  )

  const requestResubmission = useCallback(
    (requestId: string, note: string) => {
      const allRequests = requestStore.list()
      const target = allRequests.find((item) => item.id === requestId)
      if (!target) return
      const reviewedAt = new Date().toISOString()
      const targetAccount = accountStore
        .list()
        .find((item) => item.email.toLowerCase() === target.email.toLowerCase())

      requestStore.save(
        allRequests.map((item) =>
          item.id === requestId
            ? {
                ...item,
                status: 'pending' as const,
                reviewState: 'resubmission' as const,
                reviewedBy: user?.name ?? 'Admin',
                reviewedAt,
                reviewNote: note,
              }
            : item,
        ),
      )

      setRequests(requestStore.list())
      if (targetAccount) {
        notifyStoredUser({
          userId: targetAccount.id,
          title: 'Resubmission চাওয়া হয়েছে',
          body: note,
          tone: 'warning',
          targetId: requestId,
        })
      }
      recordSecurityEvent({
        action: 'request_resubmission',
        detail: note,
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        targetId: requestId,
        targetName: target.name,
        tone: 'warning',
      })
    },
    [recordSecurityEvent, user],
  )

  const suspendUser = useCallback(
    (userId: string) => {
      const target = accountStore.list().find((item) => item.id === userId)
      accountStore.save(
        accountStore
          .list()
          .map((item) =>
            item.id === userId ? { ...item, status: 'suspended' as const } : item,
          ),
      )
      setAccounts(accountStore.list())
      if (target) {
        notifyStoredUser({
          userId: target.id,
          title: 'অ্যাকাউন্ট সাময়িকভাবে বন্ধ',
          body: 'Admin moderation সিদ্ধান্তে আপনার অ্যাকাউন্ট সাময়িকভাবে বন্ধ করা হয়েছে।',
          tone: 'danger',
          targetId: userId,
        })
      }
      recordSecurityEvent({
        action: 'suspend_account',
        detail: 'Account suspended after an admin moderation decision.',
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        targetId: userId,
        targetName: target?.name,
        tone: 'danger',
      })
    },
    [recordSecurityEvent, user],
  )

  const reactivateUser = useCallback(
    (userId: string) => {
      const target = accountStore.list().find((item) => item.id === userId)
      accountStore.save(
        accountStore
          .list()
          .map((item) =>
            item.id === userId ? { ...item, status: 'approved' as const } : item,
          ),
      )
      setAccounts(accountStore.list())
      if (target) {
        notifyStoredUser({
          userId: target.id,
          title: 'অ্যাকাউন্ট পুনরায় চালু',
          body: 'Admin আপনার অ্যাকাউন্টের অ্যাক্সেস ফিরিয়ে দিয়েছেন।',
          tone: 'success',
          targetId: userId,
        })
      }
      recordSecurityEvent({
        action: 'restore_account',
        detail: 'Account access restored by an admin.',
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        targetId: userId,
        targetName: target?.name,
        tone: 'success',
      })
    },
    [recordSecurityEvent, user],
  )

  const setAccountRole = useCallback(
    (userId: string, role: Role) => {
      const accounts = accountStore.list()
      const target = accounts.find((item) => item.id === userId)
      if (!target) return
      // Never change your own role from the admin UI — no self-demotion foot-gun.
      if (target.id === user?.id) return
      // Lockout protection: refuse to demote the last approved admin.
      if (target.role === 'admin' && role !== 'admin') {
        const approvedAdmins = accounts.filter(
          (item) => item.role === 'admin' && item.status === 'approved',
        ).length
        if (approvedAdmins <= 1) {
          recordSecurityEvent({
            action: 'assign_role_blocked',
            detail: 'Refused: cannot demote the last approved admin.',
            actorId: user?.id,
            actorName: user?.name ?? 'Admin',
            targetId: userId,
            targetName: target.name,
            tone: 'danger',
          })
          return
        }
      }
      if (target.role === role) return
      accountStore.save(
        accounts.map((item) => (item.id === userId ? { ...item, role } : item)),
      )
      setAccounts(accountStore.list())
      notifyStoredUser({
        userId: target.id,
        title: 'আপনার রোল পরিবর্তন হয়েছে',
        body: `Admin আপনার অ্যাকাউন্টের রোল “${ROLE_LABEL[target.role]}” → “${ROLE_LABEL[role]}” করেছেন।`,
        tone: 'info',
        targetId: userId,
      })
      recordSecurityEvent({
        action: 'assign_role',
        detail: `Account role changed: ${target.role} → ${role}.`,
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        targetId: userId,
        targetName: target.name,
        tone: 'warning',
      })
    },
    [recordSecurityEvent, user],
  )

  const bulkSetAccountsStatus = useCallback(
    (userIds: string[], status: 'approved' | 'suspended') => {
      const unique = [...new Set(userIds)]
      if (unique.length === 0) return
      // Never suspend yourself, and never touch other admins via bulk action.
      const eligible = unique.filter((id) => {
        const account = accountStore.list().find((item) => item.id === id)
        return account && account.id !== user?.id && account.role !== 'admin'
      })
      if (eligible.length === 0) return
      accountStore.save(
        accountStore
          .list()
          .map((item) =>
            eligible.includes(item.id) ? { ...item, status } : item,
          ),
      )
      setAccounts(accountStore.list())
      for (const id of eligible) {
        const target = accountStore.list().find((item) => item.id === id)
        if (!target) continue
        notifyStoredUser({
          userId: target.id,
          title: status === 'suspended' ? 'অ্যাকাউন্ট সাময়িকভাবে বন্ধ' : 'অ্যাকাউন্ট পুনরায় চালু',
          body:
            status === 'suspended'
              ? 'Admin moderation সিদ্ধান্তে আপনার অ্যাকাউন্ট সাময়িকভাবে বন্ধ করা হয়েছে।'
              : 'Admin আপনার অ্যাকাউন্টের অ্যাক্সেস ফিরিয়ে দিয়েছেন।',
          tone: status === 'suspended' ? 'danger' : 'success',
          targetId: id,
        })
      }
      recordSecurityEvent({
        action:
          status === 'suspended' ? 'bulk_suspend_accounts' : 'bulk_reactivate_accounts',
        detail: `${eligible.length} account(s) ${
          status === 'suspended' ? 'suspended' : 'reactivated'
        } in bulk.`,
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        targetId: eligible[0],
        targetName: `${eligible.length} account${eligible.length > 1 ? 's' : ''}`,
        tone: status === 'suspended' ? 'danger' : 'success',
      })
    },
    [recordSecurityEvent, user],
  )

  // ─── §09 member operations: full create/edit/ban/delete/bulk set ─────────
  const banUser = useCallback(
    (userId: string, reason: string) => {
      const target = accountStore.list().find((item) => item.id === userId)
      if (!target || target.role === 'admin' || target.id === user?.id) return
      accountStore.save(
        accountStore
          .list()
          .map((item) =>
            item.id === userId
              ? {
                  ...item,
                  status: 'suspended' as const,
                  bannedAt: new Date().toISOString(),
                  bannedReason: reason,
                }
              : item,
          ),
      )
      setAccounts(accountStore.list())
      recordSecurityEvent({
        action: 'ban_account',
        detail: reason,
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        targetId: userId,
        targetName: target.name,
        tone: 'danger',
      })
    },
    [recordSecurityEvent, user],
  )

  const unbanUser = useCallback(
    (userId: string) => {
      const target = accountStore.list().find((item) => item.id === userId)
      accountStore.save(
        accountStore
          .list()
          .map((item) =>
            item.id === userId
              ? { ...item, status: 'approved' as const, bannedAt: undefined, bannedReason: undefined }
              : item,
          ),
      )
      setAccounts(accountStore.list())
      recordSecurityEvent({
        action: 'unban_account',
        detail: 'Account unbanned and restored.',
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        targetId: userId,
        targetName: target?.name,
        tone: 'success',
      })
    },
    [recordSecurityEvent, user],
  )

  const softDeleteAccount = useCallback(
    (userId: string) => {
      const target = accountStore.list().find((item) => item.id === userId)
      if (!target || target.role === 'admin' || target.id === user?.id) return
      accountStore.save(
        accountStore
          .list()
          .map((item) =>
            item.id === userId
              ? { ...item, deletedAt: new Date().toISOString(), status: 'suspended' as const }
              : item,
          ),
      )
      setAccounts(accountStore.list())
      recordSecurityEvent({
        action: 'delete_account_soft',
        detail: 'Account soft-deleted (login blocked, restorable).',
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        targetId: userId,
        targetName: target.name,
        tone: 'danger',
      })
    },
    [recordSecurityEvent, user],
  )

  const restoreAccount = useCallback(
    (userId: string) => {
      const target = accountStore.list().find((item) => item.id === userId)
      accountStore.save(
        accountStore
          .list()
          .map((item) =>
            item.id === userId
              ? { ...item, deletedAt: undefined, status: 'approved' as const, bannedAt: undefined, bannedReason: undefined }
              : item,
          ),
      )
      setAccounts(accountStore.list())
      recordSecurityEvent({
        action: 'restore_account_soft',
        detail: 'Soft-deleted account restored.',
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        targetId: userId,
        targetName: target?.name,
        tone: 'success',
      })
    },
    [recordSecurityEvent, user],
  )

  const createAccount = useCallback(
    async (input: {
      name: string
      email: string
      password: string
      role?: Role
      batchName?: string
      teamRole?: TeamRole
      applicantKind?: ApplicantKind
    }) => {
      const email = input.email.trim().toLowerCase()
      if (accountStore.list().some((item) => item.email.toLowerCase() === email)) {
        throw new Error('এই ইমেইল ইতিমধ্যে ব্যবহার হয়েছে।')
      }
      const passwordSalt = createSalt()
if (await isPasswordReused(email, input.password)) {
      throw new Error('This password was used before — choose a different one.')
    }
          const passwordHash = await hashPassword(input.password, passwordSalt)
      pushPasswordHistory(email, { salt: passwordSalt, hash: passwordHash })
      const taken = new Set(accountStore.list().map((item) => item.username).filter(Boolean) as string[])
      const base = slugifyUsername(input.name)
      let username = base
      let suffix = 2
      while (taken.has(username)) {
        username = `${base}-${suffix}`
        suffix += 1
      }
      const now = new Date().toISOString()
      const account: DemoAccount = {
        id: `usr-${crypto.randomUUID()}`,
        name: input.name.trim(),
        email,
        phone: '',
        role: input.role ?? 'user',
        status: 'approved',
        approvedAt: now,
        createdAt: now,
        applicantKind: input.applicantKind ?? 'external',
        batchName: input.batchName,
        teamRole: input.teamRole,
        username,
        passwordSalt,
        passwordHash,
      }
      accountStore.save([...accountStore.list(), account])
      setAccounts(accountStore.list())
      recordSecurityEvent({
        action: 'create_account',
        detail: `Account created for ${account.name} (${account.role})`,
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        targetId: account.id,
        targetName: account.name,
        tone: 'success',
      })
      return account
    },
    [recordSecurityEvent, user],
  )

  const setAccountProfile = useCallback(
    (userId: string,
     patch: Partial<
       Pick<User, 'name' | 'username' | 'batchName' | 'teamRole' | 'applicantKind' | 'avatarUrl' | 'coverUrl' | 'bio' | 'website' | 'profileHiddenAt' | 'profileHiddenReason'>
     >) => {
      const list = accountStore.list()
      const target = list.find((item) => item.id === userId)
      if (!target) return
      const taken = new Set(
        list
          .filter((item) => item.id !== userId)
          .map((item) => item.username)
          .filter(Boolean) as string[],
      )
      let username = patch.username?.trim().toLowerCase()
      if (username) {
        if (taken.has(username)) {
          let suffix = 2
          while (taken.has(`${username}-${suffix}`)) suffix += 1
          username = `${username}-${suffix}`
        }
      }
      accountStore.save(
        list.map((item) =>
          item.id === userId
            ? { ...item, ...patch, ...(username ? { username } : {}) }
            : item,
        ),
      )
      setAccounts(accountStore.list())
      recordSecurityEvent({
        action: 'update_account',
        detail: `Account profile updated: ${Object.keys(patch).join(', ')}`,
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        targetId: userId,
        targetName: target.name,
        tone: 'info',
      })
    },
    [recordSecurityEvent, user],
  )

  const bulkSetRole = useCallback(
    (userIds: string[], role: Role) => {
      const unique = [...new Set(userIds)]
      if (unique.length === 0) return
      const eligible = unique.filter((id) => {
        const account = accountStore.list().find((item) => item.id === id)
        return account && account.id !== user?.id && account.role !== 'admin'
      })
      if (eligible.length === 0) return
      accountStore.save(
        accountStore
          .list()
          .map((item) => (eligible.includes(item.id) ? { ...item, role } : item)),
      )
      setAccounts(accountStore.list())
      recordSecurityEvent({
        action: 'bulk_role_change',
        detail: `${eligible.length} account(s) moved to role "${role}".`,
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        targetId: eligible[0],
        targetName: `${eligible.length} account${eligible.length > 1 ? 's' : ''}`,
        tone: 'warning',
      })
    },
    [recordSecurityEvent, user],
  )

  const bulkDeleteAccounts = useCallback(
    (userIds: string[]) => {
      const unique = [...new Set(userIds)]
      if (unique.length === 0) return
      const eligible = unique.filter((id) => {
        const account = accountStore.list().find((item) => item.id === id)
        return account && account.id !== user?.id && account.role !== 'admin'
      })
      if (eligible.length === 0) return
      accountStore.save(
        accountStore
          .list()
          .map((item) =>
            eligible.includes(item.id)
              ? { ...item, deletedAt: new Date().toISOString(), status: 'suspended' as const }
              : item,
          ),
      )
      setAccounts(accountStore.list())
      recordSecurityEvent({
        action: 'bulk_delete_accounts',
        detail: `${eligible.length} account(s) soft-deleted.`,
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        targetId: eligible[0],
        targetName: `${eligible.length} account${eligible.length > 1 ? 's' : ''}`,
        tone: 'danger',
      })
    },
    [recordSecurityEvent, user],
  )

  const bulkNotifyAccounts = useCallback(
    (userIds: string[], title: string, body: string) => {
      const unique = [...new Set(userIds)].filter((id) =>
        accountStore.list().some((item) => item.id === id),
      )
      if (unique.length === 0 || !title.trim()) return
      try {
        const now = new Date().toISOString()
        const additions: Notification[] = unique.map((id, index) => ({
          id: `ntf-${Date.now()}-${index}-${crypto.randomUUID().slice(0, 8)}`,
          title: title.trim(),
          body: body.trim(),
          createdAt: now,
          read: false,
          tone: 'warning',
          userId: id,
          type: 'system',
          priority: 'normal',
        }))
        notificationStore.save([...notificationStore.list(), ...additions])
      } catch {
        /* notifications unavailable */
      }
      recordSecurityEvent({
        action: 'bulk_notify_accounts',
        detail: `Notification "${title.trim()}" sent to ${unique.length} account(s).`,
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        targetId: unique[0],
        targetName: `${unique.length} account${unique.length > 1 ? 's' : ''}`,
        tone: 'info',
      })
    },
    [recordSecurityEvent, user],
  )

  const resetAccountPassword = useCallback(
    async (userId: string) => {
      const target = accountStore.list().find((item) => item.id === userId)
      if (!target) return null
      const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789'
      let temp = ''
      for (let i = 0; i < 12; i += 1) temp += alphabet[Math.floor(Math.random() * alphabet.length)]
      const passwordSalt = createSalt()
      const passwordHash = await hashPassword(temp, passwordSalt)
      accountStore.save(
        accountStore
          .list()
          .map((item) => (item.id === userId ? { ...item, passwordSalt, passwordHash } : item)),
      )
      setAccounts(accountStore.list())
      recordSecurityEvent({
        action: 'reset_password',
        detail: `Temporary password issued for ${target.name}`,
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        targetId: userId,
        targetName: target.name,
        tone: 'warning',
      })
      return temp
    },
    [recordSecurityEvent, user],
  )

  const requestDeletion = useCallback(
    async (reason: string, password: string) => {
      if (!user) return
      const account = accountStore
        .list()
        .find((item) => item.id === user.id)

      if (
        !account ||
        !(await verifyPassword(
          password,
          account.passwordSalt,
          account.passwordHash,
        ))
      ) {
        throw new Error('পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।')
      }

      const all = deletionStore.list()
      if (
        all.some((item) => item.userId === user.id && item.status === 'pending')
      ) {
        throw new Error('আপনার একটি ডিলিট রিকোয়েস্ট আগেই জমা আছে।')
      }

      const request: DeletionRequest = {
        id: `del-${crypto.randomUUID()}`,
        userId: user.id,
        reason: reason.trim(),
        createdAt: new Date().toISOString(),
        status: 'pending',
        snapshot: user,
      }
      deletionStore.save([request, ...all])
      setDeletionRequests(deletionStore.list())
      notifyStoredUser({
        userId: user.id,
        title: 'Deletion request জমা হয়েছে',
        body: 'Owner/Admin রিভিউ করার আগ পর্যন্ত আপনার অ্যাকাউন্ট মুছে ফেলা হবে না।',
        tone: 'warning',
        targetId: request.id,
      })
      recordSecurityEvent({
        action: 'deletion_requested',
        detail: reason.trim(),
        actorId: user.id,
        actorName: user.name,
        targetId: request.id,
        targetName: user.name,
        tone: 'warning',
      })
    },
    [recordSecurityEvent, user],
  )

  const approveDeletion = useCallback(
    (requestId: string, note?: string) => {
      const all = deletionStore.list()
      const target = all.find((item) => item.id === requestId)
      if (!target) return
      const decidedAt = new Date().toISOString()
      const reviewNote = note?.trim() || undefined

      deletionStore.save(
        all.map((item) =>
          item.id === requestId
            ? {
                ...item,
                status: 'approved' as const,
                decidedAt,
                reviewNote,
                decidedBy: user?.name ?? 'Admin',
              }
            : item,
        ),
      )
      accountStore.save(
        accountStore.list().filter((item) => item.id !== target.userId),
      )
      setAccounts(accountStore.list())
      setDeletionRequests(deletionStore.list())
      notifyStoredUser({
        userId: target.userId,
        title: 'Deletion request অনুমোদিত',
        body: 'আপনার অ্যাকাউন্ট অপসারণ বা anonymization-এর জন্য অনুমোদিত হয়েছে। সেশন বাতিল করা হয়েছে।',
        tone: 'danger',
        targetId: target.id,
      })
      recordSecurityEvent({
        action: 'deletion_approved',
        detail: reviewNote
          ? `Trust-Draft snapshot preserved; account access revoked. Review note: ${reviewNote}`
          : 'Trust-Draft snapshot preserved; account data removed from active community.',
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        targetId: target.userId,
        targetName: target.snapshot.name,
        tone: 'danger',
      })

      if (user?.id === target.userId) {
        removeStorage('session')
        setUser(null)
      }
    },
    [recordSecurityEvent, user],
  )

  const rejectDeletion = useCallback(
    (requestId: string, note?: string) => {
      const reviewNote = note?.trim() || undefined
      const target = deletionStore
        .list()
        .find((item) => item.id === requestId)
      deletionStore.save(
        deletionStore
          .list()
          .map((item) =>
            item.id === requestId
              ? {
                  ...item,
                  status: 'rejected' as const,
                  decidedAt: new Date().toISOString(),
                  reviewNote,
                  decidedBy: user?.name ?? 'Admin',
                }
              : item,
          ),
      )
      setDeletionRequests(deletionStore.list())
      if (target) {
        notifyStoredUser({
          userId: target.userId,
          title: 'Deletion request বাতিল',
          body: 'Owner/Admin আপনার ডিলিট রিকোয়েস্ট গ্রহণ করেননি। অ্যাকাউন্ট সক্রিয় আছে।',
          tone: 'info',
          targetId: target.id,
        })
      }
      recordSecurityEvent({
        action: 'deletion_rejected',
        detail: reviewNote
          ? `Deletion request rejected; account kept active. Review note: ${reviewNote}`
          : 'Deletion request rejected; account kept active.',
        actorId: user?.id,
        actorName: user?.name ?? 'Admin',
        targetId: target?.userId,
        targetName: target?.snapshot.name,
        tone: 'info',
      })
    },
    [recordSecurityEvent, user],
  )

  const isAdmin = user?.role === 'admin'
  const visibleAccounts = useMemo(
    () => (isAdmin ? accounts.map(toPublicUser) : []),
    [accounts, isAdmin],
  )
  const visibleRequests = useMemo(
    () => (isAdmin ? requests : []),
    [isAdmin, requests],
  )
  const visibleDeletionRequests = useMemo(
    () =>
      isAdmin
        ? deletionRequests
        : deletionRequests.filter((item) => item.userId === user?.id),
    [deletionRequests, isAdmin, user?.id],
  )
  const visibleSecurityEvents = useMemo(
    () => (isAdmin ? securityEvents : []),
    [isAdmin, securityEvents],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      accounts: visibleAccounts,
      requests: visibleRequests,
      deletionRequests: visibleDeletionRequests,
      securityEvents: visibleSecurityEvents,
      isAdmin,
      isOwner: isOwnerEmail(user?.email),
      isReady,
      pendingCount: visibleRequests.filter((item) => item.status === 'pending').length,
      backendMode: isSupabaseConfigured ? 'supabase' : 'demo',
      lookupApplicationStatus,
      getResubmissionDraft,
      resubmitApplication,
      login,
      register,
      updateProfile,
      changePassword,
      logout,
      approveRequest,
      rejectRequest,
      requestResubmission,
      recordSecurityEvent,
      suspendUser,
      reactivateUser,
      banUser,
      unbanUser,
      softDeleteAccount,
      restoreAccount,
      createAccount,
      setAccountProfile,
      bulkSetRole,
      bulkDeleteAccounts,
      bulkNotifyAccounts,
      resetAccountPassword,
      setAccountRole,
      bulkSetAccountsStatus,
      requestDeletion,
      approveDeletion,
      rejectDeletion,
    }),
    [
      user,
      visibleAccounts,
      visibleRequests,
      visibleDeletionRequests,
      visibleSecurityEvents,
      isAdmin,
      isReady,
      lookupApplicationStatus,
      getResubmissionDraft,
      resubmitApplication,
      login,
      register,
      updateProfile,
      changePassword,
      logout,
      approveRequest,
      rejectRequest,
      requestResubmission,
      recordSecurityEvent,
      suspendUser,
      reactivateUser,
      banUser,
      unbanUser,
      softDeleteAccount,
      restoreAccount,
      createAccount,
      setAccountProfile,
      bulkSetRole,
      bulkDeleteAccounts,
      bulkNotifyAccounts,
      resetAccountPassword,
      setAccountRole,
      bulkSetAccountsStatus,
      requestDeletion,
      approveDeletion,
      rejectDeletion,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>')
  }
  return context
}

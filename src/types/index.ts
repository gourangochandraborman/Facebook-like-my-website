export type Role = 'admin' | 'paid_student' | 'user'

export type AccountStatus = 'pending' | 'approved' | 'rejected' | 'suspended'

/** Who is registering? — asked at the top of account creation ("তুমি কে?"). */
export type ApplicantKind = 'btldit_student' | 'btldit_team' | 'external'

/** BTLDIT team role — shown only when `applicantKind === 'btldit_team'`. */
export type TeamRole = 'mentor' | 'teacher' | 'support_mentor'

export const APPLICANT_KIND_LABEL: Record<ApplicantKind, string> = {
  btldit_student: 'BTLDIT কোর্সের স্টুডেন্ট',
  btldit_team: 'BTLDIT টিম / স্টাফ',
  external: 'স্টুডেন্ট নন (External)',
}

export const TEAM_ROLE_LABEL: Record<TeamRole, string> = {
  mentor: 'Mentor',
  teacher: 'Teacher',
  support_mentor: 'Support Mentor',
}

export type Visibility =
  | 'public'
  | 'private'
  | 'admin_only'
  | 'paid_students'
  | 'users'
  | 'unlisted'
  | 'selected_users'

export interface User {
  id: string
  name: string
  email: string
  phone: string
  role: Role
  status: AccountStatus
  /** @handle — derived slug, unique-ish. */
  username?: string
  /** Permanent moderation ban (login blocked, no self-restore). */
  bannedAt?: string
  bannedReason?: string
  /** Soft-deleted accounts (login blocked; restorable). */
  deletedAt?: string
  /** Cover photo URL (admin or owner-managed). */
  coverUrl?: string
  /** Short public bio. */
  bio?: string
  /** Public website link. */
  website?: string
  /** Discovery ban — hidden from members list, search, and profile views (admin bypass). */
  profileHiddenAt?: string
  /** Why the profile was hidden (moderation note). */
  profileHiddenReason?: string
  avatarUrl?: string
  nidNumber?: string
  passportFileName?: string
  videoFileName?: string
  /** ISO timestamp of the last successful password change (demo auth). */
  passwordChangedAt?: string
  createdAt: string
  approvedAt?: string
  reviewNote?: string
  /** "তুমি কে?" — carried over from the approved application. */
  applicantKind?: ApplicantKind
  batchName?: string
  teamRole?: TeamRole
}

export type VerificationDocType = 'nid' | 'passport'

export type VerificationReviewState =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'resubmission'

export interface RegistrationRequest {
  id: string
  name: string
  email: string
  phone: string
  nidNumber: string
  passportFileName: string
  videoFileName: string
  message?: string
  status: AccountStatus
  createdAt: string
  /** Optional fields added for the Secure Access UI; older demo rows remain valid. */
  docType?: VerificationDocType
  nidFrontFileName?: string
  nidBackFileName?: string
  videoDurationSeconds?: number
  consentAt?: string
  reviewState?: VerificationReviewState
  reviewedBy?: string
  reviewedAt?: string
  reviewNote?: string
  /** "তুমি কে?" — who is registering. Absent on legacy rows (pre-feature). */
  applicantKind?: ApplicantKind
  /** Batch name snapshot at application time (survives batch rename/delete). */
  batchName?: string
  /** BTLDIT team role — only when `applicantKind === 'btldit_team'`. */
  teamRole?: TeamRole
}

export type ApplicationStatusResult = Pick<
  RegistrationRequest,
  | 'id'
  | 'name'
  | 'status'
  | 'createdAt'
  | 'consentAt'
  | 'reviewNote'
  | 'reviewState'
>

export interface ResubmissionDraft {
  id: string
  name: string
  email: string
  phone: string
  message?: string
  role: Extract<Role, 'user' | 'paid_student'>
  docType?: VerificationDocType
  applicantKind?: ApplicantKind
  batchName?: string
  teamRole?: TeamRole
}

export type SecurityEventTone = 'info' | 'success' | 'warning' | 'danger'

export interface SecurityEvent {
  id: string
  action: string
  detail: string
  actorId?: string
  actorName: string
  targetId?: string
  targetName?: string
  /** Opaque per-session correlation id (btl.session-id). */
  sessionId?: string
  /** Raw UA string — device hints derive from it. */
  userAgent?: string
  tone: SecurityEventTone
  createdAt: string
}

/** Part 2 — the six default reactions (spec §13 Game). */
export type ReactionKind = 'like' | 'love' | 'haha' | 'wow' | 'sad' | 'angry'

export const REACTION_KINDS: readonly ReactionKind[] = [
  'like',
  'love',
  'haha',
  'wow',
  'sad',
  'angry',
]

export interface ReactionMeta {
  emoji: string
  /** Bengali label shown on the active Like button + picker tooltips. */
  label: string
  /** Facebook-style accent used for the active button. */
  color: string
  order: number
}

export const REACTION_META: Record<ReactionKind, ReactionMeta> = {
  like: { emoji: '👍', label: 'লাইক', color: '#8ab4f8', order: 0 },
  love: { emoji: '❤️', label: 'ভালোবাসা', color: '#f28b82', order: 1 },
  haha: { emoji: '😂', label: 'হাহা', color: '#fdd663', order: 2 },
  wow: { emoji: '😮', label: 'বাহ', color: '#fdd663', order: 3 },
  sad: { emoji: '😢', label: 'দুঃখী', color: '#fdd663', order: 4 },
  angry: { emoji: '😡', label: 'রাগ', color: '#f6a87c', order: 5 },
}

/**
 * Attributed reaction row — the single source of truth for who reacted.
 * Aggregates (`Post.reactionCounts` / `Comment.reactionCounts` / `likeCount`)
 * are DERIVED from these rows, never fabricated. Seeds materialize attributed
 * rows from the seed targets at first boot (see `seedStore()`).
 */
export interface ReactionRecord {
  id: string
  postId: string
  userId: string
  userName: string
  userRole: Role
  kind: ReactionKind
  createdAt: string
}

/** Attributed reaction row on a comment — same shape, comment-scoped. */
export interface CommentReactionRecord {
  id: string
  commentId: string
  postId: string
  userId: string
  userName: string
  userRole: Role
  kind: ReactionKind
  createdAt: string
}

/** Attributed view event (unique per post+viewer — unique-viewer semantics). */
export interface PostViewRecord {
  id: string
  postId: string
  userId: string
  createdAt: string
}

export interface Post {
  id: string
  authorId: string
  authorName: string
  authorRole: Role
  title: string
  body: string
  visibility: Visibility
  createdAt: string
  likeCount: number
  commentCount: number
  /**
   * Part 5 — unique viewers of this post (attributed rows in `btl.post-views`).
   * Derived on read; never fabricated. Seeds materialize attributed rows from
   * the visibility audience at first boot.
   */
  viewCount?: number
  /**
   * Part 2 — Reaction System (spec §09–16). Single-perspective demo:
   * the CURRENT user's reaction on this post (absent/null = none).
   */
  myReaction?: ReactionKind | null
  /**
   * Part 2 — total counts per reaction kind (cached distribution).
   * `likeCount` is always the SUM of these. Seeds split `likeCount`
   * deterministically at read time (see `postStore.list()`).
   */
  reactionCounts?: Partial<Record<ReactionKind, number>>
  /** Explicit allow-list of user ids (admin's "🎯 Selected Users" audience). */
  audienceUserIds?: string[]
  /** Hidden until this time (auto-public at that time) — admin/owner gates still apply while pending. */
  scheduledAt?: string
  /** Hidden after this time (auto-hides for everyone unless author/admin). */
  expiresAt?: string
  likedByMe?: boolean
  tags?: string[]
  /** Optional topic grouping used by the feed category filter. */
  category?: string
  isPinned?: boolean
  isFeatured?: boolean
  isArchived?: boolean
  /** Future-ready media fields — no renderer yet; filters match on length > 0. */
  imageUrls?: string[]
  /** Per-image alt text (a11y) — index-aligned with `imageUrls` (optional; falls back to `ছবি N`). */
  imageAlts?: string[]
  attachments?: Array<{ name: string; size: number; mimeType?: string; dataUrl?: string }>
  /**
   * §17 addendum — video post. kind=upload stores a data-URI in this demo
   * (quota-capped); kind=link stores an external URL + fetched preview.
   */
  video?: PostVideo
  /** Soft-delete marker. Demo mode sets it via the delete flow; admin "Deleted" filter lists them. */
  deletedAt?: string
  /** Set by the edit flow — feeds the "Edited" indicator. */
  editedAt?: string
  /** Admin locked commenting on this post (replies by admin still allowed only via unlock). */
  commentsLocked?: boolean
  /**
   * Pre-publication review gate (Settings → Require post approval).
   * - `undefined`/`'approved'`: live.
   * - `'pending'`: awaiting admin review — visible to author + admins only.
   * - `'rejected'`: hidden everywhere except admins; restorable by re-approving.
   */
  status?: 'approved' | 'pending' | 'rejected'
}

export type ReportReason =
  | 'spam'
  | 'harassment'
  | 'fake'
  | 'violence'
  | 'adult'
  | 'copyright'
  | 'other'

export type ReportStatus = 'open' | 'resolved' | 'dismissed'

export interface PostVideo {
  /** 'upload' → bytes stored as data URL; 'link' → third-party/website URL */
  kind: 'upload' | 'link'
  /** dataUrl for uploads, cleaned https URL for links. Direct-file links keep their URL. */
  url: string
  provider?: 'upload' | 'youtube' | 'facebook' | 'vimeo' | 'dailymotion' | 'direct' | 'other'
  title?: string
  /** Remote https thumbnail or generated data: preview poster (canvas). */
  thumbnailUrl?: string
  durationSeconds?: number
  /** Displayed on the preview badge — e.g. youtube.com */
  domain?: string
  providerName?: string
}

export interface PostReport {
  id: string
  postId: string
  reportedBy: string
  reason: ReportReason
  detail?: string
  createdAt: string
  /** Absent means open (legacy seed/add) — treat as `open`. */
  status?: ReportStatus
  resolvedAt?: string
  resolvedBy?: string
  resolutionNote?: string
  /** Assigned admin (member of the review team). */
  assignedTo?: string
  assignedAt?: string
}

export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  open: 'খোলা',
  resolved: 'সমাধান হয়েছে',
  dismissed: 'বাতিল করা হয়েছে',
}

export const REPORT_REASON_LABEL: Record<ReportReason, string> = {
  spam: 'স্প্যাম',
  harassment: 'হয়রানি / উৎপীড়ন',
  fake: 'ভুয়া তথ্য',
  violence: 'সহিংসতা',
  adult: 'সাবালক কনটেন্ট',
  copyright: 'কপিরাইট লঙ্ঘন',
  other: 'অন্যান্য',
}

export type CommentStatus = 'visible' | 'hidden' | 'removed'

export interface Comment {
  id: string
  postId: string
  /**
   * §62 Replies — one-level threading (adjacency list). `null`/absent =
   * top-level comment; set = reply to that top-level comment.
   */
  parentId?: string | null
  authorId: string
  authorName: string
  authorRole: Role
  body: string
  createdAt: string
  /**
   * §16 Comment Status — lifecycle. Absent = 'visible' (all seeded rows are
   * visible). 'hidden' = admin hid it (admin + owner still see it). 'removed'
   * = soft-deleted.
   */
  status?: CommentStatus
  /** Denormalized mirror of comments.deleted_at (null when live). */
  deletedAt?: string
  /** Admin hid this comment (§21) — with a short reason for the admin UI. */
  hiddenReason?: string
  hiddenAt?: string
  hiddenBy?: string
  /**§10 Edit - last edit time (mirrors comments.is_edited/edited_at). */
  editedAt?: string
  /** Admin pinned this comment to the top of the thread. */
  pinnedAt?: string
  pinnedBy?: string
  /**
   * Comment reactions (§10 — previously spec-Future). Attributed rows live in
   * `btl.comment-reactions`; these two are derived caches so the UI renders
   * without a join. `myReaction` is the CURRENT user's reaction on the comment.
   */
  reactionCounts?: Partial<Record<ReactionKind, number>>
  myReaction?: ReactionKind | null
}

export type CommentReportStatus = 'open' | 'resolved' | 'dismissed'

export interface CommentReport {
  id: string
  commentId: string
  postId: string
  reportedBy: string
  reason: ReportReason
  detail?: string
  status: CommentReportStatus
  createdAt: string
  resolvedAt?: string
  resolvedBy?: string
  resolutionNote?: string
  /** Assigned admin (member of the review team). */
  assignedTo?: string
  assignedAt?: string
}

export type NotificationKind =
  | 'announcement'
  | 'comment'
  | 'reply'
  | 'reaction'
  | 'moderation'
  | 'system'

export type NotificationPriority = 'low' | 'normal' | 'high' | 'critical'

export const NOTIFICATION_KIND_LABEL: Record<NotificationKind, string> = {
  announcement: 'ঘোষণা',
  comment: 'নতুন কমেন্ট',
  reply: 'কমেন্টের উত্তর',
  reaction: 'রিঅ্যাকশন',
  moderation: 'মডারেশন',
  system: 'সিস্টেম',
}

export const NOTIFICATION_PRIORITY_LABEL: Record<NotificationPriority, string> = {
  low: 'Low',
  normal: 'Normal',
  high: 'High',
  critical: 'Critical',
}

export interface Notification {
  id: string
  title: string
  body: string
  createdAt: string
  read: boolean
  tone: 'info' | 'success' | 'warning' | 'danger'
  /** Target account. Missing means a legacy/global seeded notification. */
  userId?: string
  /** Related application/deletion request/audit record. */
  targetId?: string
  /**
   * Actor that caused it (the reacting user, for reaction notifications).
   * Used for §34 idempotency — "same actor, same post, same type stays
   * silent". Never displayed publicly. Missing on legacy seeded rows.
   */
  actorId?: string
  /** Spec — notification category for filtering and per-category preferences. */
  type?: NotificationKind
  /** Spec — priority for surfacing (critical > high > normal > low). */
  priority?: NotificationPriority
  /** Spec — soft-delete timestamp. Deleted items return to the archive via restore. */
  deletedAt?: string
}

/** Course Player top navbar — one configurable section of the four. */
export interface CoursePlayerNavbarLink {
  /** Display label (admin-configurable). */
  label: string
  /**
   * Destination. Internal path ("/feed"), "mailto:" address, or an external
   * http(s) URL. Empty string → the link renders disabled ("শীঘ্রই").
   */
  url: string
  /** Visible to paid students and admins. Default true. */
  showForPaid: boolean
  /** Visible to general (non-paid) users. Default false. */
  showForFree: boolean
}

/** Course Player top navbar — the four configurable sections. */
export interface CoursePlayerNavbarConfig {
  dashboard: CoursePlayerNavbarLink
  courses: CoursePlayerNavbarLink
  certificates: CoursePlayerNavbarLink
  support: CoursePlayerNavbarLink
}

export const COURSE_PLAYER_NAVBAR_IDS: ReadonlyArray<keyof CoursePlayerNavbarConfig> = [
  'dashboard',
  'courses',
  'certificates',
  'support',
]

export interface PlatformSettings {
  registrationOpen: boolean
  requireIdentityVerification: boolean
  requireAdminApproval: boolean
  /** Admin must approve posts before they go live (pre-publication review queue). */
  requirePostApproval: boolean
  /** Admin posts fan out a "নতুন ঘোষণা" notification to all approved accounts. Default true. */
  announcementBroadcast: boolean
  /** Commenting on a post notifies the post owner. Default true. */
  commentNotifications: boolean
  /** Reacting (adding a fresh reaction) notifies the post owner. Default true. */
  reactionNotifications: boolean
  // ─── 14_Admin_CMS.md Part 4 (§25 General Settings + §31 Maintenance) ──
  /** Platform display name. Default "BTL Connect". */
  platformName: string
  /** Platform tagline/description. */
  platformDescription: string
  /** Public support contact shown in maintenance/error surfaces. */
  contactEmail: string
  /** Support URL (docs, status page, contact form). */
  supportUrl: string
  /** Marketing website URL. */
  websiteUrl: string
  /** Social link — Instagram. */
  instagramUrl: string
  /** §31 — when true, all non-admin access renders the maintenance page. */
  maintenanceEnabled: boolean
  /** §31 — visitor-facing maintenance message. */
  maintenanceMessage: string
  /** §31 — human estimate shown to visitors, e.g. "~30 minutes". */
  maintenanceEta: string
  /** §31 — ISO timestamp of when maintenance was enabled (audit). */
  maintenanceEnabledAt: string | null
  /** Brand logo as data-URI (admin-uploaded, compressed). Empty = default "B" tile. */
  logoUrl?: string
  // ─── Course Player / lesson page (§17, controlled from ADMIN CMS → Lesson Player) ──
  /** "Running Module" — the Course Content sidebar on the lesson page. Default true. When off, only the video column is shown. */
  coursePlayerSidebar: boolean
  /** Lesson page — the video title heading. Default true. */
  lessonShowTitle: boolean
  /** Lesson page — the "Lesson" pill + the "BTL Connect Admin · Lesson 1/1" info line under the title. Default true. */
  lessonShowLessonMeta: boolean
  /** Lesson page — the 'Mark Complete' button. Default true. */
  lessonShowMarkComplete: boolean
  /** Lesson page — the whole "Lesson tools" panel (tab strip + tab bodies). Default true. */
  lessonShowTools: boolean
  /** Lesson tools — 'Notes' tab. Default true. */
  lessonTabNotes: boolean
  /** Lesson tools — 'My Notes' tab. Default true. */
  lessonTabMyNotes: boolean
  /** Lesson tools — 'Bookmarks' tab. Default true. */
  lessonTabBookmarks: boolean
  /** Lesson tools — 'Copyright Warning' tab. Default true. */
  lessonTabCopyright: boolean
  /** Lesson tools — 'Resources' tab. Default true. */
  lessonTabResources: boolean
  /** Lesson tools — 'AI Assistant' tab. Default true. */
  lessonTabAssistant: boolean
  /** Lesson tools — 'Quiz' tab. Default true. */
  lessonTabQuiz: boolean
  // ─── Course Player navbar (ADMIN CMS → Lesson Player → Navbar) ───
  /**
   * The four navbar sections on the Course Player page. Admins and paid
   * students see links with `showForPaid`; general users only see links
   * with `showForFree` (video watching is always available to them).
   */
  coursePlayerNavbar: CoursePlayerNavbarConfig
}

export type DeletionRequestStatus = 'pending' | 'approved' | 'rejected'

export interface DeletionRequest {
  id: string
  userId: string
  reason: string
  createdAt: string
  status: DeletionRequestStatus
  decidedAt?: string
  /** Admin’s decision rationale (Trust-Draft audit). */
  reviewNote?: string
  decidedBy?: string
  /** Trust-Draft snapshot — kept after the account is deleted for auditing. */
  snapshot: User
}

export const ROLE_LABEL: Record<Role, string> = {
  admin: 'Admin',
  paid_student: 'Paid Student',
  user: 'User',
}

export const STATUS_LABEL: Record<AccountStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  suspended: 'Suspended',
}

export const VISIBILITY_LABEL: Record<Visibility, string> = {
  public: 'Public',
  private: 'Private',
  admin_only: 'Only Admin',
  paid_students: 'Paid Students',
  users: 'Users',
  unlisted: 'Unlisted (link only)',
  selected_users: 'Selected Users',
}

export const DELETION_STATUS_LABEL: Record<DeletionRequestStatus, string> = {
  pending: 'Pending',
  approved: 'Deleted',
  rejected: 'Rejected',
}

export const REVIEW_STATE_LABEL: Record<VerificationReviewState, string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  resubmission: 'Resubmission',
}

export const DOC_TYPE_LABEL: Record<VerificationDocType, string> = {
  nid: 'National ID (NID)',
  passport: 'Passport',
}

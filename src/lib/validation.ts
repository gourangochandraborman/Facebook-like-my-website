/**
 * Shared post-validation layer (spec §32 "Validation Rules", §36 "Spam
 * Protection").
 *
 * One validator, used by the composer submit path AND the `/drafts` publish
 * path — so the rules can never drift apart.
 *
 * Result semantics:
 *   errors   → publish blocked (user-facing reason, first one shown)
 *   blocked  → hard block (duplicate content); always also an error
 *   warnings → advisory only — never block; surfaced as a non-blocking notice
 */

import { postStore } from '@/lib/demo-store'
import {
  containsHtmlLike,
  containsZeroWidthChars,
  htmlToPlainText,
} from '@/lib/sanitize'
import type { Visibility } from '@/types'

export interface PostValidationInput {
  title: string
  body: string
  visibility: Visibility
  tags?: string[]
  category?: string
  authorId: string
  /** "Selected Users" audience allow-list (§33). Required when visibility is `selected_users`. */
  audienceUserIds?: string[]
  /** ISO datetime — post stays hidden until this time (§33 Scheduled). */
  scheduledAt?: string
  /** ISO datetime — post becomes hidden after this time (§33 Temporary). */
  expiresAt?: string
  /** Exclude this post id from duplicate detection (edit mode). */
  ignorePostId?: string
}

export interface PostValidation {
  ok: boolean
  blocked: boolean
  errors: string[]
  warnings: string[]
}

const VALID_VISIBILITY: ReadonlySet<Visibility> = new Set([
  'public',
  'private',
  'admin_only',
  'paid_students',
  'users',
  'unlisted',
  'selected_users',
])

const EMOJI_RE = /\p{Extended_Pictographic}/gu
const URL_RE = /https?:\/\/[^\s)]+/gi
const REPEAT_RE = /(.)\1{5,}/
const CAPS_MIN_LETTERS = 8
const CAPS_RATIO = 0.6
const SPAMMY_KEYWORDS = [
  'free money',
  'double your income',
  'crypto giveaway',
  'ফ্রি মানি',
  'ডাবল ইনকাম',
]

const capsRatio = (s: string): number => {
  const letters = s.replace(/[^A-Za-z]/g, '')
  if (letters.length < CAPS_MIN_LETTERS) return 0
  const caps = letters.replace(/[^A-Z]/g, '').length
  return caps / letters.length
}

const normalize = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}]+/gu, '')
    .trim()

export const POST_BODY_MAX = 10000

export function validatePostDraft(input: PostValidationInput): PostValidation {
  const errors: string[] = []
  const warnings: string[] = []
  let blocked = false

  const title = input.title.trim()
  const body = htmlToPlainText(input.body)
  const tags = (input.tags ?? []).map((tag) => tag.trim()).filter(Boolean)

  // --- required / length / enum -----------------------------------------
  if (title.length < 5) errors.push('শিরোনাম কমপক্ষে ৫ অক্ষরের হতে হবে।')
  if (title.length > 150) errors.push('শিরোনাম ১৫০ অক্ষরের বেশি হতে পারবে না।')
  if (body.length < 15) errors.push('বর্ণনা কমপক্ষে ১৫ অক্ষরের হতে হবে।')
  if (body.length > POST_BODY_MAX) errors.push('বর্ণনা ১০০০০ অক্ষরের বেশি হতে পারবে না।')
  if (!VALID_VISIBILITY.has(input.visibility)) {
    errors.push('অগ্রহণযোগ্য ভিজিবিলিটি মান।')
  }
  if (input.visibility === 'selected_users') {
    const list = input.audienceUserIds ?? []
    if (list.length === 0) {
      errors.push('কমপক্ষে একজন ইউজার সিলেক্ট করো।')
    } else if (list.some((id) => typeof id !== 'string' || !id.trim())) {
      errors.push('সিলেক্টেড ইউজারের তালিকায় অবৈধ আইডি আছে।')
    }
  }
  if (input.scheduledAt !== undefined) {
    const t = new Date(input.scheduledAt).getTime()
    if (!Number.isFinite(t)) {
      errors.push('নির্ধারিত সময়টা সঠিক নয়।')
    }
  }
  if (input.expiresAt !== undefined) {
    const t = new Date(input.expiresAt).getTime()
    if (!Number.isFinite(t)) {
      errors.push('মেয়াদ শেষের সময়টা সঠিক নয়।')
    } else if (t <= Date.now()) {
      errors.push('মেয়াদ শেষের সময় অবশ্যই ভবিষ্যতে হতে হবে।')
    }
  }
  if (input.scheduledAt && input.expiresAt) {
    const s = new Date(input.scheduledAt).getTime()
    const e = new Date(input.expiresAt).getTime()
    if (Number.isFinite(s) && Number.isFinite(e) && e < s) {
      errors.push('মেয়াদ শেষের সময় অবশ্যই নির্ধারিত প্রকাশের সময়ের সমান বা তার পরে হতে হবে।')
    }
  }
  if (tags.length > 10) errors.push('সর্বোচ্চ ১০টি ট্যাগ দেওয়া যাবে।')
  for (const tag of tags) {
    if (tag.length > 30) errors.push(`ট্যাগ "${tag.slice(0, 20)}" — ৩০ অক্ষরের বেশি।`)
  }
  if (input.category && input.category.trim().length > 40) {
    errors.push('ক্যাটাগরি ৪০ অক্ষরের বেশি হতে পারবে না।')
  }

  // --- markup/zero-width advisory (body is now a sanitized HTML fragment) ---
  if (containsHtmlLike(title)) {
    warnings.push('শিরোনামে HTML-সদৃশ কনটেন্ট — plain text হিসেবে দেখানো হবে।')
  }
  if (containsZeroWidthChars(title) || containsZeroWidthChars(input.body)) {
    warnings.push('লুকানো (zero-width) অক্ষর পাওয়া গেছে।')
  }

  // --- spam-ish signals (warnings, non-blocking) --------------------------
  const emojiCount =
    (title.match(EMOJI_RE) ?? []).length + (body.match(EMOJI_RE) ?? []).length
  if (emojiCount > 15 || (body.length > 0 && emojiCount / body.length > 0.3)) {
    warnings.push('অতিরিক্ত ইমোজি — স্প্যামের লক্ষণ।')
  }
  const urlCount = (body.match(URL_RE) ?? []).length + (title.match(URL_RE) ?? []).length
  if (urlCount >= 3) {
    warnings.push(`একাধিক লিংক (${urlCount}টি) — স্প্যাম হিসেবে ফ্ল্যাগ হতে পারে।`)
  }
  if (capsRatio(title) > CAPS_RATIO) {
    warnings.push('শিরোনাম পুরোটা CAPS — স্বাভাবিক অক্ষরে লিখো।')
  }
  if (REPEAT_RE.test(title) || REPEAT_RE.test(body)) {
    warnings.push('অক্ষরের পুনরাবৃত্তি বেশি — স্বাভাবিকভাবে লিখো।')
  }
  const lowered = `${title}\n${body}`.toLowerCase()
  const spamHit = SPAMMY_KEYWORDS.find((kw) => lowered.includes(kw))
  if (spamHit) {
    warnings.push(`সন্দিগ্ধ কীওয়ার্ড "${spamHit}" — রিভিউ হতে পারে।`)
  }

  // --- duplicate post (same author, same normalized title, 24h) -----------
  try {
    const key = normalize(title)
    if (key.length >= 5) {
      const cutoff = Date.now() - 24 * 3_600_000
      const duplicate = postStore.list().find(
        (post) =>
          post.authorId === input.authorId &&
          post.id !== input.ignorePostId &&
          !post.deletedAt &&
          normalize(post.title) === key &&
          new Date(post.createdAt).getTime() > cutoff,
      )
      if (duplicate) {
        errors.push('গত ২৪ ঘণ্টায় একই শিরোনামে একটি পোস্ট আছে — ডুপ্লিকেট ব্লক করা হলো।')
        blocked = true
      }
    }
  } catch {
    // best effort — duplicate detection must never hard-depend the flow
  }

  return { ok: errors.length === 0, blocked, errors, warnings }
}

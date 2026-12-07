/**
 * Demo-mode sliding-window rate limiter (spec §35 "Rate Limiting").
 * Backed by localStorage — real enforcement belongs on the server (the
 * migration's RLS layer), same status as everything else in demo mode.
 *
 * Config is deliberately simple and documented:
 *   postCreate    8 / hour / user
 *   commentCreate 20 / hour / user
 *   commentEdit   30 / hour / user
 *   commentDelete 20 / hour / user
 *   commentReport 5 / hour / user
 *   reactionSet   30 / minute / user
 * Exceeding a limit returns retryAfterSeconds for the cooldown message.
 */

import { readStorage, writeStorage } from '@/lib/storage'

export type RateAction =
  | 'postCreate'
  | 'commentCreate'
  | 'commentEdit'
  | 'commentDelete'
  | 'commentReport'
  | 'reactionSet'

export const RATE_LIMITS: Record<RateAction, { max: number; windowMs: number }> = {
  postCreate: { max: 8, windowMs: 60 * 60 * 1000 },
  commentCreate: { max: 20, windowMs: 60 * 60 * 1000 },
  commentEdit: { max: 30, windowMs: 60 * 60 * 1000 },
  commentDelete: { max: 20, windowMs: 60 * 60 * 1000 },
  commentReport: { max: 5, windowMs: 60 * 60 * 1000 },
  reactionSet: { max: 30, windowMs: 60 * 1000 },
}

const KEY = 'rate-limits'
type RateLog = Record<string, number[]>

const prune = (list: number[], windowMs: number, now: number) =>
  list.filter((ts) => now - ts < windowMs)

export function rateLimitStatus(
  action: RateAction,
  userId: string,
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const { max, windowMs } = RATE_LIMITS[action]
  const now = Date.now()
  const store = readStorage<RateLog>(KEY, {})
  const list = prune(store[`${action}:${userId}`] ?? [], windowMs, now)
  const allowed = list.length < max
  return {
    allowed,
    remaining: Math.max(0, max - list.length),
    retryAfterSeconds: allowed ? 0 : Math.ceil((list[0] + windowMs - now) / 1000),
  }
}

export function recordRateLimit(action: RateAction, userId: string): void {
  const { windowMs } = RATE_LIMITS[action]
  const now = Date.now()
  const store = readStorage<RateLog>(KEY, {})
  const key = `${action}:${userId}`
  const list = prune(store[key] ?? [], windowMs, now)
  list.push(now)
  writeStorage(KEY, { ...store, [key]: list })
}

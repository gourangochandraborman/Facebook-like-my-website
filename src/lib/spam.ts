/**
 * Lightweight spam/abuse heuristics (spec §30 "Spam Protection").
 *
 * These mirror what the server-side tripwire would eventually reject. All
 * checks run on the plain text (HTML tags stripped), never on raw markup.
 * Designed to be cheap and false-positive-tolerant: when in doubt, allow.
 */
export type SpamSignal = 'duplicate' | 'links' | 'repeated'

export const SPAM_MESSAGE: Record<SpamSignal, string> = {
  duplicate: 'একই কমেন্ট বারবার দেওয়া যাবে না।',
  links: 'কমেন্টে অতিরিক্ত লিংক (৩টির বেশি) দেওয়া যাবে না।',
  repeated: 'কমেন্টে বারবার একই অক্ষর/ইমোজি দেওয়া যাবে না।',
}

/** `recent` should be the author's most recent comment bodies (any order). */
export function detectSpam(bodyPlain: string, recent: string[]): SpamSignal | null {
  const text = bodyPlain.trim()
  if (!text) return null

  const lowered = text.toLowerCase()
  if (recent.some((entry) => entry.trim().toLowerCase() === lowered)) {
    return 'duplicate'
  }

  const links = (text.match(/(https?:\/\/|www\.)\S+/gi) ?? []).length
  if (links > 2) return 'links'

  // 12+ consecutive identical characters — e.g. "aaaaaaaaaaaa" / "!!!!!!!!!!!1"
  if (/(.)\1{11,}/.test(text)) return 'repeated'

  // 8+ consecutive identical pictographic emoji — e.g. "😂😂😂😂😂😂😂😂"
  if (/(\p{Extended_Pictographic})\1{7,}/u.test(text)) return 'repeated'

  return null
}

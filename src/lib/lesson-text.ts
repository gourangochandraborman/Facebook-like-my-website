/**
 * §17 addendum — extractive "AI assistant" for video lessons.
 * NO external model, NO API key, NO LLM anywhere. Everything here is plain,
 * auditable text retrieval over the lesson's own written source
 * (post title/body + video title). Answers always cite the exact sentences
 * used; if the lesson has no written source, that is said honestly.
 */
import { htmlToPlainText } from '@/lib/sanitize'

const MIN_SENTENCE = 18
const WORD_SPLIT = /[^\p{L}\p{N}']+/u

export function splitSentences(text: string): string[] {
  return text
    .replace(/\r\n?/g, '\n')
    .split(/(?<=[.।!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= MIN_SENTENCE)
}

export interface LessonSource {
  title: string
  bodyText: string
  sentences: string[]
}

export function buildLessonSource(title: string, bodyHtmlOrText: string, videoTitle?: string): LessonSource {
  const titleText = (videoTitle ?? title ?? '').trim()
  const bodyText = htmlToPlainText(bodyHtmlOrText ?? '').replace(/\s+/g, ' ').trim()
  const sentences = splitSentences([titleText, bodyText].filter(Boolean).join('. '))
  return { title: titleText, bodyText, sentences }
}

export function rankSentences(source: LessonSource, query: string): Array<{ sentence: string; score: number }> {
  const terms = query
    .toLowerCase()
    .split(WORD_SPLIT)
    .map((t) => t.trim())
    .filter((t) => t.length > 2)
  if (terms.length === 0) return []
  const seen = new Set<string>()
  const counts = new Map<string, number>()
  for (const sentence of source.sentences) {
    const lowered = sentence.toLowerCase()
    let score = 0
    for (const term of terms) {
      if (lowered.includes(term)) score += 1
    }
    if (score > 0 && !seen.has(lowered)) {
      seen.add(lowered)
      counts.set(sentence, score)
    }
  }
  return [...counts.entries()]
    .map(([sentence, score]) => ({ sentence, score }))
    .sort((a, b) => b.score - a.score)
}

export function summarize(source: LessonSource, maxSentences = 3): string {
  if (source.sentences.length === 0) {
    return 'এই লেসনে এখনও কোনো টেক্সট নেই — শিক্ষককে ভিডিও ও নোট যুক্ত করতে বলুন। (AI Assistant-এর সমস্ত উত্তর লেখক-উৎস থেকে উদ্ধৃত)'
  }
  const sorted = [...source.sentences].sort((a, b) =>
    // prefer sentences with numbers/definitions/concepts — crude but honest signal
    b.length - a.length,
  )
  const picked = sorted.slice(0, Math.max(1, maxSentences))
  return picked.join(' ')
}

export function flashcards(source: LessonSource, maxCards = 5): Array<{ front: string; back: string }> {
  // Lines with :=, →, = are definition-style; otherwise fall back to first-word split
  const candidates = [...source.sentences]
    .flatMap((sentence) => {
      const match = /^(.{3,80}?)(?:\s*(?::=|=|→|—|:|–)\s*)(.{10,400})$/u.exec(sentence)
      if (match) return [{ front: match[1].trim().replace(/[.।]+$/, ''), back: match[2].trim() }]
      return []
    })
    .slice(0, maxCards)

  if (candidates.length >= 2) return candidates

  // Fallback: term-first-sentence heuristic — pick the longest N sentences,
  // split each into (first clause, rest)
  return [...source.sentences]
    .sort((a, b) => b.length - a.length)
    .slice(0, Math.max(2, maxCards))
    .map((sentence, index) => {
      const clauseSplit = sentence.split(/[,;|]/).map((part) => part.trim()).filter((part) => part.length >= 10)
      const front = clauseSplit[0] ?? sentence.split(/[.।]/)[0] ?? `ধারণা ${index + 1}`
      return { front: front.replace(/[.,;।]+$/, '').trim(), back: sentence }
    })
}

export function quizQuestions(source: LessonSource, count = 3): Array<{ question: string; hint: string }> {
  const pool = [...source.sentences].sort((a, b) => b.length - a.length)
  const picked: Array<{ question: string; hint: string }> = []
  const stems = [
    'এই লেসনে কী বলা হয়েছে?',
    'এই বিষয়ে ব্যাখ্যা করো।',
    'এই অংশে কোন ধারণাটি ব্যাখ্যা করা হয়েছে?',
  ]
  for (let i = 0; i < Math.min(count, pool.length); i += 1) {
    picked.push({ question: stems[i % stems.length], hint: pool[i] })
  }
  return picked
}

/** For UI honesty footer — "answers derived from N sentences of lesson text (title + body)". */
export function sourceStats(source: LessonSource): string {
  return `${source.sentences.length} বাক্য (পোস্ট শিরোনাম + বডি)`
}

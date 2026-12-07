/*
 * §17 addendum — Video lesson panel (rendered under video posts).
 * Tabs: Notes | My Notes | Bookmarks | Copyright | Resources | AI Assistant | Quiz | Discussion.
 *
 * Everything is honest and local-first:
 *   - Notes = the post body (lesson content) passed through SafeHtml.
 *   - My Notes / Bookmarks = per-user localStorage stores.
 *   - Resources = real post attachments, downloadable.
 *   - AI Assistant = extractive QA / flashcards / summary (ZERO external
 *     models or keys; every answer cites the exact sentences used; when
 *     the lesson has no text, it says so).
 *   - Quiz = 3 open-ended checks with sentence-revealed answers + self-grade.
 *   - Discussion = the shared comment system.
 *   - Copyright = real notice + persisted "পড়েছি/বুঝেছি" acknowledgment.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Bookmark as BookmarkIcon,
  Copyright,
  Download,
  File as FileIcon,
  FileText,
  NotebookPen,
  Send,
  Sparkles,
  Trash2,
  ListChecks,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { sanitizeRichHtml } from '@/lib/sanitize'
import {
  addBookmark,
  addNote,
  deleteBookmark,
  deleteNote,
  formatClock,
  listBookmarks,
  listNotes,
  parseTimeInput,
} from '@/lib/video-lesson-store'
import {
  buildLessonSource,
  flashcards,
  quizQuestions,
  rankSentences,
  sourceStats,
  summarize,
} from '@/lib/lesson-text'
import { useAuth } from '@/context/AuthContext'
import { CommentSection } from '@/components/feed/CommentSection'
import { formatBytes } from '@/lib/media'
import type { Visibility } from '@/types'

const ACK_KEY = 'btl.video-copyright-acks'
function readAcks(): string[] {
  try {
    const raw = window.localStorage.getItem(ACK_KEY)
    const parsed = raw ? (JSON.parse(raw) as string[]) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}
function writeAcks(ids: string[]): void {
  try {
    window.localStorage.setItem(ACK_KEY, JSON.stringify(ids))
  } catch {
    /* quota */
  }
}

type Tab =
  | 'notes' | 'my-notes' | 'bookmarks' | 'copyright'
  | 'resources' | 'assistant' | 'quiz' | 'discussion'

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'notes', label: 'Notes' },
  { id: 'my-notes', label: 'My Notes' },
  { id: 'bookmarks', label: 'Bookmarks' },
  { id: 'copyright', label: 'Copyright Warning' },
  { id: 'resources', label: 'Resources' },
  { id: 'assistant', label: 'AI Assistant' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'discussion', label: 'Discussion' },
]

interface Props {
  postId: string
  title: string
  body: string
  attachments?: Array<{ name: string; size: number; mimeType?: string; dataUrl?: string }>
  visibility: Visibility
  onCommentsChanged?: () => void
  /**
   * Which tabs the admin has enabled (ADMIN CMS → Lesson Player).
   * Discussion is always available; everything else defaults to visible.
   */
  tabVisibility?: Partial<Record<Tab, boolean>>
}

export function VideoLessonPanel({
  postId,
  title,
  body,
  attachments,
  visibility,
  onCommentsChanged,
  tabVisibility,
}: Props) {
  const { user } = useAuth()
  const isTabVisible = useCallback((id: Tab) => (id === 'discussion' ? true : tabVisibility?.[id] ?? true), [tabVisibility])
  const visibleTabs = useMemo(() => TABS.filter((item) => isTabVisible(item.id)), [isTabVisible])
  const firstVisible = visibleTabs[0]?.id ?? 'discussion'
  const [tab, setTab] = useState<Tab>(() => ((tabVisibility?.notes ?? true) ? 'notes' : firstVisible))
  const [version, setVersion] = useState(0)
  const [query, setQuery] = useState('')
  const [answer, setAnswer] = useState<string | null>(null)
  const [quizReveal, setQuizReveal] = useState<Record<number, boolean>>({})
  const [quizRemembered, setQuizRemembered] = useState<Record<number, boolean>>({})
  const [notesDraft, setNotesDraft] = useState('')
  const [noteTime, setNoteTime] = useState('')
  const [bookmarkNote, setBookmarkNote] = useState('')
  const [bookmarkTime, setBookmarkTime] = useState('')
  const [acks, setAcks] = useState<string[]>(() => readAcks())

  // If the active tab was hidden by the admin, fall back to the first visible one.
  useEffect(() => {
    if (!isTabVisible(tab)) setTab(firstVisible)
  }, [tab, isTabVisible, firstVisible])

  const userId = user?.id ?? 'guest'
  const bump = () => setVersion((v) => v + 1)

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const notes = useMemo(() => listNotes(postId, userId), [postId, userId, version])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const bookmarks = useMemo(() => listBookmarks(postId, userId), [postId, userId, version])

  const source = useMemo(() => buildLessonSource(title, body), [title, body])
  const hasText = source.sentences.length > 0
  const cards = useMemo(() => flashcards(source, 5), [source])
  const questions = useMemo(() => quizQuestions(source, 3), [source])
  const acknowledged = acks.includes(postId)

  const submitNote = () => {
    const note = addNote(postId, userId, notesDraft, noteTime.trim() ? parseTimeInput(noteTime) : null)
    if (note) {
      setNotesDraft('')
      setNoteTime('')
      bump()
    }
  }
  const submitBookmark = () => {
    if (!bookmarkTime.trim()) return
    addBookmark(postId, userId, parseTimeInput(bookmarkTime), bookmarkNote)
    setBookmarkTime('')
    setBookmarkNote('')
    bump()
  }
  const toggleAck = () => {
    const next = acknowledged ? acks.filter((id) => id !== postId) : [...acks, postId]
    setAcks(next)
    writeAcks(next)
  }
  const ask = () => {
    const q = query.trim()
    if (!q) {
      setAnswer('একটা প্রশ্ন লিখুন — এই লেসনের টেক্সট থেকে যা জানা যাবে তা-ই দেখাবো।')
      return
    }
    const ranked = rankSentences(source, q)
    if (ranked.length === 0) {
      setAnswer(
        'এই লেসনের টেক্সটে এ প্রশ্নের উত্তর মিলেনি। (AI Assistant-এর সমস্ত উত্তর পোস্টের লেখা থেকে উদ্ধৃত; ভিডিও-অডিও শোনে না।)',
      )
      return
    }
    setAnswer(ranked.slice(0, 2).map((r) => r.sentence).join(' '))
  }
  const remembered = Object.values(quizRemembered).filter(Boolean).length

  return (
    <div>
      {/* Tab strip — dark inset bar, white active pill, wraps instead of overflowing */}
      <div role="tablist" aria-label="লেশন টুলস" className="flex flex-wrap gap-1.5 rounded-xl border border-white/5 bg-[#12121c] p-1.5">
        {visibleTabs.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              'shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition-all duration-200',
              tab === id
                ? 'bg-[#f4f4f5] text-[#18181b] shadow-[0_2px_10px_rgba(255,255,255,0.18)]'
                : 'text-[#a1a1aa] hover:bg-white/5 hover:text-white',
            )}
          >
            {label}
            {id === 'my-notes' && notes.length > 0 ? (
              <span className={cn('ml-1.5 rounded-full px-1.5 text-[9px] tabular-nums', tab === id ? 'bg-black/15' : 'bg-white/10 text-white/80')}>{notes.length}</span>
            ) : null}
            {id === 'bookmarks' && bookmarks.length > 0 ? (
              <span className={cn('ml-1.5 rounded-full px-1.5 text-[9px] tabular-nums', tab === id ? 'bg-black/15' : 'bg-white/10 text-white/80')}>{bookmarks.length}</span>
            ) : null}
          </button>
        ))}
      </div>

          <div className="pt-3.5">
            {/* -------- Notes (lesson content) -------- */}
            {tab === 'notes' && isTabVisible('notes') ? (
              hasText ? (
                <div className="prose-btl text-[12.5px] leading-relaxed text-ink" dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(body) }} />
              ) : (
                <p className="text-[11px] text-ink-subtle">এই লেসনের বডিতে কোনো টেক্সট নেই — শুধু ভিডিও।</p>
              )
            ) : null}

            {/* -------- My Notes (viewer) -------- */}
            {tab === 'my-notes' && isTabVisible('my-notes') ? (
              <div className="space-y-2.5">
                <ul className="space-y-1.5">
                  {notes.map((note) => (
                    <li key={note.id} className="flex items-start gap-2 rounded-lg border border-line/70 bg-surface-raised p-2">
                      {note.timeSeconds !== null ? (
                        <span className="mt-0.5 shrink-0 rounded bg-[#7c5cf6]/20 px-1.5 py-0.5 text-[9px] font-bold tabular-nums text-[#c4b5fd]">{formatClock(note.timeSeconds)}</span>
                      ) : null}
                      <p className="min-w-0 flex-1 whitespace-pre-wrap text-[11px] leading-relaxed text-ink">{note.text}</p>
                      <button type="button" aria-label="নোট মুছুন" className="cursor-pointer text-ink-subtle transition-colors hover:text-[#ff9aa9]" onClick={() => { deleteNote(note.id, userId); bump() }}>
                        <Trash2 className="size-4" />
                      </button>
                    </li>
                  ))}
                  {notes.length === 0 ? <p className="text-[11px] text-ink-subtle">এখনও কোনো নোট নেই — প্রথম নোটটি লিখুন।</p> : null}
                </ul>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={noteTime}
                    onChange={(event) => setNoteTime(event.target.value)}
                    placeholder="টাইম 3:24"
                    className="h-9 w-20 shrink-0 rounded-control border border-line bg-surface-raised px-2 text-center text-[11px] tabular-nums text-ink outline-none placeholder:text-ink-subtle focus:border-brand"
                    aria-label="টাইমকোড"
                  />
                  <textarea
                    value={notesDraft}
                    onChange={(event) => setNotesDraft(event.target.value)}
                    placeholder="আপনার নোট…"
                    rows={2}
                    maxLength={2000}
                    className="h-9 min-h-9 flex-1 rounded-control border border-line bg-surface-raised px-3 py-1.5 text-[11px] text-ink outline-none placeholder:text-ink-subtle focus:border-brand"
                  />
                  <button type="button" onClick={submitNote} disabled={notesDraft.trim().length === 0} className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-control bg-[#7c5cf6] text-white transition-colors hover:bg-[#8b5cf6] disabled:cursor-not-allowed disabled:opacity-40" aria-label="নোট যোগ করুন">
                    <NotebookPen className="size-4" />
                  </button>
                </div>
              </div>
            ) : null}

            {/* -------- Bookmarks -------- */}
            {tab === 'bookmarks' && isTabVisible('bookmarks') ? (
              <div className="space-y-2.5">
                <ul className="space-y-1.5">
                  {bookmarks.map((bookmark) => (
                    <li key={bookmark.id} className="flex items-center gap-2 rounded-lg border border-line/70 bg-surface-raised p-2">
                      <BookmarkIcon className="size-4 shrink-0 fill-[#c4b5fd] text-[#a78bfa]" aria-hidden="true" />
                      <span className="shrink-0 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white">{formatClock(bookmark.timeSeconds)}</span>
                      <span className="min-w-0 flex-1 truncate text-[11px] text-ink-muted" title={bookmark.note}>{bookmark.note || '(নোট নেই)'}</span>
                      <button type="button" aria-label="বুকমার্ক মুছুন" className="cursor-pointer text-ink-subtle transition-colors hover:text-[#ff9aa9]" onClick={() => { deleteBookmark(bookmark.id, userId); bump() }}>
                        <Trash2 className="size-4" />
                      </button>
                    </li>
                  ))}
                  {bookmarks.length === 0 ? <p className="text-[11px] text-ink-subtle">বুকমার্ক খালি — কোনো মুহূর্ত সংরক্ষণ করুন।</p> : null}
                </ul>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={bookmarkTime}
                    onChange={(event) => setBookmarkTime(event.target.value)}
                    placeholder="টাইম 1:05:26"
                    className="h-9 w-24 shrink-0 rounded-control border border-line bg-surface-raised px-2 text-center text-[11px] tabular-nums text-ink outline-none placeholder:text-ink-subtle focus:border-brand"
                    aria-label="টাইমকোড"
                  />
                  <input
                    type="text"
                    value={bookmarkNote}
                    onChange={(event) => setBookmarkNote(event.target.value)}
                    placeholder="বুকমার্ক নোট…"
                    maxLength={500}
                    className="h-9 min-w-0 flex-1 rounded-control border border-line bg-surface-raised px-3 text-[11px] text-ink outline-none placeholder:text-ink-subtle focus:border-brand"
                  />
                  <button type="button" onClick={submitBookmark} disabled={!bookmarkTime.trim()} className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-control bg-[#7c5cf6] text-white transition-colors hover:bg-[#8b5cf6] disabled:cursor-not-allowed disabled:opacity-40" aria-label="বুকমার্ক যোগ করুন">
                    <BookmarkIcon className="size-4" />
                  </button>
                </div>
              </div>
            ) : null}

            {/* -------- Copyright -------- */}
            {tab === 'copyright' && isTabVisible('copyright') ? (
              <div className="space-y-2 rounded-lg border border-warning/30 bg-warning-soft/15 p-3.5 text-[11px] leading-relaxed text-ink-muted">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-[#ffd166]"><Copyright className="size-4" aria-hidden="true" /> Copyright notice</p>
                <p>এই লেশন ভিডিওটি সেরা (recorded) ব্যক্তিগত-ক্লাস কন্টেন্ট ({title || 'ভিডিও'})। শুধুমাত্র নিবন্ধিত কোর্স সদস্যদের জন্য। ইনভাইটেশন/সাবস্ক্রিপশন ছাড়া পুনঃপ্রকাশ, ক্যাপচার, বা শেয়ার করা কপিরাইট আইন লঙ্ঘন।</p>
                <p>BTL প্ল্যাটফর্মে কার্যকলাপ রেকর্ড (view/complete) হতে পারে — আপনার অনুমতি স্বয়ংক্রিয়।</p>
                <button
                  type="button"
                  onClick={toggleAck}
                  aria-pressed={acknowledged}
                  className={cn(
                    'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-control border px-3 text-[11px] font-semibold transition-colors',
                    acknowledged ? 'border-success/50 bg-success-soft/30 text-[#7ee2a0]' : 'border-brand/50 bg-brand-soft/15 text-[#8ab4f8] hover:border-brand',
                  )}
                >
                  {acknowledged ? '✓ Read & acknowledged' : 'নিশ্চিত করেন — পড়েছি'}
                </button>
              </div>
            ) : null}

            {/* -------- Resources -------- */}
            {tab === 'resources' && isTabVisible('resources') ? (
              attachments && attachments.length > 0 ? (
                <ul className="space-y-1.5">
                  {attachments.map((attachment) => (
                    <li key={`${attachment.name}-${attachment.size}`} className="flex items-center gap-3 rounded-lg border border-line/70 bg-surface-raised p-2">
                      {attachment.mimeType?.startsWith('application/pdf') ? (
                        <FileText className="size-5 shrink-0 text-[#ff9aa9]" aria-hidden="true" />
                      ) : (
                        <FileIcon className="size-5 shrink-0 text-ink-subtle" aria-hidden="true" />
                      )}
                      <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-ink" title={attachment.name}>{attachment.name}</span>
                      <span className="shrink-0 text-[10px] tabular-nums text-ink-subtle">{formatBytes(attachment.size)}</span>
                      {attachment.dataUrl ? (
                        <a href={attachment.dataUrl} download={attachment.name} className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-control border border-line px-2 text-[10px] font-semibold text-[#8ab4f8] transition-colors hover:border-brand" aria-label="ডাউনলোড">
                          <Download className="size-4" /> ফাইল
                        </a>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[11px] text-ink-subtle">এখনও কোনো রিসোর্স জোড়া নেই — creator এই লেসনে ফাইল যোগ করতে পারেন (Upload/Composer)।</p>
              )
            ) : null}

            {/* -------- AI Assistant (extractive, honest) -------- */}
            {tab === 'assistant' && isTabVisible('assistant') ? (
              <div className="space-y-2.5">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#c4b5fd]"><Sparkles className="size-4" aria-hidden="true" /> Learning Assistant <span className="text-[10px] font-normal text-ink-subtle">(লেশন টেক্সট থেকে উদ্ধৃত — বাইরের কোনো AI মডেল নয়)</span></p>
                <div className="flex flex-wrap gap-1.5">
                  {['Summarize this lesson', 'Explain this lesson in Bengali', 'Create 5 flashcards', 'Give me a quick quiz'].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => {
                        if (chip === 'Create 5 flashcards') {
                          setAnswer(cards.map((card, i) => `${i + 1}. ${card.front} → ${card.back}`).join('\n\n') || 'এই লেসনে যথেষ্ট টেক্সট নেই।')
                        } else if (chip === 'Give me a quick quiz') {
                          setTab('quiz')
                        } else {
                          setAnswer(summarize(source, 3))
                        }
                      }}
                      className="cursor-pointer rounded-full border border-[#8b5cf6]/40 bg-[#7c5cf6]/10 px-2.5 py-1 text-[10px] font-semibold text-[#c4b5fd] transition-colors hover:border-[#8b5cf6]"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={(event) => { if (event.key === 'Enter') ask() }}
                    placeholder="Ask about this lesson…"
                    className="h-9 min-w-0 flex-1 rounded-control border border-line bg-surface-raised px-3 text-[11px] text-ink outline-none placeholder:text-ink-subtle focus:border-brand"
                    aria-label="প্রশ্ন"
                  />
                  <button type="button" onClick={ask} className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-control bg-[#7c5cf6] text-white transition-colors hover:bg-[#8b5cf6]" aria-label="প্রশ্ন করুন">
                    <Send className="size-4" />
                  </button>
                </div>
                {answer ? (
                  <div className="rounded-lg border border-[#8b5cf6]/30 bg-[#7c5cf6]/5 p-3 text-[11px] leading-relaxed text-ink">
                    <p className="whitespace-pre-wrap">{answer}</p>
                    <p className="mt-2 border-t border-line/50 pt-1.5 text-[9px] text-ink-subtle">উৎস: {sourceStats(source)}</p>
                  </div>
                ) : (
                  <p className="text-[10px] text-ink-subtle">উত্তর শুধুমাত্র এই পোস্টের টেক্সট থেকে তৈরি হবে — তৈরি কোনো তথ্য নয়; লগ/অডিও শোনে না।</p>
                )}
              </div>
            ) : null}

            {/* -------- Quiz -------- */}
            {tab === 'quiz' && isTabVisible('quiz') ? (
              <div className="space-y-2.5">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#c4b5fd]"><ListChecks className="size-4" aria-hidden="true" /> Quick self-check <span className="text-[10px] font-normal text-ink-subtle">(৩টি খোলা প্রশ্ন — নিজে যাচাই)</span></p>
                {questions.length === 0 ? (
                  <p className="text-[11px] text-ink-subtle">দ্রুত যাচাইয়ের জন্য টেক্সট দরকার — এই লেসনে টেক্সট নেই।</p>
                ) : (
                  <ol className="space-y-2">
                    {questions.map((item, index) => (
                      <li key={index} className="rounded-lg border border-line/70 bg-surface-raised p-2.5">
                        <p className="text-[11px] font-semibold text-ink">{index + 1}. {item.question}</p>
                        {quizReveal[index] ? (
                          <p className="mt-1.5 rounded-md bg-black/40 p-2 text-[10px] leading-relaxed text-ink-muted">উত্তর ইঙ্গিত: {item.hint}</p>
                        ) : null}
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <button type="button" className="cursor-pointer rounded-full border border-line px-2 py-0.5 text-[10px] font-semibold text-ink-muted hover:border-brand hover:text-ink" onClick={() => setQuizReveal((s) => ({ ...s, [index]: !s[index] }))}>
                            {quizReveal[index] ? 'উত্তর লুকান' : 'উত্তর ইঙ্গিত'}
                          </button>
                          <button type="button" className={cn('cursor-pointer rounded-full border px-2 py-0.5 text-[10px] font-semibold', quizRemembered[index] ? 'border-success/50 bg-success-soft/30 text-[#7ee2a0]' : 'border-line text-ink-muted hover:border-brand hover:text-ink')} onClick={() => setQuizRemembered((s) => ({ ...s, [index]: !s[index] }))}>
                            মনে আছে ✓
                          </button>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
                {questions.length > 0 ? (
                  <p className="text-right text-[11px] font-semibold tabular-nums text-[#c4b5fd]">{remembered}/{questions.length} মনে আছে</p>
                ) : null}
              </div>
            ) : null}

            {/* -------- Discussion -------- */}
            {tab === 'discussion' ? (
              <CommentSection postId={postId} visibility={visibility} onChanged={onCommentsChanged} />
            ) : null}
          </div>
    </div>
  )
}

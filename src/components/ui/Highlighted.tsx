/*
 * Render text with case-insensitive query matches wrapped in <mark>.
 * Shared between the feed (PostCard) and the global search dropdown.
 */
import { splitByQuery } from '@/lib/utils'

export function Highlighted({ text, query }: { text: string; query?: string }) {
  return (
    <>
      {splitByQuery(text, query).map((part, index) =>
        part.match ? (
          <mark
            key={index}
            className="rounded-sm bg-[#ffd166]/25 px-0.5 text-inherit"
          >
            {part.text}
          </mark>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </>
  )
}

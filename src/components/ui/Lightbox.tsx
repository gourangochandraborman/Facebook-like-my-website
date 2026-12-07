import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Lightbox({
  images,
  alts,
  index,
  onClose,
  onIndexChange,
}: {
  images: string[]
  /** Per-image alt text — falls back to `ছবি N`. */
  alts?: string[]
  index: number | null
  onClose: () => void
  onIndexChange: (index: number) => void
}) {
  const [zoomed, setZoomed] = useState(false)

  useEffect(() => {
    setZoomed(false)
  }, [index])

  useEffect(() => {
    if (index === null) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowLeft') onIndexChange((index + images.length - 1) % images.length)
      if (event.key === 'ArrowRight') onIndexChange((index + 1) % images.length)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [index, images.length, onClose, onIndexChange])

  const toggleZoom = useCallback(() => setZoomed((z) => !z), [])

  if (index === null || !images[index]) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ইমেজ ভিউয়ার"
      className="fixed inset-0 z-[60] flex flex-col bg-black/90 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <p className="text-xs text-white/70">
          {index + 1} / {images.length}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              toggleZoom()
            }}
            aria-label={zoomed ? 'ছোট করুন' : 'জুম করুন'}
            className="cursor-pointer rounded-lg p-2 text-white/80 transition-colors hover:bg-white/10 hover:text-white"
          >
            {zoomed ? <Minimize2 className="size-5" /> : <Maximize2 className="size-5" />}
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              onClose()
            }}
            aria-label="বন্ধ করুন"
            className="cursor-pointer rounded-lg p-2 text-white/80 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="size-6" />
          </button>
        </div>
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-auto p-4">
        {images.length > 1 ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              onIndexChange((index + images.length - 1) % images.length)
            }}
            aria-label="পূর্ববর্তী ছবি"
            className="absolute left-4 cursor-pointer rounded-full bg-white/10 p-2.5 text-white transition-colors hover:bg-white/20"
          >
            <ChevronLeft className="size-6" />
          </button>
        ) : null}

        <img
          src={images[index]}
          alt={alts?.[index]?.trim() || `ছবি ${index + 1}`}
          onClick={(event) => event.stopPropagation()}
          className={cn(
            'select-none rounded-lg transition-all duration-300',
            zoomed ? 'max-h-none max-w-none' : 'max-h-full max-w-full',
          )}
        />

        {images.length > 1 ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              onIndexChange((index + 1) % images.length)
            }}
            aria-label="পরবর্তী ছবি"
            className="absolute right-4 cursor-pointer rounded-full bg-white/10 p-2.5 text-white transition-colors hover:bg-white/20"
          >
            <ChevronRight className="size-6" />
          </button>
        ) : null}
      </div>

      {images.length > 1 ? (
        <div className="mx-auto flex max-w-full gap-2 overflow-x-auto border-t border-white/10 p-3">
          {images.map((src, i) => (
            <button
              key={i}
              type="button"
              onClick={(event) => {
                event.stopPropagation()
                onIndexChange(i)
              }}
              aria-label={`ছবি ${i + 1} দেখুন`}
              className={cn(
                'size-16 shrink-0 cursor-pointer overflow-hidden rounded-lg border transition-opacity',
                i === index ? 'border-white opacity-100' : 'border-transparent opacity-60 hover:opacity-100',
              )}
            >
              <img src={src} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

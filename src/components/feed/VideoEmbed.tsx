/*
 * §17 addendum — in-feed video rendering (visual only).
 * The feed stays a standard post list: video posts render as a static,
 * clickable poster — no inline player, no lesson tools. Clicking the
 * poster opens the Course Player page (/lesson/:postId), where the
 * video and all lesson tools live.
 *
 * Players on the Course Player page are BTL-skinned end-to-end:
 *   - direct / uploaded media  → <OwnPlayer> (native <video>)
 *   - YouTube page links       → <YouTubeOwnPlayer> — the official IFrame
 *     Player API with controls=0&modestbranding=1&rel=0&iv_load_policy=3
 *     so the YouTube interface (title bar, settings, share, logo links)
 *     never renders; BTL's own control bar drives playback instead.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Captions,
  Maximize,
  MonitorPlay,
  Pause,
  Play,
  PictureInPicture2,
  RectangleHorizontal,
  Repeat,
  RotateCcw,
  RotateCw,
  Settings,
  SquareArrowOutUpRight,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { PostVideo } from '@/types'

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return ''
  const s = Math.floor(seconds)
  const minutes = Math.floor(s / 60)
  const rest = s % 60
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60)
    return `${hours}:${String(minutes % 60).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
  }
  return `${minutes}:${String(rest).padStart(2, '0')}`
}

/* ─────────────────────────────────────────────────────────────
 * Shared skin pieces (matching the lesson-player design):
 * near-black stage, purple/pink gradient progress line, big
 * gradient play button, bottom control bar.
 * ───────────────────────────────────────────────────────────── */

const STAGE_CLASS =
  'btl-stage-fit group relative aspect-video w-full overflow-hidden rounded-2xl border border-[#8b5cf6]/30 bg-[#07070f] shadow-[0_0_90px_-24px_rgba(139,92,246,0.55)] outline-none focus-visible:ring-2 focus-visible:ring-[#a78bfa]'

const STAGE_GLOW =
  'bg-[radial-gradient(ellipse_60%_65%_at_50%_42%,rgba(139,92,246,0.22),transparent_72%),radial-gradient(ellipse_45%_50%_at_85%_110%,rgba(34,211,238,0.12),transparent_70%)]'

function BigPlayButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="absolute left-1/2 top-1/2 z-20 grid size-[4.5rem] -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-gradient-to-br from-[#8b5cf6] via-[#a855f7] to-[#d946ef] text-white shadow-[0_0_45px_rgba(168,85,247,0.65)] ring-4 ring-[#a855f7]/25 transition-transform duration-200 hover:scale-110 sm:size-20"
    >
      <Play className="ml-1 size-8 fill-white sm:size-9" />
    </button>
  )
}

function ProgressTrack({
  progress,
  duration,
  current,
  onSeekRatio,
}: {
  progress: number
  duration: number
  current: number
  onSeekRatio: (ratio: number) => void
}) {
  const handleSeek = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const ratio = rect.width > 0 ? Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)) : 0
    onSeekRatio(ratio)
  }
  return (
    <div
      role="slider"
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={Math.floor(duration) || 0}
      aria-valuenow={Math.floor(current)}
      tabIndex={0}
      onClick={handleSeek}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') onSeekRatio(Math.min(1, (current + 10) / Math.max(1, duration)))
        else if (event.key === 'ArrowLeft') onSeekRatio(Math.max(0, (current - 10) / Math.max(1, duration)))
      }}
      className="absolute inset-x-0 bottom-0 z-30 h-1.5 w-full cursor-pointer bg-white/10"
    >
      <div
        className="h-full bg-gradient-to-r from-[#d946ef] via-[#a855f7] to-[#8b5cf6] shadow-[0_0_14px_rgba(217,70,239,0.8)]"
        style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
      />
    </div>
  )
}

interface ControlBarProps {
  playing: boolean
  onToggle: () => void
  current: number
  duration: number
  /** 0–100 */
  volume: number
  onVolumeChange: (value: number) => void
  muted: boolean
  onToggleMute: () => void
  loop: boolean
  onToggleLoop: () => void
  rate: number
  onRateChange: (rate: number) => void
  onBack10: () => void
  onFwd10: () => void
  onFullscreen: () => void
  popout: boolean
  onTogglePopout: () => void
  /** OS-level picture-in-picture (native / Document PiP) */
  onToggleOsPip: () => void
  theater?: boolean
  onToggleTheater?: () => void
  settingsOpen: boolean
  onToggleSettings: () => void
}

function ControlBar({
  playing,
  onToggle,
  current,
  duration,
  volume,
  onVolumeChange,
  muted,
  onToggleMute,
  loop,
  onToggleLoop,
  rate,
  onRateChange,
  onBack10,
  onFwd10,
  onFullscreen,
  popout,
  onTogglePopout,
  onToggleOsPip,
  theater,
  onToggleTheater,
  settingsOpen,
  onToggleSettings,
}: ControlBarProps) {
  const iconButton =
    'grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-white/85 transition-colors hover:bg-white/10 hover:text-white'
  const cycleActive = 'text-[#d8b4fe] bg-[#a855f7]/20'
  const speeds = [0.5, 1, 1.25, 1.5, 2] as const
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/40 to-transparent px-2 pb-2.5 pt-7 sm:px-3">
      {/* ─── Settings screen popover ─── */}
      {settingsOpen ? (
        <div className="pointer-events-auto absolute bottom-16 right-2 z-30 w-64 overflow-hidden rounded-xl border border-[#8b5cf6]/35 bg-[#12121c]/97 shadow-[0_18px_50px_-10px_rgba(0,0,0,0.75)] backdrop-blur">
          <div className="flex items-center justify-between border-b border-white/5 px-3 py-2">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#c4b5fd]">Settings</p>
            <button type="button" onClick={onToggleSettings} aria-label="Settings বন্ধ করুন" className="grid size-6 cursor-pointer place-items-center rounded-md text-white/50 transition-colors hover:text-white">
              <X className="size-4" />
            </button>
          </div>
          {/* Playback speed */}
          <div className="border-b border-white/5 px-3 py-2.5">
            <p className="mb-1.5 text-[9px] font-bold uppercase tracking-widest text-white/40">Playback speed</p>
            <div className="flex flex-wrap gap-1.5">
              {speeds.map((speed) => (
                <button
                  key={speed}
                  type="button"
                  onClick={() => onRateChange(speed)}
                  aria-pressed={rate === speed}
                  className={cn(
                    'h-7 cursor-pointer rounded-md border px-2 text-[10.5px] font-semibold tabular-nums transition-all duration-150',
                    rate === speed
                      ? 'border-[#a855f7]/70 bg-[#a855f7]/25 text-[#e9d5ff]'
                      : 'border-white/10 text-white/60 hover:border-white/25 hover:text-white',
                  )}
                >
                  {speed}×
                </button>
              ))}
            </div>
          </div>
          {/* Loop + Theater toggles */}
          <div className="border-b border-white/5 px-3 py-2">
            <button
              type="button"
              role="switch"
              aria-checked={loop}
              onClick={onToggleLoop}
              className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-1.5 py-2 text-left transition-colors hover:bg-white/5"
            >
              <span className="flex items-center gap-2 text-[11px] font-semibold text-white/80">
                <Repeat className={cn('size-4', loop ? 'text-[#d8b4fe]' : 'text-white/40')} aria-hidden="true" />
                Loop
              </span>
              <span className={cn('h-4.5 w-8 rounded-full border transition-colors', loop ? 'border-[#a855f7]/70 bg-[#a855f7]' : 'border-white/15 bg-white/10')}>
                <span className={cn('mt-0.5 block size-3.5 rounded-full bg-white shadow transition-transform', loop ? 'translate-x-4' : 'translate-x-0.5')} />
              </span>
            </button>
            {onToggleTheater ? (
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(theater)}
                onClick={onToggleTheater}
                className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-1.5 py-2 text-left transition-colors hover:bg-white/5"
              >
                <span className="flex items-center gap-2 text-[11px] font-semibold text-white/80">
                  <RectangleHorizontal className={cn('size-4', theater ? 'text-[#d8b4fe]' : 'text-white/40')} aria-hidden="true" />
                  Theater mode
                </span>
                <span className={cn('h-4.5 w-8 rounded-full border transition-colors', theater ? 'border-[#a855f7]/70 bg-[#a855f7]' : 'border-white/15 bg-white/10')}>
                  <span className={cn('mt-0.5 block size-3.5 rounded-full bg-white shadow transition-transform', theater ? 'translate-x-4' : 'translate-x-0.5')} />
                </span>
              </button>
            ) : null}
          </div>
          {/* Captions (honest: not wired yet) */}
          <div className="px-3 py-2.5">
            <div className="flex items-center justify-between gap-2 rounded-md px-1.5 py-1">
              <span className="flex items-center gap-2 text-[11px] font-semibold text-white/40">
                <Captions className="size-4 text-white/30" aria-hidden="true" /> Captions / Subtitles
              </span>
              <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[8.5px] font-bold uppercase tracking-wider text-white/35">শীঘ্রই</span>
            </div>
            <p className="mt-1.5 border-t border-white/5 pt-1.5 text-center text-[8.5px] text-white/30">BTL Player · সাউন্ড, ক্যাপশন ও থিয়েটার আমাদের নিয়ন্ত্রণে</p>
          </div>
        </div>
      ) : null}

      <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5">
        {/* ─── Left: play / ±10s / timecode ─── */}
        <button type="button" onClick={onToggle} aria-label={playing ? 'Pause' : 'Play'} className={iconButton}>
          {playing ? <Pause className="size-5 fill-white" /> : <Play className="ml-0.5 size-5 fill-white" />}
        </button>
        <button type="button" onClick={onBack10} aria-label="১০ সেকেন্ড পিছিয়ে" title="১০ সেকেন্ড পিছিয়ে" className={iconButton}>
          <RotateCcw className="size-4" />
        </button>
        <button type="button" onClick={onFwd10} aria-label="১০ সেকেন্ড সামনে" title="১০ সেকেন্ড সামনে" className={iconButton}>
          <RotateCw className="size-4" />
        </button>
        <span className="min-w-[96px] text-[11px] font-medium tabular-nums text-white/90">
          {formatClock(current)} <span className="text-white/35">/</span> {formatClock(duration)}
        </span>
        {/* ─── Volume: icon + slider ─── */}
        <button type="button" onClick={onToggleMute} className={cn(iconButton, 'max-sm:hidden')} aria-label={muted || volume === 0 ? 'Unmute' : 'Mute'}>
          {muted || volume === 0 ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
        </button>
        <input
          type="range"
          min={0}
          max={100}
          step={2}
          value={muted ? 0 : volume}
          onChange={(event) => onVolumeChange(Number(event.target.value))}
          aria-label="Volume"
          title="Volume"
          className="h-1 w-20 cursor-pointer accent-[#a855f7] max-lg:hidden"
        />

        {/* ─── Right: loop · mini · pop-out · theater · settings · fullscreen ─── */}
        <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            onClick={onToggleLoop}
            aria-pressed={loop}
            aria-label={loop ? 'Loop বন্ধ করুন' : 'Loop চালু করুন'}
            title={loop ? 'Loop: on' : 'Loop: off'}
            className={cn(iconButton, 'max-md:hidden', loop && cycleActive)}
          >
            <Repeat className="size-4" />
          </button>
          <button
            type="button"
            onClick={onTogglePopout}
            aria-pressed={popout}
            aria-label={popout ? 'Mini player বন্ধ — মূল ভিউতে ফিরুন' : 'Mini player'}
            title={popout ? 'Mini player: on' : 'Mini player'}
            className={cn(iconButton, 'max-md:hidden', popout && cycleActive)}
          >
            <PictureInPicture2 className="size-4" />
          </button>
          <button
            type="button"
            onClick={onToggleOsPip}
            aria-label="Pop-out (OS window)"
            title="Pop-out — আলাদা উইন্ডোতে (সর্বত্র ওপরে ভাসমান)"
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-white/85 transition-colors hover:bg-white/10 hover:text-white max-lg:hidden"
          >
            <SquareArrowOutUpRight className="size-4" />
          </button>
          {onToggleTheater ? (
            <button
              type="button"
              onClick={onToggleTheater}
              aria-pressed={Boolean(theater)}
              aria-label={theater ? 'Theater mode বন্ধ' : 'Theater mode'}
              title={theater ? 'Theater mode: on' : 'Theater mode — পূর্ণ-প্রস্থ প্লেয়ার'}
              className={cn(iconButton, 'max-md:hidden', theater && cycleActive)}
            >
              <RectangleHorizontal className="size-4" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={onToggleSettings}
            aria-pressed={settingsOpen}
            aria-label="Settings"
            title="Settings — speed, loop, theater"
            className={cn(iconButton, settingsOpen && cycleActive)}
          >
            <Settings className="size-4" />
          </button>
          <button
            type="button"
            onClick={onFullscreen}
            aria-label="Fullscreen"
            title="Fullscreen"
            className={iconButton}
          >
            <Maximize className="size-5" />
          </button>
        </div>
      </div>
    </div>
  )
}

/** Lock the screen to landscape while our custom fullscreen view is active (mobile). */
async function lockLandscape() {
  try {
    await screen.orientation?.lock?.('landscape')
  } catch {
    /* iOS / desktop — lock unsupported; rotate freely instead */
  }
}
function unlockOrientation() {
  try {
    screen.orientation?.unlock?.()
  } catch {
    /* ignore */
  }
}

/** BTL own player — used on the Course Player page (not rendered in the feed). */
export function OwnPlayer({
  src,
  poster,
  autoplay = false,
  onEnded,
  theater,
  onToggleTheater,
}: {
  src: string
  poster?: string
  autoplay?: boolean
  onEnded?: () => void
  theater?: boolean
  onToggleTheater?: () => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(0)
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(80)
  const [loop, setLoop] = useState(false)
  const [rate, setRate] = useState(1)
  const [error, setError] = useState(false)
  const [needsGesture, setNeedsGesture] = useState(autoplay)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [popout, setPopout] = useState(false)
  const [popPos, setPopPos] = useState({ x: 0, y: 0 })
  const dragState = useRef<{ pointerId: number; startX: number; startY: number; baseX: number; baseY: number } | null>(null)

  const togglePlay = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) {
      void video.play().then(
        () => setPlaying(true),
        () => setError(true),
      )
    } else {
      video.pause()
      setPlaying(false)
    }
  }, [])

  useEffect(() => {
    if (!autoplay) return
    const video = videoRef.current
    if (video) {
      video.volume = volume / 100
      void video.play().then(
        () => setPlaying(true),
        () => {
          // Autoplay with sound blocked without a gesture — fall back to muted autoplay
          // so the video ALWAYS starts instantly; user taps 🔊 to hear it.
          video.muted = true
          setMuted(true)
          void video.play().then(
            () => setPlaying(true),
            () => setNeedsGesture(true),
          )
        },
      )
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoplay])

  useEffect(() => {
    const video = videoRef.current
    if (video) video.loop = loop
  }, [loop])

  const toggleLoop = useCallback(() => setLoop((value) => !value), [])

  const setRateAndApply = useCallback((next: number) => {
    setRate(next)
    const video = videoRef.current
    if (video) video.playbackRate = next
  }, [])

  const changeVolume = useCallback((value: number) => {
    setVolume(value)
    const video = videoRef.current
    if (video) {
      video.volume = value / 100
      if (value > 0 && video.muted) {
        video.muted = false
        setMuted(false)
      } else if (value === 0 && !video.muted) {
        video.muted = true
        setMuted(true)
      }
    }
  }, [])

  const toggleMute = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    video.muted = !video.muted
    setMuted(video.muted)
  }, [])

  const toggleNativePip = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    if (document.pictureInPictureElement === video) {
      void document.exitPictureInPicture().catch(() => undefined)
      return
    }
    void video.requestPictureInPicture().catch(() => {
      /* not supported / not allowed — silently keep inline */
    })
  }, [])

  const toggleFullscreen = () => {
    const wrap = wrapRef.current
    if (!wrap) return
    if (document.fullscreenElement) {
      void document.exitFullscreen()
      unlockOrientation()
    } else {
      void wrap
        .requestFullscreen()
        .then(() => lockLandscape())
        .catch(() => undefined)
    }
  }

  // If the user exits fullscreen via Esc/system, release the orientation lock too.
  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) unlockOrientation()
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  const seekToRatio = useCallback(
    (ratio: number) => {
      const video = videoRef.current
      if (!video || !duration) return
      video.currentTime = ratio * duration
      setCurrent(ratio * duration)
    },
    [duration],
  )

  const onHandlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!popout) return
    dragState.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      baseX: popPos.x,
      baseY: popPos.y,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const onHandlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragState.current
    if (!drag || drag.pointerId !== event.pointerId) return
    setPopPos({
      x: drag.baseX + (event.clientX - drag.startX),
      y: drag.baseY + (event.clientY - drag.startY),
    })
  }
  const onHandlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragState.current?.pointerId === event.pointerId) dragState.current = null
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const video = videoRef.current
    if (!video) return
    switch (event.key) {
      case ' ':
      case 'k':
        event.preventDefault()
        togglePlay()
        break
      case 'ArrowRight':
        video.currentTime = Math.min(duration, video.currentTime + 10)
        break
      case 'ArrowLeft':
        video.currentTime = Math.max(0, video.currentTime - 10)
        break
      case 'm':
        toggleMute()
        break
      case 'f':
        toggleFullscreen()
        break
      case 'l':
        toggleLoop()
        break
    }
  }

  if (error) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-2xl border border-[#8b5cf6]/30 bg-[#0b0b16] p-6 text-center">
        <p className="text-sm text-ink-muted">ভিডিওটি চালানো যাচ্ছে না (লিংক/নেটওয়ার্ক সমস্যা)।</p>
      </div>
    )
  }

  const progress = duration > 0 ? (current / duration) * 100 : 0

  return (
    <>
      {/* ─── Inline slot (hidden while in mini-player mode) ─── */}
      {popout ? (
        <button
          type="button"
          onClick={() => setPopout(false)}
          className="flex aspect-video w-full cursor-pointer items-center justify-center gap-3 rounded-2xl border border-dashed border-[#8b5cf6]/40 bg-[#0b0b16] text-[#c4b5fd] transition-colors hover:border-[#8b5cf6]/70 hover:text-white"
          aria-label="মিনি প্লেয়ার থেকে ভিডিওটি মূল ভিউতে ফেরত আনুন"
        >
          <MonitorPlay className="size-6" aria-hidden="true" />
          <span className="text-xs font-semibold">ভিডিওটি মিনি প্লেয়ারে চলছে — এখানে ফিরে আসতে ক্লিক করুন</span>
        </button>
      ) : null}

      {/* ─── The player itself (fixed floating window in mini-player mode) ─── */}
      <div
        ref={wrapRef}
        role="region"
        aria-label="ভিডিও প্লেয়ার"
        tabIndex={0}
        onKeyDown={onKeyDown}
        style={popout ? { transform: `translate(${popPos.x}px, ${popPos.y}px)` } : undefined}
        className={
          popout
            ? 'fixed bottom-4 right-4 z-[80] w-[min(420px,calc(100vw-1.5rem))] cursor-default overflow-hidden rounded-xl border border-[#a855f7]/45 bg-black shadow-[0_0_45px_-10px_rgba(139,92,246,0.65)] outline-none'
            : STAGE_CLASS
        }
      >
        {/* Mini-player drag handle + close */}
        {popout ? (
          <div
            className="flex h-7 cursor-grab touch-none items-center gap-2 border-b border-white/8 bg-[#15151f] px-2 active:cursor-grabbing"
            onPointerDown={onHandlePointerDown}
            onPointerMove={onHandlePointerMove}
            onPointerUp={onHandlePointerUp}
            role="separator"
            aria-label="মিনি প্লেয়ার ড্র্যাগ করুন"
          >
            <span className="size-1.5 rounded-full bg-[#a855f7]" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-[9px] font-bold uppercase tracking-[0.18em] text-white/45">
              BTL · Mini Player
            </span>
            <button
              type="button"
              onClick={() => { setPopout(false); setPopPos({ x: 0, y: 0 }) }}
              aria-label="মিনি প্লেয়ার বন্ধ করুন — মূল ভিউতে"
              title="মূল ভিউতে ফিরুন"
              className="grid size-6 shrink-0 cursor-pointer place-items-center rounded text-white/55 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ) : null}

        {!playing ? <div aria-hidden="true" className={cn('pointer-events-none absolute inset-0', STAGE_GLOW)} /> : null}
        <video
          ref={videoRef}
          className="absolute inset-0 size-full object-contain"
          playsInline
          preload="metadata"
          poster={poster}
          src={src}
          onClick={togglePlay}
          onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime)}
          onDurationChange={(event) => setDuration(event.currentTarget.duration)}
          onEnded={() => {
            if (loop) {
              const video = videoRef.current
              if (video) {
                video.currentTime = 0
                void video.play()
                return
              }
            }
            setPlaying(false)
            onEnded?.()
          }}
          onError={() => setError(true)}
        >
          BTL video player — direct stream.
        </video>

        {!playing && !popout ? <BigPlayButton onClick={togglePlay} label="Play" /> : null}
        {needsGesture && !playing ? (
          <p className="pointer-events-none absolute left-1/2 top-5 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/70 px-3 py-1 text-[11px] text-white/85">
            Play বাটনে চাপুন
          </p>
        ) : null}

        <ControlBar
          playing={playing}
          onToggle={togglePlay}
          current={current}
          duration={duration}
          volume={volume}
          onVolumeChange={changeVolume}
          muted={muted}
          onToggleMute={toggleMute}
          loop={loop}
          onToggleLoop={toggleLoop}
          rate={rate}
          onRateChange={setRateAndApply}
          onBack10={() => {
            const video = videoRef.current
            if (video) video.currentTime = Math.max(0, video.currentTime - 10)
          }}
          onFwd10={() => {
            const video = videoRef.current
            if (video) video.currentTime = Math.min(duration, video.currentTime + 10)
          }}
          onFullscreen={toggleFullscreen}
          popout={popout}
          onTogglePopout={() => { setPopout((value) => !value); setPopPos({ x: 0, y: 0 }) }}
          onToggleOsPip={toggleNativePip}
          theater={theater}
          onToggleTheater={onToggleTheater}
          settingsOpen={settingsOpen}
          onToggleSettings={() => setSettingsOpen((value) => !value)}
        />
        <ProgressTrack progress={progress} duration={duration} current={current} onSeekRatio={seekToRatio} />
      </div>
    </>
  )
}

/* ─────────────────────────────────────────────────────────────
 * YouTube — official IFrame Player API, controls hidden.
 * controls=0 · modestbranding=1 · rel=0 · iv_load_policy=3
 * disablekb=1 · fs=0 · playsinline=1 → no title bar, no settings,
 * no share/logo links; BTL's own control bar drives playback.
 * ───────────────────────────────────────────────────────────── */

interface YTPlayerInstance {
  playVideo: () => void
  pauseVideo: () => void
  getCurrentTime: () => number
  getDuration: () => number
  seekTo: (seconds: number, allowSeekAhead: boolean) => void
  mute: () => void
  unMute: () => void
  isMuted: () => boolean
  setVolume: (volume: number) => void
  getVolume: () => number
  setPlaybackRate: (rate: number) => void
  getPlaybackRate: () => number
  getPlayerState: () => number
  destroy: () => void
}

interface YTNamespace {
  Player: new (
    elementId: string,
    options: {
      videoId: string
      playerVars?: Record<string, number | string>
      events?: {
        onReady?: () => void
        onStateChange?: (event: { data: number }) => void
        onError?: () => void
      }
    },
  ) => YTPlayerInstance
  PlayerState: { PLAYING: number; PAUSED: number; ENDED: number }
}

type YouTubeWindow = Window & {
  YT?: YTNamespace
  onYouTubeIframeAPIReady?: () => void
}

type DocumentPipWindow = Window & { close: () => void }

interface DocumentPictureInPicture {
  requestWindow(options: { width?: number; height?: number }): Promise<DocumentPipWindow>
}

const DEFAULT_VOLUME = 80

let ytApiPromise: Promise<YTNamespace> | null = null

/** Load the IFrame API exactly once; rejects after 10s so the UI can fall back honestly. */
function loadYouTubeApi(): Promise<YTNamespace> {
  const w = window as YouTubeWindow
  if (w.YT?.Player) return Promise.resolve(w.YT)
  if (ytApiPromise) return ytApiPromise
  ytApiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      ytApiPromise = null
      reject(new Error('YouTube API timeout'))
    }, 10_000)
    const previous = w.onYouTubeIframeAPIReady
    w.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout)
      previous?.()
      if (w.YT) resolve(w.YT)
      else reject(new Error('YouTube API unavailable'))
    }
    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    script.async = true
    script.onerror = () => {
      window.clearTimeout(timeout)
      ytApiPromise = null
      reject(new Error('YouTube API load failed'))
    }
    document.head.appendChild(script)
  })
  return ytApiPromise
}

/** Extract a YouTube video id from a watch/embed/shorts/youtu.be URL (any host alias). */
export function youtubeIdFor(video: PostVideo): string | null {
  try {
    const parsed = new URL(video.url)
    const host = parsed.hostname.toLowerCase().replace(/^(www\.|m\.|web\.)/, '')
    if (parsed.pathname === '/watch') return parsed.searchParams.get('v')
    const match = /^\/(shorts|embed|live|v)\/([\w-]{6,})/.exec(parsed.pathname)
    if (match) return match[2]
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0]
      return id && /^[\w-]{6,}$/.test(id) ? id : null
    }
    return null
  } catch {
    return null
  }
}

export function YouTubeOwnPlayer({
  video,
  autoplay = false,
  onEnded,
  theater,
  onToggleTheater,
}: {
  video: PostVideo
  autoplay?: boolean
  onEnded?: () => void
  theater?: boolean
  onToggleTheater?: () => void
}) {
  const onEndedRef = useRef(onEnded)
  useEffect(() => {
    onEndedRef.current = onEnded
  }, [onEnded])
  const wrapRef = useRef<HTMLDivElement>(null)
  const mountRef = useRef<HTMLDivElement>(null)
  const elementIdRef = useRef(`btl-yt-${Math.random().toString(36).slice(2)}`)
  const playerRef = useRef<YTPlayerInstance | null>(null)
  const loopRef = useRef(false)
  const [ready, setReady] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(0)
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(DEFAULT_VOLUME)
  const [loop, setLoop] = useState(false)
  const [rate, setRate] = useState(1)
  const [ended, setEnded] = useState(false)
  const [error, setError] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [popout, setPopout] = useState(false)
  const [popPos, setPopPos] = useState({ x: 0, y: 0 })
  const [pipHint, setPipHint] = useState(false)
  const [ytPaused, setYtPaused] = useState(true)
  const dragState = useRef<{ pointerId: number; startX: number; startY: number; baseX: number; baseY: number } | null>(null)

  const videoId = youtubeIdFor(video)

  const toggleLoop = useCallback(() => setLoop((value) => {
    loopRef.current = !value
    return !value
  }), [])

  useEffect(() => {
    loopRef.current = loop
  }, [loop])

  useEffect(() => {
    if (!videoId) {
      setError(true)
      return
    }
    let cancelled = false
    loadYouTubeApi()
      .then((YT) => {
        if (cancelled || !mountRef.current) return
        playerRef.current = new YT.Player(elementIdRef.current, {
          videoId,
          playerVars: {
            // Chrome-free embed: no title bar, no settings/share/logo row, no related links.
            controls: 0,
            modestbranding: 1,
            rel: 0,
            iv_load_policy: 3,
            disablekb: 1,
            fs: 0,
            playsinline: 1,
            // Ask YouTube not to auto-show caption tracks by default (undocumented, best-effort).
            cc_load_policy: 0,
            autoplay: autoplay ? 1 : 0,
            enablejsapi: 1,
          },
          events: {
            onReady: () => {
              if (cancelled) return
              setReady(true)
              setDuration(playerRef.current?.getDuration() ?? 0)
              playerRef.current?.setVolume(DEFAULT_VOLUME)
              if (autoplay) {
                // Unmuted autoplay is blocked by YouTube/Chrome without a gesture —
                // mute first so the video ALWAYS starts instantly; user taps 🔊 to hear it.
                playerRef.current?.mute()
                setMuted(true)
                playerRef.current?.playVideo()
              }
            },
            onStateChange: (event) => {
              const YTState = (window as YouTubeWindow).YT?.PlayerState
              if (!YTState) return
              if (event.data === YTState.PLAYING) {
                setPlaying(true)
                setEnded(false)
              } else if (event.data === YTState.PAUSED) {
                setPlaying(false)
              } else if (event.data === YTState.ENDED) {
                if (loopRef.current) {
                  playerRef.current?.seekTo(0, true)
                  playerRef.current?.playVideo()
                  return
                }
                setPlaying(false)
                setEnded(true)
                onEndedRef.current?.()
              }
            },
            onError: () => setError(true),
          },
        })
      })
      .catch(() => setError(true))
    return () => {
      cancelled = true
      try {
        playerRef.current?.destroy()
      } catch {
        /* already gone */
      }
      playerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId])

  // Poll time + real player state while mounted (the API has no timeupdate event).
  // We cross-check yt's own state AND whether the video is actually advancing,
  // so our cover re-appears the moment the video pauses/buffers/stalls —
  // YouTube's autoplay can stall indefinitely without firing events.
  const advanceRef = useRef({ t: 0, count: 0 })
  const [stalled, setStalled] = useState(true)
  useEffect(() => {
    if (!ready) return
    const timer = window.setInterval(() => {
      const player = playerRef.current
      if (!player) return
      const t = player.getCurrentTime() || 0
      setCurrent(t)
      const d = player.getDuration()
      if (Number.isFinite(d) && d > 0) setDuration(d)
      try {
        const s = player.getPlayerState()
        // YT: -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued.
        // Only 1 (actually playing) reveals the raw frame; everything else is covered.
        setYtPaused(s !== 1)
      } catch {
        /* player gone */
      }
      // Stall detection: if the clock hasn't advanced by >0.5s for ~2s, treat as stalled.
      const prev = advanceRef.current
      if (t > prev.t + 0.5) {
        advanceRef.current = { t, count: 0 }
        setStalled(false)
      } else {
        advanceRef.current = { t: prev.t, count: prev.count + 1 }
        if (prev.count + 1 >= 4) setStalled(true)
      }
    }, 500)
    return () => window.clearInterval(timer)
  }, [ready])

  const togglePlay = useCallback(() => {
    const player = playerRef.current
    if (!player) return
    if (playing) {
      player.pauseVideo()
    } else {
      player.playVideo()
      setEnded(false)
    }
  }, [playing])

  const seekToRatio = useCallback(
    (ratio: number) => {
      const player = playerRef.current
      const d = player?.getDuration() ?? duration
      if (!player || !d) return
      player.seekTo(ratio * d, true)
      setCurrent(ratio * d)
    },
    [duration],
  )

  const setRateAndApply = useCallback((next: number) => {
    setRate(next)
    playerRef.current?.setPlaybackRate(next)
  }, [])

  const changeVolume = useCallback((value: number) => {
    setVolume(value)
    const player = playerRef.current
    if (!player) return
    player.setVolume(value)
    if (value === 0) {
      player.mute()
      setMuted(true)
    } else if (player.isMuted()) {
      player.unMute()
      setMuted(false)
    }
  }, [])

  const toggleMute = useCallback(() => {
    const player = playerRef.current
    if (!player) return
    if (player.isMuted()) player.unMute()
    else player.mute()
    setMuted(player.isMuted())
  }, [])

  const toggleOsPip = useCallback(() => {
    const doc = document as Document & {
      pictureInPictureEnabled?: boolean
      pictureInPictureWindow?: DocumentPipWindow | null
    }
    const dp = (window as Window & { documentPictureInPicture?: DocumentPictureInPicture }).documentPictureInPicture
    if (dp?.requestWindow && doc.pictureInPictureEnabled !== false) {
      const startAt = Math.max(0, Math.floor(current))
      void dp
        .requestWindow({ width: 640, height: 360 })
        .then((pipWindow) => {
          const iframe = document.createElement('iframe')
          iframe.width = '100%'
          iframe.height = '100%'
          iframe.style.border = '0'
          iframe.allow =
            'accelerometer; autoplay; fullscreen; picture-in-picture; encrypted-media; gyroscope'
          iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId ?? '')}?autoplay=1&start=${startAt}&rel=0&modestbranding=1&controls=0`
          pipWindow.document.body.style.margin = '0'
          pipWindow.document.body.style.background = '#000'
          pipWindow.document.body.appendChild(iframe)
        })
        .catch(() => {
          setPipHint(true)
          window.setTimeout(() => setPipHint(false), 3200)
        })
      return
    }
    setPipHint(true)
    window.setTimeout(() => setPipHint(false), 3200)
  }, [current, videoId])

  const toggleFullscreen = () => {
    const wrap = wrapRef.current
    if (!wrap) return
    if (document.fullscreenElement) {
      void document.exitFullscreen()
      unlockOrientation()
    } else {
      void wrap
        .requestFullscreen()
        .then(() => lockLandscape())
        .catch(() => undefined)
    }
  }

  // If the user exits fullscreen via Esc/system, release the orientation lock too.
  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) unlockOrientation()
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  const seekBy = (delta: number) => {
    const player = playerRef.current
    if (!player) return
    const d = player.getDuration() || duration
    player.seekTo(Math.min(Math.max(0, player.getCurrentTime() + delta), d || 0), true)
  }

  const onHandlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!popout) return
    dragState.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      baseX: popPos.x,
      baseY: popPos.y,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const onHandlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragState.current
    if (!drag || drag.pointerId !== event.pointerId) return
    setPopPos({
      x: drag.baseX + (event.clientX - drag.startX),
      y: drag.baseY + (event.clientY - drag.startY),
    })
  }
  const onHandlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragState.current?.pointerId === event.pointerId) dragState.current = null
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case ' ':
      case 'k':
        event.preventDefault()
        togglePlay()
        break
      case 'ArrowRight':
        seekBy(10)
        break
      case 'ArrowLeft':
        seekBy(-10)
        break
      case 'm':
        toggleMute()
        break
      case 'f':
        toggleFullscreen()
        break
      case 'l':
        toggleLoop()
        break
    }
  }

  if (!videoId || error) {
    return (
      <div className="relative flex aspect-video w-full flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl border border-[#8b5cf6]/30 bg-[#0b0b16] p-6 text-center">
        {video.thumbnailUrl ? (
          <img src={video.thumbnailUrl} alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 size-full object-cover opacity-30" referrerPolicy="no-referrer" />
        ) : null}
        <p className="relative text-sm font-semibold text-white/90">ভিডিওটি চালানো যাচ্ছে না</p>
        <p className="relative max-w-md text-[11px] leading-relaxed text-white/60">
          নেটওয়ার্ক সমস্যা অথবা ভিডিওটি এম্বেডের জন্য উন্মুক্ত নয়। ইন্টারনেট সংযোগ ঠিক করে আবার চেষ্টা করুন।
        </p>
      </div>
    )
  }

  const progress = duration > 0 ? (current / duration) * 100 : 0
  // Cover hides the YouTube paused/stalled scrim; it fades immediately when playback starts.
  const showPoster = !playing || ytPaused || stalled

  return (
    <>
      {/* ─── Inline slot (hidden while in mini-player mode) ─── */}
      {popout ? (
        <button
          type="button"
          onClick={() => setPopout(false)}
          className="flex aspect-video w-full cursor-pointer items-center justify-center gap-3 rounded-2xl border border-dashed border-[#8b5cf6]/40 bg-[#0b0b16] text-[#c4b5fd] transition-colors hover:border-[#8b5cf6]/70 hover:text-white"
          aria-label="মিনি প্লেয়ার থেকে ভিডিওটি মূল ভিউতে ফেরত আনুন"
        >
          <MonitorPlay className="size-6" aria-hidden="true" />
          <span className="text-xs font-semibold">ভিডিওটি মিনি প্লেয়ারে চলছে — এখানে ফিরে আসতে ক্লিক করুন</span>
        </button>
      ) : null}

      <div
        ref={wrapRef}
        role="region"
        aria-label="ভিডিও প্লেয়ার"
        tabIndex={0}
        onKeyDown={onKeyDown}
        style={popout ? { transform: `translate(${popPos.x}px, ${popPos.y}px)` } : undefined}
        className={
          popout
            ? 'fixed bottom-4 right-4 z-[80] w-[min(420px,calc(100vw-1.5rem))] cursor-default overflow-hidden rounded-xl border border-[#a855f7]/45 bg-black shadow-[0_0_45px_-10px_rgba(139,92,246,0.65)] outline-none'
            : STAGE_CLASS
        }
      >
        {/* Mini-player drag handle + close */}
        {popout ? (
          <div
            className="flex h-7 cursor-grab touch-none items-center gap-2 border-b border-white/8 bg-[#15151f] px-2 active:cursor-grabbing"
            onPointerDown={onHandlePointerDown}
            onPointerMove={onHandlePointerMove}
            onPointerUp={onHandlePointerUp}
            role="separator"
            aria-label="মিনি প্লেয়ার ড্র্যাগ করুন"
          >
            <span className="size-1.5 rounded-full bg-[#a855f7]" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-[9px] font-bold uppercase tracking-[0.18em] text-white/45">
              BTL · Mini Player
            </span>
            <button
              type="button"
              onClick={() => { setPopout(false); setPopPos({ x: 0, y: 0 }) }}
              aria-label="মিনি প্লেয়ার বন্ধ করুন — মূল ভিউতে"
              title="মূল ভিউতে ফিরুন"
              className="grid size-6 shrink-0 cursor-pointer place-items-center rounded text-white/55 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ) : null}

        {/* Cover above the iframe — hides the YouTube paused scrim + start fade.
            Fades away immediately when playback begins. */}
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-0 z-[5] transition-opacity duration-500',
            STAGE_GLOW,
            showPoster ? 'opacity-100' : 'opacity-0',
          )}
        />
        {video.thumbnailUrl ? (
          <img
            src={video.thumbnailUrl}
            alt={video.title ?? 'Video thumbnail'}
            referrerPolicy="no-referrer"
            className={cn(
              'pointer-events-none absolute inset-0 z-[6] size-full object-cover brightness-[0.35] saturate-[0.7] transition-opacity duration-500',
              showPoster ? 'opacity-100' : 'opacity-0',
            )}
          />
        ) : null}
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-0 z-[7] bg-[#07070f]/75 transition-opacity duration-500',
            showPoster ? 'opacity-100' : 'opacity-0',
          )}
        />

        {/* YT.Player replaces this div with the iframe */}
        <div ref={mountRef} id={elementIdRef.current} className="absolute inset-0 z-[1] size-full [&>iframe]:size-full" />

        {/* Transparent click-catcher: routes taps to BTL's play/pause, never to YouTube chrome */}
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? 'Pause' : 'Play'}
          className="absolute inset-0 z-10 cursor-pointer bg-transparent"
        />

        {showPoster ? <BigPlayButton onClick={togglePlay} label={ended ? 'আবার দেখুন' : 'Play'} /> : null}
        {pipHint ? (
          <p className="pointer-events-none absolute bottom-16 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/85 px-3 py-1 text-[10px] text-white/85">
            Pop-out এই ব্রাউজারে সমর্থিত নয় — Mini Player ব্যবহার করুন
          </p>
        ) : null}

        <ControlBar
          playing={playing}
          onToggle={togglePlay}
          current={current}
          duration={duration}
          volume={volume}
          onVolumeChange={changeVolume}
          muted={muted}
          onToggleMute={toggleMute}
          loop={loop}
          onToggleLoop={toggleLoop}
          rate={rate}
          onRateChange={setRateAndApply}
          onBack10={() => seekBy(-10)}
          onFwd10={() => seekBy(10)}
          onFullscreen={toggleFullscreen}
          popout={popout}
          onTogglePopout={() => { setPopout((value) => !value); setPopPos({ x: 0, y: 0 }) }}
          onToggleOsPip={toggleOsPip}
          theater={theater}
          onToggleTheater={onToggleTheater}
          settingsOpen={settingsOpen}
          onToggleSettings={() => setSettingsOpen((value) => !value)}
        />
        <ProgressTrack progress={progress} duration={duration} current={current} onSeekRatio={seekToRatio} />
      </div>
    </>
  )
}

const PROVIDER_CHIP: Record<string, string> = {
  youtube: 'bg-red-600/90 text-white',
  facebook: 'bg-[#1877F2]/90 text-white',
  vimeo: 'bg-cyan-500/90 text-white',
  dailymotion: 'bg-sky-700/90 text-white',
  other: 'bg-zinc-700/90 text-white',
}

function providerName(video: PostVideo): string {
  if (video.providerName) return video.providerName
  switch (video.provider) {
    case 'youtube': return 'YouTube'
    case 'facebook': return 'Facebook'
    case 'vimeo': return 'Vimeo'
    case 'dailymotion': return 'Dailymotion'
    default: return (video.domain ?? 'Web').replace(/^(www\.)/, '')
  }
}

/** Feed visual: static poster card, whole click → Course Player. */
function PosterCard({ video, postId }: { video: PostVideo; postId: string }) {
  const navigate = useNavigate()
  const open = () => navigate(`/lesson/${postId}`)
  const isPlatform = video.provider === 'youtube' || video.provider === 'facebook' || video.provider === 'vimeo' || video.provider === 'dailymotion'
  const chip = isPlatform
    ? PROVIDER_CHIP[video.provider ?? 'other'] ?? 'bg-zinc-700/90 text-white'
    : 'bg-[#7c5cf6]/90 text-white'
  const label = isPlatform ? providerName(video) : 'VIDEO'
  const time = formatClock(video.durationSeconds ?? 0)
  return (
    <button
      type="button"
      onClick={open}
      aria-label={`${video.title ?? 'লেসন ভিডিও'} — লেশন পেজ খুলুন`}
      className="group relative block w-full cursor-pointer overflow-hidden border-b border-line/70 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8ab4f8]"
    >
      {video.thumbnailUrl ? (
        <img
          src={video.thumbnailUrl}
          alt={video.title ?? 'Video thumbnail'}
          className="aspect-video w-full object-cover"
          referrerPolicy="no-referrer"
          loading="lazy"
        />
      ) : (
        <div className="aspect-video w-full bg-gradient-to-br from-[#0b0b14] to-[#1b1430]" />
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/45" />
      <div className="pointer-events-none absolute left-3 top-3">
        <span className={cn('rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide', chip)}>{label}</span>
      </div>
      <div className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-1 text-[9px] font-semibold uppercase text-white/85 backdrop-blur-sm">
        <MonitorPlay className="size-3.5" /> Lesson
      </div>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="grid size-20 place-items-center rounded-full bg-gradient-to-br from-[#8b5cf6] via-[#a855f7] to-[#d946ef] text-white shadow-[0_0_45px_rgba(168,85,247,0.55)] ring-4 ring-[#a855f7]/25 transition-transform duration-200 group-hover:scale-110">
          <Play className="ml-1 size-9 fill-white" />
        </span>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 border-t border-white/10 bg-gradient-to-t from-black/95 to-transparent p-3.5">
        <p className="line-clamp-2 min-w-0 text-sm font-semibold text-white">{video.title ?? 'লেসন ভিডিও'}</p>
        {time ? <p className="shrink-0 text-[10px] tabular-nums text-white/75">{time}</p> : null}
      </div>
    </button>
  )
}

/** Top-level feed renderer — visual poster card only. */
export function VideoEmbed({ video, postId }: { video: PostVideo; postId?: string }) {
  if (!postId) return null
  return <PosterCard video={video} postId={postId} />
}

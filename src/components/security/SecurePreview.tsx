import { useState } from 'react'
import {
  Eye,
  FileImage,
  Lock,
  PlayCircle,
  ShieldCheck,
  Video,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

export function SecurePreview({
  label,
  fileName,
  kind = 'image',
  durationSeconds,
}: {
  label: string
  fileName?: string
  kind?: 'image' | 'video'
  durationSeconds?: number
}) {
  const [revealed, setRevealed] = useState(false)
  const Icon = kind === 'video' ? Video : FileImage

  return (
    <div className="overflow-hidden rounded-control border border-line/70 bg-canvas/50">
      <div className="flex items-center justify-between gap-3 border-b border-line/60 px-3 py-2.5">
        <span className="flex min-w-0 items-center gap-2 text-xs font-semibold text-ink">
          <Icon className="size-3.5 shrink-0 text-ink-subtle" />
          <span className="truncate">{label}</span>
        </span>
        <Badge tone="outline" className="shrink-0">
          <Lock className="size-3" /> Private
        </Badge>
      </div>

      <div className="p-3">
        {revealed ? (
          <div className="relative grid aspect-[16/10] place-items-center overflow-hidden rounded-lg border border-brand/30 bg-[radial-gradient(circle_at_30%_20%,#1d3a5f,#141517_70%)]">
            <span className="pointer-events-none absolute inset-0 grid -rotate-12 place-items-center text-2xl font-black tracking-[0.3em] text-white/10">
              DEMO PREVIEW
            </span>
            <div className="relative flex flex-col items-center gap-2 text-center">
              {kind === 'video' ? (
                <PlayCircle className="size-10 text-[#8ab4f8]" />
              ) : (
                <FileImage className="size-10 text-[#8ab4f8]" />
              )}
              <p className="text-xs font-semibold text-ink">
                {kind === 'video'
                  ? 'Secure video player'
                  : 'Secure document viewer'}
              </p>
              <p className="max-w-[16rem] text-[11px] leading-relaxed text-ink-muted">
                আসল ফাইল এখানে নেই — Supabase signed URL যুক্ত হলে এই জায়গায়
                অ্যাডমিন-অনলি প্রিভিউ দেখা যাবে।
              </p>
            </div>
          </div>
        ) : (
          <div className="grid aspect-[16/10] place-items-center rounded-lg border border-dashed border-line bg-canvas/40 text-center">
            <div>
              <span className="mx-auto grid size-10 place-items-center rounded-full bg-surface-hover text-ink-subtle">
                <Lock className="size-4" />
              </span>
              <p className="mt-2 text-xs font-medium text-ink-muted">
                সংবেদনশীল ফাইল লুকানো আছে
              </p>
              <p className="mt-0.5 text-[11px] text-ink-subtle">
                শুধু অনুমোদিত অ্যাডমিন প্রিভিউ করতে পারবেন
              </p>
            </div>
          </div>
        )}

        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-ink">
              {fileName || 'কোনো ফাইল সংযুক্ত নেই'}
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-subtle">
              <ShieldCheck className="size-3" />
              {kind === 'video'
                ? `${durationSeconds ?? 0} সেকেন্ড · signed URL`
                : 'signed URL · অ্যাডমিন-অনলি'}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRevealed((current) => !current)}
            className="shrink-0"
          >
            <Eye className="size-3.5" />
            {revealed ? 'লুকাও' : 'প্রিভিউ'}
          </Button>
        </div>
      </div>
    </div>
  )
}

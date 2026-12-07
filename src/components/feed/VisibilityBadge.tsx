import { Globe2, Link2, Lock, Target, Users } from 'lucide-react'
import { VISIBILITY_LABEL, type Visibility } from '@/types'

const visibilityIcon: Record<Visibility, typeof Globe2> = {
  public: Globe2,
  private: Lock,
  admin_only: Lock,
  paid_students: Users,
  users: Users,
  unlisted: Link2,
  selected_users: Target,
}

const VISIBILITY_HINT: Record<Visibility, string> = {
  public: 'সবাই দেখতে পাবে',
  private: 'শুধু নিজের রোল ও Admin',
  admin_only: 'শুধু Admin',
  paid_students: 'শুধু Paid Student + Admin',
  users: 'সাধারণ ইউজার + Admin',
  unlisted: 'শুধু লিংক থাকলে',
  selected_users: 'শুধু নির্দিষ্ট ইউজাররা',
}

export function VisibilityBadge({ visibility }: { visibility: Visibility }) {
  const Icon = visibilityIcon[visibility]
  return (
    <span
      className="inline-flex items-center gap-1 text-xs text-ink-subtle"
      title={`Visibility: ${VISIBILITY_LABEL[visibility]} — ${VISIBILITY_HINT[visibility]}`}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {VISIBILITY_LABEL[visibility]}
    </span>
  )
}

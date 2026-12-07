/**
 * Who-reacted list — Facebook-style (all + per-kind tabs). Shared by posts
 * (PostCard's reaction count button) and comments (CommentSection's reaction
 * chip button). Purely presentational — callers pass the attributed rows
 * (both record types are structurally compatible with `ViewerRow`).
 * A11y: tablist/tab/tabpanel semantics · arrow-key tab switching ·
 * Escape close with focus return (Modal) · focus trap (Modal).
 */
import { useMemo, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { REACTION_KINDS, REACTION_META, ROLE_LABEL, type ReactionKind, type Role } from '@/types'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/state'
import { Modal } from '@/components/ui/modal'
import { useAuth } from '@/context/AuthContext'
import { cn, formatCount, formatRelativeTime } from '@/lib/utils'

export interface ViewerRow {
  id: string
  userId: string
  userName: string
  userRole: Role
  kind: ReactionKind
  createdAt: string
}

export interface ReactionViewersModalProps {
  open: boolean
  onClose: () => void
  /** Card-level context, shown as the modal description (post title or a trimmed comment body). */
  targetLabel: string
  rows: ViewerRow[]
}

type Tab = 'all' | ReactionKind

export function ReactionViewersModal({
  open,
  onClose,
  targetLabel,
  rows,
}: ReactionViewersModalProps) {
  const [tab, setTab] = useState<Tab>('all')
  const { accounts } = useAuth()
  const identities = useMemo(
    () => new Map(accounts.map((account) => [account.id, account])),
    [accounts],
  )

  const countsByKind = useMemo(() => {
    const map = new Map<ReactionKind, number>()
    for (const row of rows) map.set(row.kind, (map.get(row.kind) ?? 0) + 1)
    return map
  }, [rows])

  const tabs = useMemo<Array<{ id: Tab; label: string; emoji?: string; count: number }>>(
    () => [
      { id: 'all', label: 'All', count: rows.length },
      ...REACTION_KINDS.filter((kind) => (countsByKind.get(kind) ?? 0) > 0).map((kind) => ({
        id: kind,
        label: REACTION_META[kind].label,
        emoji: REACTION_META[kind].emoji,
        count: countsByKind.get(kind) ?? 0,
      })),
    ],
    [rows.length, countsByKind],
  )

  const visibleRows = useMemo(
    () =>
      (tab === 'all' ? rows : rows.filter((row) => row.kind === tab))
        .slice()
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [rows, tab],
  )

  const activeTab = tabs.some((entry) => entry.id === tab) ? tab : 'all'

  const onTabKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const index = tabs.findIndex((entry) => entry.id === activeTab)
    if (index < 0) return
    let next = index
    if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length
    else if (event.key === 'ArrowRight') next = (index + 1) % tabs.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = tabs.length - 1
    setTab(tabs[next].id)
    const buttons = event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    buttons[next]?.focus()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="রিঅ্যাকশন সবাই"
      description={targetLabel}
      className="max-w-md"
    >
      <div
        role="tablist"
        aria-label="রিঅ্যাকশন ফিল্টার"
        aria-orientation="horizontal"
        onKeyDown={onTabKeyDown}
        className="scrollbar-none -mt-1 flex gap-1 overflow-x-auto border-b border-line/60 pb-2"
      >
        {tabs.map((entry) => {
          const selected = entry.id === activeTab
          return (
            <button
              key={entry.id}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="reaction-viewers-panel"
              id={`reaction-viewers-tab-${entry.id}`}
              onClick={() => setTab(entry.id)}
              className={cn(
                'flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
                selected
                  ? 'bg-brand-soft text-[#8ab4f8]'
                  : 'text-ink-muted hover:bg-surface-hover hover:text-ink',
              )}
            >
              {entry.emoji ? (
                <span aria-hidden="true" className="text-sm leading-none">
                  {entry.emoji}
                </span>
              ) : null}
              {entry.label}
              <span className="tabular-nums text-ink-subtle">{formatCount(entry.count)}</span>
            </button>
          )
        })}
      </div>

      <div
        role="tabpanel"
        id="reaction-viewers-panel"
        aria-labelledby={`reaction-viewers-tab-${activeTab}`}
        className="mt-2 max-h-80 overflow-y-auto"
      >
        {visibleRows.length === 0 ? (
          <EmptyState
            title="এখনো কোনো রিঅ্যাকশন নেই"
            body="কেউ রিঅ্যাকশন দিলে এখানে দেখা যাবে।"
            className="border-0 bg-transparent p-4"
          />
        ) : (
          <ul className="divide-y divide-line/60">
            {visibleRows.map((row) => {
              const meta = REACTION_META[row.kind]
              const identity = identities.get(row.userId)
              const name = identity?.name ?? row.userName
              const role = (identity?.role ?? row.userRole) as Role
              const avatarUrl = identity?.avatarUrl
              return (
                <li key={row.id} className="flex items-center gap-2.5 py-2">
                  <span
                    aria-hidden="true"
                    className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-surface-raised text-base leading-none"
                    title={`${meta.label} রিঅ্যাকশন`}
                  >
                    {meta.emoji}
                  </span>
                  <Avatar
                    name={name}
                    src={avatarUrl}
                    size="sm"
                    className="shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                      <span className="truncate">{name}</span>
                      <Badge
                        tone={
                          role === 'admin'
                            ? 'brand'
                            : role === 'paid_student'
                              ? 'success'
                              : 'neutral'
                        }
                      >
                        {ROLE_LABEL[role]}
                      </Badge>
                    </p>
                    <p className="mt-0.5 text-[10px] text-ink-subtle">
                      {formatRelativeTime(row.createdAt)}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Modal>
  )
}

export default ReactionViewersModal

import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import {
  Archive,
  Fingerprint,
  LockKeyhole,
  ScrollText,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/context/AuthContext'
import { cn } from '@/lib/utils'

const tabs = [
  {
    to: '/admin/security',
    end: true,
    label: 'Registration Gate',
    icon: LockKeyhole,
  },
  {
    to: '/admin/security/verification',
    label: 'Verification Queue',
    icon: UserCheck,
  },
  {
    to: '/admin/security/trust-vault',
    label: 'Trust-Draft Vault',
    icon: Archive,
  },
  {
    to: '/admin/security/audit',
    label: 'Security Log',
    icon: ScrollText,
  },
]

export function SecurityShell({
  title,
  description,
  actions,
  children,
}: {
  title: string
  description: string
  actions?: ReactNode
  children: ReactNode
}) {
  const { user, isOwner } = useAuth()

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-5">
        <section className="relative overflow-hidden rounded-card border border-line/70 bg-surface shadow-card">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-28 size-64 rounded-full bg-brand/15 blur-3xl"
          />
          <div className="relative p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8ab4f8]">
                  <Fingerprint className="size-3.5" />
                  BTLDiT Secure Access
                </p>
                <h1 className="mt-2 flex items-center gap-2 text-xl font-bold tracking-tight text-ink sm:text-2xl">
                  <ShieldCheck className="size-5 text-[#8ab4f8] sm:size-6" />
                  {title}
                </h1>
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-muted">
                  {description}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={isOwner ? 'brand' : 'warning'}>
                  {isOwner ? 'Owner access' : 'Limited admin'}
                </Badge>
                {user ? (
                  <Badge tone="outline">@{user.email.split('@')[0]}</Badge>
                ) : null}
                {actions}
              </div>
            </div>

            <nav
              className="mt-5 flex gap-1 overflow-x-auto border-t border-line/60 pt-4 scrollbar-none"
              aria-label="Security sections"
            >
              {tabs.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      'flex shrink-0 items-center gap-2 rounded-control px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-brand-soft text-[#8ab4f8]'
                        : 'text-ink-muted hover:bg-surface-hover hover:text-ink',
                    )
                  }
                >
                  <Icon className="size-4" />
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>
        </section>

        {children}
      </div>
    </AppShell>
  )
}

/*
 * 14_Admin_CMS.md §10 — Role Management (demo-grade).
 * The three live roles with an honest, app-accurate permission matrix
 * (what this build actually enforces — not aspirational marketing).
 * Custom roles are spec-Future and are marked Coming Soon.
 */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Check,
  Download,
  FolderLock,
  Minus,
  RotateCcw,
  ShieldCheck,
  Users,
  UserRound,
} from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ComingSoonPill } from '@/components/ui/coming-soon'
import { cn } from '@/lib/utils'
import { useAuth } from '@/context/AuthContext'
import { logSecurityEvent } from '@/lib/demo-store'
import { ROLE_LABEL, type Role } from '@/types'

type Perm = true | false | 'admin-only-heavy'
const yes = true
const no = false

/** §10 permission matrix — each row = capability, columns = role.
 *  `true` = allowed, `false` = denied. Curated from the actual app behaviour
 *  (visibility matrix, admin guards, comment/reaction permissions). */
const MATRIX: Array<{ module: string; admin: Perm; paid: Perm; user: Perm }> = [
  { module: 'ফিড পড়া (visibility rules)', admin: yes, paid: yes, user: yes },
  { module: 'পোস্ট লেখা', admin: yes, paid: yes, user: yes },
  { module: 'Paid-students audience পোস্ট', admin: yes, paid: yes, user: no },
  { module: 'admin_only audience পোস্ট', admin: yes, paid: no, user: no },
  { module: 'Pinned/Featured পতাকা', admin: yes, paid: no, user: no },
  { module: 'কমেন্ট লেখা/রিপ্লাই', admin: yes, paid: yes, user: yes },
  { module: 'Reaction দেওয়া', admin: yes, paid: yes, user: yes },
  { module: 'অন্যের কমেন্ট/পোস্ট মডারেট', admin: yes, paid: no, user: no },
  { module: 'Verification queue রিভিউ', admin: yes, paid: no, user: no },
  { module: 'সদস্য সাসপেন্ড/অ্যাক্টিভেট', admin: yes, paid: no, user: no },
  { module: 'রোল অ্যাসাইন', admin: yes, paid: no, user: no },
  { module: 'Admin CMS (ট্যাগ/ক্যাটাগরি/সেটিংস)', admin: yes, paid: no, user: no },
  { module: 'Activity Log দেখা', admin: yes, paid: no, user: no },
  { module: 'Broadcast নোটিফিকেশন', admin: yes, paid: no, user: no },
  { module: 'Analytics (aggregate-only)', admin: yes, paid: no, user: no },
]

/** §27 spec's permission categories mapped to what the demo enforces.
 *  Values: 'manage' = full admin control, 'use' = member-side access, '—' = none. */
const PERMISSION_CATEGORIES: Array<{
  name: string
  admin: 'manage' | 'use' | '—'
  paid: 'manage' | 'use' | '—'
  user: 'manage' | 'use' | '—'
}> = [
  { name: 'Dashboard', admin: 'manage', paid: 'use', user: 'use' },
  { name: 'Users', admin: 'manage', paid: '—', user: '—' },
  { name: 'Profiles', admin: 'manage', paid: 'use', user: 'use' },
  { name: 'Posts', admin: 'manage', paid: 'use', user: 'use' },
  { name: 'Comments', admin: 'manage', paid: 'use', user: 'use' },
  { name: 'Likes', admin: 'manage', paid: 'use', user: 'use' },
  { name: 'Notifications', admin: 'manage', paid: 'use', user: 'use' },
  { name: 'Search', admin: 'manage', paid: 'use', user: 'use' },
  { name: 'Categories', admin: 'manage', paid: 'use', user: 'use' },
  { name: 'Tags', admin: 'manage', paid: 'use', user: 'use' },
  { name: 'Media', admin: 'manage', paid: 'use', user: 'use' },
  { name: 'Reports', admin: 'manage', paid: 'use', user: 'use' },
  { name: 'Analytics', admin: 'manage', paid: '—', user: '—' },
  { name: 'Settings', admin: 'manage', paid: '—', user: '—' },
  { name: 'Security', admin: 'manage', paid: '—', user: '—' },
  { name: 'API', admin: 'manage', paid: '—', user: '—' },
  { name: 'Backups', admin: 'manage', paid: '—', user: '—' },
  { name: 'Activity Logs', admin: 'manage', paid: '—', user: '—' },
]

const ROLE_CARDS: Array<{
  role: Role
  icon: typeof Users
  tone: 'brand' | 'success' | 'neutral'
  points: string[]
}> = [
  {
    role: 'admin',
    icon: ShieldCheck,
    tone: 'brand',
    points: [
      'Control Center-এ সম্পূর্ণ অ্যাক্সেস (/admin)',
      'Verification queue + Trust-Draft vault + audit trail',
      'Post pin/feature/archive/soft-delete (restore সহ)',
      'ইউজার সাসপেন্ড/অ্যাক্টিভেট/রোল পরিবর্তন',
    ],
  },
  {
    role: 'paid_student',
    icon: Users,
    tone: 'success',
    points: [
      'BTLDiT পেইড কোহোর্ট — paid_students audience পোস্ট দেখতে পায়',
      'পোস্ট/কমেন্ট/রিঅ্যাকশন — সাধারণ ইউজারের মতোই',
      'Paid-cohort audience পোস্টে reply করতে পারে',
    ],
  },
  {
    role: 'user',
    icon: UserRound,
    tone: 'neutral',
    points: [
      'পাবলিক ফিড/পোস্ট/কমেন্ট পড়তে ও লিখতে পারে',
      'Own-role প্রাইভেট পোস্ট + unlisted পোস্ট দেখতে পায়',
      'নিজের কমেন্ট/রিঅ্যাকশন/সেভ পরিচালনা',
    ],
  },
]

export default function AdminRolesPage() {
  const { accounts, user } = useAuth()
  const [flash, setFlash] = useState<string | null>(null)

  const exportMatrix = () => {
    const escape = (value: string) => `"${value.replace(/"/g, '""')}"`
    const categoryRows = PERMISSION_CATEGORIES.map((category) =>
      ['category', category.name, category.admin, category.paid, category.user].map(escape).join(','),
    )
    const matrixRows = MATRIX.map((row) =>
      ['matrix', row.module, row.admin ? 'allow' : 'deny', row.paid ? 'allow' : 'deny', row.user ? 'allow' : 'deny']
        .map(escape)
        .join(','),
    )
    const csv = ['section,name,admin,paid_student,user', ...categoryRows, ...matrixRows].join('\r\n')
    const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `btl-permission-matrix-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
    setFlash('Permission Matrix CSV এক্সপোর্ট হয়েছে')
  }

  const resetPermissions = () => {
    // The demo matrix is a compile-time constant — resetting means re-asserting it.
    logSecurityEvent({
      action: 'permission_reset',
      detail: 'Role & permission matrix re-asserted from defaults (no-op — matrix is compile-time in demo)',
      actorId: user?.id,
      actorName: user?.name ?? 'Admin',
      tone: 'warning',
    })
    setFlash('Permissions defaults-এ reset হয়েছে (demo: matrix compile-time, action audit-logged)')
  }

  const counts = {
    admin: accounts.filter((a) => a.role === 'admin' && a.status === 'approved').length,
    paid_student: accounts.filter((a) => a.role === 'paid_student' && a.status === 'approved')
      .length,
    user: accounts.filter((a) => a.role === 'user' && a.status === 'approved').length,
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
            <ShieldCheck className="size-5 text-[#8ab4f8]" aria-hidden="true" />
            রোল ম্যানেজমেন্ট
          </h1>
          <p className="mt-1 text-xs text-ink-subtle">
            এই বিল্ডে তিনটি লাইভ রোল চলে — capability matrix বাস্তব enforced আচরণের
            আয়না (demo)। সব পরিবর্তন Security Center-এ লগ হয়।
          </p>
        </div>

        {/* Live role cards */}
        <div className="grid gap-3 sm:grid-cols-3">
          {ROLE_CARDS.map(({ role, icon: Icon, tone, points }) => (
            <Card key={role}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <Icon
                    className={cn(
                      'size-6',
                      role === 'admin'
                        ? 'text-[#8ab4f8]'
                        : role === 'paid_student'
                          ? 'text-[#7ee2a0]'
                          : 'text-ink-muted',
                    )}
                    aria-hidden="true"
                  />
                  <Badge tone={tone}>{counts[role]} জন</Badge>
                </div>
                <h2 className="mt-2 text-sm font-bold text-ink">{ROLE_LABEL[role]}</h2>
                <ul className="mt-2 space-y-1.5">
                  {points.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-1.5 text-[11px] leading-snug text-ink-muted"
                    >
                      <Check
                        className="mt-0.5 size-3 shrink-0 text-success"
                        aria-hidden="true"
                      />
                      {point}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Permission matrix */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <FolderLock className="size-4 text-[#8ab4f8]" aria-hidden="true" />
              পারমিশন ম্যাট্রিক্স
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto pt-2">
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="border-b border-line/70 text-[10px] uppercase tracking-wide text-ink-subtle">
                  <th scope="col" className="py-2 pr-3 font-medium">ক্ষমতা</th>
                  {ROLE_CARDS.map(({ role }) => (
                    <th key={role} className="px-3 py-2 text-center font-medium">
                      {ROLE_LABEL[role]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {MATRIX.map((row) => (
                  <tr key={row.module}>
                    <td className="py-2 pr-3 text-[11px] text-ink-muted">{row.module}</td>
                    {[row.admin, row.paid, row.user].map((perm, index) => (
                      <td key={index} className="px-3 py-2 text-center">
                        {perm ? (
                          <Check
                            className="mx-auto size-4 text-success"
                            aria-label="অনুমতি"
                          />
                        ) : (
                          <Minus
                            className="mx-auto size-4 text-ink-subtle/60"
                            aria-label="অনুমতি নেই"
                          />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-[10px] text-ink-subtle">
              অডিট: রোল পরিবর্তন/সাসপেন্ড/অ্যাসাইন সবই activity log-এ যায় —{' '}
              <Link to="/admin/security/audit" className="font-semibold text-[#8ab4f8] hover:underline">
                Security Center-এ দেখুন →
              </Link>
            </p>
          </CardContent>
        </Card>

        {/* §27 Permission Categories (spec map) + export/reset */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <FolderLock className="size-4 text-[#ffd166]" aria-hidden="true" />
              Permission Categories (spec §27) — Manage vs Use
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3">
            {flash ? (
              <p role="status" className="mb-3 rounded-control border border-success/40 bg-success-soft px-3 py-2 text-xs text-[#7ee2a0]">
                {flash}
              </p>
            ) : null}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-xs">
                <thead>
                  <tr className="border-b border-line/70 text-[10px] uppercase tracking-wide text-ink-subtle">
                    <th scope="col" className="py-2 pr-3 font-medium">Category</th>
                    {ROLE_CARDS.map(({ role }) => (
                      <th key={role} className="px-3 py-2 text-center font-medium">
                        {ROLE_LABEL[role]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {PERMISSION_CATEGORIES.map((category) => (
                    <tr key={category.name}>
                      <td className="py-1.5 pr-3 text-[11px] text-ink-muted">{category.name}</td>
                      {([category.admin, category.paid, category.user] as const).map((level, index) => (
                        <td
                          key={index}
                          className={cn(
                            'px-3 py-1.5 text-center text-[11px] font-semibold',
                            level === 'manage'
                              ? 'text-[#7ee2a0]'
                              : level === 'use'
                                ? 'text-[#8ab4f8]'
                                : 'text-ink-subtle/60',
                          )}
                        >
                          {level === 'manage' ? 'Manage' : level === 'use' ? 'Use' : '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line/60 pt-3">
              <Button size="sm" variant="outline" onClick={exportMatrix}>
                <Download className="size-4" /> Export Permission Matrix (CSV)
              </Button>
              <Button size="sm" variant="outline" onClick={resetPermissions}>
                <RotateCcw className="size-4" /> Reset Permissions
              </Button>
              <span className="inline-flex min-h-8 items-center gap-1.5 rounded-control border border-dashed border-line px-2.5 text-[10px] text-ink-subtle/80">
                Clone Permission Set <ComingSoonPill />
              </span>
              <span className="inline-flex min-h-8 items-center gap-1.5 rounded-control border border-dashed border-line px-2.5 text-[10px] text-ink-subtle/80">
                Assign / Remove Permission <ComingSoonPill />
              </span>
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-ink-subtle">
              Rules enforced: Least Privilege · Hierarchy (Admin › Paid Student › User) · Realtime
              permission sync — v1.1। এই demo-তে matrix = compile-time constant, enforcement client-side;
              assign/remove/clone needs a roles table (v1.1)।
            </p>
          </CardContent>
        </Card>

        {/* Role operations */}
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="text-xs font-semibold text-ink">রোল অ্যাসাইন</p>
              <p className="text-[11px] text-ink-subtle">
                একজন ইউজারের রোল বদলাতে{' '}
                <Link to="/admin/users" className="font-semibold text-[#8ab4f8] hover:underline">
                  Users ট্যাবে →
                </Link>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex min-h-8 items-center gap-1.5 rounded-control border border-dashed border-line px-2.5 text-[10px] text-ink-subtle/80">
                নতুন রোল তৈরি <ComingSoonPill />
              </span>
              <span className="inline-flex min-h-8 items-center gap-1.5 rounded-control border border-dashed border-line px-2.5 text-[10px] text-ink-subtle/80">
                Clone role <ComingSoonPill />
              </span>
              <span className="inline-flex min-h-8 items-center gap-1.5 rounded-control border border-dashed border-line px-2.5 text-[10px] text-ink-subtle/80">
                Moderator <ComingSoonPill />
              </span>
              <span className="inline-flex min-h-8 items-center gap-1.5 rounded-control border border-dashed border-line px-2.5 text-[10px] text-ink-subtle/80">
                Instructor <ComingSoonPill />
              </span>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-[10px] text-ink-subtle">
          Role hierarchy: Admin → Paid Student → User. সব permission
          validation অ্যাপ্লিকেশন-লেয়ারে enforced (demo data) — production-এ RLS-এ
          আরও কড়া হবে (v1.1 migration)।
        </p>
      </div>
    </AppShell>
  )
}

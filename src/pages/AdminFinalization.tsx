/*
 * 14_Admin_CMS.md Part 5 — CMS Integration & Finalization (§33–§42).
 * One consolidated surface for the "finalization" spec sections:
 *   §37 Future Enterprise Features — every planned feature, honestly marked
 *   §38 Accessibility — what this build actually has (verified/partial/CS)
 *   §39 Performance Rules — what's done, what's not
 *   §40 Acceptance Criteria — per-item honest status for THIS build
 *   §41 Related Documents — the doc set this module depends on
 *   §42 Document Status — spec complete ≠ implementation complete
 * §33–§36 are verified on their own pages (/admin, /admin/posts,
 * /admin/analytics, member app) and linked from here.
 */
import { Link } from 'react-router-dom'
import {
  Accessibility,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Layers,
  MinusCircle,
  Rocket,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ComingSoonPill } from '@/components/ui/coming-soon'

type Status = 'works' | 'partial' | 'soon'

const FUTURE_FEATURES: Array<{ group: string; items: Array<{ name: string; status: Status; note?: string }> }> = [
  {
    group: 'Advanced User Management',
    items: [
      { name: 'Custom Roles', status: 'soon', note: 'Roles compile-time in demo' },
      { name: 'Advanced Permission Groups', status: 'soon' },
      { name: 'Bulk User Operations', status: 'works', note: 'Bulk role change / notify / delete + bulk suspend/activate from Users page' },
      { name: 'Advanced Account Verification', status: 'partial', note: 'Demo: KYC checklist + Trust-Draft vault' },
      { name: 'Session Management', status: 'partial', note: 'Own-session terminate + force-logout-all broadcast (same-origin); per-user revoke = v1.1' },
    ],
  },
  {
    group: 'Advanced Content Management',
    items: [
      { name: 'Scheduled Posts', status: 'works', note: 'Composer schedule + auto-publish on AppShell timer' },
      { name: 'Content Approval Workflow', status: 'works', note: 'requirePostApproval gate + pending queue + approve/reject with notify' },
      { name: 'Post Templates', status: 'soon' },
      { name: 'Advanced Moderation Queue', status: 'partial', note: 'Demo: reports queue + verification + trust-vault' },
      { name: 'Content Version History', status: 'soon' },
    ],
  },
  {
    group: 'Advanced Analytics',
    items: [
      { name: 'Custom Reports', status: 'soon' },
      { name: 'Scheduled Reports', status: 'soon' },
      { name: 'Exportable Charts', status: 'partial', note: 'Demo: CSV exports (posts/users/tags/reports/matrix/config)' },
      { name: 'Learning Progress Analytics', status: 'soon' },
      { name: 'Engagement Forecasting', status: 'soon' },
    ],
  },
  {
    group: 'Team Collaboration',
    items: [
      { name: 'Moderator Role', status: 'soon' },
      { name: 'Instructor Role', status: 'soon' },
      { name: 'Team Workspaces', status: 'soon' },
      { name: 'Internal Admin Notes', status: 'soon' },
      { name: 'Task Assignment', status: 'soon' },
    ],
  },
  {
    group: 'AI Integration',
    items: [
      { name: 'AI-Assisted Content Moderation', status: 'soon' },
      { name: 'AI Search Assistant', status: 'soon' },
      { name: 'AI Analytics Summary', status: 'soon' },
      { name: 'AI-Powered Content Suggestions', status: 'soon' },
      { name: 'Automated Spam Detection', status: 'partial', note: 'Demo: spam.ts heuristics + reaction_blocked audit' },
    ],
  },
  {
    group: 'Enterprise Security',
    items: [
      { name: 'Two-Factor Authentication', status: 'soon' },
      { name: 'Advanced Audit Reports', status: 'partial', note: 'Demo: immutable log + CSV export' },
      { name: 'Session Revocation', status: 'partial', note: 'Own session + force-logout-all broadcast; per-user+Supabase revoke = v1.1' },
      { name: 'Security Alerts', status: 'partial', note: 'Demo: Security Center incident list' },
      { name: 'Configurable Data Retention', status: 'soon' },
    ],
  },
]

const A11Y_CHECKS: Array<{ item: string; status: Status; note?: string }> = [
  { item: 'Semantic HTML shell (header/nav/main/aside, lists, headings)', status: 'works' },
  { item: 'Keyboard navigation: Tab/Shift+Tab, Enter, Escape (modals/menus)', status: 'works' },
  { item: 'Visible focus indicators (global :focus-visible)', status: 'works' },
  { item: 'Skip-to-content link', status: 'works' },
  { item: 'prefers-reduced-motion support', status: 'works' },
  { item: 'Screen-reader live regions (role="status" toasts)', status: 'works' },
  { item: 'Accessible forms (label htmlFor, aria-describedby-ish hints)', status: 'works' },
  { item: 'Accessible dialogs (role="dialog", aria-label, Esc to close)', status: 'works' },
  { item: 'Accessible tables (scope="col" on header cells)', status: 'partial', note: 'Applied to admin tables this pass; full sweep not done' },
  { item: 'Icon-only buttons carry aria-label', status: 'partial', note: 'Sweep ongoing — most actions labeled' },
  { item: 'Sufficient color contrast (dark theme)', status: 'partial', note: 'Eyeballed; no formal contrast audit' },
  { item: 'Destructive actions have confirmation', status: 'works', note: 'Delete post/comment/report/broadcast all confirm' },
  { item: 'WCAG 2.2 AA', status: 'soon', note: 'Target, not audited — verified by smoke suites only' },
  { item: 'Focus return to trigger after modal close', status: 'soon', note: 'Custom modal lacks focus trap/return — v1.1' },
  { item: 'Important status never color-only', status: 'works', note: 'Icons + text labels everywhere' },
]

const PERFORMANCE_ITEMS: Array<{ item: string; status: Status; note?: string }> = [
  { item: 'Code splitting / lazy routes (React.lazy + Suspense)', status: 'works', note: '24 route chunks; main bundle 304→~253 KB' },
  { item: 'Reusable components (Card, Button, Badge, Modal…)', status: 'works' },
  { item: 'Memoized PostCard / CommentSection', status: 'works' },
  { item: 'Debounced search (150ms) & autosave (1.2s)', status: 'works' },
  { item: 'Pagination on admin tables (PAGE_SIZE = 10)', status: 'works' },
  { item: 'Image compression on upload (max 1600px, JPEG 0.72)', status: 'works' },
  { item: 'loading="lazy" on media grid images', status: 'works' },
  { item: 'Debounced/read-memoized localStorage reads', status: 'works', note: 'storage.ts process-level memo' },
  { item: 'Pagination instead of full-list loads', status: 'works', note: 'Feed PAGE_SIZE, admin tables' },
  { item: 'Appropriate indexes / FTS / GIN (Part 4 SQL)', status: 'soon', note: 'Written migration; unapplied (v1.1)' },
  { item: 'Table virtualization', status: 'soon' },
  { item: 'Total dataset caching / stale-while-revalidate', status: 'soon', note: 'Demo re-reads localStorage' },
  { item: 'Measured performance targets (no guarantees)', status: 'soon', note: 'No Lighthouse budgets — scripts only' },
]

const ACCEPTANCE_ITEMS: Array<{ section: string; item: string; status: Status; note?: string }> = [
  { section: 'Dashboard', item: 'Admin Dashboard সঠিক statistics দেখায়', status: 'works', note: 'All cards computed from live localStorage data' },
  { section: 'Dashboard', item: 'Dashboard widgets বাস্তব data ব্যবহার করে', status: 'works' },
  { section: 'Dashboard', item: 'Loading, Empty এবং Error state কাজ করে', status: 'partial', note: 'Empty/Error states present; skeleton on lazy chunks' },
  { section: 'Dashboard', item: 'Quick Actions permission অনুযায়ী প্রদর্শিত হয়', status: 'works', note: 'Admin-only section; 7 working actions' },
  { section: 'Feed Integration', item: 'Admin Post Management কাজ করে', status: 'works', note: 'pin/feature/archive/soft-delete/restore/edit, audit-logged' },
  { section: 'Feed Integration', item: 'Visibility rules অক্ষুণ্ণ থাকে', status: 'works', note: 'shared visibility matrix, canSeePost, admin picks audience' },
  { section: 'Feed Integration', item: 'Post update Feed-এ প্রতিফলিত হয়', status: 'works' },
  { section: 'Feed Integration', item: 'Soft delete ও restore সঠিকভাবে কাজ করে', status: 'works' },
  { section: 'Feed Integration', item: 'Moderation action audit log-এ সংরক্ষিত হয়', status: 'works' },
  { section: 'User Dashboard', item: 'Account status পরিবর্তন সঠিকভাবে প্রতিফলিত হয়', status: 'partial', note: 'Suspend blocks access at RequireAuth (client-side); banned concept N/A' },
  { section: 'User Dashboard', item: 'User নিজের অনুমোদিত data দেখতে পারে', status: 'works', note: '/profile + own posts list' },
  { section: 'User Dashboard', item: 'Unauthorized Dashboard Data access বন্ধ থাকে', status: 'partial', note: 'Client guards; devtools can read demo storage (honest)' },
  { section: 'User Dashboard', item: 'Permission পরিবর্তনের পরে access পুনরায় যাচাই হয়', status: 'works', note: 'Guards evaluate per render' },
  { section: 'Analytics', item: 'Analytics বাস্তব data থেকে তৈরি হয়', status: 'works' },
  { section: 'Analytics', item: 'Date এবং অন্যান্য filter সঠিকভাবে কাজ করে', status: 'works', note: '14/30/90-day chart filter + category/visibility/role dists' },
  { section: 'Analytics', item: 'Duplicate event গণনা এড়ানো হয়', status: 'works', note: 'createdAt-based, deleted excluded from live metrics' },
  { section: 'Analytics', item: 'Sensitive data অনুমোদন ছাড়া প্রকাশিত হয় না', status: 'works', note: 'Aggregate-only; no per-user reaction rows exist' },
  { section: 'Accessibility', item: 'Keyboard Navigation কাজ করে', status: 'works' },
  { section: 'Accessibility', item: 'Forms ও Dialog Accessible', status: 'partial', note: 'Labels/dialog roles ok; focus trap নেই' },
  { section: 'Accessibility', item: 'Focus Management সঠিক', status: 'soon', note: 'Focus return-to-trigger not wired' },
  { section: 'Accessibility', item: 'Contrast ও Screen Reader Support যাচাই হয়', status: 'partial', note: 'Eyeballed; smoke suites cover a11y heuristics' },
  { section: 'Performance', item: 'বড় dataset Pagination ব্যবহার করে', status: 'works' },
  { section: 'Performance', item: 'Database query Optimized', status: 'soon', note: 'N/A today; indexes written, not applied' },
  { section: 'Performance', item: 'Cache permission rules অক্ষুণ্ণ', status: 'partial', note: 'Admin re-reads on mount; no stale cross-user cache' },
  { section: 'Performance', item: 'Realtime failure-এ Fallback আছে', status: 'works', note: 'Realtime off; storage events + 30s poll are the fallback' },
  { section: 'Security', item: 'Admin CMS কেবল অনুমোদিত Admin access করতে পারে', status: 'works', note: 'RequireAuth adminOnly everywhere' },
  { section: 'Security', item: 'প্রতিটি sensitive action backend-এ যাচাই হয়', status: 'soon', note: 'Client guards only; server enforcement v1.1' },
  { section: 'Security', item: 'RLS ও permission rules কার্যকর', status: 'soon', note: 'RLS migration written; unapplied (v1.1)' },
  { section: 'Security', item: 'Destructive action-এর audit trail থাকে', status: 'works' },
  { section: 'Security', item: 'কোনো secret key client-side-এ প্রকাশিত নয়', status: 'works', note: 'No keys in client; env placeholders only' },
]

const RELATED_DOCS = [
  '00_Master_Project_Specification.md',
  '01_Project.md',
  '02_UI_Design_System.md',
  '03_Authentication.md',
  '04_Database.md',
  '05_Roles.md',
  '06_Facebook_Feed.md',
  '07_Post_Creation.md',
  '08_Rich_Text_Editor.md',
  '09_Visibility.md',
  '10_Comments.md',
  '11_Likes.md',
  '12_Notifications.md',
  '13_Search.md',
  '15_Student_Dashboard.md',
  '16_User_Profile.md',
  '17_Roadmap.md',
  '18_Testing.md',
  '19_Deployment.md',
  '20_Future_Features.md',
  '21_Changelog.md',
]

function StatusBadge({ status }: { status: Status }) {
  if (status === 'works') {
    return (
      <Badge tone="success" className="shrink-0">
        <CheckCircle2 className="size-3" aria-hidden="true" /> Demo
      </Badge>
    )
  }
  if (status === 'partial') {
    return (
      <Badge tone="warning" className="shrink-0">
        <MinusCircle className="size-3" aria-hidden="true" /> Partial
      </Badge>
    )
  }
  return <Badge tone="outline" className="shrink-0">Coming Soon</Badge>
}

const SECTION_LINKS = [
  { label: '§33 Dashboard', to: '/admin' },
  { label: '§34 Feed', to: '/admin/posts' },
  { label: '§35 User Dashboard', to: '/profile' },
  { label: '§36 Analytics', to: '/admin/analytics' },
]

export default function AdminFinalizationPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
            <ClipboardCheck className="size-5 text-[#8ab4f8]" aria-hidden="true" />
            CMS Finalization
          </h1>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-ink-subtle">
            14_Admin_CMS.md Part 5 — §33–§42 এর consolidated surface। যেটা demo-তে কাজ করে
            সেটা ✓ দিয়ে, অসম্পূর্ণ হলে Partial / Coming Soon। Spec Complete ≠ Production Ready।
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {SECTION_LINKS.map(({ label, to }) => (
              <Link
                key={to}
                to={to}
                className="inline-flex items-center gap-1 rounded-control border border-line px-2.5 py-1.5 text-[10px] font-semibold text-[#8ab4f8] transition-colors hover:border-brand/50 hover:text-ink"
              >
                {label} <ChevronRight className="size-3" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>

        {/* §37 Future Enterprise Features */}
        <section aria-labelledby="future-heading">
          <p id="future-heading" className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
            <Sparkles className="size-3.5 text-[#ffd166]" aria-hidden="true" /> §37 Future Enterprise Features — সব planned item, সবই দেখানো
          </p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {FUTURE_FEATURES.map(({ group, items }) => (
              <Card key={group}>
                <CardContent className="p-4">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-ink">
                    <Rocket className="size-4 text-[#ffd166]" aria-hidden="true" />
                    {group}
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {items.map((item) => (
                      <li key={item.name} className="flex items-start justify-between gap-2 border-t border-line/50 pt-1.5">
                        <div className="min-w-0">
                          <p className="text-[11px] leading-snug text-ink-muted">{item.name}</p>
                          {item.note ? (
                            <p className="mt-0.5 text-[9px] leading-snug text-ink-subtle">{item.note}</p>
                          ) : null}
                        </div>
                        <StatusBadge status={item.status} />
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          {/* §38 Accessibility */}
          <Card>
            <CardHeader>
              <CardTitle id="a11y-heading" className="flex items-center gap-2 text-sm">
                <Accessibility className="size-4 text-[#5eead4]" aria-hidden="true" />
                §38 Accessibility — honest status
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-line/60 pt-2">
              {A11Y_CHECKS.map((check) => (
                <div key={check.item} className="flex flex-wrap items-start justify-between gap-2 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] leading-snug text-ink-muted">{check.item}</p>
                    {check.note ? (
                      <p className="mt-0.5 text-[9px] leading-snug text-ink-subtle">{check.note}</p>
                    ) : null}
                  </div>
                  <StatusBadge status={check.status} />
                </div>
              ))}
            </CardContent>
          </Card>

          {/* §39 Performance */}
          <Card>
            <CardHeader>
              <CardTitle id="perf-heading" className="flex items-center gap-2 text-sm">
                <Zap className="size-4 text-[#ffd166]" aria-hidden="true" />
                §39 Performance Rules — honest status
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-line/60 pt-2">
              {PERFORMANCE_ITEMS.map((item) => (
                <div key={item.item} className="flex flex-wrap items-start justify-between gap-2 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] leading-snug text-ink-muted">{item.item}</p>
                    {item.note ? (
                      <p className="mt-0.5 text-[9px] leading-snug text-ink-subtle">{item.note}</p>
                    ) : null}
                  </div>
                  <StatusBadge status={item.status} />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* §40 Acceptance Criteria */}
        <Card>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-2 text-sm">
              <ShieldCheck className="size-4 text-success" aria-hidden="true" />
              §40 Acceptance Criteria — এই build-এর অবস্থা
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-2">
            {(['Dashboard', 'Feed Integration', 'User Dashboard', 'Analytics', 'Accessibility', 'Performance', 'Security'] as const).map((section) => (
              <div key={section} className="border-t border-line/60 pt-2 first:border-t-0 first:pt-0">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-ink-subtle">{section}</p>
                <ul className="divide-y divide-line/60">
                  {ACCEPTANCE_ITEMS.filter((item) => item.section === section).map((item, index) => (
                    <li key={index} className="flex flex-wrap items-start justify-between gap-2 py-1.5">
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] leading-snug text-ink-muted">{item.item}</p>
                        {item.note ? (
                          <p className="mt-0.5 text-[9px] leading-snug text-ink-subtle">{item.note}</p>
                        ) : null}
                      </div>
                      <StatusBadge status={item.status} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <p className="mt-3 rounded-control border border-warning/30 bg-warning-soft/10 px-3 py-2 text-[10px] leading-relaxed text-[#ffd166]">
              Completion Rule অনুসরণ: server-side enforcement (RLS) ও Formal WCAG/contrast audit
              ছাড়া Module-কে “Production Ready” বলা যাবে না। বর্তমানে সবই Demo-grade।
            </p>
          </CardContent>
        </Card>

        {/* §41 Related Documents */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Layers className="size-4 text-[#8ab4f8]" aria-hidden="true" />
              §41 Related Documents
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {RELATED_DOCS.map((doc) => (
                <p key={doc} className="flex items-center gap-1.5 truncate rounded px-1 py-0.5 text-[11px] text-ink-muted" title={doc}>
                  <FileText className="size-3 shrink-0 text-ink-subtle" aria-hidden="true" />
                  {doc}
                </p>
              ))}
            </div>
            <p className="mt-2 border-t border-line/60 pt-2 text-[10px] leading-relaxed text-ink-subtle">
              Dependency rules বজায়: Auth + Roles ছাড়া protected feature নেই · DB design (04) সকল CRUD-এর base ·
              Visibility (09) অতিক্রম করে কিছু প্রকাশ হয় না · Feed/Comments/Likes/Notifications contracts intact ·
              Search/Analytics permission-limited · Testing (18) ও Deployment (19) specs আলাদা।
            </p>
          </CardContent>
        </Card>

        {/* §42 Document Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <ClipboardCheck className="size-4 text-success" aria-hidden="true" />
              §42 Document Status
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto pt-2">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead>
                <tr className="border-b border-line/70 text-[10px] uppercase tracking-wide text-ink-subtle">
                  <th scope="col" className="py-2 pr-3 font-medium">Part</th>
                  <th scope="col" className="px-3 py-2 font-medium">Description</th>
                  <th scope="col" className="py-2 pl-3 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {[
                  ['Part 1', 'Admin CMS Foundation'],
                  ['Part 2', 'User & Content Management'],
                  ['Part 3', 'Media, Categories, Reports & Analytics'],
                  ['Part 4', 'Settings, Security & System Administration'],
                  ['Part 5', 'CMS Integration & Finalization'],
                ].map(([part, desc]) => (
                  <tr key={part}>
                    <td className="py-1.5 pr-3 font-semibold text-ink">{part}</td>
                    <td className="px-3 py-1.5 text-ink-muted">{desc}</td>
                    <td className="py-1.5 pl-3 text-right">
                      <Badge tone="success">Spec ✅ · Demo-grade implementation</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-3 space-y-1.5 text-[11px] leading-relaxed text-ink-muted">
              <p><strong className="text-ink">Specification:</strong> ✅ COMPLETE (Parts 1–5 all written)</p>
              <p><strong className="text-ink">Implementation:</strong> demo-grade, verified by smoke suites (`scripts/smoke-admin-cms-part1..5.mjs`)</p>
              <p><strong className="text-ink">Security Review:</strong> client-side guards only; RLS written-unapplied; server enforcement = v1.1</p>
              <p><strong className="text-ink">Production Readiness:</strong> not claimed — testing + security review + deployment verification বাকি</p>
            </div>
          </CardContent>
        </Card>

        <p className="flex flex-wrap items-center justify-center gap-2 pb-2 text-[10px] text-ink-subtle">
          <ComingSoonPill /> Enterprise rollout অমুক-তমাল — v1.1 (Supabase) + v1.2 (LMS)।{' '}
          <Link to="/admin/security-center" className="inline-flex items-center gap-1 font-semibold text-[#8ab4f8] hover:underline">
            Security Center <ArrowRight className="size-3" aria-hidden="true" />
          </Link>
        </p>
      </div>
    </AppShell>
  )
}

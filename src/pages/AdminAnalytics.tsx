import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  Database,
  Eye,
  EyeOff,
  Flag,
  FileText,
  Bell,
  Heart,
  MessageCircle,
  TrendingUp,
  Users,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AppShell } from '@/components/layout/AppShell'
import { StatCard } from '@/components/security/StatCard'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  collectTaxonomy,
  notificationStore,
  commentReportStore,
  commentStore,
  isCommentHidden,
  isReportOpen,
  postStore,
  reportStore,
  savedPostStore,
} from '@/lib/demo-store'
import { trendingSearches } from '@/lib/search'
import { formatBytes, localStorageUsageBytes } from '@/lib/media'
import { ComingSoonCard, ComingSoonPill } from '@/components/ui/coming-soon'
import { cn } from '@/lib/utils'
import type { Post, Visibility } from '@/types'

const BN_MONTHS = [
  'জানু',
  'ফেব্রু',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগ',
  'সেপ্টে',
  'অক্টো',
  'নভে',
  'ডিসে',
]

const VISIBILITY_LABEL: Record<Visibility, string> = {
  public: 'সবার কাছে (Public)',
  private: 'নিজের রোলে (Private)',
  admin_only: 'অ্যাডমিন-অনলি',
  paid_students: 'Paid Students',
  users: 'Users',
  unlisted: '🔗 Unlisted (লিংক)',
  selected_users: '🎯 Selected Users',
}

const DEMO_QUOTA_BYTES = 4.2 * 1024 * 1024

function BarRow({
  label,
  value,
  max,
  tone = 'bg-brand',
}: {
  label: string
  value: number
  max: number
  tone?: string
}) {
  const width = max > 0 ? Math.round((value / max) * 100) : 0
  return (
    <div className="flex items-center gap-3">
      <span
        className="w-32 shrink-0 truncate text-xs text-ink-muted"
        title={label}
      >
        {label}
      </span>
      <div className="h-5 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-hover">
        <div
          className={cn('h-full rounded-full transition-all duration-500', tone)}
          style={{ width: `${Math.max(width, value > 0 ? 4 : 0)}%` }}
        />
      </div>
      <span className="w-8 shrink-0 text-right text-xs font-semibold text-ink">
        {value}
      </span>
    </div>
  )
}

function buildDaySeries(now: number, createdAts: string[], count = 14) {
  const days: Array<{ label: string; count: number }> = []
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const day = new Date(now - offset * 86_400_000)
    const key = day.toISOString().slice(0, 10)
    const count = createdAts.filter((created) => created.slice(0, 10) === key).length
    days.push({ label: `${day.getDate()} ${BN_MONTHS[day.getMonth()]}`, count })
  }
  return days
}

export default function AdminAnalyticsPage() {
  const { accounts } = useAuth()
  const [now] = useState(() => Date.now())
  const [dayRange, setDayRange] = useState<14 | 30 | 90>(14)

  const data = useMemo(() => {
    const posts = postStore.list()
    const comments = commentStore.list()
    const reports = reportStore.list()
    const saves = savedPostStore.list()
    const taxonomy = collectTaxonomy(posts)

    const live = posts.filter((post) => !post.deletedAt)
    const totalLikes = posts.reduce((sum, post) => sum + post.likeCount, 0)
    const totalViews = live.reduce((sum, post) => sum + (post.viewCount ?? 0), 0)
    const totalComments = comments.length
    const hiddenComments = comments.filter((comment) => isCommentHidden(comment))
      .length
    const openCommentReports = commentReportStore
      .list()
      .filter((report) => report.status === 'open').length
    const openReports = reports.filter(isReportOpen).length

    const approved = accounts.filter((account) => account.status === 'approved')

    // Last N days - posts per day (deleted posts excluded).
    const days = buildDaySeries(now, live.map((post) => post.createdAt), dayRange)
    const maxPerDay = Math.max(1, ...days.map((day) => day.count))

    const roleDist = [
      { label: 'অ্যাডমিন', value: approved.filter((a) => a.role === 'admin').length },
      { label: 'Paid Student', value: approved.filter((a) => a.role === 'paid_student').length },
      { label: 'User', value: approved.filter((a) => a.role === 'user').length },
    ]
    const statusDist = [
      { label: 'Approved', value: accounts.filter((a) => a.status === 'approved').length },
      { label: 'Pending', value: accounts.filter((a) => a.status === 'pending').length },
      { label: 'Suspended', value: accounts.filter((a) => a.status === 'suspended').length },
      { label: 'Rejected', value: accounts.filter((a) => a.status === 'rejected').length },
    ]

    const visibilityDist = (Object.keys(VISIBILITY_LABEL) as Visibility[]).map((key) => ({
      label: VISIBILITY_LABEL[key],
      value: live.filter((post) => post.visibility === key).length,
    }))

    const topTags = taxonomy.tags.slice(0, 8)
    const topCategories = taxonomy.categories.slice(0, 8)

    const avgLikes = live.length > 0 ? (totalLikes / live.length).toFixed(1) : '0'
    const avgComments = live.length > 0 ? (totalComments / live.length).toFixed(1) : '0'

    const storageBytes = localStorageUsageBytes()
    const quotaPercent = Math.min(
      100,
      Math.round((storageBytes / DEMO_QUOTA_BYTES) * 100),
    )

    const thirtyDaysAgo = now - 30 * 86_400_000
    const paidStudents = approved.filter((account) => account.role === 'paid_student').length
    const newUsers30 = accounts.filter(
      (account) => new Date(account.createdAt).getTime() >= thirtyDaysAgo,
    ).length
    const last14 = accounts.filter(
      (account) => new Date(account.createdAt).getTime() >= now - 14 * 86_400_000,
    ).length
    const prev14 = accounts.filter((account) => {
      const created = new Date(account.createdAt).getTime()
      return created < now - 14 * 86_400_000 && created >= now - 28 * 86_400_000
    }).length
    const growth14 = last14 - prev14
    const notificationsTotal = notificationStore.list().length
    const mostViewed = [...live].sort((a, b) => (b.viewCount ?? 0) - (a.viewCount ?? 0)).slice(0, 5)
    const mostLiked = [...live].sort((a, b) => b.likeCount - a.likeCount).slice(0, 5)
    const mostCommented = [...live].sort((a, b) => b.commentCount - a.commentCount).slice(0, 5)
    const trending = trendingSearches(live, 6)

    return {
      posts,
      live,
      totalLikes,
      totalViews,
      totalComments,
      hiddenComments,
      openCommentReports,
      openReports,
      approved,
      days,
      maxPerDay,
      roleDist,
      visibilityDist,
      statusDist,
      topTags,
      topCategories,
      avgLikes,
      avgComments,
      storageBytes,
      quotaPercent,
      saves: saves.length,
      deletedPosts: posts.length - live.length,
      paidStudents,
      newUsers30,
      growth14,
      last14,
      prev14,
      notificationsTotal,
      mostViewed,
      mostLiked,
      mostCommented,
      trending,
    }
  }, [accounts, now, dayRange])

  const maxRole = Math.max(1, ...data.roleDist.map((item) => item.value))
  const maxVisibility = Math.max(1, ...data.visibilityDist.map((item) => item.value))
  const maxStatus = Math.max(1, ...data.statusDist.map((item) => item.value))
  const maxTag = Math.max(1, ...data.topTags.map(([, count]) => count))
  const maxCategory = Math.max(1, ...data.topCategories.map(([, count]) => count))

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-ink">
            <BarChart3 className="size-5 text-[#8ab4f8]" /> বিশ্লেষণ (Analytics)
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            সব সংখ্যা রিয়েল রেকর্ড থেকে গণনা — কোনো প্লেসহোল্ডার নেই। ডেটা ডেমো স্টোরেজে
            (localStorage) সঞ্চিত।
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
          <StatCard label="মোট ইউজার" value={data.approved.length} icon={Users} tone="brand" />
          <StatCard label="মোট পোস্ট" value={data.live.length} icon={FileText} tone="info" />
          <StatCard label="মোট লাইক" value={data.totalLikes} icon={Heart} tone="danger" />
          <StatCard label="মোট Views" value={data.totalViews} icon={Eye} tone="brand" />
          <StatCard
            label="মোট মন্তব্য"
            value={data.totalComments}
            icon={MessageCircle}
            tone="success"
          />
          <StatCard
            label="লুকানো কমেন্ট"
            value={data.hiddenComments}
            icon={EyeOff}
            tone={data.hiddenComments > 0 ? 'warning' : 'neutral'}
          />
          <StatCard
            label="খোলা কমেন্ট রিপোর্ট"
            value={data.openCommentReports}
            icon={Flag}
            tone={data.openCommentReports > 0 ? 'warning' : 'neutral'}
            hint="কমেন্ট রিপোর্ট কিউ থেকে নিষ্পত্তি করুন"
          />
          <StatCard
            label="খোলা রিপোর্ট"
            value={data.openReports}
            icon={Flag}
            tone={data.openReports > 0 ? 'warning' : 'neutral'}
            hint="রিপোর্ট কিউ থেকে নিষ্পত্তি করুন"
          />
          <StatCard
            label="স্টোরেজ"
            value={formatBytes(data.storageBytes)}
            icon={Database}
            tone={data.quotaPercent > 80 ? 'danger' : 'neutral'}
            hint={`ডেমো কোটার ${data.quotaPercent}%`}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
          <StatCard
            label="Paid Students"
            value={data.paidStudents}
            icon={Users}
            tone="success"
            hint="approved paid_student role-এ"
          />
          <StatCard
            label="নতুন ইউজার (৩০ দিন)"
            value={data.newUsers30}
            icon={Users}
            tone="info"
            hint={`সর্বশেষ ১৪ দিনে ${data.last14} (${data.growth14 >= 0 ? '+' : ''}${data.growth14} বনাম আগে)`}
          />
          <StatCard
            label="মোট নোটিফিকেশন"
            value={data.notificationsTotal}
            icon={Bell}
            tone="brand"
            hint="demo notification store-এ রেকর্ড"
          />
          <StatCard
            label="Most Liked (top post)"
            value={data.mostLiked[0]?.likeCount ?? 0}
            icon={Heart}
            tone="danger"
            hint={data.mostLiked[0]?.title?.slice(0, 60) ?? '—'}
          />
          <StatCard
            label="Most Viewed (top post)"
            value={data.mostViewed[0]?.viewCount ?? 0}
            icon={Eye}
            tone="brand"
            hint={data.mostViewed[0]?.title?.slice(0, 60) ?? '—'}
          />
          <StatCard
            label="Most Commented (top post)"
            value={data.mostCommented[0]?.commentCount ?? 0}
            icon={MessageCircle}
            tone="success"
            hint={data.mostCommented[0]?.title?.slice(0, 60) ?? '—'}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
          <Card className="min-w-0 xl:col-span-3">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                 <Activity className="size-4 text-[#8ab4f8]" /> Last {dayRange} days — posts
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-3">
              <div className="mb-2 flex flex-wrap items-center gap-1.5" role="group" aria-label="Day range">
                {([14, 30, 90] as const).map((range) => (
                  <button
                    key={range}
                    type="button"
                    aria-pressed={dayRange === range}
                    onClick={() => setDayRange(range)}
                    className={cn(
                      'cursor-pointer rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-colors',
                      dayRange === range
                        ? 'border-brand bg-brand text-white'
                        : 'border-line text-ink-muted hover:border-brand/50 hover:text-ink',
                    )}
                  >
                    {range} days
                  </button>
                ))}
              </div>
              <div
                className="flex h-44 items-end justify-between gap-1.5"
                role="img"
                aria-label="গত ১৪ দিনের দৈনিক পোস্ট সংখ্যার বার চার্ট"
              >
                {data.days.map((day) => (
                  <div
                    key={day.label}
                    className="flex h-full min-w-0 flex-1 flex-col items-center"
                  >
                    <span className="flex h-4 items-center text-[10px] font-semibold text-ink-muted">
                      {day.count > 0 ? day.count : ''}
                    </span>
                    <div className="flex w-full flex-1 items-end overflow-hidden">
                      <div
                        className="w-full rounded-t-md bg-brand/80 transition-all"
                        style={{
                          height: `${day.count === 0 ? 1.5 : Math.max(6, (day.count / data.maxPerDay) * 100)}%`,
                        }}
                        title={`${day.label}: ${day.count}টি পোস্ট`}
                      />
                    </div>
                    <span className="flex h-4 items-center whitespace-nowrap text-[9px] text-ink-subtle">
                      {day.label}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="min-w-0 xl:col-span-2">
            <CardHeader>
              <CardTitle>এনগেজমেন্ট</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-3 text-sm">
              <div className="flex items-center justify-between border-b border-line/60 pb-3">
                <span className="text-ink-muted">গড় লাইক / পোস্ট</span>
                <span className="font-bold text-ink">{data.avgLikes}</span>
              </div>
              <div className="flex items-center justify-between border-b border-line/60 pb-3">
                <span className="text-ink-muted">গড় মন্তব্য / পোস্ট</span>
                <span className="font-bold text-ink">{data.avgComments}</span>
              </div>
              <div className="flex items-center justify-between border-b border-line/60 pb-3">
                <span className="text-ink-muted">মোট সেভ (এই ডিভাইসে)</span>
                <span className="font-bold text-ink">{data.saves}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">সফট-ডিলিটেড পোস্ট</span>
                <span className="font-bold text-ink">{data.deletedPosts}</span>
              </div>
              <div className="rounded-control bg-surface-raised px-3 py-2 text-[11px] leading-relaxed text-ink-subtle">
                স্টোরেজ গেজ: <span className="font-semibold text-ink">{formatBytes(data.storageBytes)}</span>{' '}
                / 4.2 MB ডেমো কোটা ({data.quotaPercent}%)
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-hover">
                  <div
                    className={cn(
                      'h-full rounded-full',
                      data.quotaPercent > 80 ? 'bg-danger' : 'bg-success',
                    )}
                    style={{ width: `${Math.max(data.quotaPercent, 2)}%` }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>§36 — অ্যাকাউন্ট Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-3">
              {data.statusDist.map((item) => (
                <BarRow key={item.label} label={item.label} value={item.value} max={maxStatus} tone="bg-[#ffd166]" />
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>ভূমিকা অনুযায়ী অ্যাপ্রুভড ইউজার</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-3">
              {data.roleDist.map((item) => (
                <BarRow key={item.label} label={item.label} value={item.value} max={maxRole} tone="bg-[#8ab4f8]" />
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>পোস্টের ভিজিবিলিটি</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-3">
              {data.visibilityDist.map((item) => (
                <BarRow key={item.label} label={item.label} value={item.value} max={maxVisibility} tone="bg-success" />
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-2">
                শীর্ষ ট্যাগ
                <Badge tone="neutral">{data.topTags.length}/8</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-3">
              {data.topTags.length === 0 ? (
                <p className="text-sm text-ink-muted">এখনো কোনো ট্যাগ নেই।</p>
              ) : (
                data.topTags.map(([tag, count]) => (
                  <BarRow key={tag} label={`#${tag}`} value={count} max={maxTag} tone="bg-brand" />
                ))
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-2">
                শীর্ষ ক্যাটাগরি
                <Badge tone="neutral">{data.topCategories.length}/8</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-3">
              {data.topCategories.length === 0 ? (
                <p className="text-sm text-ink-muted">এখনো কোনো ক্যাটাগরি নেই।</p>
              ) : (
                data.topCategories.map(([category, count]) => (
                  <BarRow key={category} label={category} value={count} max={maxCategory} tone="bg-[#ffd166]" />
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* §21 Engagement Leaders — top lists (real) */}
        <div className="grid gap-4 lg:grid-cols-3">
          {([
            { title: 'Most Viewed Posts', items: data.mostViewed, meta: (post: Post) => `${post.viewCount ?? 0} views` },
            { title: 'Most Liked Posts', items: data.mostLiked, meta: (post: Post) => `${post.likeCount} likes` },
            { title: 'Most Commented Posts', items: data.mostCommented, meta: (post: Post) => `${post.commentCount} comments` },
          ] as Array<{ title: string; items: Post[]; meta: (post: Post) => string }>).map(({ title, items, meta }) => (
            <Card key={title}>
              <CardHeader>
                <CardTitle className="text-sm">{title}</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-line/60 pt-3">
                {items.length === 0 ? (
                  <p className="py-3 text-center text-xs text-ink-muted">এখনো কোনো ডেটা নেই।</p>
                ) : (
                  items.map((post, index) => (
                    <Link
                      key={post.id}
                      to={`/feed?post=${post.id}`}
                      className="flex items-center gap-2 py-1.5 text-xs text-ink-muted transition-colors hover:text-ink"
                    >
                      <span className="w-4 shrink-0 text-center font-bold tabular-nums text-ink-subtle">
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1 truncate" title={post.title}>
                        {post.title}
                      </span>
                      <span className="shrink-0 text-[10px] tabular-nums">{meta(post)}</span>
                    </Link>
                  ))
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* §21 Search Analytics — trending (real) + failed = Coming Soon */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <TrendingUp className="size-4 text-[#ffd166]" aria-hidden="true" />
              Popular Searches — trending (visible posts থেকে computed)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3">
            <div className="flex flex-wrap gap-2">
              {data.trending.map((item) => (
                <span
                  key={`${item.kind}-${item.label}`}
                  className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-raised px-2.5 py-1 text-[11px] text-ink-muted"
                >
                  {item.kind === 'tag' ? '#' : ''}
                  {item.label}
                  <span className="tabular-nums text-[9px] text-ink-subtle">{item.count}</span>
                </span>
              ))}
              {data.trending.length === 0 ? (
                <p className="text-xs text-ink-muted">এখনো ডেটা নেই।</p>
              ) : null}
            </div>
            <p className="mt-2 border-t border-line/60 pt-2 text-[10px] leading-relaxed text-ink-subtle">
              Failed / No-result searches · Search response time · Search volume over time — Coming Soon
              (13_Search.md Part 4-এর search_logs migration unapplied)।
            </p>
          </CardContent>
        </Card>

        {/* §21 System + Future analytics — v1.1/Future, never faked */}
        <div>
          <p className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
            <ComingSoonPill /> System Analytics &amp; Future — planned, not built (v1.1 / Future)
          </p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <ComingSoonCard title="Database Usage" body="Table size · connections · slow queries — v1.1 live DB (migration written, unapplied)।" />
            <ComingSoonCard title="API Usage / Realtime Events" body="Request rate · 5xx · realtime channel count — server নেই, v1.1।" />
            <ComingSoonCard title="Server Performance / Cache" body="p50/p95 response · cache hit rate — cache wired নয়, v1.1।" />
            <ComingSoonCard title="Retention Rate" body="Cohort retention — analytics event table দরকার (v1.1)।" />
            <ComingSoonCard title="AI Insights" body="Spec-Future।" />
            <ComingSoonCard title="Predictive Analytics" body="Spec-Future।" />
            <ComingSoonCard title="Learning Analytics" body="Student progress ও quiz analytics — LMS expansion, Future।" />
            <ComingSoonCard title="Business / Revenue Reports" body="Paid-student revenue analytics — Future।" />
          </div>
        </div>

        <p className="pb-2 text-center text-[11px] text-ink-subtle">
          ডেমো নোট: `post_images`/`attachments` Storage rows ও সার্ভার-সাইড এগ্রিগেশন এখনও
          মাইগ্রেশন v1.1-এর উপর অপেক্ষমান; সংখ্যাগুলো ডেমো স্টোর থেকে লাইভ গণনা হয়।
        </p>
      </div>
    </AppShell>
  )
}

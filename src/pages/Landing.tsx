import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  BookOpenCheck,
  Globe2,
  Lock,
  NotebookPen,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useSettings } from '@/context/SettingsContext'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Modal } from '@/components/ui/modal'

const CURRENT_YEAR = new Date().getFullYear()

const features = [
  {
    icon: NotebookPen,
    title: 'Work Plan Feed',
    body: 'প্রতিদিনের প্ল্যান, প্রোগ্রেস আর লার্নিং নোট Facebook-স্টাইল ফিডে শেয়ার করো।',
  },
  {
    icon: BookOpenCheck,
    title: 'Rich Text Editor',
    body: 'Heading, list, quote, code block — ব্লগের মতো সুন্দর ফরম্যাটিং।',
  },
  {
    icon: Globe2,
    title: 'Visibility Control',
    body: 'Public বা Private — কে দেখবে সেটা তুমিই ঠিক করবে, RLS দিয়ে সুরক্ষিত।',
  },
  {
    icon: ShieldCheck,
    title: 'Verified Community',
    body: 'NID, পাসপোর্ট আর ৩০ সেকেন্ডের ভিডিও যাচাই করে অ্যাডমিন অ্যাকাউন্ট অ্যাপ্রুভ করে।',
  },
]

export default function LandingPage() {
  const { user } = useAuth()
  const { registrationOpen } = useSettings()
  const [lockedModalOpen, setLockedModalOpen] = useState(false)
  const navigate = useNavigate()

  const goToRegister = () => {
    if (!registrationOpen) {
      setLockedModalOpen(true)
      return
    }
    navigate('/register')
  }

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-brand/20 blur-3xl"
      />

      <header className="relative z-10 mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="grid size-10 place-items-center rounded-xl bg-brand text-lg font-bold text-white">
            B
          </span>
          <span className="text-sm font-bold leading-tight text-ink">
            BTL Connect
            <span className="block text-[11px] font-medium text-ink-subtle">
              Connect • Learn • Share • Grow
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-2">
          {user ? (
            <Button onClick={() => navigate('/feed')}>
              ফিডে যাও <ArrowRight className="size-4" />
            </Button>
          ) : (
            <>
              <Button variant="ghost" onClick={() => navigate('/login')}>
                লগইন
              </Button>
              <Button onClick={goToRegister}>রেজিস্ট্রেশন</Button>
            </>
          )}
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-20 pt-10 sm:pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <Badge tone="brand" className="mb-5 px-3 py-1 text-xs">
              <Sparkles className="size-3.5" /> Connect • Learn • Share • Grow
            </Badge>

            <h1 className="text-4xl font-bold leading-[1.15] tracking-tight text-ink sm:text-5xl">
              নিজের প্ল্যান লিখো,
              <br />
              <span className="text-[#8ab4f8]">প্রোগ্রেস দেখো</span>,
              <br />
              কমিউনিটির সাথে এগিয়ে যাও।
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-muted">
              BTL Connect-এর Work Plan Feed হলো একটি প্রাইভেট প্রোডাক্টিভিটি
              প্ল্যাটফর্ম — যেখানে Admin, Paid Student আর User নিজেদের ডেইলি
              প্ল্যান, স্টাডি নোট আর প্রজেক্ট আপডেট এক জায়গায় রাখতে পারে।
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" onClick={goToRegister}>
                অ্যাকাউন্টের জন্য আবেদন করো
                <ArrowRight className="size-4" />
              </Button>
              <Button size="lg" variant="outline" onClick={() => navigate('/login')}>
                ডেমো অ্যাকাউন্টে ঢুকো
              </Button>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-subtle">
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="size-4 text-success" /> অ্যাডমিন-অ্যাপ্রুভড
                অ্যাকাউন্ট
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="size-4 text-warning" /> NID + ভিডিও ভেরিফিকেশন
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-4 text-info" /> ৩ ধরনের রোল
              </span>
            </div>
          </div>

          <div className="relative">
            <div className="rounded-card border border-line/70 bg-surface p-4 shadow-card">
              <div className="flex items-center gap-3 border-b border-line/70 pb-3">
                <span className="grid size-10 place-items-center rounded-full bg-[#3b5998] text-sm font-semibold text-white">
                  RA
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">Santun Ray</p>
                  <p className="text-xs text-ink-subtle">
                    ২ মিনিট আগে · 🌐 Public
                  </p>
                </div>
                <Badge tone="success">Paid Student</Badge>
              </div>
              <div className="space-y-2 py-4">
                <p className="text-sm font-semibold text-ink">
                  আজকের স্টাডি প্ল্যান — Day 42
                </p>
                <p className="text-sm leading-relaxed text-ink-muted">
                  React-এর reconciliation নিয়ে ২ ঘণ্টা পড়লাম, তারপর ছোট একটা
                  kanban board বানালাম...
                </p>
                <div className="flex gap-1.5">
                  <span className="rounded-full bg-surface-hover px-2.5 py-0.5 text-[11px] text-ink-muted">
                    #React
                  </span>
                  <span className="rounded-full bg-surface-hover px-2.5 py-0.5 text-[11px] text-ink-muted">
                    #DailyPlan
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1 border-t border-line/70 pt-2 text-center text-xs font-medium text-ink-muted">
                <span className="rounded-lg py-2">👍 Like</span>
                <span className="rounded-lg py-2">💬 Comment</span>
                <span className="rounded-lg py-2">🔖 Save</span>
              </div>
            </div>

            <div className="absolute -bottom-5 -left-4 hidden rounded-xl border border-line bg-surface-raised px-4 py-3 shadow-pop sm:block">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">
                Registration
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-ink">
                {registrationOpen ? (
                  <>
                    <span className="size-2 rounded-full bg-success" /> খোলা আছে
                  </>
                ) : (
                  <>
                    <span className="size-2 rounded-full bg-danger" /> বন্ধ আছে
                  </>
                )}
              </p>
            </div>
          </div>
        </div>

        <section className="mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, body }) => (
            <div
              key={title}
              className="rounded-card border border-line/70 bg-surface/80 p-5"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-[#8ab4f8]">
                <Icon className="size-5" />
              </span>
              <h2 className="mt-3.5 text-sm font-semibold text-ink">{title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                {body}
              </p>
            </div>
          ))}
        </section>
      </main>

      <footer className="relative z-10 border-t border-line/70 py-6 text-center text-xs text-ink-subtle">
        © {CURRENT_YEAR} BTL Connect · Connect • Learn • Share • Grow ·
        Planning Phase v0.1
      </footer>

      <Modal
        open={lockedModalOpen}
        onClose={() => setLockedModalOpen(false)}
        title="রেজিস্ট্রেশন এখন বন্ধ আছে 🔒"
        description="অ্যাডমিন এই মুহূর্তে নতুন অ্যাকাউন্ট খোলা বন্ধ রেখেছেন। তালা খুলে দিলে আপনি আবেদন করতে পারবেন।"
        footer={
          <>
            <Button variant="ghost" onClick={() => setLockedModalOpen(false)}>
              বুঝেছি
            </Button>
            <Button onClick={() => navigate('/login')}>
              পুরোনো অ্যাকাউন্টে লগইন
            </Button>
          </>
        }
      />
    </div>
  )
}

import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Loader2, LockKeyhole, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useSettings } from '@/context/SettingsContext'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'

const CURRENT_YEAR = new Date().getFullYear()

const demoAccounts = [
  { label: 'Admin', email: 'admin@besttimelearn.com', password: 'Admin@12345' },
  {
    label: 'Paid Student',
    email: 'student@besttimelearn.com',
    password: 'Student@12345',
  },
  { label: 'User', email: 'user@besttimelearn.com', password: 'User@12345' },
]

export default function LoginPage() {
  const { user, login } = useAuth()
  const { registrationOpen } = useSettings()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (user) {
    return <Navigate to="/feed" replace />
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await login(email, password)
      const from = (location.state as { from?: string } | null)?.from
      navigate(from ?? '/feed', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'লগইন করা যায়নি।')
    } finally {
      setSubmitting(false)
    }
  }

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail)
    setPassword(demoPassword)
    setError(null)
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-line/70 bg-surface p-10 lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-24 size-[28rem] rounded-full bg-brand/20 blur-3xl"
        />
        <Link to="/" className="relative flex items-center gap-2.5">
          <span className="grid size-10 place-items-center rounded-xl bg-brand text-lg font-bold text-white">
            B
          </span>
          <span className="text-sm font-bold text-ink">
            BTL Connect
            <span className="block text-[11px] font-medium text-ink-subtle">
              Connect • Learn • Share • Grow
            </span>
          </span>
        </Link>

        <div className="relative max-w-md">
          <h1 className="text-3xl font-bold leading-tight tracking-tight text-ink">
            ফিরে আসার জন্য
            <br />
            স্বাগতম 👋
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-ink-muted">
            তোমার আজকের প্ল্যান, গতকালের প্রোগ্রেস আর ভবিষ্যতের লক্ষ্য — সব এক
            জায়গায়। লগইন করে ফিডে ফিরে যাও।
          </p>
          <ul className="mt-6 space-y-3 text-sm text-ink-muted">
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" />
              রোল-ভিত্তিক অ্যাক্সেস — Admin, Paid Student, User
            </li>
            <li className="flex items-start gap-2.5">
              <LockKeyhole className="mt-0.5 size-4 shrink-0 text-warning" />
              ভেরিফায়েড অ্যাকাউন্ট ছাড়া কেউ ফিডে ঢুকতে পারে না
            </li>
          </ul>
        </div>

        <p className="relative text-xs text-ink-subtle">
          © {CURRENT_YEAR} BTL Connect · Connect • Learn • Share • Grow
        </p>
      </div>

      <div className="flex min-w-0 w-full items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <Link
            to="/"
            className="mb-8 inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="size-4" /> হোমে ফিরে যাও
          </Link>

          <h2 className="text-2xl font-bold tracking-tight text-ink">লগইন</h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            অ্যাকাউন্টের ইমেইল আর পাসওয়ার্ড দাও।
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <Field label="ইমেইল" htmlFor="email">
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </Field>

            <Field label="পাসওয়ার্ড" htmlFor="password">
              <PasswordInput
                id="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </Field>

            {error ? (
              <div
                role="alert"
                className="rounded-control border border-danger/40 bg-danger-soft px-3.5 py-2.5 text-sm text-[#ff9aa9]"
              >
                {error}
              </div>
            ) : null}

            <Button type="submit" className="w-full" size="lg" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> লগইন হচ্ছে...
                </>
              ) : (
                'লগইন করো'
              )}
            </Button>
          </form>

          <div className="mt-6 rounded-card border border-line/70 bg-surface p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">
              ডেমো অ্যাকাউন্ট (ক্লিক করে বসাও)
            </p>
            <div className="mt-2.5 grid min-w-0 grid-cols-1 gap-1.5">
              {demoAccounts.map((demo) => (
                <button
                  key={demo.email}
                  type="button"
                  onClick={() => fillDemo(demo.email, demo.password)}
                  className="flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-[11px] transition-colors hover:bg-surface-hover"
                >
                  <span className="shrink-0 font-semibold text-ink">{demo.label}</span>
                  <span className="min-w-0 truncate text-ink-subtle">
                    {demo.email}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-ink-muted">
            অ্যাকাউন্ট নেই?{' '}
            <Link
              to={registrationOpen ? '/register' : '/register'}
              className="font-semibold text-[#8ab4f8] hover:underline"
            >
              আবেদন করো
            </Link>
            {!registrationOpen ? (
              <span className="mt-1 block text-xs text-warning">
                ⚠️ রেজিস্ট্রেশন এখন বন্ধ — অ্যাডমিন খুলে দিলে আবেদন করা যাবে।
              </span>
            ) : null}
          </p>
        </div>
      </div>
    </div>
  )
}

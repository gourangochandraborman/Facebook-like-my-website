# Best Time Learn — Facebook-Style Work Plan Feed

> Learning + Productivity + Planning + Collaboration প্ল্যাটফর্ম।
> Facebook-এর মতো ফিড, কিন্তু কনটেন্ট কাজের প্ল্যান, প্রোগ্রেস আর লার্নিং নোট।

Version: **0.1.0 (Phase 1 MVP)** · Stack: **React 19 + TypeScript + Vite + Tailwind CSS v4 + Supabase-ready**

---

## এখন কী কাজ করে

| ফিচার | অবস্থা |
| --- | --- |
| Master Registration Lock (Owner-only control; Security Center-এ toggle + closed access message) | ✅ demo |
| রেজিস্ট্রেশন + KYC (NID/Passport selector, NID front/back বা Passport ছবি, ৩০ সেকেন্ড ভিডিও, consent, app reference) | ✅ demo |
| Rejected/Resubmission আবেদন ঠিক করে একই Application ID-তে জমা (password re-enter নয়) | ✅ demo |
| BTLDiT Security Center (`/admin/security`, `/admin/security/registration`) — gate, audit, last changed | ✅ demo |
| Application Status lookup + resubmission handoff (`/application-status` → `/register`) | ✅ demo |
| অ্যাডমিন ম্যানুয়াল অ্যাপ্রুভাল / রিজেক্ট / Resubmission (checklist + audit log + applicant notification) | ✅ demo |
| লগইন গার্ড — pending / rejected / suspended মেসেজ | ✅ |
| রোল: Admin · Paid Student · User | ✅ |
| Facebook-স্টাইল ফিড (public / private / mine ফিল্টার, লাইক) | ✅ |
| পোস্ট তৈরি (টাইটেল, বডি, ভিজিবিলিটি, ট্যাগ) | ✅ |
| প্রোফাইল + ভেরিফিকেশন তথ্য (NID মাস্কড) | ✅ |
| নোটিফিকেশন (user-targeted security updates + mark read / সব পড়া) | ✅ demo |
| Trust-Draft অ্যাকাউন্ট ডিলিট ফ্লো (password re-check → Admin audit → review note → স্ন্যাপশট সংরক্ষণ) | ✅ demo |
| Supabase লাইভ ব্যাকএন্ড | 🟡 schema + RLS migration তৈরি, parser-verified ও PGlite behaviour-tested (apply + auth wiring বাকি) |
| কমেন্ট, রিয়েলটাইম নোটিফিকেশন, রিচ টেক্সট এডিটর | ⏳ পরের ফেজ |

---

## চালানো

```powershell
npm.cmd install
npm.cmd run dev        # http://localhost:5173
npm.cmd run build      # tsc -b + vite build
npm.cmd run lint       # oxlint
npm.cmd run verify:sql # Supabase migration parser + RLS coverage check
npm.cmd run test:schema # PGlite-এ migration + RLS/trigger/RPC behavioural tests
```

> Windows PowerShell-এ `npm` ব্লক হলে `npm.cmd` ব্যবহার করুন।

### ডেমো অ্যাকাউন্ট

| রোল | ইমেইল | পাসওয়ার্ড |
| --- | --- | --- |
| Admin | `admin@besttimelearn.com` | `Admin@12345` |
| Paid Student | `student@besttimelearn.com` | `Student@12345` |
| User | `user@besttimelearn.com` | `User@12345` |

লোকাল ডেমো মোডে সব ডেটা ব্রাউজারের `localStorage`-এ থাকে। পাসওয়ার্ড PBKDF2 (150k iterations + salt) দিয়ে হ্যাশ করা হয়।

---

## Supabase (লাইভ মোড)

`.env.example` কপি করে `.env` বানান এবং key দিন:

```env
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-key>
```

Key না থাকলে অ্যাপ নিজে থেকেই ডেমো স্টোরে চলে — কোনো ক্র্যাশ নেই।

---

## প্রজেক্ট স্ট্রাকচার

```
supabase/
  migrations/         # initial schema + RLS (apply with supabase db push / psql)
  README.md           # schema, security model, apply + bootstrap steps
src/
  components/ui/      # button, input, card, badge, avatar, switch, select, modal
  components/layout/  # AppShell — topbar, sidebar, mobile drawer
  components/feed/    # PostCard
  components/security/ # SecurityShell, SecurePreview, ReviewBadge, StatCard
  context/            # AuthContext (ডেমো অথ + Secure Access + Trust-Draft), SettingsContext (Owner gate)
  lib/                # demo-store, hash (PBKDF2), storage, security, supabase, utils
  pages/security/     # RegistrationControl, VerificationCenter, ApplicantReview, TrustVault, audits
  pages/              # Landing, Login, Register, Feed, CreatePost, Profile, Admin, ...
  styles/globals.css  # Facebook dark theme tokens + Inter/Noto Sans Bengali
docs/                 # স্পেসিফিকেশন (০০–২১) + RuleOfThisWev + implementation status
scripts/              # puppeteer smoke tests
```

### রুট

`/` ল্যান্ডিং · `/login` · `/register` · `/application-status` · `/feed` · `/create` · `/profile` · `/notifications` · `/saved` · `/settings/delete-account` · `/admin` · `/admin/security` · `/admin/security/registration` · `/admin/security/verification` · `/admin/security/verification/:requestId` · `/admin/security/trust-vault` · `/admin/security/audit` · `/admin/users/:userId/audit`

---

## স্মোক টেস্ট

dev server চালু থাকা অবস্থায় (scripts গুলো `http://localhost:5174` দেখছে):

```powershell
npm.cmd run dev -- --port 5174 --strictPort
node scripts/smoke-flows.mjs       # KYC register → Security Center review/approve → lock/unlock → post
node scripts/smoke-trustdraft.mjs  # password re-check → Trust-Draft review note → delete → snapshot
node scripts/smoke-resubmission.mjs # rejected/resubmission → fix docs → same Application ID again
```

Chrome `C:\Program Files\Google\Chrome\Application\chrome.exe`-এ থাকতে হবে (puppeteer-core)।

---

## ডকুমেন্টেশন

- [`docs/README.md`](docs/README.md) — পুরো ডকুমেন্টেশন লাইব্রেরির master index
- [`docs/000_ChatgptWithMePlanProjectOverview.md`](docs/000_ChatgptWithMePlanProjectOverview.md) — নতুন developer/AI-এর জন্য শুরুর গাইড
- [`docs/23_Implementation_Status.md`](docs/23_Implementation_Status.md) — এখন সত্যিই কী বানানো হয়েছে
- [`docs/responses/`](docs/responses/) — Response 01, Response 02 ও Final Version-এর সংরক্ষিত রেকর্ড
- [`docs/prompts/`](docs/prompts/) — prompt pack-এর পরিকল্পনা ও নিয়ম
- [`docs/RuleOfThisWev.md`](docs/RuleOfThisWev.md) — owner-এর master lock, KYC ও Trust – Draft নীতি

---

## নোট

- `_backup/`-এ অন্য একটি প্যারালাল বিল্ডের আর্কাইভ আছে — শুধু রেফারেন্স, কোনো কোড এখান থেকে ইমপোর্ট করা হয় না।
- রুটে থাকা বড় `.mp4` / `.wmv` ফাইলগুলো অ্যাপের অংশ নয়; `.gitignore`-এ বাদ দেওয়া আছে।
- বিস্তারিত অবস্থা: [`docs/23_Implementation_Status.md`](docs/23_Implementation_Status.md)

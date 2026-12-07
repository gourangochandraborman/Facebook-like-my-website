# 📘 03_Authentication.md

# Document Information

| Field | Value |
| --- | --- |
| **Document name** | `03_Authentication.md` |
| **Document type** | Authentication & authorization specification |
| **Project** | BTL Connect — Connect • Learn • Share • Grow — Facebook-Style Work Plan Feed System |
| **Version** | 1.0.1 |
| **Status** | Canonical — aligned with the current canon (2026-11-14) |
| **Priority** | Critical |
| **Last updated** | 2026-11-14 (v1.0.1: 2026-11-14 rebrand sync to BTL Connect; §Current Implementation unchanged — demo auth still accurate) |
| **Owner** | Project owner |
| **Purpose** | পুরো Project-এর Authentication এবং Authorization System-এর সম্পূর্ণ Architecture নির্ধারণ করা — Authentication শুধু Login নয়, পুরো Permission System-এর Foundation। |
| **Precedence** | `RuleOfThisWev.md` > `Done/00_Master_Project_Specification.md` > `Done/01_Project.md` > this file |
| **Related documents** | [`RuleOfThisWev.md`](../RuleOfThisWev.md), [`Done/00_Master_Project_Specification.md`](00_Master_Project_Specification.md), [`Done/000_ChatgptWithMePlanProjectOverview.md`](000_ChatgptWithMePlanProjectOverview.md), [`04_Database.md`](04_Database.md), [`05_Roles.md`](05_Roles.md), [`09_Visibility.md`](09_Visibility.md), [`14_Admin_CMS.md`](14_Admin_CMS.md), [`16_User_Profile.md`](16_User_Profile.md) |
| **Code source of truth** | `src/context/AuthContext.tsx`, `src/lib/hash.ts`, `src/context/SettingsContext.tsx`, `src/components/auth/RequireAuth.tsx`, `src/pages/Login.tsx`, `src/pages/Register.tsx`, `src/pages/security/*` |
| **Historical record** | [`Done/003_Authentication_Raw_Chat.md`](003_Authentication_Raw_Chat.md) |

---

# Authentication Philosophy

Secure · Simple · Fast · Modern · Scalable · Role Based · Production Ready.

Security আগে, Feature পরে। Never trust client-side roles — permissions validate করতে হবে server/database-এ।

---

# Current Implementation (2026-11-14 — demo mode)

| Area | Implementation |
| --- | --- |
| Backend | **Demo mode** — browser `localStorage`; Supabase client prepared (`src/lib/supabase.ts` returns `null` until configured) |
| Password hashing | **PBKDF2-SHA256**, 150,000 iterations, per-user random salt (`src/lib/hash.ts`) |
| Session | `localStorage` key `btl.session`; `RequireAuth` route guard, `adminOnly` variant |
| Registration lock | Owner-only `/admin/security` (alias `/admin/security/registration`); lock stored in `SettingsContext`; **server-side enforcement planned** via `auth.users` `BEFORE INSERT` trigger (in migration) |
| KYC | Full name, email, phone, password (strength check), **NID front+back _or_ passport image + number**, optional note, ~30-second identity video (duration/size probe), explicit privacy/verification **consent** with timestamp |
| Application reference | `BTL-<year>-<id>` shown on success; `/application-status` (public, ID + phone, docs-free) |
| Admin approval | Verification Center (`/admin/security/verification`, masked phone + doc-type filter) → Applicant Review (`/admin/security/verification/:requestId`) with checklist (document/face/details/consent) before Approve; reject/resubmission needs ≥10-char reason; decisions audit-logged (`SecurityEvent`) + applicant-targeted notifications |
| Login gate | Approval না হলে login করা যায় না; pending/rejected/suspended — distinct login error messages |
| Account states | `pending → approved / rejected`, plus `suspended`, `deletion_requested`, `trust_draft` (matches DB `account_status` enum) |
| Deletion | `/settings/delete-account` — re-auth with current password → `deletion_requested` → Trust – Draft vault (`/admin/security/trust-vault`) with related posts/comments/events + ≥10-char review note → approve/reject |
| Verification migration | `supabase/migrations/202611140001_initial_schema.sql` written; `npm run verify:sql` (parser + RLS coverage) and `npm run test:schema` (PGlite, **16/16 PASS**) — **not applied** to a live project |

**Target (not yet built):** Supabase Auth + email verification + admin-approval webhook, Storage buckets for KYC, `profile_kyc` private table, RLS everywhere, Realtime notifications.

---

# Authentication Provider

- **Target/production:** Supabase Auth (PostgreSQL, GoTrue) — `auth.users`; profile via `public.profiles` (+ private `profile_kyc`); `profile_cards` view for safe member listings.
- **Current:** demo store (`src/lib/demo-store.ts`) with the same concepts mirrored (pending → approved flow, lock, audit events).

---

# Login Methods

| Period | Methods |
| --- | --- |
| **Current** | ✅ Email + Password (PBKDF2) |
| **Future** | Google · GitHub · Facebook · Apple · Phone OTP · Magic Link |

---

# Registration

Registration is **not** self-service. It is **application-locked** by the owner:

1. Owner closes/opens registration at `/admin/security` (owner session guard enforced; history from `SecurityEvent`).
2. Lock **closed** → `/register` shows a full-page "registration closed" state; landing CTA shows the same. Logout/login/admin unaffected; pending applications rejected are unchanged.
3. Lock **open** → applicant applies with: full name, email, phone, password (strength meter), **one** government ID — NID (front + back images) **or** passport (image + alphanumeric number), optional note, ~30-second video, explicit consent checkbox (timestamp stored).
4. Submit → `pending` account + `RegistrationRequest`; success screen shows `BTL-<year>-<id>`.
5. Admin reviews (see below) → approve → account activated; login then possible.

Optional profile fields (future): username, country, bio, profile image.

---

# Email Verification

⏳ Future — Supabase will provide verification emails + resend + rate limiting. Current flow assumes admin manual KYC review instead.

---

# Login

- Email + password; PBKDF2-SHA256 verify; session created on success.
- **Remember Me** — ⏳ future.
- Session persistence: current `localStorage` (`btl.session`); target Supabase JWT with automatic refresh (`autoRefreshToken`).

Login error messages are **distinct per state** (pending / rejected / suspended) so users know why they cannot sign in; messages do not leak sensitive data.

---

# Forgot / Reset / Change Password

⏳ **Not built** — target flow via Supabase reset: Forgot password → email verification → reset link → new password → confirmation. In-app change-password (`/settings`) is also planned.

---

# Session Management

Current (demo): PBKDF2 verify → `localStorage` session; `RequireAuth` checks session + role; `adminOnly` blocks `/admin*` for non-admins; owner-only actions (lock) guarded again server-side-invariantly at the context layer.

Target (Supabase): JWT access token + refresh token; RLS enforces every request from the database — client never trusted; tokens rotated automatically; logout destroys session.

---

# User Roles (post-auth detection)

| Role | Badge | Scope |
| --- | --- | --- |
| Admin (`admin`) | 👑 | Full platform control, approvals, Security Center, audience selection, audit |
| Paid Student (`paid_student`) | 🎓 | Own plans/posts, public + private posts, student dashboard |
| User (`user`) | 👤 | Own plans/posts, public + private posts, user dashboard |
| Guest (future) | — | Public content, read-only |

Exactly **one** role per account (`user_role` enum; `profiles.role NOT NULL`). Hierarchy: **Admin > Paid Student > User > Guest**.

---

# Authentication Flow

**Registration:**

```
Owner opens registration lock (/admin/security)
   ↓
Applicant submits KYC form (+ consent) → pending + RegistrationRequest (+ BTL-<id>)
   ↓
Admin: Verification Center → Applicant Review (checklist) → approve / reject (≥10-char reason)
   ↓ (audit: SecurityEvent + applicant notification)
Approved → account active → applicant can log in
```

**Login:**

```
User opens /login → email + password
   ↓ PBKDF2 verify
Session (btl.session) → role fetch
   ↓
Permission check → redirect (/feed; Admin → /admin)
```

---

# Redirect Rules

| Role | Redirect after login |
| --- | --- |
| Admin | `/admin` |
| Paid Student | `/feed` (student dashboard planned under `/dashboard` — see [`15_Student_Dashboard.md`](15_Student_Dashboard.md)) |
| User | `/feed` |
| Guest (future) | Public home (`/`) |

---

# Route Protection

Actual routes (from `src/App.tsx`):

| Route | Access |
| --- | --- |
| `/` , `/login` , `/register` , `/application-status` | Public |
| `/feed` , `/create` , `/saved` , `/notifications` , `/profile` , `/settings/delete-account` | Authenticated |
| `/admin` and all `/admin/**` (security, verification, trust-vault, audit, user audit) | Admin only |
| `*` | 404 |

Planned (future): `/dashboard`, course routes, admin settings/CMS expansion.

---

# Permission Rules

Three-tier enforcement — **UI + API + database (RLS)**:

| Role | Permissions |
| --- | --- |
| Guest | Read only (public content) |
| User | Own content (create/edit/delete own), comments/likes, public + own private posts |
| Paid Student | Same as User + student dashboard |
| Admin | Full: moderation, approvals, lock, audience selection, audit views |

---

# Account Status

`pending` → `approved` / `rejected` · `suspended` · `deletion_requested` · `trust_draft` (approve → snapshot kept, account removed; reject → restored with review note).

---

# Profile Information

`id` (UUID) · full name · email · phone · password hash+salt · role · status · masked NID · verification files metadata · verification status · consent timestamp · failed-registration note · `created_at`/`updated_at`/`deleted_at`. Future: avatar, bio, country, last login.

---

# Authentication Components (as built)

`AuthContext` (session, login/logout, role) · `SettingsContext` (lock state) · `RequireAuth` / `RequireAuth adminOnly` · Pages: `Login`, `Register`, `ApplicationStatus`, `DeleteAccount`, Pages under `src/pages/security/*`: `RegistrationControl`, `VerificationCenter`, `ApplicantReview`, `TrustVault`, `SecurityAudit`, `UserAudit`, `ApplicationStatus`, `DeleteAccount` · `demo-store` seed (admin/student/user accounts + seeded posts).

---

# Security Rules

- Password কখনও plain text নয় — PBKDF2-SHA256, 150k iterations, per-user salt.
- Session hijacking কমাতে: HTTP-only target (Supabase), short-lived JWT + refresh rotation.
- **Lock must be enforced server-side** (`auth.users` `BEFORE INSERT` trigger flipping on `platform_settings.registration_open`) — UI hiding is not security.
- KYC isolation: private `profile_kyc` (owner + admin only); `profiles` never expose KYC; signed URLs + access logs (target).
- Admin review actions audit-logged (`SecurityEvent` with applicant, decision, actor, timestamp).
- Rate limiting on login/registration (future, via Supabase).
- No secrets in repo/docs/logs; consent required (timestamp) before any KYC is stored.

---

# Validation Rules

- Email required + unique · Password required + minimum strength (zxcvbn-style meter in UI) · Unique email per account · NID/Passport document number stored with application · Phone required at application · Consent checkbox required (blocks submit) · ~30s video max + size limit + duration probe · Applicant review: all checklist items required before Approve; reject/resubmit ≥10 characters.

---

# Error & Success Messages

| State | Message behavior |
| --- | --- |
| Pending | "application under review" (distinct) |
| Rejected | "application rejected" + review note visibility policy |
| Suspended | "account suspended" |
| Registration closed | Full-page closed state at `/register` |
| Success | `BTL-<year>-<id>` reference shown; "You will be notified after admin review" |

---

# Future Authentication Features

2FA · Remember Me · Active sessions list · Device & login-history management · Trusted devices · Magic link · OTP login · OAuth providers · Email verification · Rate limiting.

---

# Authentication Rules

1. Authentication required before accessing protected pages.
2. Every logged-in user must have exactly one role.
3. Every request must validate the user session (server/DB).
4. Permission must be checked before data access.
5. Never trust the client's role alone — validate from backend/RLS.
6. Registration lock must never be bypassable client-side.

---

# Acceptance Criteria (evidence-based)

- ✅ User can register (demo) — pending state + KYC + application reference
- ✅ Admin can review/approve/reject (checklist + ≥10-char reason), suspend/reactivate — audit-logged
- ✅ Lock blocks registration when closed — full-page state; admin toggle works (owner-only, session-guarded)
- ✅ Login blocked until approved; distinct errors per state
- ✅ Session persists (demo); protected routes work; admin-only routes blocked
- ✅ Schemas RLS'd; view/RPCs present; PGlite 16/16 behavioural tests PASS
- ⏳ Supabase Auth/email verification / Storage / Realtime — pending live apply
- ⏳ Password reset, 2FA, OAuth, active sessions — future

Evidence: `scripts/smoke-flows.mjs` (**PASS** — register → approve → lock/unlock → create post), `scripts/smoke-trustdraft.mjs` (**PASS**), `npm run verify:sql` / `npm run test:schema` (**PASS**).

---

# Notes

Authentication must remain independent from Feed, Comments, Likes and other modules. Future features integrate through the same session + role contract without modifying core auth architecture. The demo implementation must keep working until Supabase is fully wired.

---

# Related Documents

| Document | Role |
| --- | --- |
| [`RuleOfThisWev.md`](../RuleOfThisWev.md) | Owner's master rule — highest priority |
| [`Done/000_ChatgptWithMePlanProjectOverview.md`](000_ChatgptWithMePlanProjectOverview.md) | Map & status board |
| [`Done/00_Master_Project_Specification.md`](00_Master_Project_Specification.md) | Constitution — security rules |
| [`04_Database.md`](04_Database.md) | Schema, RLS, RPCs (migration) |
| [`05_Roles.md`](05_Roles.md) | Permission matrix |
| [`09_Visibility.md`](09_Visibility.md) | Visibility engine |
| [`16_User_Profile.md`](16_User_Profile.md) | Profile & account settings |
| [`18_Testing.md`](18_Testing.md) | Test levels, RLS/security tests, release gates |
| [`Done/003_Authentication_Raw_Chat.md`](003_Authentication_Raw_Chat.md) | 📦 Historical planning transcript |

---

# End of Document

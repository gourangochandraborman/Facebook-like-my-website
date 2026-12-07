# Summary: 03_Authentication.md

> **Source:** `docs/Done/03_Authentication.md` (v1.0.1, 2026-11-14)
> **Type:** Fast context for AI/developers — always read the full doc before implementing.
> **Code source of truth:** `src/context/AuthContext.tsx`, `src/lib/hash.ts`, `src/components/auth/RequireAuth.tsx`, `src/pages/Login.tsx`, `src/pages/Register.tsx`, `src/pages/security/*`

## Overview
Authentication & Authorization এর পূর্ণ Blueprint। Security আগে, Feature পরে। Never trust client-side role — permission server/DB (RLS)-এ যাচাই হবে।

## Current Implementation (demo mode, 2026-11-14)
- **Backend**: browser `localStorage` demo store; Supabase client prepared (returns `null` until configured)
- **Password**: PBKDF2-SHA256, 150k iterations, per-user random salt (`src/lib/hash.ts`)
- **Session**: `localStorage` (`btl.session`); `RequireAuth` + `adminOnly` guard
- **Migration written & verified** (`profile_kyc`, RLS, RPCs) — `verify:sql` + PGlite `test:schema` **16/16 PASS**; **not applied** to live project

## Registration (locked by owner's master rule)
Owner-only `/admin/security` (alias `/admin/security/registration`) → lock closed হলে `/register` full-page "closed"; open হলে KYC application: phone + password + **এক** ID (NID front/back **অথবা** passport image + number) + ~30s video (duration/size probe) + explicit consent (timestamp)। `pending` + rich `RegistrationRequest` + `BTL-<year>-<id>` reference; `/application-status` দিয়ে ID+phone দিয়ে status check (docs-free)।

## Admin Approval
Verification Center (`/admin/security/verification`, masked phone + doc-type filter) → Applicant Review (`:requestId`) checklist (document/face/details/consent) ছাড়া Approve হয় না; Reject/resubmit ≥10-char reason; decisions = audit event + applicant notification; pending/rejected/suspended — distinct login errors।

## Account States
`pending → approved / rejected`, `suspended`, `deletion_requested`, `trust_draft` — DB `account_status` enum-এর সাথে match।

## Roles (post-auth)
`admin` 👑 · `paid_student` 🎓 · `user` 👤 (Guest future)। Hierarchy Admin > Paid Student > User > Guest। এক account-এ এক role (`user_role` enum)।

## Login / Session
Current: PBKDF2 verify → `btl.session` → role fetch → permission check → redirect (Admin→`/admin`, others→`/feed`)। Remember Me / email verification / password reset — ⏳ future (Supabase)। Target: JWT + refresh + auto-renew + RLS।

## Route Protection (actual)
Public: `/`, `/login`, `/register`, `/application-status` · Authenticated: `/feed`, `/create`, `/saved`, `/notifications`, `/profile`, `/settings/delete-account` · Admin: `/admin` + all `/admin/security/*` · `*` → 404

## Security Rules (critical)
Lock **server-enforced** (`auth.users` BEFORE INSERT trigger + `platform_settings.registration_open`) — UI hide নয়। KYC isolated in `profile_kyc` (owner+admin only)। Admin decisions audit-logged (`SecurityEvent`)। Rate limiting on login/registration — future (Supabase)। No secrets/KYC in repo/docs।

## Must Follow For Coding
- Auth core architecture modify করবে না — অন্য module এ integrate হবে একই session/role contract-এ
- Route protection ছাড়া private access নয়; role/permission check Logic/Query-এ, শুধু UI লুকানো নয়
- `localStorage` demo mode ভাঙা যাবে না যতক্ষণ Supabase fully wired
- Status claims: evidence-based (`scripts/smoke-flows.mjs` PASS; `test:schema` 16/16 PASS)

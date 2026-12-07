# Summary-23-Implementation_Status.md

> **Source:** `docs/Done/23_Implementation_Status.md` (v0.1.0, 2026-11-14; build/lint/verify:sql/test:schema ✅)
> **Type:** Fast context for AI/developers — always read the full doc before implementing.
> **Source of truth:** `docs/Done/23_Implementation_Status.md` → `docs/Done/23_Implementation_Status.md` after archiving

## Overview
Project-এর **evidence-based build status** (Phase 1 MVP, v0.1.0)। যা বানানো হয়েছে vs শুধু planned; limitations; next steps। Current reality: demo-first React app (`localStorage`); Supabase schema+RLS লেখা হয়েছে কিন্তু **live apply বাকি**; app এখনো demo mode-এ চলে।

## Core Rules
- **Evidence-based status**: implemented ≠ verified ≠ released; claims need code/build/test evidence.
- **Demo mode ≠ production**: localStorage device/browser-specific.
- **Supabase-কে "active" claim করা যাবে না** যতক্ষণ না live apply + real-JWT RLS test হয়।
- **File uploads = metadata only** (name/size/type); video duration browser-side.
- **Document real changes** here + `21_Changelog.md`; plans ≠ completed work.

## Phase status (2026-11-14)
0 ✅ · 1 ✅ (Vite+React19+TS+Tailwind v4) · 2 ✅ demo (Supabase Auth pending) · 3 ✅ (re-auth Trust-Draft) · 4 🟡 · 5 🟡 (posts/likes/comments/save/search/filters; rich text নাই) · 6 ⏳ · 7 🟡 (Owner gate, Security Center, approval queue, Trust-Draft) · 8 🟡 (+user-targeted security notices; realtime নাই) · 9 🟡 (Puppeteer + PGlite) · 10 ⏳

## What is built (highlights)
- **Master lock**: owner-only `/admin/security` (alias `/admin/security/registration`); owner session guard; `/register` full-page closed state; last-changed + history from `SecurityEvent`.
- **Registration + KYC**: name, email, phone, password strength, **NID front+back OR passport (image + alphanumeric)**, optional note, ~30s video (size/duration probe), explicit **consent + timestamp**; creates `pending` + rich `RegistrationRequest` (`docType`, filenames, `videoDurationSeconds`, `consentAt`, `reviewState`); `BTL-<year>-<id>` reference; `/application-status` (ID+phone, docs-free).
- **Admin approval**: `/admin/security/verification` (search/filter, masked phone, doc-type queue) → Applicant Review (`:requestId`) with checklist (document/face/details/consent) **required** before Approve; Reject/resubmit ≥10-char reason; decisions → audit event + applicant notification; distinct login errors (pending/rejected/suspended); suspend/reactivate.
- **Auth**: PBKDF2-SHA256 (150k iters, random salt), `btl.session` localStorage, `RequireAuth` guard.
- **Feed/create/profile/trust-draft**: dark FB-style feed, optimistic likes, filters; `/create` validation + notification; Trust – Draft (`/settings/delete-account` re-auth PBKDF2 + reason; `/admin/security/trust-vault` related posts/comments/events + ≥10-char review note; snapshot kept after deletion).
- **Comments**: expandable comment section per post; seeded comments; add/delete (owner; admin anywhere); `commentCount` synced; `scripts/smoke-comments.mjs` PASS.
- **Search**: Topbar search re-enabled — client-side `?q=` feed filter (title/body/tags/author); hidden result chip; search-specific empty state; `scripts/smoke-search.mjs` PASS.
- **Comment → author notification**: comment হলে পোস্ট owner-এ bell badge + `/notifications`-এ unread icon; applicant/user-targeted notices যেমন ছিল তেমন।
- **Mobile bottom nav** (`<lg`): Feed/Create/Notifications/Profile fixed bar; sidebar persists on `lg+`.
- `scripts/smoke-search.mjs` → search filter + `?q=` state + comment→author notification: **PASS** (fresh 5173).
- **Save/Bookmark**: toggle per post; `/saved` lists saved posts; sidebar count.
- `scripts/smoke-comments.mjs` → comments open/seed/add/delete + like sync + save/`/saved` roundtrip: **PASS** (5173).
- **Notifications**: list, mark read; applicant-targeted approval/deletion notices + user-targeted security notices + **comment→author notices**.
- **Supabase migration (written, NOT applied)**: `supabase/migrations/202611140001_initial_schema.sql` — 11 tables (`profiles`, `profile_kyc`, `registration_requests`, `posts`, `comments`, `likes`, `notifications`, `deletion_requests`, `audit_snapshots`, `platform_settings`, `admin_logs`) + `profile_cards` view + 7 enums + **34 RLS policies** + 7 RPCs (`my_profile`, `admin_profile_detail`, `admin_profile_kyc`, `admin_set_registration_open`, `admin_decide_registration`, `request_account_deletion`, `admin_decide_deletion`); lock enforced by `auth.users` `BEFORE INSERT` trigger; KYC isolated in `profile_kyc`; counters trigger-driven.

## Evidence (2026-11-14)
- `npm.cmd run build` → success (≈542 kB JS / 48.6 kB CSS; gzip ≈147/9.05)
- `npm.cmd run lint` → 0 errors
- `npm.cmd run verify:sql` → PostgreSQL 18 parser: 188 statements + 23 PL/pgSQL bodies PASS; RLS+policy on all 11 tables; `search_path` pinned
- `npm.cmd run test:schema` → PGlite PostgreSQL 18.6, **16/16 behavioural tests PASS** (lock, approval, visibility, likes/comments, privacy, notifications, Trust-Draft)
- `scripts/smoke-flows.mjs` → **PASS** (register → approve → lock/unlock → create post; no console errors)
- `scripts/smoke-trustdraft.mjs` → **PASS** (deletion request → Trust-Draft → delete → snapshot retained)
- `scripts/smoke-search.mjs` → **PASS** (topbar search filter + `?q=` + comment→author notification flow)

## Limitations
Demo backend; migration **not applied** (no live project/env); file upload metadata-only; browser-side video duration; search is demo client-side (`?q=`), rich editor/realtime/reposts pending; public audit video playback pending; `_backup/` incompatible (reference only).

## Next steps
1. Live apply migration (`supabase db push` + `db lint`) + real-JWT RLS tests
2. Storage buckets (passport/video/post media; signed URLs, admin audit)
3. Supabase Auth + email verification + approval webhook
4. Realtime notifications (12)
5. Rich text editor (8)
6. Search upgrade (13) — demo client-side `?q=` built; production = PostgreSQL full-text
7. Student dashboard (15)
8. Testing + deployment (18, 19)

## Must Follow For Coding
- Don't break lock/KYC/approval/Trust-Draft flows; keep demo mode working until Supabase fully wired.
- Never expose KYC (masked NID only outside admin); never commit secrets/PII.
- Claim Supabase only with applied migration + tested RLS.
- Update `23` + `21_Changelog.md` with real, verified changes only.
- One Prompt = One Feature; preserve backward compatibility.

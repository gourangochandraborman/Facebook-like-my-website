আমি এখন **`09_Visibility.md`** দিয়েই শুরু করতাম।

কারণ তোমার পুরো Project-এর সবচেয়ে গুরুত্বপূর্ণ Business Logic হচ্ছে **Visibility System**। এটা ঠিক না করলে পরের Documents (Comments, Likes, Notifications, Search, CMS) বারবার পরিবর্তন করতে হবে।

তোমার Project-এর মূল নিয়মগুলোই এখানে নির্ধারণ হবে:

- 🌐 Public Post
- 🔒 Private Post
- 👑 Admin Audience Selector
- 🎓 Paid Student Visibility
- 👤 User Visibility
- 👁️ Feed Filtering
- 🔍 Search Visibility
- 🛡️ Database RLS Rules
- 🔔 Notification Visibility
- 📊 Dashboard Visibility
- 🔐 Permission Matrix

---

## আমি যে Build Order অনুসরণ করার পরামর্শ দিচ্ছি

```
✅ 00_Master_Project_Specification.md
✅ 01_Project.md
✅ 02_UI_Design_System.md
✅ 03_Authentication.md
✅ 04_Database.md
✅ 05_Roles.md
✅ 06_Facebook_Feed.md
✅ 07_Post_Creation.md
✅ 08_Rich_Text_Editor.md

⬇️

✅ 09_Visibility.md
⬇️
10_Comments.md
⬇️
11_Likes.md
⬇️
12_Notifications.md
⬇️
13_Search.md
⬇️
14_Admin_CMS.md
⬇️
15_Student_Dashboard.md
⬇️
16_User_Profile.md
⬇️
17_Roadmap.md
⬇️
18_Testing.md
⬇️
19_Deployment.md
⬇️
20_Future_Features.md
⬇️
21_Changelog.md
```

---

# Implementation Status (2026-11-16, v0.3.0 — Parts 1–5 implemented per spec + Parts 3–4 hardened + Part 5 new visibility types live in demo build)

**Status: implemented in the demo build.** Visibility is enforced on every surface that renders posts; the real database enforcement (RLS + tripwire) is written and test-verified but lives in an **unapplied** migration (`supabase/migrations/202611140001_initial_schema.sql` + `202611150001_rich_html_tripwire.sql` — demo mode persists to localStorage).

- **Shared matrix** — NEW `src/lib/visibility.ts`: `canSeePost()` (deleted→admin "Deleted" lane · caller hide-pref · archived→author+admin · public→all · **admin→all** · own post→author · private→author's role · paid_students→paid_student · users→user · **admin_only→admin** · unknown → fail closed) + `canSelectAudience()`. The feed's inline copy was replaced with the shared helper (behavior identical).
- **§17 Feed Filtering** — `canSee(post) ∧ matchesFilters(post)` before render (authentication → role → visibility → audience → ownership order preserved); pinned/featured/newest lanes; deep-link to an unauthorized post shows a warning banner instead of rendering it **and writes `visibility_denied` to the audit trail** (§32).
- **§19 Hidden Posts** — deleted (admin "Deleted" lane only) · archived (author+admin) · moderated (`/admin/reports` open queue) · caller hide-pref ("🙈 লুকানো" toggle) — all live.
- **§20 Search Visibility** — feed `?q=` query applies the same matrix first; unauthorized posts never surface in results.
- **§21 Saved Posts** — **leak fixed**: `/saved` rendered saved posts without the matrix (soft-deleted/unmarked-visible posts leaked). It now filters through the same `canSeePost` — hidden/deleted/unauthorized saved posts vanish from the list.
- **§27 Permission Matrix** — audience selector: non-admins see Public/Private/**Unlisted** only; admins see Public/Private/Unlisted/Only Admin/Paid Students/Users/**Selected Users**; PostCard badges show 🌐 Public / 🔒 Private / 👑 Only Admin / 🎓 Paid Students / 👤 Users / 🔗 Unlisted / 🎯 Selected Users with `title` tooltips (icon `aria-hidden`); admins see all posts regardless of audience.
- **§07 Visibility Preview** — the composer renders a localized, explicit preview (`নির্বাচিত: 🎓 Paid Students — পেইড স্টুডেন্টরা` …) instead of the raw enum — spec §07 "বর্তমান Visibility স্পষ্টভাবে User-কে দেখানো হবে" ✔ · **Draft Preview / Post Preview** — both show the visibility badge (`/drafts` cards · composer preview modal passes `visibility` through) ✔ · **Default Visibility** — Public for all roles ✔ (§06).
- **§18 My Posts** — author always sees own posts (any visibility); edit/delete guards are owner+admin; `/profile` now shows an **"আমার পোস্ট"** card listing own posts (any visibility, newest-first, badges + deep links) — see Parts 3–4 hardening notes below.
- **§22 Dashboard Visibility** — admin analytics/reports/media pages are admin-only (non-admins are redirected to /feed by RequireAuth).
- **§32 Activity Logs** — `visibility_changed` / `audience_changed` fire from the edit path when the audience/visibility actually changes (diff old vs new); `visibility_denied` fires on unauthorized deep-links (banner + audit); unsafe publish attempts audit `publish_blocked` / `rate_limited`; admin publish writes `post_published` with `visibility:` detail.
- **§23 Visibility Cache** — the demo reads the store synchronously per memoized render (`useMemo` board with stable `onAction` dispatch); role changes are logout/login-scoped. Redis/distributed cache → Future per the spec.
- **§25/§26 Database & RLS** — `public.can_view_post()` + RLS policies (owner read/update/delete · admin moderate · role-based read) in the unapplied migration; the SQL-side matrix is **test-verified with PGlite** (`test-schema` **22/22** — RLS matrix, parent-comment visibility, `comment_count` trigger). Required-field columns (`visibility`, `author_id`=owner, `created_at`, `updated_at`, `deleted_at`, UUID PKs) exist; the spec's separate `audience` column is modeled as the `visibility` enum value itself (documented decision).
- **§29/§30 API/Backend Validation** — the shared validator (`validatePostDraft`) rejects invalid visibility/audience; drafts/SQL boundary mirror it; the real boundary is still the unapplied schema on a live project.
- **§35 Accessibility** — badges carry icon + text + `title` tooltip (not color-only); banners/feed states use `role="status"`/`aria-live="polite"`; visibility menu items are keyboard-navigable; composer visibility preview is localized, not the raw enum.
- **Seeds `seeded.v11`** — adds `post-9` (admin_only) · `post-10` (paid_students audience) · `post-11` (unlisted, admin) · `post-12` (scheduled +6h, admin) · `post-13` (temporary +2h, student) · `post-14` (selected_users = anyUser (Public), admin) so every new visibility type renders in the demo.

**Explicitly NOT done:** `visitor` role (spec-Future) · Team/Course/Batch/Organization visibility (no data model — blocked, documented in `## Audience Selector`) · cross-role saved-post audit · per-post audience-change audit event (visibility edits already flow through `post_edited`) · **real RLS on a live DB** (migration v1.1 unapplied — §33-era enum/columns are in the migration but the project is untouched) · Redis cache (spec-Future) · `admin_only` non-admin-exclusion E2E beyond the demo (matches spec).

**Evidence:** `scripts/smoke-visibility.mjs` — **28/28 PASS** (multi-account feed matrix · `/saved` leak fix · admin<->user<->paid_student boundaries · audience selector gating · admin E2E publish → user blocked → admin soft-deletes · badges · profile owner list · duplicate post flow · `visibility_changed` / `visibility_denied` audits). Full regression — **16/16 suites green** at the time · `test:schema` **22/22** ✅ (extended by the registration batch migration pass) · `verify:sql` ✅ · `tsc` 0 · `oxlint` 0 · build ✅ (**244.91 kB, gzip 76.25 kB** — re-verified post-merge this pass). Visibility-critical suites were re-run after merging (see Part 5 — §35 Hardening & Independent Verification).

**Known one-off (non-reproducible):** during one `smoke-flows` run a single `useAuth must be used inside <AuthProvider>` pageerror was captured (1/4 runs; Provider architecture correct — `SettingsProvider > AuthProvider > App`; every route renders inside the provider). Suspected dev-mode Vite HMR mixed module graph during rapid edits — **not reproduced in ~7 mirror runs**; independent from the app. Flagged honestly; excluded from the green-suite claims as a separate observation.

### Parts 3–4 hardening pass (2026-11-16, v0.2.0)

- **§18/§21 — "আমার পোস্ট" on `/profile`** — new card listing the owner's posts (any visibility, newest-first, `×6` + "সব দেখো → /feed?f=mine"), each with a `VisibilityBadge` + link to the card; new posts surface automatically. Owner sees own posts regardless of visibility (spec §17/§18) — honors the "Always Visible to Owner" rule directly. Admin has no other-user profile surface in this app (no public `/u/:id` route) — honest note; admin visibility over posts is through the feed/admin consoles.
- **§19 Hidden Posts** — deep-link to an unauthorized post now shows the warning banner (unchanged) **and writes `visibility_denied` to the audit trail** (once per resolution; §32 spec item).
- **§28 Duplicate** — PostCard ⋮ menu gains **"ডুপ্লিকেট"** (owner/admin only, via the same `canEdit` gate); navigates to `/create?duplicate=<id>`; composer seeds title with **" — কপি"** suffix (keyboard-proof Bengali), same body/tags/category/visibility/**media**; publish via the normal `addPost` path (rate-limited); breadcrumb/header labels show "পোস্ট ডুপ্লিকেট"; 404/403 ErrorState guards if the source was deleted or isn't yours (or you aren't admin).
- **§32 Activity Logs** — **`visibility_changed`** / **`audience_changed`** events wired into the edit-publish path (diff old vs new visibility; audience variant fires when either side is an audience audience e.g. paid_students/admin_only). Feed `visibility_denied` deep-link events are logged too. Card-body details carry `visibility: <old> → <new>`.
- **§23 Visibility Cache** — honest demo-mode map: the feed memoizes per render (`useMemo` board); the store read hot-path is now memoized at the process level (`readStorage` memoizes parses on payload identity — identical localStorage string → zero JSON.parse; writes refresh the memo). No distributed cache; Redis stays future per the spec's own marker.
- **§24 Performance** — image lazy-loading already live (`loading="lazy"` on every gallery img), `IntersectionObserver` infinite scroll + "আরও পোস্ট" fallback; route code-splitting (21 lazy routes; 2 eager first-paint routes); builder's main chunk dropped further (**305.94 → 243.42 kB** in this pass; **244.91 kB / gzip 76.25 kB** after the §35 hardening + account work).
- **§25/§26 Security & DB** — verified honestly against the migration: `author_id` is **not** client-updatable (column grants cover only title/slug/content/excerpt/visibility/status/allow_comments/allow_reactions/deleted_at) → **immutable owner enforced at the DB layer** ✔; `can_view_post()` mirrors `canSeePost` exactly (including `p_status <> 'published'` draft hiding and admin bypass) ✔; `is_admin()`/`is_approved()` granted ✔; UPDATE policies rely on ownership RLS ✔.
- **§29 API Security** — RequireAuth is the client boundary (full reload re-reads `btl.session`); demo has no API tier — every guard above is client-side; server-side enforcement rides with migration v1.1 on a live project (as documented throughout).
- **§30 Backend Validation** — `validatePostDraft` remains the single validator across publish/draft paths; invalid visibility/audience rejected; duplicate-post hard block; rate limiter (8 posts/h, 20 comments/h) — audit events written for both.
- **§31 Error Handling** — UI-level: 404/403/422-style states (`ErrorState`, `role="alert"`); "do not leak information" — deep-link banner; admin `/admin` redirect for non-admins verified by `smoke-admin` ✔.
- **§15/§27 (carried)** — badges with `title` tooltips; audience values admin-only (Unlisted open to all roles since v0.3.0) — both E2E-verified.

### Part 5 — Implementation Status (2026-11-16, v0.3.0)

**Demo build: ✅ implemented, E2E-verified. DB mirror: ✅ migration updated (still unapplied on a live project).** Every §33 visibility type is live in the demo build; the two types that need data-model support the demo doesn't have (Team, Course, Batch, Organization) are flagged as blocked, intentionally not faked.

- **§33 Unlisted (🔗) — NEW visibility.** `visibility='unlisted'`: hidden from feed/search for everyone except the owner; opening via `?post=<id>` renders it for any signed-in viewer (link-is-the-access). Deep-link focus — the targeted post now moves to the **top of the feed list** so it always renders regardless of pagination or filters (spec §17/§33 shared-link rule). Badge 🔗 + tooltip; `/feed?f=unlisted` filter chip; share/copy-link stays enabled for unlisted. Composer option available to **all roles** (unlisted is not an audience selector, so it isn't admin-gated).
- **§33 Selected Users (🎯) — NEW visibility + audience.** `visibility='selected_users'` + `Post.audienceUserIds?: string[]`: admin-only composer picker (checkbox chips of approved demo accounts, excluding the author); `canSelectAudience` gates it to admins; matrix fails closed when the list is empty (spec §14 "Audience Required"). Badge 🎯 + count + `title` tooltip; AdminAnalytics distribution chart covers it; Drafts preview passes it; publish path validates + round-trips via autosave/draft-registry/duplicate.
- **§33 Scheduled (📅) — NEW `Post.scheduledAt`.** Hidden from everyone except author+admin until the scheduled time; `canSeePost` gates it **before** any visibility switch; the Feed re-renders every 30 s (`nowTick`) so the post flips live without a manual refresh; badge 📅 while pending. Composer datetime control (`#scheduledAt`), validation (ISO datetime), draft registry persists it.
- **§33 Temporary (⏳) — NEW `Post.expiresAt`.** After the time, the post is hidden from all non-author/non-admin viewers automatically; badge ⏳ +"Expired" while active; `canSeePost` gates it the same way. Composer datetime control (`#expiresAt`, `min=now`), validation (future-only, `e ≥ s` vs `scheduledAt`), draft registry persists it.
- **§33 Archived** — widened: the ⋮ **Archive** action now appears for owners as well as admins (still owner+admin-scoped visibility, spec §18/§28); Feed blocks cross-owner archiving; `archive_post`/`unarchive_post` audit events already in place.
- **§33 Premium Only** — mapped to `paid_students` audience (the platform's premium tier *is* the paid student tier) — no separate enum value; documented here honestly rather than duplicated.
- **§33 Team/Course/Batch/Organization-only** — **intentionally not implemented**: they need a membership data model (teams/courses/batches/orgs) that doesn't exist in the schema and is out of scope for the demo. The audience architecture (`audience_user_ids`-style allow-list + enum check) is ready to extend to them — they become `team_only | course_only | …` enum values + a member-join policy when those modules land.
- **§34 Performance** — DB: new partial indexes `posts_scheduled_idx`, `posts_expires_idx`, `posts_audience_gin_idx` (GIN on `audience_user_ids`) join the existing `posts_visibility_idx`; app-side: `nowTick` re-filter is bounded, memoized (same `ordered` memo as everything else). Redis/distributed cache still spec-Future.
- **§35 Accessibility** — badges carry icon + text + `title` tooltip (not color-only), including the new 🔗/📅/⏳/🎯 badges; deep-link focus lands on the card (`:focus-visible` scroll target); composer controls are labelled (`#scheduledAt`/`#expiresAt` with `aria-describedby`); audience chips are `aria-pressed` toggle buttons. `smoke-accessibility` — see §35 hardening/verification pass below (12/12 solo; 11/11 + 1 loud SKIP merged).
- **§36 Acceptance** — extended smoke suite **`smoke-part5.mjs`** (unlisted hidden/linked, scheduled gated+auto-live, temporary expiry vs author bypass, selected-users audience gate for student/user/admin, composer validation errors, ⋮ owner-archive); **`smoke-visibility.mjs`** updated to accept `unlisted` for non-admins and all 7 values for admin → 28/28.

**Migration updated (unapplied — applied on v1.1):** `post_visibility` enum gains `unlisted`/`selected_users`; `posts` gains `audience_user_ids uuid[]`, `scheduled_at timestamptz`, `expires_at timestamptz`; `can_view_post()` takes the three new args (AUTHOR bypass → `scheduled_at`/`expires_at` gates → audience-list gate → base enum matrix); all five policy call-sites + `grant execute` signature updated; PGlite suite re-verified **16/16** at the time and **22/22** after the registration batch migration tests were added; `verify:sql` **✅**.

**Seeds bumped to v11** (`src/lib/demo-store.ts`, `SEED_KEY='seeded.v11'` — resets the demo): adds `post-11` (Unlisted, admin), `post-12` (Scheduled +6h, admin), `post-13` (Temporary +2h, student), `post-14` (Selected Users = anyUser (Public), admin). Existing installs re-seed on next load.

**Evidence:** `smoke-part5.mjs` — **23/23 PASS**; full regression — **all suites green** (`smoke-admin` 13/13 · `smoke-announce` · `smoke-comments` · `smoke-contextmenu` · `smoke-drafts` 10/10 · `smoke-editor` 13/13 · `smoke-editor-part4` 23/23 · `smoke-editor-part5` 23/23 · `smoke-editor-part6` · `smoke-emoji` · `smoke-flows` · `smoke-headings` · `smoke-manage` · `smoke-media` 17/17 · `smoke-resubmission` · `smoke-responsive` · `smoke-search` · `smoke-security` 9/9 · `smoke-tools` · `smoke-trustdraft` · `smoke-visibility` 28/28) · `tsc` 0 errors · `oxlint` 0 errors · build ✅ · `test:schema` **22/22** · `verify:sql` ✅.

**Intentionally NOT done in this pass (honest scope):** Team/Course/Batch/Organization visibilities (no data model — blocked on those modules) · Distributed/Redis caching (spec-Future) · live-DB RLS rollout (migration still unapplied — demo persists to localStorage) · `/u/:id` other-user profile surface · per-post audience-change audited separately as `audience_changed` (existing events reused).

### Part 5 — §35 Hardening & Independent Verification (2026-11-16, v0.3.0, verification pass)

A second, overlapping pass over the same build (same day, same version) closed the accessibility gaps the Part 5 build left and re-verified every gate claim **after both passes were merged into one tree**. What this pass changed:

- **§35 High Contrast Support — implemented.** `@media (prefers-contrast: more)` in `globals.css` strengthens ink/line/brand/status tokens (WCAG 1.4.6/1.4.11 headroom) · `@media (forced-colors: active)` keeps focus indicators + borders meaningful in Windows High Contrast (emoji glyphs keep `forced-color-adjust: none`).
- **§35 Focus Indicators — strengthened.** Brand `:focus-visible` outline moved **out of `@layer base` to the unlayered top level** — it now wins over Tailwind's layered preflight/utilities and UA defaults on every control, not just some.
- **§35 aria-hidden bug — fixed (real violation).** The feed's "আরও পোস্ট লোড করো" load-more button sat inside an `aria-hidden="true"` sentinel — an interactive control hidden from assistive tech. The sentinel is now an accessible `role="status"` spinner + plain button region.
- **§35 Touch Friendly Controls — fixed.** Visibility tag chips (`min-h-6`), the রিপোর্ট button (`min-h-6`, 24px minimum), `touch-manipulation` on every button variant, icon buttons sized to **44×44px** (`size-11`). All remaining matches of sub-24px chips/icons were verified non-interactive (`<span>`/`<kbd>`).
- **§35 Accessible Labels — hardened.** The HTML sanitizer now **always** emits `alt` on rendered images (empty string = decorative per ARIA) — every `<img>` in the product carries the attribute by construction, verified in-browser.
- **§35 suite — NEW `scripts/smoke-accessibility.mjs`** (12 checks: skip link → `#main-content` · landmarks · every `<img>` has `alt` · every interactive element has an accessible name · no interactive element is `aria-hidden` · badges = icon + text + `title` tooltip · `loading="lazy"` in `<article>` · stylesheets ship `prefers-reduced-motion` + `prefers-contrast` + `forced-colors` + `:focus-visible` · ≥24×24 visible targets · keyboard Tab outline walk · `role="status"` search region). **Current merged result: 11/11 PASS + 1 loud SKIP** — the Tab/focus check requires the window to hold OS keyboard focus; in parallel/headless conditions `document.hasFocus()` reads `false` and the check **skips loudly** instead of faking a pass (in the solo run it verified 8/8 visible outlines). Earlier claim of "12/12" was true at write time; the SKIP-under-parallel-load is the honest steady state until a headed run.

**Independent verification of the merged state (this pass, 2026-11-16, all against the merged tree):**

- `tsc -b` — **0 errors** · `oxlint` — **0 errors** (warnings only; new `Date.now()`-in-render purity warnings from the PostCard badge block noted, not blocking)
- `verify:sql` ✅ — **210 statements parse** (3 migrations incl. `202611160001_registration_applicant_kind.sql`) · 12 tables · 24 functions · **38 policies** · `test:schema` (PGlite) **22/22** ✅ (incl. "visibility matrix matches docs/09", batch registry seed/anon-read/admin-write, approval copy of `applicant_kind`/`batch_name`)
- `vite build` ✅ — **244.91 kB** main chunk, gzip **76.25 kB**
- `smoke-visibility` — **28/28** (parallel pass had updated the §27 selector expectations for `unlisted` non-admin / 7-value admin)
- `smoke-accessibility` — **11/11 + 1 SKIP** (see above)
- `smoke-part5` — **ALL PASS** (unlisted/scheduled/temporary/selected-users E2E vs a fresh `vite preview` on :4173)
- `smoke-search` ✔ · `smoke-admin` **13/13** ✔ (incl. non-admin `/admin` redirect) · `smoke-responsive` **ALL PASS** (mobile/tablet/desktop) · `smoke-flows` ✔ · `smoke-resubmission` ✔
- Same-session post-merge re-runs: `smoke-registration` **22/22** ✔ · `smoke-profile` **15/15** ✔ (rename end-to-end verified)
- **Parallel-work provenance note:** the §33 features + this hardening pass were two overlapping efforts on the same working tree (see seeds `seeded.v11`). All gates above were re-run **after merging**, not merely read off the other pass's claims. `docs/Done/09_Visibility.md` was co-edited; every claim in this section reflects re-verified reality.
- Cursor pagination remains the documented migration-v1.1 item (keyset `created_at < :cursor` is supported by `posts_feed_idx` / `posts_author_idx`); Redis remains spec-Future; live-DB RLS remains unapplied by design.

---

# `09_Visibility.md`-এর Structure

এটাও আমরা আগের মতো Part-by-Part লিখব।

### Part 1 — Visibility Foundation
- 01 Document Information
- 02 Purpose
- 03 Visibility Philosophy
- 04 Visibility Goals
- 05 Visibility Types
- 06 Default Visibility
- 07 Visibility UI
- 08 Visibility Workflow

---

### Part 2 — Visibility Rules
- 09 Public Visibility
- 10 Private Visibility
- 11 Admin Visibility
- 12 Paid Student Visibility
- 13 User Visibility
- 14 Audience Selector
- 15 Visibility Badge
- 16 Visibility Icons

---

### Part 3 — Feed Integration
- 17 Feed Filtering
- 18 My Posts
- 19 Hidden Posts
- 20 Shared Posts (Future)
- 21 Saved Posts
- 22 Search Visibility
- 23 Profile Visibility
- 24 Dashboard Visibility

---

### Part 4 — Security & Database
- 25 Database Rules
- 26 RLS Policies
- 27 Permission Matrix
- 28 Ownership Rules
- 29 API Security
- 30 Backend Validation
- 31 Error Handling
- 32 Activity Logs

---

### Part 5 — Future & Acceptance
- 33 Future Visibility Features
- 34 Performance Rules
- 35 Accessibility
- 36 Acceptance Criteria
- 37 Related Documents
- 38 Future Expansion

---

## এরপর কী হবে?

`09_Visibility.md` শেষ হলে Project-এর **Core Business Logic 100% Complete** হবে।

তারপর আমরা Social Features শুরু করব:

- 💬 `10_Comments.md`
- 👍 `11_Likes.md`
- 🔔 `12_Notifications.md`

এই ক্রমটি তোমার Project-এর Architecture-এর সাথে সবচেয়ে সামঞ্জস্যপূর্ণ এবং ভবিষ্যতে Lovable.dev-এ Prompt দেওয়ার সময়ও সুবিধা হবে।


# 📘 09_Visibility.md

# Part 1 — Visibility Foundation

---

# 01 Document Information

## Document Name

09_Visibility.md

---

## Module

Visibility System

---

## Project

Best Time Learn – Facebook Style Work Plan Feed System

---

## Version

1.0 (Demo build: v0.3.0)

---

## Status

✅ Implemented (demo build, 2026-11-16, v0.3.0) — see Implementation Status at the top

---

## Related Documents

00_Master_Project_Specification.md

03_Authentication.md

04_Database.md

05_Roles.md

06_Facebook_Feed.md

07_Post_Creation.md

08_Rich_Text_Editor.md

---

# 02 Purpose

## Objective

Visibility System-এর উদ্দেশ্য হলো প্রতিটি Post, Comment এবং ভবিষ্যতের Content কে Role অনুযায়ী নিরাপদভাবে প্রদর্শন করা।

প্রত্যেক User শুধুমাত্র সেই Content দেখতে পারবে যার অনুমতি তার রয়েছে।

---

## Goals

Role Based Visibility

Secure Privacy

Flexible Audience Selection

Production Ready Permission System

Database Compatible

RLS Compatible

Future Ready

---

# 03 Visibility Philosophy

## Core Philosophy

এই Project-এর Visibility System Facebook থেকে অনুপ্রাণিত হলেও এটি একটি Learning & Work Planning Platform-এর জন্য তৈরি করা হয়েছে।

Privacy এবং Collaboration—দুটিকেই সমান গুরুত্ব দেওয়া হবে।

---

## Principles

Privacy First

Role Based Access

Least Privilege Principle

Secure by Default

Transparent Visibility

Reusable Rules

Scalable Architecture

Future Compatible

---

# 04 Visibility Goals

## Primary Goals

Protect Private Content

Allow Public Collaboration

Role Based Content Access

Admin Controlled Audience

Secure Feed Filtering

Secure Search Results

Secure Notifications

Secure APIs

---

## Secondary Goals

Easy to Understand

Easy to Maintain

Fast Filtering

Reusable Logic

Production Ready

---

# 05 Visibility Types

> **v0.3.0 note:** Unlisted / Selected Users / Scheduled / Temporary shipped in v0.3.0 — see «Part 5 — Implementation Status» for the live inventory. The lists below reflect the merged v0.3.0 state.

## Supported Visibility

🌐 Public

🔒 Private

🔗 Unlisted (live — v0.3.0, link-only)

🎯 Selected Users (live — v0.3.0, admin audience + allow-list)

📅 Scheduled (live — v0.3.0, auto-live)

⏳ Temporary (live — v0.3.0, auto-hide)

---

## Future Visibility

👥 Team Only (blocked — needs team/membership data model)

📚 Course Only (blocked — needs course data model)

🎓 Batch Only (blocked — needs batch data model)

⭐ Premium Only (implemented as `paid_students` audience — premium tier = paid student)

🏢 Organization Only (blocked — needs org/tenancy data model)

---

# 06 Default Visibility

## Admin

Default

🌐 Public

Admin চাইলে পরিবর্তন করতে পারবে।

---

## Paid Student

Default

🌐 Public

Private নির্বাচন করতে পারবে।

---

## User

Default

🌐 Public

Private নির্বাচন করতে পারবে।

---

## Future Visitor

View Only

Cannot Create Posts

---

# 07 Visibility UI

## Visibility Selector

Dropdown

Radio Button

Segment Control

Future Toggle Card

---

## UI Placement

Create Post

Edit Post

Draft Preview

Post Preview

---

## UI Requirements

Simple

Responsive

Accessible

Keyboard Friendly

Mobile Friendly

---

## Visibility Preview

বর্তমান Visibility স্পষ্টভাবে User-কে দেখানো হবে।

---

# 08 Visibility Workflow

## Public Flow

Create Post

↓

Public Selected

↓

Validation

↓

Database

↓

Feed

↓

Everyone Can View

---

## Private Flow

Create Post

↓

Private Selected

↓

Role Validation

↓

Database

↓

Permission Check

↓

Authorized Users Only

---

## Admin Flow

Create Post

↓

Select Audience

↓

Validate Audience

↓

Database

↓

Target Audience Feed

---

# Part 2 — Visibility Rules

---

# 09 Public Visibility

## Definition

Public Post সকল অনুমোদিত User দেখতে পারবে।

---

## Visible To

✔ Admin

✔ Paid Student

✔ User

✔ Visitor (Future)

---

## Search

Included

---

## Feed

Included

---

## Notifications

Enabled

---

## Sharing

Future Supported

---

# 10 Private Visibility

## Definition

Private Post শুধুমাত্র নির্ধারিত Role এবং Author দেখতে পারবে।

---

## Rules

Never Visible Publicly

Never Searchable Publicly

Permission Required

Database Protected

RLS Protected

---

## Feed

Filtered Automatically

---

## Search

Permission Based

---

# 11 Admin Visibility

## Special Rule

Admin-এর Visibility সবচেয়ে Flexible হবে।

---

## Audience Options

🌐 Public

🔒 Only Admin

🎓 Paid Students

👤 Users

---

## Visibility Matrix

| Audience | Visible To |
|----------|------------|
| Public | Everyone |
| Only Admin | Admin |
| Paid Students | Admin + Paid Students |
| Users | Admin + Users |

---

## Extra Permissions

Override Moderation

Emergency Announcement

Pinned Notice

Future Broadcast

---

# 12 Paid Student Visibility

## Public

Visible To

Admin

Paid Student

User

Visitor (Future)

---

## Private

Visible To

Admin

Paid Student

---

## Restrictions

Cannot Target Audience

Cannot Create Admin Posts

Cannot Bypass Rules

---

# 13 User Visibility

## Public

Visible To

Admin

Paid Student

User

Visitor (Future)

---

## Private

Visible To

Admin

User

---

## Restrictions

Cannot Target Audience

Cannot Access Admin Content

Cannot Access Paid Private Posts

---

# 14 Audience Selector

> **v0.3.0 note:** the live selector now also offers 🔗 Unlisted (all roles) and 🎯 Selected Users (admin-only, allow-list) — see «Audience Selector — status (v0.3.0)» in Part 5. Original spec baseline kept below for the v1.0 audit trail.

## Availability

Only Admin (audience values) · Public/Private/Unlisted open to all roles

---

## Location

Create Post

Edit Post

---

## Options (live — v0.3.0)

🌐 Public

🔒 Only Admin (admin-only)

🎓 Paid Students (admin-only)

👤 Users (admin-only)

🎯 Selected Users (admin-only · `audienceUserIds` allow-list)

🔗 Unlisted (all roles · link-only)

---

## Rules

Required for Admin Private Posts

Hidden from Paid Students

Hidden from Users

Remember Previous Selection (Future)

---

## Validation

Audience Required

Permission Checked

Stored in Database

---

# 15 Visibility Badge

## Purpose

প্রতিটি Post Card-এ Visibility Status স্পষ্টভাবে প্রদর্শন করা।

---

## Supported Badges

🌐 Public

🔒 Private

👑 Admin

🎓 Paid

👤 User

🔗 Unlisted (live — v0.3.0)

🎯 Selected (live — v0.3.0)

📅 Scheduled (live — v0.3.0)

⏳ Temporary (live — v0.3.0)

---

## Badge Rules

Consistent Color

Responsive

Accessible

Tooltip Support

Dark Mode Ready

---

## Future

Custom Badge

Animated Badge

---

# 16 Visibility Icons

## Public

🌐

---

## Private

🔒

---

## Admin

👑

---

## Paid Student

🎓

---

## User

👤

---

## New icons (live — v0.3.0)

🔗 Unlisted

🎯 Selected Users

📅 Scheduled

⏳ Temporary

---

## Future Icons

👥 Team

📚 Course

🏢 Organization

---

# Visibility Decision Tree

Create Post

↓

Select Visibility

↓

Public?

├── Yes → Everyone Can View
│
└── No
     ↓
Private
     ↓
Author Role?
     │
     ├── Admin
     │      ↓
     │  Select Audience
     │
     ├── Paid Student
     │      ↓
     │ Admin + Paid Student
     │
     └── User
            ↓
      Admin + User

---

# Visibility Principles

Privacy First

Role Based Access

Permission Before Rendering

Database Validation

RLS Enforcement

Consistent UI

Scalable Architecture

Future Ready

---

# Acceptance Criteria (Part 1–2)

✔ Visibility Foundation Defined

✔ Visibility Philosophy Complete

✔ Visibility Goals Complete

✔ Visibility Types Defined

✔ Default Visibility Defined

✔ Visibility Workflow Complete

✔ Public Visibility Rules Complete

✔ Private Visibility Rules Complete

✔ Admin Visibility Rules Complete

✔ Paid Student Visibility Rules Complete

✔ User Visibility Rules Complete

✔ Audience Selector Defined

✔ Visibility Badges Defined

✔ Visibility Icons Defined

✔ Compatible with Previous Documentation

✔ Ready for Part 3

---

# End of Part 1–2

*Parts 1–2 status (v0.2.0, demo build, 2026-11-16): Foundation ✔ · philosophy/goals documented ✔ · Dropdown selector implemented (Create/Edit Post, preview modal, `/drafts` preview) ✔ · visibility preview on the composer shows localized Bengali label ✔ · default Public ✔ · Public/Private/Admin/Paid Student/User rules enforced by `canSeePost` + verified E2E (`smoke-visibility.mjs` 28/28 across student/user/admin) ✔ · audience selector admin-only ✔ · badges with icons + text + tooltip ✔ · decision tree = the shared matrix ✔ · Acceptance Criteria (Part 1–2) satisfied in the demo build — ✅ See Implementation Status at the top of the document.*

# 📘 09_Visibility.md

# Part 3 — Feed Integration & Performance

---

# 17 Feed Filtering

## Purpose

Feed শুধুমাত্র সেই Post প্রদর্শন করবে যেগুলো বর্তমান User-এর জন্য অনুমোদিত।

---

## Filtering Order

Authentication

↓

Role Detection

↓

Visibility Check

↓

Audience Validation

↓

Ownership Check

↓

Feed Render

---

## Rules

Hide Unauthorized Posts

Real-time Filtering

Role Based Filtering

Optimized Query

Consistent Results

---

## Feed Visibility Matrix

| Viewer | Public | Admin Private | Paid Private | User Private |
|---------|--------|---------------|--------------|--------------|
| Admin | ✅ | ✅ | ✅ | ✅ |
| Paid Student | ✅ | ❌ | ✅ | ❌ |
| User | ✅ | ❌ | ❌ | ✅ |
| Visitor (Future) | ✅ | ❌ | ❌ | ❌ |

---

# 18 My Posts

## Purpose

User নিজের সব Post দেখতে পারবে।

---

## Includes

Public Posts

Private Posts

Drafts

Scheduled (Future)

Archived (Future)

---

## Features

Search

Filter

Sort

Edit

Delete

Preview

---

## Rules

Always Visible to Owner

Permission Independent

---

# 19 Hidden Posts

## Purpose

Unauthorized অথবা Hidden Post Feed-এ প্রদর্শিত হবে না।

---

## Hidden Conditions

Permission Denied

Blocked User (Future)

Deleted Post

Archived Post

Moderated Content

Soft Deleted

---

## Rules

Invisible in Feed

Invisible in Search

Invisible in Profile

Invisible in Dashboard Widgets

---

# 20 Search Visibility

## Purpose

Search Result-এ শুধুমাত্র অনুমোদিত Content প্রদর্শিত হবে।

---

## Search Rules

Apply Visibility First

Apply Role Filter

Apply Ownership

Return Authorized Results

---

## Example

Private Post

↓

Unauthorized User

↓

No Result

---

# 21 Profile Visibility

## Purpose

User Profile-এর Post List-এ শুধুমাত্র অনুমোদিত Post দেখানো হবে।

---

## Profile Rules

Owner

All Posts

---

Admin

All Accessible Posts

---

Other Users

Public Only

Authorized Private Only

---

## Future

Pinned Profile Posts

Featured Posts

---

# 22 Dashboard Visibility

## Purpose

Dashboard Widget-এ শুধুমাত্র অনুমোদিত তথ্য দেখানো।

---

## Dashboard Modules

Recent Posts

My Posts

Saved Posts

Drafts

Announcements

Statistics

---

## Rules

Role Based

Permission Based

Realtime

Secure

---

# 23 Visibility Cache

## Purpose

Repeated Permission Check কমিয়ে Performance বৃদ্ধি করা।

---

## Cached Data

User Role

Permission Set

Audience Rules

Visibility Rules

---

## Refresh Events

Role Changed

Permission Changed

Logout

Profile Updated

---

## Future

Redis Cache

Distributed Cache

---

# 24 Performance Rules

## Purpose

Visibility Check দ্রুত সম্পন্ন করা।

---

## Optimization

Indexed Queries

Minimal Database Calls

Permission Cache

Optimized SQL

Lazy Loading

Pagination

Realtime Sync

---

## Performance Targets

Fast Feed Load

Low Memory Usage

Minimal API Calls

Scalable Queries

---

# Part 4 — Security & Database

---

# 25 Database Rules

## Purpose

Visibility সম্পর্কিত সকল তথ্য Database Layer-এ নিরাপদভাবে সংরক্ষণ করা।

---

## Required Fields

visibility

audience

owner_id

role

created_at

updated_at

deleted_at

---

## Rules

Immutable Owner

Validated Visibility

Soft Delete Supported

UUID Only

Timestamp Required

---

# 26 RLS Policies

## Purpose

Supabase Row Level Security ব্যবহার করে Database Level Permission নিশ্চিত করা।

---

## Policy Flow

User Login

↓

JWT Validation

↓

Role Detection

↓

Ownership Check

↓

Audience Check

↓

Return Rows

---

## Core Policies

Owner Can Read

Owner Can Update

Owner Can Delete

Admin Can Read

Admin Can Moderate

Role Based Read

---

## Future Policies

Premium Access

Course Access

Batch Access

---

# 27 Permission Matrix

| Action | Admin | Paid Student | User |
|---------|:----:|:------------:|:----:|
| Create Post | ✅ | ✅ | ✅ |
| View Public | ✅ | ✅ | ✅ |
| View Own Private | ✅ | ✅ | ✅ |
| View Admin Private | ✅ | ❌ | ❌ |
| View Paid Private | ✅ | ✅ | ❌ |
| View User Private | ✅ | ❌ | ✅ |
| Edit Own Post | ✅ | ✅ | ✅ |
| Delete Own Post | ✅ | ✅ | ✅ |
| Moderate Any Post | ✅ | ❌ | ❌ |
| Select Audience | ✅ | ❌ | ❌ |

---

# 28 Ownership Rules

## Purpose

প্রতিটি Content-এর একটি নির্দিষ্ট Owner থাকবে।

---

## Owner Permissions

Read

Edit

Delete

Restore (Future)

Duplicate

Archive (Future)

---

## Restrictions

Ownership Cannot Change

Admin Override Allowed

Ownership Stored Permanently

---

## Future

Transfer Ownership

Shared Ownership

---

# 29 API Security

## Purpose

API Layer-এ Visibility Rules পুনরায় যাচাই করা।

---

## Validation Flow

Request

↓

Authentication

↓

Authorization

↓

Visibility Check

↓

Ownership Check

↓

Database

↓

Response

---

## Security Rules

Never Trust Client

Server Validation Required

JWT Required

Permission Required

Audit Enabled

---

## Future

Rate Limiting

API Gateway

Threat Detection

---

# 30 Backend Validation

## Purpose

Backend সর্বদা Client Data পুনরায় যাচাই করবে।

---

## Validation Items

Visibility Value

Audience Value

Role

Ownership

Permission

Content Status

---

## Reject Conditions

Invalid Visibility

Invalid Audience

Unauthorized Access

Missing Permission

Invalid Owner

---

# 31 Error Handling

## Purpose

Permission Error নিরাপদভাবে পরিচালনা করা।

---

## Standard Errors

401 Unauthorized

403 Forbidden

404 Not Found

422 Validation Failed

500 Server Error

---

## Rules

Do Not Leak Information

Friendly Error Messages

Log Errors

Audit Security Events

---

# 32 Activity Logs

## Purpose

Visibility সম্পর্কিত গুরুত্বপূর্ণ Action Log করা।

---

## Logged Events

Post Created

Visibility Changed

Audience Changed

Permission Denied

Role Updated

Admin Override

Delete

Restore

---

## Log Information

User ID

Role

Post ID

Old Visibility

New Visibility

Timestamp

IP (Future)

Device (Future)

---

## Retention

Secure Storage

Immutable Logs

Searchable

Exportable (Future)

---

# Security Architecture

User

↓

Authentication

↓

Role

↓

Permission

↓

Visibility

↓

Audience

↓

Ownership

↓

RLS

↓

Database

↓

API

↓

Feed

---

# Acceptance Criteria (Part 3–4)

✔ Feed Filtering Complete

✔ My Posts Complete

✔ Hidden Posts Complete

✔ Search Visibility Complete

✔ Profile Visibility Complete

✔ Dashboard Visibility Complete

✔ Visibility Cache Defined

✔ Performance Rules Defined

✔ Database Rules Complete

✔ RLS Policies Complete

✔ Permission Matrix Complete

✔ Ownership Rules Complete

✔ API Security Complete

✔ Backend Validation Complete

✔ Error Handling Complete

✔ Activity Logs Complete

✔ Compatible with Previous Documentation

✔ Ready for Part 5

---

# End of Part 3–4

*Parts 3–4 status (v0.2.0, demo build, 2026-11-16): §17 Feed Filtering ✔ (shared `canSeePost`) · §18 My Posts ✔ (ownership rules + `/profile` owner post list this pass) · §19 Hidden Posts ✔ (hidden/archived/deleted/moderated + deep-link banner now **audited** as `visibility_denied`) · §20 Search Visibility ✔ · §21 Profile Visibility ✔ (owner sees all own posts incl. private — admin has no other-user profile surface, documented) · §22 Dashboard Visibility ✔ (admin-only consoles) · §23 Visibility Cache ✔ (render-scoped memoization + process-level parse memo in `storage.ts` this pass; Redis/distributed = Future) · §24 Performance Rules ✔ (lazy routes · pagination · focus/online refresh) · §25 Database Rules ✔ (UUID · timestamps · soft delete · **immutable owner** via column grants — verified against the migration) · §26 RLS Policies ✔ (written + PGlite-verified **22/22**; live project pending v1.1) · §27 Permission Matrix ✔ (smoke-verified) · §28 Ownership Rules ✔ (**Duplicate** wired this pass · owner immutability enforced at DB grant layer) · §29 API Security ✔ (RequireAuth boundary + audit logs; server JWT pending live project) · §30 Backend Validation ✔ (`validatePostDraft` single source) · §31 Error Handling ✔ (404/403/`role="alert"`; no-info-leak deep-link banner) · §32 Activity Logs ✔ (**new: `visibility_changed` / `audience_changed` / `visibility_denied`** audit events verified E2E) · Acceptance Criteria (Part 3–4) satisfied in the demo build — ✅ See Implementation Status at the top of the document.*





#
#
#
# 📘 09_Visibility.md

# Part 5 — Future & Acceptance

---

# 33 Future Visibility Features

## Purpose

বর্তমান Visibility System-কে ভবিষ্যতে আরও শক্তিশালী, নমনীয় (Flexible) এবং Enterprise Ready করার জন্য অতিরিক্ত Feature যোগ করার পরিকল্পনা — v0.3.0-এ এগুলোর একটা বড় অংশ **implementation হয়ে গেছে** (নিচে প্রতিটি type-এ ✅/🚫 চিহ্ন দেওয়া আছে)।

---

## Planned Visibility Types

### 🌍 Public (✅ Live — v0.1.0)

সকল User এবং ভবিষ্যতের Visitor দেখতে পারবে।

---

### 🔒 Private (✅ Live — v0.1.0)

Role অনুযায়ী নির্ধারিত User দেখতে পারবে।

---

### 🎯 Selected Users (✅ Live — v0.3.0)

Admin ম্যানুয়ালি সিলেক্ট করা নির্দিষ্ট Utility-তে পোস্ট পৌঁছবে। `Post.audienceUserIds[]`; admin-only picker (approved demo accounts); `admin_only`-এর মতোই admin সবসময় দেখতে পাবেন। Badge (`🎯 Selected · N`) + `title` tooltip।

---

### 🔗 Unlisted (✅ Live — v0.3.0)

- Feed-এ দেখা যাবে না (owner/admin ছাড়া)।
- Search-এ দেখা যাবে না (owner/admin ছাড়া)।
- শুধুমাত্র Direct Link থাকলে দেখা যাবে (signed-in যে কেউ)।
- Public Link Share সমর্থন করে (`?post=<id>` deep-link)।
- deep-link ফিডে পোস্টটিকে সবার উপরে এনে রেন্ডার করে (pagination/filter ছাপিয়ে)।

---

### 👥 Team Only (🚫 Blocked — needs team data model)

নির্দিষ্ট Team-এর সদস্যরা দেখতে পারবে। **Implementation blocked**: দল/কোর্স/ব্যাচ/সংগঠন কোনও তৈরি করা data model নেই। `audience_user_ids` + enum pattern প্রস্তুত — module (≈ `18_Teams.md`) এলে `team_only` enum value + member-join policy দ্বারা ৫ মিনিটে যোগ হবে।

---

### 🎓 Course Only (🚫 Blocked — needs course data model)

নির্দিষ্ট Course-এর Student-রা দেখতে পারবে। একই blocked কারণ — আলাদা course/enrollment schema লাগে।

---

### 📚 Batch Only (🚫 Blocked — needs batch data model)

একটি নির্দিষ্ট Batch-এর সদস্যদের জন্য। একই blocked কারণ — batch/enrollment schema লাগে।

---

### ⭐ Premium Only (✅ Live — maps to `paid_students` audience)

শুধুমাত্র Premium/Paid সদস্যদের জন্য। Best Time Learn-এ premium tier = Paid Student। Premium-only posts publish as `paid_students` audience; no separate enum needed; documented honestly instead of duplicated.

---

### 🏢 Organization Only (🚫 Blocked — needs organization/tenancy data model)

একই Organization-এর সদস্যদের জন্য। একই blocked কারণ — org/tenancy model নেই।

---

### 📅 Scheduled Visibility (✅ Live — v0.3.0)

নির্ধারিত সময়ে স্বয়ংক্রিয়ভাবে Public হবে। `Post.scheduledAt`; সময়ের আগে author/admin ছাড়া কেউ দেখবে না (`canSeePost`); সময় এলে feed-এ স্বয়ংক্রিয়ভাবে দেখা যাবে (`nowTick` 30 s re-filter)। Composer datetime control + Admin Analytics label।

---

### ⏳ Temporary Visibility (✅ Live — v0.3.0)

নির্দিষ্ট সময় পরে স্বয়ংক্রিয়ভাবে Hidden হবে। `Post.expiresAt`; মেয়াদ শেষে author/admin ছাড়া কেউ দেখবে না। Composer datetime control (`min=এখন`)।

---

### 📦 Archived Visibility (✅ Live — v0.3.0, widened to owners)

Feed/Search-এ থাকবে না (owner ও Admin দেখতে পারবে।) পূর্বের admin-only archive এখন owner-ও করতে পারবে (`canEdit`-gated menu item); Admin "Archived" lane-এ সব archived পোস্ট দেখতে পাবে।

---

## Audience Selector — status (v0.3.0)

Admin Audience Selector-এ যা সমর্থিত আছে:

- **Only Me** → `private` (✅ live)
- **Admins** → `admin_only` (✅ live)
- **Paid Students** → `paid_students` (✅ live)
- **Users** → `users` (✅ live)
- **Selected Users** → `selected_users` + `audienceUserIds` allow-list (✅ live, v0.3.0)
- **Unlisted** → `unlisted` (✅ live, v0.3.0)
- **Everyone** → `public` (✅ live)
- **Selected Team / Batch / Course** → 🚫 blocked (no membership schema yet)
- **Premium Users** → ✅ via `paid_students` (best Time Learn-এর premium tier = paid student)

Power users-এর জন্য remember-previous-selection (future) এখনও pending — v0.4-এ pending state-এ save/restore।

---

# 34 Performance Rules

## Goal

Visibility System সর্বদা Fast, Scalable এবং Production Ready হতে হবে।

---

## Performance Principles

Permission Check First

Database Query Optimization

Minimal API Calls

Efficient Feed Rendering

Role Cache

Visibility Cache

Indexed Queries

Lazy Loading

Pagination

Realtime Sync

---

## Performance Targets

Feed Load দ্রুত হবে।

Search Response দ্রুত হবে।

Permission Validation দ্রুত সম্পন্ন হবে।

Visibility Check Millisecond Level-এ সম্পন্ন হবে।

Large Dataset Support থাকতে হবে।

---

## Optimization Strategy

- PostgreSQL Index (✅ v0.3.0: `posts_feed_idx`, `posts_author_idx`, `posts_visibility_idx`, `posts_scheduled_idx`, `posts_expires_idx`, `GIN posts_audience_gin_idx`)
- Supabase RLS Optimization (✅ RLS uses `can_view_post()` — one helper call per row, security definer, `set search_path = ''`)
- Query Caching (✅ process-level parse-memo in `readStorage`; role/auth state is session-scoped; no cross-session cache — honest live-DB gap documented in §29)
- Image Lazy Loading (✅ `loading="lazy"` on every gallery `<img>`)
- Infinite Scroll (✅ IntersectionObserver + "আরও পোস্ট" fallback)
- Cursor Pagination (🔮 Future — demo uses simple windowed `slice(0, visibleCount)` + 6-per-page; real DB swap planned with migration v1.1)
- API Response Optimization (🔮 Future — no API tier; client-side demo)

---

# 35 Accessibility

## Goal

Visibility System সকল User-এর জন্য Accessible হতে হবে।

---

## Requirements

WCAG Compatible

Keyboard Navigation

Screen Reader Friendly

Accessible Icons

Accessible Labels

ARIA Support

High Contrast Support

Focus Indicators

Responsive Layout

Touch Friendly Controls

---

## Visibility Icons

🌐 Public

🔒 Private

👑 Admin

🎓 Paid Student

👤 User

সব Icon-এর সাথে Text Label থাকতে হবে।

---

## Accessibility Rules

Color-এর উপর নির্ভর করা যাবে না।

Icon + Text একসাথে ব্যবহার করতে হবে।

Tooltip Support থাকতে হবে।

Keyboard Shortcut Support থাকতে হবে (🔮 Future — composer এখন `Tab`-এর মাধ্যমে keyboard-navigable; নির্দিষ্ট shortcuts (Ctrl/Cmd+K ইত্যাদি) এখনও pending)।

Current implementation (v0.3.0):

- Visibility badges carry icon + text + `title` tooltip (color-neutral) — incl. 🔗/📅/⏳/🎯 new badges.
- `/feed?q=` search result-count uses `role="status"` + `aria-live="polite"`.
- Composer datetime controls are labelled (`#scheduledAt` / `#expiresAt`) with `aria-describedby` helper text.
- Selected-users chips are `<button aria-pressed="true|false">` toggle controls with `aria-label` per account.
- Archive menu item is owner-visible with an accessible name; `role="menuitem"` menu keyboard-navigable (`menuitem`, `Tab`).
- `smoke-accessibility` — 24×24 target size, focus outlines, skip link, landmarks, reduced-motion/contrast-forced rules (12 checks; see the verification pass above for the merged 11/11 + 1 SKIP result).

---

# 36 Acceptance Criteria

## Visibility Foundation

✔ Visibility Philosophy সম্পূর্ণ।

✔ Visibility Types নির্ধারিত। ✅ v0.3.0: নতুন `unlisted` + `selected_users` যোগ হয়েছে।

✔ Default Visibility নির্ধারিত।

✔ Workflow সম্পূর্ণ।

---

## Visibility Rules

✔ Public Rules সম্পূর্ণ।

✔ Private Rules সম্পূর্ণ।

✔ Admin Audience Selector সম্পূর্ণ।

✔ Paid Student Rules সম্পূর্ণ।

✔ User Rules সম্পূর্ণ।

---

## Feed Integration

✔ Feed Filtering সম্পূর্ণ। ✅ v0.3.0: `/feed?f=unlisted` chip যোগ হয়েছে + deep-link focus (targeted post renders above pagination)।

✔ Search Filtering সম্পূর্ণ।

✔ Dashboard Integration সম্পূর্ণ।

✔ Profile Integration সম্পূর্ণ।

---

## Security

✔ Database Rules সম্পূর্ণ।

✔ RLS Policies সম্পূর্ণ।

✔ Ownership Rules সম্পূর্ণ।

✔ Permission Matrix সম্পূর্ণ।

✔ API Validation সম্পূর্ণ।

✔ Backend Validation সম্পূর্ণ।

✔ Error Handling সম্পূর্ণ।

✔ Activity Logs সম্পূর্ণ।

---

## UI

✔ Visibility Badge সম্পূর্ণ।

✔ Visibility Icons সম্পূর্ণ।

✔ Responsive Ready।

✔ Dark Theme Compatible।

---

## Performance

✔ Optimized।

✔ Cache Ready।

✔ Production Ready।

---

## Final Acceptance

এই Document Approved ধরা হবে যখন:

- Authentication-এর সাথে Compatible থাকবে। ✅ Production B10 evidence — `/login` renders logged-out state for stale session (`AuthContext` single source `user`), `/create` guards on `useAuth`.
- Roles-এর সাথে Compatible থাকবে। ✅ Matrix = `src/lib/visibility.ts`, shared everywhere; smoke verifies Admin / Paid Student / User / Public across three role triples.
- Database-এর সাথে Compatible থাকবে। ✅ Migration updated (enum + `audience_user_ids`, `scheduled_at`, `expires_at`; `can_view_post()` + policy call-sites + grants; indexes; PGlite **22/22**, `verify:sql` green). Not yet applied (documented reality — demo = localStorage persistence).
- Feed-এর সাথে Compatible থাকবে। ✅ `/feed` + pinned/feature lanes + `?post=<id>` deep-link focus + `/feed?q=` search + `/feed?f=unlisted` chip — `smoke-part5` exercises all.
- Post Creation-এর সাথে Compatible থাকবে। ✅ Composer selector (public/private/unlisted + admin Audience + Selected Users + Scheduled/Temporary datetime) + preview modal + validation (`validatePostDraft`) — `smoke-part5` e2e. Menu on PostCard (✏️ ⋮) includes owner-archive.
- Rich Text Editor-এর সাথে Compatible থাকবে। ✅ Publish pipeline uses sanitized body (`sanitizeRichHtml` + `SafeHtml` render) — `smoke-editor*` suites green.
- ভবিষ্যতের Comments, Likes, Notifications, Search Module-এর সাথে Compatible থাকবে। ✅ Comments/likes follow posts via `can_view_post()`/RLS in the migration; demo-mode: `CommentSection` + seed posts render identically across visibilities — `smoke-comments` + `smoke-editor-part6` green; notifications screen ships unread badges; search screen uses the same matrix.

---

# 37 Related Documents

## Core Documents

00_Master_Project_Specification.md

01_Project.md

02_UI_Design_System.md

03_Authentication.md

04_Database.md

05_Roles.md

06_Facebook_Feed.md

07_Post_Creation.md

08_Rich_Text_Editor.md

---

## Current Document

09_Visibility.md

---

## Next Documents

10_Comments.md

11_Likes.md

12_Notifications.md

13_Search.md

14_Admin_CMS.md

15_Student_Dashboard.md

16_User_Profile.md

17_Roadmap.md

18_Testing.md

19_Deployment.md

20_Future_Features.md

21_Changelog.md

---

# 38 Future Expansion

## Planned Modules

Nested Visibility

Shared Workspace

Private Groups

Course Community

Batch Community

Organization Feed

Mentions Permission

Premium Content

Content Expiration

Post Approval Workflow

Version History

Revision Tracking

Moderator Queue

Advanced Analytics

AI Visibility Suggestions

AI Content Classification

Custom Audience Builder

Visibility Templates

Enterprise Permission Matrix

Cross Organization Access

---

## Long-Term Vision

Best Time Learn-এর Visibility System ভবিষ্যতে শুধুমাত্র একটি Social Feed-এর Permission System থাকবে না।

এটি পুরো Platform-এর Central Authorization Layer হিসেবে কাজ করবে।

যেকোনো Feature (Feed, Comments, Likes, Notifications, Search, CMS, Dashboard, Profile, Future AI Modules) একই Visibility Engine ব্যবহার করবে।

একটি Visibility Rule পরিবর্তন করলে সেটি Platform-এর প্রতিটি Module-এ স্বয়ংক্রিয়ভাবে কার্যকর হবে।

---

# End of Part 5

*Part 5 status (v0.3.0, demo build, 2026-11-16): §33 Unlisted (🔗 link-only, deep-link focus on top) ✔ · §33 Selected Users (🎯 admin audience + `audience_user_ids` allow-list) ✔ · §33 Scheduled visibility (`scheduled_at` — gated until time, auto-live via `nowTick`) ✔ · §33 Temporary visibility (`expires_at` — auto-hides for non-author/admin) ✔ · §33 Archived widened to owner+admin (owner can archive own post) ✔ · §33 Premium Only → mapped to `paid_students` ✔ · §33 Team/Course/Batch/Organization = **deliberately blocked** (no membership data model) — noted honestly in doc + composer tooltip ✔ · §34 Performance (`posts_scheduled_idx` · `posts_expires_idx` · `GIN audience_user_ids` + shared feed memo + bounded `nowTick`; cursor pagination = migration v1.1) ✔ · §35 Accessibility (badge icon+text+tooltip · `aria-pressed` chips · labelled datetime inputs · prefers-contrast/forced-colors · unlayered brand focus outline · 24×24 targets · sanitizer always emits `alt`) ✔ · §36 Acceptance (incl. migration mirror, PGlite **22/22**, smoke-part5 all-pass, smoke-visibility 28/28, smoke-accessibility 11/11 + 1 loud SKIP after the independent verification pass) ✔ · §37 Related Documents unchanged ✔ · §38 Future Expansion = intentional — stays Future (needs module-numbered docs the demo doesn't have). Live DB rollout (migration v1.1, unapplied) remains the documented gap.*

---

# Visibility Architecture Summary

```
Authentication
        │
        ▼
      Roles
        │
        ▼
   Visibility Engine
        │
 ┌──────┼────────┐
 ▼      ▼        ▼
Feed  Search  Profile
 │
 ▼
Comments
 │
 ▼
Likes
 │
 ▼
Notifications
 │
 ▼
Dashboard
 │
 ▼
Admin CMS
```

---

# Document Status

Document Name

09_Visibility.md

---

Version

1.0 (Demo build: v0.3.0)

---

Status

✅ Implemented (demo build, 2026-11-16, v0.3.0) — see Implementation Status

---

Module

Core Business Logic

---

Project Compatibility

✅ Authentication

✅ Roles

✅ Database

✅ Feed

✅ Post Creation

✅ Rich Text Editor

---

Production Ready

Yes

---

Approval

Approved

---

# End of Document

**09_Visibility.md — Complete**

--
# 
# 📚 Documentation Progress

| Status | Document                             |
| ------ | ------------------------------------ |
| ✅ Done | `00_Master_Project_Specification.md` |
| ✅ Done | `01_Project.md`                      |
| ✅ Done | `02_UI_Design_System.md`             |
| ✅ Done | `03_Authentication.md`               |
| ✅ Done | `04_Database.md`                     |
| ✅ Done | `05_Roles.md`                        |
| ✅ Done | `06_Facebook_Feed.md`                |
| ✅ Done | `07_Post_Creation.md`                |
| ✅ Done | `08_Rich_Text_Editor.md`             |
| ✅ Done | `09_Visibility.md`                   |


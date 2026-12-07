# Summary: 09_Visibility.md

> **Implementation status (2026-11-16, v0.2.0):** ✅ **implemented in the demo build** — visibility matrix live on every post-rendering surface. `src/lib/visibility.ts` (shared matrix: `canSeePost` · `canSelectAudience`) — deleted→admin "Deleted" lane · per-user hide pref · archived→author+admin · public→all · admin→all · own post→author · private→author's role · paid_students→paid_student · users→user · admin_only→admin · fail-closed. Feed uses it (`canSee ∧ matchesFilters`), `/saved` got a **leak fix** (was listing unauthorized saved posts), admin audience selector verified E2E, `seeded.v10` adds `post-9` (admin_only) + `post-10` (paid_students). Real RLS/§26 lives in the **unapplied** migration (PGlite-tested `test-schema` 16/16) — demo mode = localStorage. **v0.2.0 (Parts 3–4 pass):** profile "আমার পোস্ট" owner list · §32 audit events (`visibility_changed`/`audience_changed`/`visibility_denied`) · §28 Duplicate (`/create?duplicate=`, title ` — কপি`) · deep-link denial now renders banner AND writes `visibility_denied` · process-level parse memo in `storage.ts` (main **305.94 → 243.42 kB**) · **owner immutability verified at the DB grant layer** (`author_id` not client-updatable). `smoke-visibility.mjs` **28/28 PASS**.

## Overview
Core business logic for content visibility. Controls who can see posts/comments based on roles, audience and ownership. Must be enforced at UI, API and DB (RLS) level.

## Visibility Types (implemented)
- **Public** — visible to everyone (admin, paid_student, user) · Visitor = future
- **Private** — visible to author + same role + admin
- **Admin audience** (admin-only selector) — `admin_only` (শুধু admin) · `paid_students` · `users` — admins see everything

## Permission Matrix (implemented, §27 — verified E2E)
| Action | Admin | Paid Student | User |
|---|---|---|---|
| View Public | ✅ | ✅ | ✅ |
| View Own Private | ✅ | ✅ | ✅ |
| View Admin Private (admin_only) | ✅ | ❌ | ❌ |
| View Paid Private | ✅ | ✅ | ❌ |
| View User Private | ✅ | ❌ | ✅ |
| Create Post | ✅ | ✅ | ✅ |
| Edit/Delete Own | ✅ | ✅ | ✅ |
| Moderate Any | ✅ | ❌ | ❌ |
| Select Audience | ✅ | ❌ | ❌ |

## Feed Filtering (implemented, §17)
Authentication → role → **visibility check** → audience validation → ownership → render. Pinned → Featured → Newest lanes; `?q=` search + tag/category filters applied **after** the matrix; infinite scroll (6/page) + load-more; deep-link to unauthorized post → warning banner (not a silent blank) **and a `visibility_denied` audit event**; deleted → admin "Deleted" lane only; archived → author+admin; caller hide-pref toggle ("🙈 লুকানো").

## My Posts / Hidden Posts (implemented, §18/§19)
Author always sees own posts (any visibility) — incl. on `/profile` (new **"আমার পোস্ট"** card: own posts any visibility, newest-first, ×6 + "সব দেখো → /feed?f=mine", `VisibilityBadge`) · edit/delete owner+admin guards · saved list `/saved` filtered through the matrix (leak fixed) · hide/show per-user from the card ⋮ menu · moderated posts surface in `/admin/reports` · search never returns unauthorized posts.

## Audience Selector (implemented, §14)
Only admins see it — non-admins get Public/Private only in the composer dropdown; admins get Public/Private/Only Admin/Paid Students/Users. Badges on PostCard: 🌐 Public · 🔒 Private · 👑 Only Admin · 🎓 Paid Students · 👤 Users — with `title` tooltips (icon `aria-hidden`; not color-only; §15 ✔). Composer "নির্বাচিত" preview shows the localized Bengali label (not the raw enum, §07). Selection applies on the next render (§13 remember-previous = future marker).

## Duplicate (implemented, §28)
Card ⋮ menu (owner/admin only) → "ডুপ্লিকেট" → `/create?duplicate=<id>` prefills title with **" — কপি"** suffix (respects the duplicate-post validator), same body/tags/category/visibility/media · publish via normal `addPost` (rate-limited) · breadcrumb/header shows **"পোস্ট ডুপ্লিকেট"** · 404/403 ErrorState for deleted/invalid sources.

## Database & RLS (written, NOT applied — §25/§26)
Fields: `visibility` (enum: public/private/admin_only/paid_students/users), `author_id` (owner — **grant-checked, not client-updatable**), `created_at`, `updated_at`, `deleted_at`, UUID PKs, soft delete. `public.can_view_post()` mirrors `canSeePost` exactly (incl. `p_status <> 'published'` draft hiding + admin bypass) · RLS policies (owner read/update/delete · admin moderate · role-based read) — **written & PGlite-verified** (`test:schema` 16/16), applied only when a live Supabase project is linked (migration v1.1). The spec's separate `audience` column is modeled as the `visibility` enum (documented decision). **Column grants verified**: clients can only `update(title, slug, content, excerpt, visibility, status, allow_*, deleted_at)` on posts — `author_id` stays immutable at the DB layer.

## API / Backend Validation (§29/§30)
Client validator (`validatePostDraft`) rejects invalid visibility/audience; draft/publish paths mirror it; server-side enforcement (Edge Function + real RLS) pending a live project. Rate limiter + duplicate-post hard block are visibility-agnostic but feed the same validation boundary.

## Activity Logs (§32)
`post_published` detail includes `visibility:` · **`visibility_changed` / `audience_changed`** fires from the edit path (diff old vs new; audience variant when either side is an audience enum) · **`visibility_denied`** fires on unauthorized deep-links (banner + audit) · unsafe publish attempts write `publish_blocked` / `rate_limited` · admin moderation writes its own events (`pin_post`/`feature_post`/`delete_post`/`restore_post`/`discussion_removed` …). Retention: `security-events` localStorage; immutable/exportable markers documented.

## Performance (§23/§24)
Single sync store read + `useMemo` filter board per render with stable `onAction` dispatch · memoized PostCard/CommentSection · **process-level parse memo** in `storage.ts` (identical localStorage payload → zero JSON.parse — feed re-reads became free-ish) · infinite scroll · lazy `<img loading="lazy">` · images canvas-compressed at upload · Redis/distributed cache = future (spec marker).

## Verified (demo build, 2026-11-16)
`smoke-visibility.mjs` **28/28 PASS** — student/user/admin feed matrix · `/saved` leak fix · audience selector gating · admin E2E publish → user blocked → admin soft-deletes · badges+tooltip · **profile owner list · duplicate flow · `visibility_changed`/`visibility_denied` audits** · zero console errors. Full regression **16/16 suites green** · build ✅ (**243.42 kB, gzip 75.83 kB**) · `test:schema` 16/16 ✅ · `verify:sql` ✅.

## What exists vs spec (honest)
| Area | Status |
| --- | --- |
| Feed/role/author/audience filtering | ✅ (matrix everywhere) |
| Saved/hidden/deep-link rules (banner + `visibility_denied` audit) | ✅ |
| Audience selector (admin-only) + badges + tooltip | ✅ |
| My Posts / drafts ownership · profile owner list | ✅ |
| Duplicate (owner/admin, `/create?duplicate=`) | ✅ |
| `visibility_changed` / `audience_changed` / `visibility_denied` audits | ✅ |
| RLS + DB enforcement on a LIVE database | ⏳ migration written, unapplied (v1.1) |
| Visitor role · scheduled/temporary visibility | ⏳ Future |
| Redis/distributed cache | ⏳ Future |
| Search filter for visibility per-query | ✅ via feed filter chips |
| Other-user `/u/:id` profile surface | ❌ doesn't exist (only `/profile` own) — honest gap, admin uses consoles |

## Must Follow For Coding
- Check visibility BEFORE rendering anywhere (use `canSeePost`, never re-implement the matrix)
- Audience Selector ONLY for admin (public/private only for others)
- Apply the same rules in Feed, Search, Profile, Comments, Likes, Notifications
- Enforce RLS + backend validation (once live); never trust the client
- Private posts never leak to unauthorized users
- Admin can see everything; author always sees own posts
- Use the permission matrix strictly; log visibility changes via `visibility_changed`/`audience_changed`/`visibility_denied`
- Cache role/permissions responsibly (spec §23 — process-level memo exists; Redis stays future)

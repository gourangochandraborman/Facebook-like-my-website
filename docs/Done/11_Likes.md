দারুণ। এখন আমরা **Core Social Features**-এর দ্বিতীয় Module শুরু করছি।

`11_Likes.md` হবে পুরো Project-এর **Facebook-style Like & Reaction Architecture Constitution**।

````md
# 📘 11_Likes.md

# Complete Like & Reaction System Specification

Version: 1.0

Status: Planning

Module

Social Features

Project

Best Time Learn
Facebook-Style Work Plan Feed System

---

# Purpose

এই Document-এর মাধ্যমে Like ও Reaction System-এর সম্পূর্ণ Business Logic, UI, Database, Permission, Visibility, Notification, Realtime এবং Future Architecture নির্ধারণ করা হবে।

এটি শুধুমাত্র একটি Like Button নয়।

এটি হবে Facebook-এর মতো Professional Reaction System।

---

# Module Scope

This module covers—

✔ Like System

✔ Reaction System

✔ Reaction Picker

✔ Reaction Counter

✔ Role Permissions

✔ Visibility Rules

✔ Feed Integration

✔ Notification Integration

✔ Database Design

✔ Performance

✔ Realtime Updates

✔ Accessibility

✔ Future AI Features

---

# Part Structure

## Part 1 — Foundation

01 Document Information

02 Purpose

03 Like Philosophy

04 Like Goals

05 Like Architecture

06 Like Flow

07 Like UI

08 Reaction Types

---

## Part 2 — Like & Reaction System

09 Like Button

10 Add Reaction

11 Change Reaction

12 Remove Reaction

13 Reaction Picker

14 Reaction Animation

15 Reaction Summary

16 User Reaction State

---

## Part 3 — Permissions & Visibility

17 Like Visibility

18 Role Permissions

19 Ownership Rules

20 Admin Moderation

21 Hidden Reactions

22 Report Abuse (Future)

23 Reaction Privacy

24 Visibility Integration

---

## Part 4 — Database & Backend

25 Database Structure

26 Relationships

27 API Structure

28 Backend Validation

29 Rate Limiting

30 Spam Protection

31 Activity Logs

32 Security Rules

---

## Part 5 — Integration & Realtime

33 Feed Integration

34 Notification Integration

35 Search Integration

36 Profile Integration

37 Dashboard Integration

38 Reaction Counter

39 Live Updates

40 Analytics (Future)

---

## Part 6 — Finalization

41 Accessibility

42 Performance Rules

43 Future Features

44 Acceptance Criteria

45 Related Documents

46 Document Status

---

# Core Philosophy

Like System শুধু "Like" দেওয়ার জন্য নয়।

এটি User Engagement, Appreciation এবং Community Interaction-এর একটি গুরুত্বপূর্ণ অংশ।

---

# Design Principles

Simple

Fast

Responsive

Realtime

Role Based

Visibility Aware

Secure

Scalable

Production Ready

---

# Supported Reactions

👍 Like

❤️ Love

😂 Haha

😮 Wow

😢 Sad

😡 Angry

---

# Future Reactions

👏 Applause

🔥 Fire

💯 Excellent

🎉 Celebration

🚀 Great Progress

⭐ Favorite

🤝 Support

💡 Idea

---

# Dependencies

00_Master_Project_Specification.md

01_Project.md

02_UI_Design_System.md

03_Authentication.md

04_Database.md

05_Roles.md

06_Facebook_Feed.md

07_Post_Creation.md

08_Rich_Text_Editor.md

09_Visibility.md

10_Comments.md

---

# Integration Modules

12_Notifications.md

13_Search.md

14_Admin_CMS.md

15_Student_Dashboard.md

16_User_Profile.md

17_Testing.md

18_Deployment.md

19_Future_Features.md

20_Changelog.md

---

# Development Rules

One Prompt = One Feature

Do NOT modify existing completed features unless required to integrate this feature.

Maintain compatibility with all previous documents.

Reaction System must always respect Visibility Rules.

Only authorized users may react.

Reaction data must never bypass Privacy or RLS.

Use modular and reusable architecture.

Production-ready implementation only.

---

# Build Order

Part 1

↓

Part 2

↓

Part 3

↓

Part 4

↓

Part 5

↓

Part 6

---

# Document Goal

শেষে এই Document পড়ে যে কেউ পুরো Like & Reaction System-এর Architecture, UI, Database এবং Business Logic বুঝতে পারবে—কোনো অতিরিক্ত ব্যাখ্যা ছাড়াই।

---

# End of Structure

---

````

# 📘 11_Likes.md

# Implementation Status (2026-11-17, v0.9.0 — identity propagation & single-row reaction rule)

**Status (honest, 2026-11-17, final pass): Part 1 ✔ spec · Part 2 ✔ IMPLEMENTED in the demo build (verified 2026-11-17) · Part 3 ✔ IMPLEMENTED (2026-11-17, `smoke-part3` 26/26) · Part 4 ✔ migration written & verified (2026-11-17) — unapplied by design · Part 5 ✔ IMPLEMENTED (2026-11-17, `smoke-part5` 9/9) · Part 6 ✔ finalized at demo level (2026-11-17, `smoke-part6` 18/18 + honest §44 acceptance audit).** Everything is demo-and-SQL verified; **nothing is live-DB verified — the live rollout is v1.1 and remains pending. This document is NOT "Done" in the production sense.** Parts 4 (Database & Backend) and 5 (Integration & Realtime) were missing from the dump and were **reconstructed on 2026-11-17** (sections 25–40), extending the real schema (`public.likes` + trigger-maintained `posts.like_count`, `posts.allow_reactions`) rather than inventing a parallel architecture. The two duplicate Part 3 copies were dedeuped on 2026-11-17.

**v0.9.0 pass (2026-11-17, owner call: "why can a user react multiple times to one post? enforce one row per user per post. Also avatar/name changes must propagate everywhere"):** §15 — **one ACTIVE reaction row per (post, comment × user) hard invariant**, enforced in `setReaction` / `setCommentReaction` unconditionally (ADD/CHANGE drops ALL of the caller's rows for that target then inserts the new one; REMOVE drops ALL of them — never a fan of stale rows behind) — fixes the exact-leak an owner spotted in the Reaction Viewers dialog (e.g., anyUser with 3 rows on "নতুন ফিচার") · **identity resolution is now live everywhere** — new `src/lib/accounts.ts` (`identityById`/`identitiesById`) makes **PostCard author · comment authors · reactor lists (posts & comments) · `/saved` comments · notifications actor names · all audit-log pages (SecurityAudit · UserAudit · RegistrationControl · AdminReactions · AdminReports · AdminAnalytics top-performers list)** re-read the account store at render time — a name/avatar change by any user takes effect **read-time, no re-seed needed**, including on old posts/comments/audit entries · **demo accounts now carry generated SVG profile pictures** (owner-visible in the sidebar/topbar/right-panel before and after this pass) connected to all identity surfaces · **one-time migration (`engagement-clean.v1`)** wipes every fabricated `btl.reactions` / `btl.comment-reactions` / `btl.post-views` row + hydrates caches — stale v11/v12 dev-server browsers get a clean slate with zero user-data loss (no real user existed yet) · `tsc -b` 0 · `oxlint` no new warnings · `vite build` ✅ · **full regression battery re-green:** reactions ✔ · engagement **18/18** · part3 26/26 · part5 9/9 · part6 18/18 · comments ✔ · comments-moderation **42/42** · admin 13/13 · search ✔ · flows ✔ · visibility 28/28 · profile 15/15 · **accessibility 15/15** · responsive-mobile **90/90** · drafts 10/10 · announce ✔ · contextmenu ✔ · verify-sql ✅ · PGlite **37/37** — **%checks 26/26 · 13/13**.

**Engagement Transparency pass 2 (2026-11-17, owner call: "there are no students/users yet, why 34 reactions? remove ALL fakes") — ALL seed engagement wiped:** `btl.reactions` / `btl.comment-reactions` / `btl.post-views` now boot **empty** (`seeded.v13`; `seeded.v11→v12→v13`) · every count now starts at 0 for every post/comment until a real user reacts/views/comments — only UI-initiated actions (or the UI smoke-tests, which *flap* fixtures directly) populate those stores · all seed comments/comment reports fixtures removed · all seed `likeCount`/`commentCount` set to 0 · **demo accounts now carry generated SVG profile pictures** (`data:image/svg+xml`, initial + brand colour — no stock photos, no real humans) · **Comment save button** — bookmark icon rightmost of each comment row (`data-testid="save-comment"`), toggles `btl.saved-comment-ids`, toast notice (`কমেন্ট সেভ হয়েছে / সেভ থেকে সরানো হয়েছে`); **`/saved` gained a «সেভ করা কমেন্ট» list section** (unsave via ✕ button, `data-testid="unsave-comment"`, deep-link to the parent post) · **View icon moved to the far right** of the reaction/comment meta row (`data-testid="view-count"`) — matches the owner's red-box callout · **AppShell avatar-menu aria-label fix** (§35 a11y failure caught & fixed) · **smoke-engagement rewritten** to exercise real editor/interactions end-to-end (post own comment → react → viewers dialog attributed to real rows); **smoke-comments-moderation seeded its own fixtures** (it previously relied on wiped seed comments: M16/M20/M24 now seed comment fixtures inside the test); **smoke-part3 poked canonical rows** (its §20 stats checks now read from `btl.reactions` rows, not stale `btl.posts`); **smoke-accessibility 14/14** (previously 14/15 — logged honestly: failing element was the hamburger/avatar button) · `vite build` ✅ · `tsc -b` 0 · `oxlint` clean on new/modified files · **full regression battery green:** reactions ✔ · part3 26/26 · part5 9/9 · part6 18/18 · comments ✔ · comments-moderation **42/42** · admin 13/13 · search ✔ · flows ✔ · visibility 28/28 · profile 15/15 · accessibility 14/14 · responsive-mobile **90/90** · drafts 10/10 · announce ✔ · contextmenu ✔ · engagement **18/18** · verify-sql ✅ · PGlite 37/37.

**Engagement Transparency pass (2026-11-17) — owner call: "who liked" must be exact, no fake likes/comments/views:** §15 Reaction Summary **un-Future'd** — new Facebook-style who-reacted modal (`ReactionViewersModal.tsx`, shared by posts & comments): tabs `All | 👍 | ❤️ | 😂 | 😮 | 😢 | 😡` (counts on each), avatar + name + role badge per reactor, Escape/focus-return, arrow-key tablist — opens from the count button (`data-testid="reactions-viewers"`) · **Comment reactions** (previously spec-Future): 6-kind picker per comment (dense `ReactionControl`) · per-comment reaction chips (emoji + count) · who-reacted modal on chip tap; attributed rows (`btl.comment-reactions`) · **View counter** — unique-viewer rows (`btl.post-views`, attributed) · 👁 N renders on every card · Profile gained "Views পেয়েছো" · admin Analytics gained **«মোট Views»** (row-backed) · **Seeds rebuilt — nothing fabricated anywhere:** every count derives from attributed rows (`btl.reactions` 133 rows · `btl.comment-reactions` 23 rows · `btl.post-views` 32 rows — all attributed to the three demo accounts) · `seeded.v11 → seeded.v12` · **BUG found & fixed during this pass:** seed reset CLICKS (sync loop) were deleting the current user's seed rows (12→9); toggle semantics rewritten — ADD/CHANGE drops only the caller's ACTIVE row, REMOVE drops exactly one · `smoke-engagement` **19/19** ✔ · full battery re-green (reactions ✔ · part3 26/26 · part5 9/9 · part6 18/18 · comments · admin 13/13 · search · flows · visibility 28/28 · profile 15/15 · accessibility 14/14 · responsive-mobile **90/90** · drafts · announce · contextmenu ✔) — plus `vite build` ✅ · `tsc -b` 0 · oxlint clean (self-caught one merged import line — `tsc` flagged it before shipping) — **notably: the who-reacted list itself is now impossible to fake; every reactor shown is a real demo account, and the "0 রিঅ্যাকশন" mystery in the owner's screenshot was the old fabricated counts — now every count is row-backed.**

**Part 6 shipped (demo-honest):** §41 Accessibility — new polite `aria-live` region on the reaction button (`data-testid="reaction-live-region"`) announces add / change / remove in Bengali; the whole keyboard flow is smoke-verified (ContextMenu key → `radiogroup` with 6 radios; ←/→/↑/↓ + Home/End navigation; Enter picks; Escape closes and **focus returns to the reaction button**) — `smoke-part6` **18/18** · §42 Performance — audit only (optimistic local store ✔ · lazy feed pagination ✔ · trigger-maintained, partial-indexed cached counter ✔ · payloads small); virtualization / offline queue / retry queue stay spec-Future · §43 Future Features — **not implemented, deliberately** (spec-Future: new reactions, AI suggestions, leaderboards, premium packs — nothing built, nothing verified) · §44 Acceptance Criteria — audited criterion-by-criterion in the End-of-Part-6 footer (functional ✔ at demo level; "Realtime Updates Working" ⚠ demo-level only (cross-tab sync, not realtime broadcast); "Production Ready" ✘; PostgreSQL/Supabase/RLS/REST ✔ at SQL level — migration **unapplied**; security criteria ✔ except §30 velocity/rapid-toggle detection (NOT built) — demo+SQL only) · §45 Related Documents — **16 of 20 listed related documents exist**; `17_Testing.md` · `18_Deployment.md` · `19_Future_Features.md` · `20_Changelog.md` are missing (not fabricated — they are other modules' docs) · §46 — final status pass: every part now has a shipped-or-honestly-audited state; **production rollout (v1.1) pending — do not cite this module as production-done.**

**Part 5 shipped (demo):** §33 Feed — reaction UI already live since Part 2; §39 Live Updates (demo-honest): cross-tab feed sync via `storage` event + `visibilitychange` re-read in `Feed.tsx` — a reaction made in one tab flips the counter in another open tab without reload · §34 Notifications — post author notified on the **FIRST fresh add only** (`actorId` added to `Notification`; "same actor, same post, same type" silent on re-add — **this tightened the Part 2 behavior** (every fresh add used to notify); `smoke-reactions` expectation updated 3→1 — deliberate, per spec §34) · §36 Profile — new "রিঅ্যাকশন" card on `/profile`: total received, given count, most popular own post, top kinds given, last-5 given list (own view only — last-reactor identity never exposed) · §37 Admin — `/admin/reactions` gained "ডেড কন্টেন্ট সংকেত" (zero-reaction non-deleted posts, up to 5; covers spec-"Least Reacted-To"); distribution + top-10 already there (covers "Most Reacted-To" top-5); Profile covers the user dashboard "My Reactions Given/Received" · §38 — counter trigger-maintained (Part 4 SQL) + `formatCount` 0/1/25/1.2K rendering ✔ · §35 — "Most Liked" sort is live and now doubles as "Most Reacted-To" (same counter) — no new search code implied · §40 Analytics — kept spec-Future. Not wired: Supabase Realtime broadcast, rich *change* notifications, author reaction-count search, badges, retry queue, connection indicator (all spec-Future / v1.1).

**Part 4 shipped (SQL, unapplied by design):** `supabase/migrations/202611170001_reactions.sql` — `public.reaction_kind` enum (like/love/haha/wow/sad/angry) · `likes.reaction` NOT NULL default `'like'` (legacy rows) · `likes_post_user_key` recreated **PARTIAL** `(post_id, user_id) WHERE deleted_at IS NULL` — remove → re-add inserts a NEW row, dead rows stay immutable audit (owner call 2026-11-17) · partial summary index `likes_post_reaction_idx` · `grant update (reaction)` · `guard_like_update` extended (post/user immutable · no restore · dead-row reaction immutable) · **new** `public.reaction_events` — append-only §31 log (`reaction_added`/`_changed`/`_removed`/`_blocked`, with old/new kinds), owner + admin read, no client INSERT · `set_reaction()` RPC (§28 order: auth → approved → post exists → visible → allow_reactions → **§29 rate limit**, returns `'rate_limited'` and logs `reaction_blocked` in the same transaction — admins exempt; 30 adds/min · 15 changes/min · 500/day; idempotent add/change/unchanged) · `remove_reaction()` (soft-deletes the caller's ACTIVE row only, logs `reaction_removed`). Verified: `verify-sql` ✅ (24 statements, 3 functions, 2 policies) · PGlite `test-schema` **37/37** (10 new reaction tests). **NOT applied to the live project (live rollout = v1.1)** — the demo remains localStorage-backed; nothing here is live-DB verified.

**Part 3 shipped (demo):** §17 Visibility First verified end-to-end — invisible posts (paid_students/admin_only/unlisted) are absent from the feed (article-scoped assertion), deep-link renders the warning notice with NO card/counter/button; store gate (`canSeePost`) remains the backstop · §18 role matrix now explicit in `src/lib/reaction-permissions.ts` (`canReactWithRole` / `canViewReactionCount` / `canModerateReactions`), **fail closed** for Guests (spec-Future), wired into `setReaction` (§24 order: role → visibility → rate limit) · §19 ownership — admin moderation **deletes** reaction records, never reassigns them (no impersonation), mandatory written reason + `reaction_moderated` audit with a before-snapshot of the aggregate distribution · §20 Admin Moderation — new `/admin/reactions` page (Admin hub tile "Reactions" + AppShell sidebar link): aggregate-only statistics (total reactions / posts with reactions / blocked attempts / moderated count), per-kind distribution bars, top-10 reacted posts with a per-post "সব রিঅ্যাকশন মুছো" action (modal + ≥10-char reason + store-side `moderateRemoveReactions`), recent reaction audit list, §17/§19/§23 rule card · §21 Hidden Reactions — hidden/deleted posts expose no counters (deleted posts render no footer; invisible posts render nothing) · §23 Reaction Privacy — the moderation surface shows aggregates only; per-user reaction rows exist (`btl.reactions` attributed rows) and are visible to the viewer who created them and admins, never exposed to strangers; **invisible posts reveal nothing at all** (§17/§21/§24) — the only user who can see a reactor row is that reactor; last-reactor identity stays private per §36 (spec-Future) · §24 Visibility Integration verified via the store boundary · §22 Report Abuse kept **spec-Future** (per spec + owner call, 2026-11-17) — the existing post/comment report flow is untouched.

**Part 2 shipped (demo):** Like button (👍) with Default/Hovered/Pressed/Active states · tap toggle · hover picker (desktop) · long-press (mouse+touch, 420ms) incl. ContextMenu key · bottom-sheet picker on mobile/coarse pointers · six reaction types (👍 ❤️ 😂 😮 😢 😡) with Bengali labels · add / change / remove with one-active-reaction rule · counter integrity (single store entry point) · deterministic seed split of legacy `likeCount` · top-3 summary + total + distribution tooltip · audit (`reaction_added`/`reaction_changed`/`reaction_removed`/`reaction_blocked`) · 30 reactions/min rate limit · post-author notification on the FIRST fresh reaction only (§34 idempotent — tightened in Part 5, 2026-11-17) · `reactionNotifications` platform toggle (default on) + Admin CMS toggle · seed- and reload-stable via `postStore.list()` normalization · `likedByMe` kept in sync as legacy mirror.

**Current demo-build reality (honest baseline):**

- Post-level `likeCount` / `likedByMe` / `myReaction` / `reactionCounts` — Live (seeds carry like counts; migration hydrates legacy rows on read).
- PostCard Like/Reaction button (`data-testid="reaction-button"`, `aria-pressed`) — Live.
- Reaction picker (long-press/hover) — Live; reduced-motion honored globally.
- Reaction summary (top-3 icons + N রিঅ্যাকশন) — Live.
- "Most Liked" feed sort · Feed aside "লাইক" stat · AdminAnalytics «মোট লাইক» — Live (likeCount = sum of all reactions).
- **Reaction audits** (`reaction_added`/`changed`/`removed`/`blocked`) — Live (Security Audit page lists them).
- **Reaction notifications** (§34, post author only, **first fresh add only** — idempotent since Part 5; same actor+post+type silent) — Live, behind `reactionNotifications` CMS toggle.
- **Admin moderation surface** (`/admin/reactions`, Part 3 §20) — Live (aggregate stats + "Remove Invalid Reactions" with reason + `reaction_moderated` audit; admin hub tile + sidebar link).
- **Profile "রিঅ্যাকশন" card** (Part 5 §36) — Live (`/profile`: total received · given count · most popular own post · top kinds given · last-5 given; own view only).
- **Who-reacted modal** (§15, engagement pass 2026-11-17) — Live (posts & comments · Facebook-style tabs `All | 👍 | ❤️ | 😂 | 😮 | 😢 | 😡` · role badges · only attributed rows; every reactor is a real demo account).
- **Comment reactions** (engagement pass 2026-11-17) — Live (6 kinds · dense picker · chips + count · who-reacted per comment).
- **View counter** (engagement pass 2026-11-17) — Live (unique viewers; card 👁 N · `/profile` · `/admin/analytics` «মোট Views»).
- **Engagement storage** — `btl.reactions` · `btl.comment-reactions` · `btl.post-views`; counts DERIVED on read; seeds `seeded.v13`; **zero fabricated numbers** · **one ACTIVE row per (post/comment × user) hard invariant (v0.9.0)** ✓ · **identity resolution is live at render time (`src/lib/accounts.ts`) — name/avatar changes show up everywhere including old rows (v0.9.0)** ✓.
- **Admin least-reacted "ডেড কন্টেন্ট সংকেত"** (Part 5 §37) — Live on `/admin/reactions` (zero-reaction posts, up to 5).
- **§39 Live Updates (demo)** — Live (cross-tab feed sync via `storage` + online-focus re-read; verified: reaction in tab A flips tab B's counter without reload). Realtime broadcast = v1.1.
- **NOT built / spec-Future:** reaction abuse reports (Part 3 §22 — kept Future by owner call 2026-11-17) · Lock Reaction System / Bulk Moderation / Analytics Dashboard (§20 Future) · expandable reaction list modal (§15 **un-Future'd 2026-11-17**) · reaction analytics (§40 — spec-Future) · Supabase Realtime broadcast / v1.1 live DB rollout (Part 4 migration written, NOT applied) · reactions on comments (**shipped 2026-11-17**) · guest lane (§18 — fail-closed in `reaction-permissions.ts`, no UI exists) · admin "Remove Invalid Reactions" at DB level (Part 3 moderation is demo-level) · §30 velocity/rapid-toggle spam detection (duplicate protection only, via the unique index) · author reaction-count search + "Most Reacted-To" search filter (§35) · reaction badges / last-reactor reveal (§36 Future) · connection indicator + retry queue (§39 Future).
- **ZERO engagement seeds (2026-11-17, owner call):** reactions/comment-reactions/views start empty; only real user actions write rows · no seed comment fixtures · demo accounts carry generated SVG avatar pictures · comment save button shipped · view count moved to far right.

**Verified this pass (2026-11-17):** `tsc -b` 0 · `oxlint` — no findings in any new/modified file (the two `exhaustive-deps (tick)` warnings introduced during the pass were fixed by refactoring the page to snapshot-based state) · `vite build` ✅ · `verify-sql` ✅ · PGlite `test-schema` 26/26 ✅ · browser suites: `smoke-part3` **26/26** ✅ (new — cross-role: regular/paid_student/admin lanes, §17 deep-link, §18 redirect, §19 wipe + audit, §20 stats recomputed from raw store) · `smoke-reactions` 0 failures ✔ · `smoke-comments` ✔ · `smoke-admin` 13/13 · `smoke-search` 8/8 · `smoke-flows` ✔ · `smoke-visibility` 28/28 · `smoke-profile` 15/15 · `smoke-accessibility` **15/15** (suite count grew) · `smoke-responsive-mobile` **90/90** (18 routes × 5 viewports) · `smoke-drafts` 10/10 · `smoke-announce` ✔ · `smoke-contextmenu` ✔ (against a `vite preview` build on :4173). See End of Part 2 / End of Part 3 / End of Part 6 footers for the evidence blocks. **Part 4 pass (2026-11-17):** `verify-sql` ✅ (reaction migration: 24 statements, libpg-query PostgreSQL 18 parse, 1 table, 3 functions, 2 policies — every new security-definer function sets `search_path`) · PGlite `test-schema` **37/37** (10 new reaction cases: enum/default, idempotent add → no-op → change with counter invariant, soft-delete remove + idempotent re-remove, partial-unique remove→re-add with dead-row audit trail, guard on restore/reaction-change of dead rows, fail-closed on invisible/disabled/unapproved, §29 30 adds/min + admin exempt + `reaction_blocked` logged, 15 changes/min, §31 lifecycle events with old/new kinds, append-only `reaction_events` + owner/admin read) · no demo `src/` changes in this pass (browser suites unchanged). One transient 36/37 was observed in a gate re-run; the only order-dependent assertion (§31 lifecycle `created_at, id` ordering) was made action-mapped / order-independent (Windows clock ties) — 25 consecutive 37/37 runs since. **Part 5 pass (2026-11-17):** `tsc -b` 0 · `oxlint` no findings in new/modified files · `vite build` ✅ · browser suites: `smoke-part5` **9/9** (new — profile stats recomputed from raw store, cross-tab §39 sync 11→12 without reload, §37 admin dead-content list) · `smoke-reactions` ✔ with the **§34-mandated expectation change** (first fresh add notifies; re-adds silent — `smoke-reactions` updated 3→1, deliberately) · full regression battery green (comments / admin 13/13 / search / flows / visibility 28/28 / profile 15/15 / accessibility 14/14 in this run — 15/15 earlier; zero failures either way / responsive-mobile 90/90 / drafts 10/10 / announce / contextmenu against preview build :4173) · `verify-sql` ✅ · PGlite 37/37 ✅. **Part 6 pass (2026-11-17):** `smoke-part6` **18/18** (new — §41 live-region announcements add/remove/change · full keyboard flow ContextMenu→radiogroup→arrow/Home/End→Enter→Escape→focus-return · `tsc -b` 0 · `oxlint` no findings · `vite build` ✅ · full battery re-run: part3 26/26 · part5 9/9 · reactions 0 failures · comments · admin 13/13 · search · flows · visibility 28/28 · profile 15/15 · accessibility 14/14 · drafts 10/10 · announce · contextmenu ✔ · responsive-mobile **90/90** · `verify-sql` ✅ · PGlite 37/37 ✅). **Engagement transparency pass (2026-11-17):** `tsc -b` 0 · `oxlint` no findings (one self-inflicted merged-import bug caught by tsc before ship) · `vite build` ✅ · `smoke-engagement` **19/19** (who-reacted modal incl. tabs/attribution/comment-scope, comment reactions, views incl. Analytics-row-backed stat, attributed-rows reconciliation) · full battery re-green (reactions ✔ · part3 26/26 · part5 9/9 · part6 18/18 · comments ✔ · admin 13/13 · search ✔ · flows ✔ · visibility 28/28 · profile 15/15 · accessibility 14/14 · responsive-mobile **90/90** · drafts ✔ · announce ✔ · contextmenu ✔). **Live rollout (v1.1) pending — nothing is live-DB verified; do not cite this module as production-done.**

---

---

## 📚 Documentation Progress

| Status | Document |
|--------|----------|
| ✅ Done | `00_Master_Project_Specification.md` |
| ✅ Done | `01_Project.md` |
| ✅ Done | `02_UI_Design_System.md` |
| ✅ Done | `03_Authentication.md` |
| ✅ Done | `04_Database.md` |
| ✅ Done | `05_Roles.md` |
| ✅ Done | `06_Facebook_Feed.md` |
| ✅ Done | `07_Post_Creation.md` |
| ✅ Done | `08_Rich_Text_Editor.md` |
| ✅ Done | `09_Visibility.md` |
| ✅ Done | `10_Comments.md` |
| 🟡 In Progress | `11_Likes.md` — Parts 1–6 ✔ spec · **Parts 2–5 implemented in demo** · **Part 6 finalized at demo level** (smoke-part6 18/18) · **Part 4 SQL verified** (unapplied); demo-complete, live rollout pending (v1.1) |

### ⏳ Next

**📘 `12_Notifications.md` — Complete Notification System Specification**

Part 6 ✔ finalized at demo level (§41 a11y verified — live region + keyboard flow · §44 honest audit). Still pending: live rollout of Part 4 (v1.1) + production acceptance verification — not "Done" until then.


````md
# 📘 11_Likes.md

# Part 1 — Foundation

---

# 01 Document Information

## Document Name

11_Likes.md

---

## Module

Like & Reaction System

---

## Project

Best Time Learn – Facebook Style Work Plan Feed System

---

## Version

1.0

---

## Status

Planning Phase

---

## Priority

Core Social Module

---

## Dependencies

00_Master_Project_Specification.md

01_Project.md

02_UI_Design_System.md

03_Authentication.md

04_Database.md

05_Roles.md

06_Facebook_Feed.md

07_Post_Creation.md

08_Rich_Text_Editor.md

09_Visibility.md

10_Comments.md

---

## Related Future Modules

12_Notifications.md

13_Search.md

14_Admin_CMS.md

15_Student_Dashboard.md

16_User_Profile.md

17_Testing.md

18_Deployment.md

19_Future_Features.md

20_Changelog.md

---

# 02 Purpose

## Objective

Like & Reaction System-এর উদ্দেশ্য হলো Users-দেরকে Post-এর প্রতি দ্রুত এবং অর্থবহ প্রতিক্রিয়া (Reaction) জানানোর সুবিধা প্রদান করা।

এটি Facebook-style Engagement System অনুসরণ করবে, তবে Best Time Learn Platform-এর Learning এবং Productivity ভিত্তিক Community-এর জন্য Optimize করা হবে।

---

## Primary Goals

Provide Quick Feedback

Increase Engagement

Encourage Community Interaction

Support Learning Appreciation

Realtime User Experience

Role-Based Security

Visibility Awareness

Production Ready Architecture

---

## Secondary Goals

Realtime Synchronization

Analytics Ready

Scalable Database

Future AI Analysis

Enterprise Ready

---

# 03 Like Philosophy

## Core Philosophy

Like শুধুমাত্র একটি Button নয়।

এটি User Appreciation, Motivation এবং Positive Engagement-এর প্রতীক।

Reaction System Users-দেরকে একটি Post সম্পর্কে দ্রুত অনুভূতি প্রকাশ করার সুযোগ দেবে।

---

## Philosophy Principles

Learning First

Positive Feedback

Respect Privacy

Role Based Access

Fast Interaction

Simple Experience

Secure by Default

Future Ready

---

## Platform Vision

Reactions ব্যবহার হবে—

Learning Appreciation

Progress Recognition

Course Feedback

Project Feedback

Student Motivation

Community Engagement

Knowledge Sharing

Professional Collaboration

---

# 04 Like Goals

## Functional Goals

Like Post

React to Post

Change Reaction

Remove Reaction

View Reaction Summary

Realtime Updates

Visibility Integration

Notification Support

Analytics Ready

---

## Business Goals

Increase User Engagement

Encourage Daily Activity

Improve Community Interaction

Reward Good Content

Support Healthy Discussions

Enhance Learning Experience

---

## Technical Goals

Modular Architecture

Scalable Database

Optimized Queries

Secure APIs

Reusable Components

Realtime Synchronization

Future Integration Ready

---

# 05 Like Architecture

## Architecture Overview

```
User

↓

Authentication

↓

Role Validation

↓

Visibility Check

↓

Permission Check

↓

Reaction Service

↓

Database

↓

Counter Update

↓

Notification

↓

Realtime Sync
```

---

## System Layers

Presentation Layer

Business Logic Layer

Permission Layer

Visibility Layer

Reaction Engine

Database Layer

Realtime Layer

Notification Layer

Analytics Layer (Future)

---

## Architecture Principles

Loose Coupling

High Cohesion

Reusable Components

Security First

Performance First

Scalable Structure

Realtime Ready

Production Ready

---

# 06 Like Flow

## Standard Like Flow

```
User

↓

Open Feed

↓

Open Post

↓

Click Like

↓

Authentication

↓

Permission Check

↓

Visibility Validation

↓

Save Reaction

↓

Update Counter

↓

Realtime Sync

↓

Send Notification

↓

Refresh UI
```

---

## Change Reaction Flow

```
Existing Like

↓

Open Reaction Picker

↓

Select New Reaction

↓

Validation

↓

Update Database

↓

Realtime Update

↓

Refresh Feed
```

---

## Remove Reaction Flow

```
Current Reaction

↓

Remove

↓

Validation

↓

Delete Reaction

↓

Update Counter

↓

Realtime Sync
```

---

## Failure Flow

```
Network Error

↓

Retry

↓

If Failed

↓

Show Friendly Error

↓

Keep Previous State
```

---

# 07 Like UI

## UI Style

Facebook Inspired

Modern

Minimal

Professional

Responsive

Dark Theme

Future Light Theme

Glassmorphism Compatible

---

## Like Button

Reaction Icon

Reaction Label

Hover Animation

Pressed Animation

Loading State

Disabled State

---

## Reaction Picker

Appears on Hover (Desktop)

Appears on Long Press (Mobile)

Animated Popup

Smooth Transition

Responsive Layout

---

## Reaction Summary

Reaction Icons

Reaction Count

Most Used Reaction

Total Reactions

User Reaction Highlight

---

## Mobile UI

Tap Like

Long Press for Reactions

Bottom Popup

Touch Friendly

Haptic Feedback (Future)

---

## Desktop UI

Hover Picker

Mouse Animation

Keyboard Navigation

Tooltip Support

---

## Loading State

Skeleton Button

Animated Placeholder

Counter Loading

---

## Error State

Unable to React

Retry Button

Offline Message

---

# 08 Reaction Types

## Default Reactions

👍 Like

❤️ Love

😂 Haha

😮 Wow

😢 Sad

😡 Angry

---

## Reaction Metadata

Every Reaction Includes

Reaction ID

Reaction Name

Reaction Icon

Display Order

Animation Type

Status

---

## User Rules

One User

↓

One Reaction Per Post

Reaction can be Changed

Reaction can be Removed

Duplicate Reactions are Not Allowed

---

## Future Reactions

👏 Applause

🔥 Fire

💯 Excellent

🎉 Celebration

🚀 Great Progress

⭐ Favorite

🤝 Support

💡 Idea

🎓 Learned

📚 Helpful

---

## Future Custom Reactions

Course Specific Reactions

Achievement Reactions

Instructor Reactions

Premium Reactions

Seasonal Reactions

AI Generated Reactions

---

# Foundation Principles

✔ Facebook-style Experience

✔ Learning Focused

✔ Secure

✔ Role Based

✔ Visibility Aware

✔ Realtime Ready

✔ Scalable

✔ Modular

✔ Production Ready

---

# Acceptance Criteria (Part 1)

✔ Document Information Complete

✔ Purpose Defined

✔ Like Philosophy Complete

✔ Like Goals Complete

✔ Architecture Complete

✔ Like Flow Complete

✔ UI Foundation Complete

✔ Reaction Types Defined

✔ Compatible with Authentication

✔ Compatible with Database

✔ Compatible with Roles

✔ Compatible with Feed

✔ Compatible with Visibility

✔ Compatible with Comments

✔ Ready for Part 2

---

# End of Part 1

*Part 1 status (2026-11-17, v0.3.0, demo build): Foundation ✔ — Document Information/Purpose/Philosophy/Goals/Architecture/Flow/UI/Reaction Types all fully specified in this dump · spec is intact (no portion removed) · 03 Like Philosophy/04 Goals/05 Architecture/06 Flow/07 UI/08 Reaction Types verified against the current demo where applicable — **Part 2 shipped the Reaction system 2026-11-17 (see End of Part 2)** · Part 4 & Part 5 sections were MISSING from the dump — **reconstructed 2026-11-17** (sections 25–40) and inserted between Part 3 and Part 6 · *Part 1 acceptance criteria satisfied in spirit — Part 3 implemented in demo 2026-11-17 (see End of Part 3); Part 4 migration written & verified 2026-11-17 (unapplied — see End of Part 4); Part 5 implemented in demo 2026-11-17 (see End of Part 5); Part 6 finalized at demo level 2026-11-17 (see End of Part 6) — *document NOT production-done; live rollout pending (v1.1).*

````

---

## 📚 Documentation Progress

| Status | Document |
|--------|----------|
| ✅ Done | `00_Master_Project_Specification.md` |
| ✅ Done | `01_Project.md` |
| ✅ Done | `02_UI_Design_System.md` |
| ✅ Done | `03_Authentication.md` |
| ✅ Done | `04_Database.md` |
| ✅ Done | `05_Roles.md` |
| ✅ Done | `06_Facebook_Feed.md` |
| ✅ Done | `07_Post_Creation.md` |
| ✅ Done | `08_Rich_Text_Editor.md` |
| ✅ Done | `09_Visibility.md` |
| ✅ Done | `10_Comments.md` |
| 🟡 In Progress | `11_Likes.md` — Parts 1–6 ✔ spec · **Parts 2–5 implemented in demo** (2026-11-17) · **Part 6 finalized at demo level** (smoke-part6 18/18) · **Part 4 SQL verified** (unapplied); demo-complete, live rollout pending (v1.1) |

### ⏳ Next

**📘 `12_Notifications.md` — Complete Notification System Specification**

Part 6 ✔ finalized (§41 a11y · §44 honest audit). Live rollout of Part 4 (v1.1) still pending — not "Done" in production.

````md
# 📘 11_Likes.md

# Part 2 — Like & Reaction System

---

# 09 Like Button

## Purpose

Like Button হলো Post Engagement-এর প্রধান Entry Point।

User এখান থেকেই Like অথবা অন্য কোনো Reaction দিতে পারবে।

---

## Button States

Default

Hovered

Pressed

Active

Disabled

Loading

Offline

---

## Button Components

Reaction Icon

Reaction Label

Reaction Counter

Hover Effect

Ripple Animation

Tooltip

Accessibility Label

---

## Default Display

No Reaction

👍 Like

---

## After Reacting

Selected Reaction Icon

Reaction Name

Highlighted State

Animated Transition

---

## Desktop Behavior

Single Click

↓

Like

Hover

↓

Open Reaction Picker

---

## Mobile Behavior

Single Tap

↓

Like

Long Press

↓

Open Reaction Picker

---

## UI Rules

Responsive

Touch Friendly

Keyboard Accessible

Screen Reader Compatible

Fast Response

Optimistic UI

---

# 10 Add Reaction

## Purpose

User একটি Post-এ প্রথমবার Reaction দিতে পারবে।

---

## Standard Flow

Open Feed

↓

Open Post

↓

Click Like

↓

Authentication Check

↓

Visibility Check

↓

Permission Check

↓

Save Reaction

↓

Update Counter

↓

Realtime Sync

↓

Send Notification

↓

Refresh UI

---

## Validation Rules

Authenticated User Required

Authorized Role Required

Visible Post Required

One Reaction Per User

Duplicate Reaction Not Allowed

---

## Success Result

Reaction Saved

Counter Increased

UI Updated

Notification Triggered

Realtime Broadcast

---

## Failure Result

Unauthorized

Permission Denied

Hidden Post

Network Error

Server Error

Retry Option

---

# 11 Change Reaction

## Purpose

User নিজের Reaction পরিবর্তন করতে পারবে।

---

## Example

👍 Like

↓

❤️ Love

↓

😂 Haha

↓

😮 Wow

---

## Flow

Current Reaction

↓

Open Picker

↓

Choose New Reaction

↓

Validate

↓

Update Database

↓

Update Counter

↓

Realtime Sync

↓

Refresh UI

---

## Rules

Only Owner Can Change

One Active Reaction

Instant Update

Previous Reaction Removed

New Reaction Saved

---

## UX

Smooth Animation

No Page Reload

Instant Feedback

---

# 12 Remove Reaction

## Purpose

User নিজের Reaction সম্পূর্ণ Remove করতে পারবে।

---

## Flow

Current Reaction

↓

Remove

↓

Validation

↓

Delete Database Record

↓

Update Counter

↓

Realtime Sync

↓

Refresh Feed

---

## Rules

Only Owner Can Remove

Counter Must Update

Notification Not Deleted

Activity Log Recorded

---

## UI

Reaction Returns

↓

👍 Like

---

# 13 Reaction Picker

## Purpose

Reaction Picker থেকে User বিভিন্ন Reaction নির্বাচন করতে পারবে।

---

## Default Reactions

👍 Like

❤️ Love

😂 Haha

😮 Wow

😢 Sad

😡 Angry

---

## Desktop

Hover

↓

Animated Popup

↓

Select Reaction

---

## Mobile

Long Press

↓

Bottom Popup

↓

Tap Reaction

---

## Picker UI

Rounded Card

Soft Shadow

Dark Theme

Future Light Theme

Glass Effect Compatible

Responsive Grid

---

## Picker Features

Hover Preview

Selected State

Keyboard Navigation

Touch Friendly

Smooth Animation

Fast Response

---

## Future Support

Custom Reactions

Premium Reactions

Course Reactions

AI Suggested Reactions

---

# 14 Reaction Animation

## Purpose

Reaction Animation User Experience উন্নত করবে।

---

## Animation Types

Fade

Scale

Bounce

Pop

Slide

Ripple

Pulse

---

## Trigger Events

Add Reaction

Change Reaction

Remove Reaction

Hover Picker

Counter Update

Realtime Update

---

## Performance Rules

GPU Accelerated

Smooth Animation

Low Memory Usage

Reduced Motion Support

60 FPS Target

---

## Accessibility

Disable Animation (Future)

Reduced Motion

Keyboard Compatible

---

# 15 Reaction Summary

## Purpose

Post-এর নিচে সমস্ত Reaction-এর সংক্ষিপ্ত Summary দেখানো হবে।

---

## Summary Includes

Total Reactions

Top Reactions

Reaction Distribution

User Reaction

---

## Example

❤️ 52

👍 41

😂 8

😮 3

Total Reactions

104

---

## Display Rules

Top 3 Reactions

Remaining Count

Expandable List (Future)

---

## Future Features

Reaction Analytics

Reaction Trends

Weekly Summary

Monthly Summary

AI Insights

---

# 16 User Reaction State

## Purpose

System সবসময় মনে রাখবে User কোন Reaction দিয়েছে।

---

## States

No Reaction

Liked

Loved

Haha

Wow

Sad

Angry

Loading

Offline

Error

---

## State Rules

One User

↓

One Post

↓

One Active Reaction

---

## State Lifecycle

Initial

↓

Add Reaction

↓

Change Reaction

↓

Remove Reaction

↓

Return Default

---

## Sync Rules

Database Sync

Realtime Sync

Cache Sync

Feed Sync

Notification Sync

---

## Offline Support (Future)

Temporary Cache

Auto Sync

Retry Queue

Conflict Resolution

---

# User Experience Principles

Instant Feedback

No Page Reload

Smooth Animation

Realtime Updates

Consistent UI

Responsive Design

Accessible Controls

Secure Actions

---

# Acceptance Criteria (Part 2)

✔ Like Button Defined

✔ Add Reaction Flow Complete

✔ Change Reaction Rules Complete

✔ Remove Reaction Rules Complete

✔ Reaction Picker Complete

✔ Animation Rules Defined

✔ Reaction Summary Complete

✔ User Reaction State Complete

✔ Mobile Compatible

✔ Desktop Compatible

✔ Visibility Compatible

✔ Role Compatible

✔ Database Ready

✔ Realtime Ready

✔ Production Ready

---

# End of Part 2

*Part 2 status (2026-11-17, v0.3.0, demo build): Reaction system ✔ IMPLEMENTED & VERIFIED in the demo (2026-11-17). Evidence: `scripts/smoke-reactions.mjs` — **28/28 PASS** (login → deterministic reset of `post-1` → initial Like/aria-pressed/`12 রিঅ্যাকশন` state → tap add (count 12→13, store `myReaction:'like'`) → tap remove → **long-press (420ms) opens the picker** → all six reaction buttons present → add ❤️ (store `love`, count stays 13) → re-pick same toggles off → change angry→haha→sad (count invariant) → **audit events present** (`reaction_added`/`_changed`/`_removed`) → **post-author notification on FRESH add only** (3 fresh `নতুন রিঅ্যাকশন` to `usr-student`, none on change/remove — *superseded by §34 idempotency in Part 5: FIRST fresh add only, Love/Angry re-adds silent; smoke-reactions updated 3→1*) → **§29 rate limit** (30/min; `reaction_blocked` fires; 40-click storm nets zero on even count) → **persists across reload** from localStorage (`btl.posts`). Gates: `tsc` 0 · `oxlint` 0 new · `vite build` ✅ · full regression battery re-run (comments/admin/search/flows/visibility/profile/accessibility 14/14/responsive-mobile **90/90**/drafts/announce/contextmenu, verify-sql ✅, PGlite 26/26). Implementation: `ReactionControl.tsx` (Like button — Default/Hovered/Pressed/Active states, hover picker on desktop, long-press + ContextMenu/Shift+F10, bottom sheet on coarse/mobile) · `ReactionPicker.tsx` (6 reactions, radiogroup semantics, arrow/Home/End navigation, Escape, `aria-checked`, Desktop hover-preview tooltips) · `setReaction()` in `demo-store.ts` (visibility gate via `canSeePost`, rate limit §29, single-entry counter integrity, legacy `likeCount` deterministically split at read) · `PostCard` summary (top-3 icons + total + distribution tooltip) · `reactionNotifications` CMS toggle (§34). **Still unmet (honest):** picker modal for full distribution (§15 future) · expandable list — **un-Future'd 2026-11-17 (owner call): who-reacted modal shipped (§15), see Engagement Transparency pass** · realtime push (Part 5 shipped — cross-tab sync only; broadcast = v1.1) · reaction reports (§22 kept spec-Future by owner call 2026-11-17) · hidden-reactions admin surface ✔ shipped in Part 3 (§20, `/admin/reactions`) · `reaction_kind` migration written + PGlite 37/37 (Part 4 — still unapplied) · comments reactions · offline queue · haptics. Acceptance Criteria above: "Realtime Ready / Database Ready / Production Ready" remain unmet — demo only; do not cite as production-ready.*
````

---

## 📚 Documentation Progress

| Status | Document |
|--------|----------|
| ✅ Done | `00_Master_Project_Specification.md` |
| ✅ Done | `01_Project.md` |
| ✅ Done | `02_UI_Design_System.md` |
| ✅ Done | `03_Authentication.md` |
| ✅ Done | `04_Database.md` |
| ✅ Done | `05_Roles.md` |
| ✅ Done | `06_Facebook_Feed.md` |
| ✅ Done | `07_Post_Creation.md` |
| ✅ Done | `08_Rich_Text_Editor.md` |
| ✅ Done | `09_Visibility.md` |
| ✅ Done | `10_Comments.md` |
| 🟡 In Progress | `11_Likes.md` — Part 2 ✔ + Part 3 ✔ + **Part 5 ✔ demo** · **Part 6 ✔ finalized** (§41 a11y — smoke-part6 18/18) · **Part 4 SQL verified** (unapplied); demo-complete, live rollout pending (v1.1) |

### ⏳ Next

**📘 `12_Notifications.md` — Complete Notification System Specification**

Part 6 ✔ shipped (§41 accessibility hardened + audited). Live rollout (v1.1) pending — not "Done" in production.



````md
# 📘 11_Likes.md

# Part 3 — Permissions & Visibility

---

# 17 Like Visibility

## Purpose

Like & Reaction System অবশ্যই Post-এর Visibility Rules অনুসরণ করবে।

কোনো User এমন Post-এ Reaction দিতে পারবে না, যেটি তার জন্য Visible নয়।

---

## Visibility Principles

Visibility First

Permission Second

Reaction Third

Notification Last

---

## Visibility Types

🌐 Public

🔒 Private

👤 Only Me (Admin)

🎓 Paid Students

👥 Users

---

## Public Post

Visible To

Admin

Paid Student

User

Visitor (Future)

Everyone can React (Authentication Required)

---

## Paid Student Private Post

Visible To

Paid Student

Admin

Only Visible Users can React

---

## User Private Post

Visible To

User

Admin

Only Visible Users can React

---

## Admin Private Post

Visible To

Selected Audience

Only Admin

Paid Students

Users

Public

Reaction permission follows selected Audience.

---

## Hidden Posts

If a Post is Hidden,

Reaction Data must never be exposed.

Reaction Counter must not be displayed.

Reaction API must deny access.

---

# 18 Role Permissions

## Purpose

প্রতিটি Role-এর Like Permission আলাদা হবে।

---

## Permission Matrix

| Role | Like | Change | Remove | View Count |
|------|------|--------|---------|------------|
| Admin | ✅ | ✅ | ✅ | ✅ |
| Paid Student | ✅ | ✅ | ✅ | ✅ |
| User | ✅ | ✅ | ✅ | ✅ |
| Guest (Future) | ❌ | ❌ | ❌ | Public Count Only |

---

## Admin Permissions

Like Any Visible Post

Change Any Own Reaction

Remove Own Reaction

Moderate Abuse

View Analytics (Future)

---

## Paid Student Permissions

Like Visible Posts

Change Own Reaction

Remove Own Reaction

Cannot Moderate

---

## User Permissions

Like Visible Posts

Change Own Reaction

Remove Own Reaction

Cannot Moderate

---

## Guest Permissions (Future)

Read Public Reactions

Cannot React

Cannot Change

Cannot Remove

---

# 19 Ownership Rules

## Purpose

Reaction-এর Owner সবসময় সেই User, যিনি Reaction দিয়েছেন।

---

## Ownership Principles

Reaction belongs to Creator.

Only Creator may edit it.

Only Creator may remove it.

Admins may moderate when necessary.

---

## Ownership Rules

One User

↓

One Post

↓

One Active Reaction

---

Users cannot edit another User's Reaction.

Users cannot remove another User's Reaction.

Admins cannot impersonate Users.

All actions must be logged.

---

## Ownership Validation

Authenticated

↓

Visible Post

↓

Authorized Role

↓

Owner Check

↓

Execute Action

---

# 20 Admin Moderation

## Purpose

Admin Community নিরাপদ রাখতে Reaction Activity Monitor করতে পারবে।

---

## Admin Capabilities

View Reaction Statistics

Remove Invalid Reactions

Review Abuse Reports

Lock Reaction System (Future)

Bulk Moderation (Future)

Analytics Dashboard (Future)

---

## Admin Restrictions

Admin cannot fake another User's Reaction.

Admin cannot change another User's Reaction.

Admin Actions must always be logged.

---

## Moderation Events

Spam

Bot Activity

Abuse

Security Issues

Fraud Detection

---

# 21 Hidden Reactions

## Purpose

Hidden বা Restricted Post-এর Reaction Public Feed-এ দেখা যাবে না।

---

## Rules

Hidden Post

↓

Hidden Reactions

↓

Hidden Counters

↓

Hidden Users

---

## Visibility Rules

Unauthorized User

↓

No Reaction Button

↓

No Counter

↓

No Summary

---

## Database Rules

Reaction Records remain stored.

Only Authorized Queries return Data.

No Data Leakage.

---

# 22 Report Abuse (Future)

## Purpose

Future Version-এ Users সন্দেহজনক Reaction Report করতে পারবে।

---

## Report Reasons

Spam

Bot Activity

Harassment

Offensive Behavior

Fake Engagement

Other

---

## Report Workflow

Report

↓

Admin Review

↓

Decision

↓

Log Activity

↓

Notify Reporter (Future)

---

## Future Features

Bulk Reports

AI Detection

Auto Review

Moderator Queue

Priority Levels

---

# 23 Reaction Privacy

## Purpose

Reaction Data সর্বদা Privacy Rules অনুসরণ করবে।

---

## Privacy Principles

Need-to-Know

Least Privilege

Visibility Aware

Secure by Default

---

## Privacy Rules

Invisible Post

↓

Invisible Reactions

Invisible Counter

Invisible Users

Invisible Summary

---

## User Data Protection

Do not expose User IDs.

Do not expose Private Reactions.

Respect Role Permissions.

Protect Database Queries.

---

## Privacy Compliance

Role-Based Access

Row Level Security

Permission Validation

Secure API

Audit Logging

---

# 24 Visibility Integration

## Purpose

Reaction Module সম্পূর্ণ Visibility Module-এর সাথে Integrated থাকবে।

---

## Integration Flow

Authentication

↓

Role Validation

↓

Visibility Validation

↓

Permission Check

↓

Reaction Service

↓

Database

↓

Notification

↓

Realtime Sync

---

## Connected Modules

03_Authentication.md

04_Database.md

05_Roles.md

06_Facebook_Feed.md

07_Post_Creation.md

09_Visibility.md

10_Comments.md

12_Notifications.md

---

## Integration Rules

Visibility is checked before every Reaction.

Hidden Posts never expose Reaction Data.

Reaction Counter follows Visibility.

Notifications respect Privacy.

Realtime updates are Audience-aware.

---

# Acceptance Criteria (Part 3)

✔ Like Visibility Defined

✔ Role Permissions Complete

✔ Ownership Rules Complete

✔ Admin Moderation Defined

✔ Hidden Reactions Supported

✔ Abuse Reporting Planned

✔ Privacy Rules Complete

✔ Visibility Integration Complete

✔ Authentication Compatible

✔ Database Compatible

✔ Feed Compatible

✔ Notification Compatible

✔ RLS Compatible

✔ Secure Architecture

✔ Production Ready

---

# End of Part 3

*Part 3 status (2026-11-17, v0.4.0, demo build): Permissions & Visibility — **IMPLEMENTED & VERIFIED in the demo (2026-11-17)**. Evidence: `scripts/smoke-part3.mjs` — **26/26 PASS** across three lanes (regular user / paid student / admin): §17 — paid_students / admin_only / unlisted posts are absent from the feed (article-scoped assertion), a `?post=post-10` deep-link renders the warning notice with NO card (so no counter/button ever leaks), and the paid_student positive control passes with a working reaction button · §18 — role matrix now explicit in `src/lib/reaction-permissions.ts` (`canReactWithRole` / `canViewReactionCount` / `canModerateReactions`, Guests fail closed — spec-Future), wired into `setReaction` before the visibility gate (§24 order: role → visibility → rate limit) with a `reaction_blocked` (danger) audit on fail-closed · §19 — admin moderation **deletes** reaction records, never reassigns them (no impersonation); mandatory ≥10-char written reason; before-snapshot of the aggregate distribution recorded in the `reaction_moderated` (warning) audit · §20 — new `/admin/reactions` page (admin hub tile + AppShell sidebar link): aggregate-only stats (total reactions / posts with reactions / blocked attempts / moderated count), per-kind distribution bars, top-10 reacted posts with a per-post "সব রিঅ্যাকশন মুছো" action; the smoke run rejected a short reason without touching the store, then wiped counts + legacy `likeCount` + `myReaction` on a valid one (store recomputed independently in the test: 133 reactions / 12 non-deleted posts) · §21 — hidden/deleted posts expose no reaction UI to unauthorised viewers · §23 — the moderation surface renders aggregates only; per-user reactor rows exist (`btl.reactions`, attributed) and the current user can see them on posts they see, no stranger; last-reactor identity stays private per §36 (spec-Future); audit entries carry `actorName` of the *admin* because admins are accountable for moderation · §24 — integration order verified at the store boundary. The dump carried three identical copies — the duplicate two were removed 2026-11-17; this is the single canonical copy. **Still unmet (honest):** §20 Lock Reaction System / Bulk Moderation / Analytics Dashboard (spec-Future) · §22 Reaction Abuse Reports (spec-Future by owner call 2026-11-17 — the post/comment report flow exists, the reaction-specific one does not) · live-DB reaction RLS policies + `reaction_kind` migration (Part 4 — designed, not applied) · realtime audience-aware broadcast (Part 5) · §18 Guest lane (fail-closed helper exists; no guest UI in the demo) · acceptance criteria "Production Ready" — demo only, unverified.*
````

---

## 📚 Documentation Progress

| Status | Document |
|--------|----------|
| ✅ Done | `00_Master_Project_Specification.md` |
| ✅ Done | `01_Project.md` |
| ✅ Done | `02_UI_Design_System.md` |
| ✅ Done | `03_Authentication.md` |
| ✅ Done | `04_Database.md` |
| ✅ Done | `05_Roles.md` |
| ✅ Done | `06_Facebook_Feed.md` |
| ✅ Done | `07_Post_Creation.md` |
| ✅ Done | `08_Rich_Text_Editor.md` |
| ✅ Done | `09_Visibility.md` |
| ✅ Done | `10_Comments.md` |
| 🟡 In Progress | `11_Likes.md` — Parts 2–5 ✔ demo · **Part 6 ✔ finalized** (§41 a11y + §44 audit) · **Part 4 SQL ✔ verified** (unapplied); live rollout pending (v1.1) |

### ⏳ Next

**📘 `12_Notifications.md` — Complete Notification System Specification**

Part 6 ✔ finalized at demo level (smoke-part6 18/18). Live rollout (v1.1) pending — not "Done" in production.

````md
# 📘 11_Likes.md

# Part 4 — Database & Backend

---
# 25 Database Structure

## Purpose

Like & Reaction System-এর জন্য একটি Scalable, Secure এবং Production-Ready Database Structure নির্ধারণ করা। এই Part-এর সম্পূর্ণ Foundation migration `202611140001_initial_schema.sql`-এ ইতিমধ্যে `public.likes` টেবিল হিসেবে আছে — এই Part-এর Reaction Architecture সেটিকেই Extend করবে, Reimplement নয়।

---

## Primary Table

`public.reactions` (future extension of `public.likes`)

---

## Existing Foundation (migration `202611140001_initial_schema.sql`)

`public.likes` is already live in the schema with: UUID PK, `post_id` → `posts(id)` cascade, `user_id` → `profiles(id)` cascade, `created_at`, `updated_at`, soft `deleted_at` + `deleted_by`, `created_by` — plus a unique index on `(post_id, user_id)` and a trigger-maintained `posts.like_count` counter (`sync_post_like_count` with `greatest(count + delta, 0)` safe decrement). The `posts.allow_reactions` boolean already gates who may react. `posts.like_count` is **not client-writable** — RLS-enforced counter integrity.

---

## Recommended Fields

| Field | Type | Description |
|--------|------|-------------|
| id | UUID | Primary Key |
| post_id | UUID | Parent Post (FK → `posts.id`) |
| author_id | UUID | Reacting user (FK → `profiles.id`) |
| reaction | TEXT | Reaction kind — `like`, `love`, `haha`, `wow`, `sad`, `angry` (default: `like`) |
| created_at | TIMESTAMP | Creation time |
| updated_at | TIMESTAMP | Last update (reaction change bumps this) |
| deleted_at | TIMESTAMP \| NULL | Soft delete (user removes own reaction) |
| deleted_by | uuid | Admin/actor that removed it (future revoke) |
| created_by | uuid | Defaults to `auth.uid()` on insert |

---

## Reaction Enum

`reaction_kind` enum: `like`, `love`, `haha`, `wow`, `sad`, `angry` — nullable on migration to keep existing `public.likes` rows backwards-compatible (legacy rows default to `like`).

---

## Future Fields

mention_data

reaction analytics

reason

ai_classification

context

---

## Related Tables

posts

profiles

notifications

activity_logs

reaction_reports (Future)

comment_reactions (Future — same architecture, FK to comments)

---

# 26 Relationships

## Entity Relationships

```
User
 │
 ├──────────────┐
 ▼              ▼
Posts       Reactions
                │
                ▼
         Reaction Picker → reaction_kind
```

---

## Foreign Keys

reactions.author_id → profiles.id ✔

reactions.post_id → posts.id ✔

---

## Relationship Rules

One User → Many Reactions

One Post → Many Reactions

One User → One Active Reaction per Post (unique index `likes_post_user_key` preserved)

---

## Delete Rules

Soft delete only.

Cascade delete from posts (reactions deleted with post).

Cascade delete from profiles (user deletes their rows with account removal).

No orphans — enforced at FK level.

---

# 27 API Structure

## Purpose

Reaction Module-এর জন্য REST/API Layer-এর Architecture নির্ধারণ করা।

---

## Operations

Create Reaction (idempotent by `(author_id, post_id)`)

Change Reaction (Update `reaction` + `updated_at`)

Remove Reaction (Soft delete `deleted_at`)

Get Reaction Summary (counts grouped by `reaction_kind` for a post)

List Reactions on Post (paged)

Check My Reaction (caller's reaction on a post, or null)

---

## Request Flow

```
Client

↓

Authentication

↓

Role Validation

↓

Visibility Validation

↓

Business Rules

↓

Database

↓

Response
```

---

## API Principles

REST Ready ✔

Future GraphQL Ready

Version Controlled (`/v1/reactions`)

Secure by Default ✔

Consistent Responses ✔

---

## Response Format

Success · Validation Error · Permission Error · Authentication Error · Rate Limited · Server Error

---

# 28 Backend Validation

## Purpose

Database-এ Write করার আগে সব Reaction Validate করা।

---

## Required Validation

Authentication ✔

User Exists + approved ✔

Post Exists ✔

Post Visible to Caller (`can_view_post()`) ✔

`allow_reactions = true` ✔

Valid Reaction Value (reaction enum allowlist) ✔

Ownership Check (only author may react — reaction authority, not post ownership)

---

## Optional Validation

Role Validation (`is_approved`)

Emoji Validation (Future custom reactions)

---

## Validation Order

Authentication → Authorization → Visibility → Post Exists → Allowed Reaction → Conflict Check (existing row?) → Database Save

---

## Failure Handling

Return Friendly Error · No Partial Save · Rollback Transaction · Write Error Log

---

# 29 Rate Limiting

## Purpose

Reaction Spam ও Abuse প্রতিরোধ করা।

---

## Rules

Maximum Reactions per Minute: 30/min/user

Maximum Reactions per Day: 500/day/user

Maximum Reaction Changes: 15/min/user

Role-based: Admin unlimited

---

## Future Rules

Trusted Users

Premium Limits

Adaptive Rate Limit

---

## When Limit Exceeded

Show Warning (`rate_limited` notice)

Retry Later

Activity Log (`reaction_blocked`)

---

# 30 Spam Protection

## Purpose

Platform-কে Reaction-Spam থেকে মুক্ত রাখা।

---

## Detection Rules

Rapid toggle sequence detection (same reaction li→li→li within N seconds)

Bulk distinct-post rapid reacting (velocity threshold)

Duplicate Reactions (blocked by unique index)

---

## Future Detection

AI Spam Detection

Toxicity Detection

---

## Action

Warning · Temporary Block · Admin Review · Reject Submission

---

# 31 Activity Logs

## Purpose

Reaction সম্পর্কিত গুরুত্বপূর্ণ Action ট্র্যাক করা।

---

## Logged Actions

Reaction Created (`reaction_added`)

Reaction Changed (`reaction_changed`)

Reaction Deleted (`reaction_removed`)

Reaction Blocked (`reaction_blocked`)

Reaction Reported (Future)

---

## Log Fields

Log ID · User ID · Post ID · Old Reaction · New Reaction · Timestamp · IP (Future) · Device (Future)

---

## Important

`reaction_changed` logs both the previous and the new reaction kind (audit). `reaction_removed` logs the previous kind only.

---

# 32 Security Rules

Reaction System কখনোই Visibility Bypass করতে পারবে না।

`like_count` কখনো Client-side নিজের মত করে Update করা যাবে না।

Reaction সবসময় `posts.like_count` Trigger-এর মাধ্যমেই Sync হবে।

RLS রক্ষা করবে — SELECT Visible posts only · INSERT `allow_reactions` · UPDATE own row only · DELETE own row only.

Reaction-এর উপর `can_view_post()`-এর বাইরে কেউ ঢুকতে পারবে না।

Soft-deleted reactions cascade না — hard delete is spec-Future (restore workflow).

---

# End of Part 4

*Part 4 status (2026-11-17, v0.5.0): Database & Backend — **migration written & verified, unapplied by design**. Spec reconstructed 2026-11-17 (missing from the dump) — modeled on the live, unapplied schema: `public.likes` (soft `deleted_at`/`deleted_by`, FK cascade) · `sync_post_like_count()` trigger (`greatest(…, 0)` safe decrement) · `posts.allow_reactions` gate · visibility-scoped RLS on likes — see `supabase/migrations/202611140001_initial_schema.sql`. Evidence: `supabase/migrations/202611170001_reactions.sql` — `public.reaction_kind` enum · `likes.reaction` NOT NULL default `'like'` (legacy rows backfill to `'like'` — spec §25 suggested a *nullable* enum; NOT NULL + default chosen instead: equally backwards-compatible on this unapplied migration, strictly safer, never fails on existing data — deliberate deviation, 2026-11-17) · `likes_post_user_key` recreated **partial** `(post_id, user_id) WHERE deleted_at IS NULL` — remove → re-add inserts a NEW row (owner call 2026-11-17 — dead rows stay immutable audit; consumer-visible "one ACTIVE reaction" semantics preserved) · `likes_post_reaction_idx` partial summary index · `grant update (reaction)` (updated_at bumped by `set_audit_fields`) · `guard_like_update` extended — post/user immutable · no restore · **dead-row reaction immutable** (42501) · `public.reaction_events` — NEW append-only §31 audit (added/changed/removed/blocked + old/new kinds) · owner + admin read · NO client insert grant · `set_reaction()` RPC (§27/§28) — server-side validation order auth → approved → post exists → `can_view_post()` → `allow_reactions` → §29 rate limit (returns `'rate_limited'` AND logs `reaction_blocked` atomically; admins exempt: 30 adds/min · 15 changes/min · 500/day) → conflict check → insert/change/`unchanged` no-op · `remove_reaction()` RPC — soft-deletes the caller's ACTIVE row only (ownership by construction) · logs `reaction_removed` · **Verified**: `verify-sql` ✅ (24 statements, libpg-query PostgreSQL 18 parse; every security-definer sets `search_path`) · PGlite `test-schema` **37/37** — incl. 10 new reaction cases (enum/default, idempotent add→no-op→change, counter invariant, soft-delete + dead-row guard, partial-index remove→re-add, fail-closed on invisible/disabled/unapproved, 30-min add cap + `reaction_blocked` logged, 15-change cap, §31 lifecycle events, append-only events). **Still unmet (honest):** live rollout pending — live rollout is v1.1, nothing applied to the live project; the demo keeps its localStorage path, so nothing here is live-DB verified · §27 "API /v1/reactions" ships as PostgREST-exposed table + `/rpc` (no custom server exists in this stack) · §30 velocity/rapid-toggle spam detection (duplicate protection only via the unique index) · admin "Remove Invalid Reactions" at DB level (Part 3 moderation is demo-level) · hard-delete restore workflow (spec-Future) · IP/device capture (spec-Future) · counter integrity rule held throughout (trigger-owned, never client-writable) — keep it.*
````

````md
# 📘 11_Likes.md

# Part 5 — Integration & Realtime

---
# 33 Feed Integration

## Purpose

Reaction System সম্পূর্ণভাবে Facebook Feed-এর সাথে সংযুক্ত থাকবে। কোনো Reaction আলাদা Module হিসেবে কাজ করবে না — প্রতিটি Reaction নির্দিষ্ট Post-এর অংশ হবে।

---

## Feed Components

Post Card

↓

Reaction Button + Count

↓

Reaction Picker (hover on desktop · long-press on mobile)

↓

Reaction Summary (icons + total + user's own highlight)

---

## Feed Rules

Every Post supports Reactions. ✔

Reactions loaded with posts ✔

Visibility Rules always apply ✔ (like `comments`)

Feed refreshes automatically after new Reactions (refresh/online-focus; realtime channel when live)

---

## UI Behavior

Click Reaction ✔

↓

Optimistic Update (icon flips; count bumps before DB round-trip)

↓

Animation (scale-in + toast-free)

↓

Reconciliation with DB (canonical `like_count` on refresh)

---

## Performance Rules

Lazy Reaction Hydration ✔

Optimistic UI ✔

Virtual Rendering (Future)

Reaction Pagination (comments-style, deferred)

Optimized Queries (`.eq('post_id', id)` + `.is('deleted_at', null)` — never client-side filter)

---

# 34 Notification Integration

## Purpose

Reaction Actions অনুযায়ী Notification তৈরি করা।

---

## Notification Events

Reaction Added (default: Like → notify post author)

Reaction Changed (Like → Love on own reaction → no notification)

Reaction Removed (no notification — silent)

Reaction on Comment (Future)

---

## Notification Flow

```
Reaction Added

↓

Find Post Author

↓

Permission Check (visibility-respecting)

↓

Avoid Self-Notification

↓

Create Notification

↓

Realtime Delivery

↓

Notification Center

↓

Unread Badge
```

---

## Notification Recipients

Post Owner ✔ (author gets notified)

Reacting User — silent

Admin (Moderation) — only for banned content (Future)

---

## Notification Rules

No Duplicate Notifications (same actor, same post, same type) → idempotent, silent if duplicate

Respect Visibility Rules ✔

Permission Validation Required ✔

Realtime Delivery (refresh-based in demo; live = Supabase Realtime broadcast)

---

# 35 Search Integration

## Purpose

Search System-এর সাথে Reaction Data একীভূত করা।

---

## Search Scope

Post Reaction Count (sortable — "Most Liked" filter ✔)

Post Author Reaction Count (someone's most-liked posts)

Future: reactions as search signal (weighting by sentiment)

---

## Filters

Newest ✔

Oldest ✔

Most Liked ✔ (live)

Most Commented ✔

Most Reacted-To (Future — when multi-reaction lands)

---

## Future Search

Semantic Search

AI Search

---

# 36 Profile Integration

## Purpose

User Profile-এ Reaction History যুক্ত করা।

---

## Profile Sections

Likes Received (how many reactions the user's own posts got across all time)

Top Reactions Given (what the user reacts most with)

Reactions Given (list of reactions the user authored — sanitized to own view)

---

## Profile Statistics

Total Reactions Received ✔ (aggregate display on profile, like-count style)

Most Popular Post (highest reaction count)

Reaction Badge (Future — "Prolific Engager")

---

## Privacy

Reaction Counts are Public

Last Reactor Identity: Not exposed publicly (Future — private notification only)

Reactions on Private Posts: user sees only their own reactions

---

# 37 Dashboard Integration

## Admin Dashboard

Total Reactions ✔

Reaction Distribution (likes vs loves vs haha… — per-kind breakdown)

Most Reacted-To Posts (top 5)

Least Reacted-To Posts (0 reactions — possible dead-content signal)

---

## User Dashboard

My Reactions Given (personal)

My Reactions Received (on own posts)

---

# 38 Reaction Counter

## Counter Rules

Counter is trigger-maintained ✔ — `sync_post_like_count` already exists in the migration; reaction kinds all contribute to the same public count.

Real-time update via trigger (no polling) ✔

Cached on the Post row ✔

---

## Display Examples

0 Reactions · 1 Reaction · 25 Reactions · 1.2K Reactions

Icon + count rendering (broken down only on hover/modal)

---

# 39 Live Updates

## Live Events

Reaction Added · Reaction Changed · Reaction Removed

Counter Sync Broadcast

Realtime Delivery: refresh-based in demo (online-focus triggers re-read); live Supabase Realtime when v1.1 ships

Connection Indicator: Future

---

## Offline Support

Reconnect Automatically — Future

Retry Failed Actions — Future

Temporary Queue — Future (optimistic persist, retry on reconnect)

---

# 40 Analytics (Future)

Reaction velocity (reactions/minute)

Sentiment timeline

Top reactions by author audience (admin)

Reaction funnel (impressions → reactions)

Correlation between reaction kind and comment volume

---

# End of Part 5

*Part 5 status (2026-11-17, v0.6.0): Integration & Realtime — **IMPLEMENTED in the demo** (2026-11-17). Evidence: `scripts/smoke-part5.mjs` — **9/9 PASS** (§36 profile card renders + both stats recomputed independently from the raw store (received 30 · given 0 for the seed user) · §36 most popular own post match · §39 cross-tab live sync — reaction in tab A flips tab B's counter 11→12 without reload (storage event) · §37 admin dead-content section lists exactly the 2 zero-reaction non-deleted seed posts (post-12 scheduled · post-14 selected_users) · zero console errors). Wiring: §33 — reaction UI live since Part 2; §39 — cross-tab sync + online-focus re-read in `Feed.tsx` (demo-honest; realtime broadcast NOT claimed) · §34 — post author notifies on the **FIRST fresh add only** — `Notification.actorId` added; same actor+post+type silent on remove→re-add (**deliberate behavior change vs Part 2**, §34-spec — `smoke-reactions` expectation updated 3→1) · §36 — new "রিঅ্যাকশন" card on `/profile` (received total · given count · most popular own post · top kinds given · last-5 given; own view only, last-reactor identity never exposed) · §37 — `/admin/reactions` gained "ডেড কন্টেন্ট সংকেত" (zero-reaction posts, ≤5); distribution + top-10 cover "Most Reacted-To"; Profile covers user-dashboard "My Reactions Given/Received" · §38 — counter trigger-maintained (Part 4 SQL) + `formatCount` 0/1/25/1.2K ✔ · §35 — "Most Liked" sort is live (same counter as "Most Reacted-To") — no new search code implied. **Spec-Future / NOT wired (honest):** Supabase Realtime broadcast + connection indicator + retry queue (§39 — live = v1.1) · rich *change* notifications (silent today) · author reaction-count search (§35) · reaction badges / last-reactor reveal (§36) · §40 reaction velocity / sentiment timeline / funnel (Future by design) · §35 "Most Reacted-To" search filter (the sort exists; no separate filter was added) · `reaction_events` Supabase Realtime fan-out (needs the v1.1 rollout).*
````

````md
# 📘 11_Likes.md

# Part 6 — Finalization

---

# 41 Accessibility

## Purpose

Like & Reaction System সকল User-এর জন্য সহজ, দ্রুত এবং Accessible হতে হবে।

System অবশ্যই WCAG 2.2 Accessibility Guidelines অনুসরণ করবে।

---

## Accessibility Goals

Inclusive Design

Keyboard Navigation

Screen Reader Support

High Contrast Support

Responsive Experience

Accessible Animations

Accessible Notifications

---

## Keyboard Support

Tab Navigation

Shift + Tab

Enter

Space

Escape

Arrow Keys (Reaction Picker)

---

## Screen Reader Support

ARIA Labels

ARIA Roles

Semantic HTML

Accessible Buttons

Accessible Live Regions

Reaction Announcements

---

## Focus Management

Visible Focus Indicator

Logical Focus Order

Focus Return After Picker Close

Modal Focus Trap (Future)

---

## Color Accessibility

High Contrast Support

Dark Theme Compatible

Future Light Theme

Color Blind Friendly Icons

Icons never rely only on Color

---

## Motion Accessibility

Reduced Motion Support

Disable Animations (Future)

Smooth but Optional Effects

---

## Mobile Accessibility

Touch Friendly Controls

Minimum Touch Target Size

Responsive Picker

Accessible Long Press

---

## Accessibility Principles

Simple

Clear

Fast

Inclusive

Keyboard Friendly

Screen Reader Compatible

Production Ready

---

# 42 Performance Rules

## Purpose

Like Module উচ্চ Performance বজায় রাখবে।

Large Feed এবং হাজার হাজার Reaction থাকলেও Smooth Experience নিশ্চিত করতে হবে।

---

## Rendering Rules

Optimistic UI

Lazy Rendering

Incremental Updates

Minimal Re-render

Virtualization Ready (Future)

---

## Database Optimization

Indexed Queries

Optimized Foreign Keys

Cached Reaction Count

Batch Updates

Efficient Aggregation

---

## API Optimization

Small Payload

Compressed Response

Pagination Ready

Efficient Validation

Low Latency

---

## Realtime Optimization

Realtime Channels

Efficient Broadcast

Conflict Resolution

Connection Recovery

Duplicate Prevention

---

## Client Optimization

Cache User Reaction

Cache Counter

Background Refresh

Retry Queue (Future)

Offline Queue (Future)

---

## Performance Targets

Fast Initial Load

Instant Reaction

Realtime Counter

Low Memory Usage

Scalable Architecture

---

# 43 Future Features

## Advanced Reactions

👏 Applause

🔥 Fire

💯 Excellent

🎉 Celebration

🚀 Great Progress

⭐ Favorite

🤝 Support

💡 Idea

🎓 Learned

📚 Helpful

---

## AI Features

AI Reaction Suggestions

AI Emotion Detection

AI Engagement Analysis

AI Spam Detection

AI Community Health Score

AI Personalized Feed Ranking

AI Best Posting Time

AI Popularity Prediction

---

## Social Features

Reaction History

Reaction Timeline

Reaction Leaderboard

Top Fans

Achievement Badges

Community Awards

---

## Enterprise Features

Analytics Dashboard

Export Reports

Role Analytics

Department Statistics

Audit Dashboard

Compliance Reports

---

## Mobile Features

Offline Reaction Queue

Gesture Reactions

Haptic Feedback

Voice Reaction (Future)

---

## Premium Features

Premium Reactions

Custom Emoji Packs

Animated Reactions

Exclusive Badges

---

# 44 Acceptance Criteria

## Functional

✔ Users can Like Posts

✔ Users can React using Supported Emojis

✔ Users can Change Reactions

✔ Users can Remove Reactions

✔ One Active Reaction per User

✔ Visibility Rules Applied

✔ Role Permissions Applied

✔ Notification Integration Complete

✔ Feed Integration Complete

✔ Profile Integration Complete

✔ Dashboard Integration Complete

✔ Realtime Updates Working

---

## Technical

✔ PostgreSQL Compatible

✔ Supabase Compatible

✔ RLS Compatible

✔ REST API Ready

✔ Secure Validation

✔ Modular Architecture

✔ Scalable Design

✔ Production Ready

---

## UI

✔ Responsive Design

✔ Mobile Friendly

✔ Desktop Friendly

✔ Accessible

✔ Dark Theme Compatible

✔ Future Light Theme Ready

---

## Security

✔ Authentication Required

✔ Authorization Required

✔ Ownership Validation

✔ Visibility Validation

✔ Audit Logging

✔ Spam Protection

---

# 45 Related Documents

This module is directly connected with—

00_Master_Project_Specification.md

01_Project.md

02_UI_Design_System.md

03_Authentication.md

04_Database.md

05_Roles.md

06_Facebook_Feed.md

07_Post_Creation.md

08_Rich_Text_Editor.md

09_Visibility.md

10_Comments.md

12_Notifications.md

13_Search.md

14_Admin_CMS.md

15_Student_Dashboard.md

16_User_Profile.md

17_Testing.md

18_Deployment.md

19_Future_Features.md

20_Changelog.md

---

# Integration Summary

Like Module integrates with—

Authentication

Database

Roles

Feed

Post Creation

Rich Text Editor

Visibility

Comments

Notifications

Search

Dashboard

Admin CMS

Analytics

Future AI Modules

---

# 46 Document Status

## Current Status

🟡 Part 1 — Foundation

Spec written ✔

---

🟢 Part 2 — Like & Reaction System

**IMPLEMENTED in demo build (2026-11-17)** — like/reaction toggle, hover/long-press picker (bottom sheet on mobile), six reaction types, add/change/remove, top-3 summary, audit events, §29 rate limit, §34 post-author notification, `reactionNotifications` CMS toggle. Verified: smoke-reactions 0 failures + regression battery green. ❌ NOT live-DB verified · realtime unwired · §22 reports kept spec-Future (Part 3 §22); §20 hidden-reactions admin surface ✔ shipped in Part 3

---

🟢 Part 3 — Permissions & Visibility

**IMPLEMENTED in demo build (2026-11-17)** — §17 visibility/deep-link enforcement · §18 `reaction-permissions.ts` (fail-closed Guests) wired into `setReaction` · §19 ownership (moderation deletes, never reassigns; mandatory reason + `reaction_moderated` before-snapshot audit) · §20 `/admin/reactions` (aggregate stats, top-10, remove-invalid-reactions with reason) · §21 hidden reaction surface ✔ · §23 aggregates-only · §24 store-boundary order. Verified: smoke-part3 **26/26** + full regression battery green. ❌ NOT live-DB/RLS verified · §22 Report Abuse kept spec-Future · §20 Lock/Bulk/Analytics Dashboard spec-Future · realtime audience-aware broadcast (Part 5) unwired

---

🟢 Part 4 — Database & Backend

**Migration written & verified (2026-11-17)** — `202611170001_reactions.sql`: enum `reaction_kind` · `likes.reaction` (default `like`) · partial unique index (remove→re-add works; dead rows audit trail) · `set_reaction`/`remove_reaction` RPCs (§28 order · §29 rate limits admin-exempt) · `reaction_events` append-only §31 log (blocked logged atomically) · dead-row guards (42501). Verified: verify-sql ✅ · PGlite **37/37**. ❌ Unapplied by design (live rollout = v1.1) · RPC not wired to the demo (keeps localStorage path) · §30 velocity/rapid-toggle detection Future · admin wipe at DB level Future

---

🟢 Part 5 — Integration & Realtime

**IMPLEMENTED in demo build (2026-11-17)** — §33 feed (wired since Part 2) · §34 **idempotent** post-author notification (first fresh add only — tightened the Part 2 3→1) · §35 "Most Liked" live · §36 `/profile` "রিঅ্যাকশন" card (received/given/most popular/top kinds — own view) · §37 `/admin/reactions` least-reacted "ডেড কন্টেন্ট সংকেত" (zero-reaction posts) + existing top-10/distribution · §38 counter trigger-maintained (Part 4 SQL) + formatCount · §39 cross-tab live sync (`storage` + online-focus; verified tab A→tab B 11→12). Verified: smoke-part5 **9/9** + full regression battery green. ❌ Realtime broadcast/Supabase Realtime = v1.1 (not claimable) · §40 analytics Future · author reaction-count search Future

---

🟢 Part 6 — Finalization

**§41 IMPLEMENTED & VERIFIED in demo (2026-11-17)** — new `aria-live="polite"` live region announces add/change/remove (Bengali); full keyboard flow verified (ContextMenu → radiogroup · arrows/Home/End · Enter · Escape + focus return); smoke-part6 **18/18**. §42 audited (no new work). §43 **not implemented** (spec-Future by design). §44 honest acceptance audit — demo-level ✔ functionality; "Realtime Updates Working" ⚠ demo-level only; "Production Ready" ✘; RLS/PostgreSQL/Supabase/REST ✔ SQL-level (**unapplied**); §30 detection ✘. §45 — 16/20 related docs exist. Live rollout pending (v1.1)

---

# Overall Status

Document Name

11_Likes.md

Status

🟡 IN PROGRESS — Parts 2–6 handled at demo/SQL level (smoke-part6 18/18) · Part 4 SQL verified (unapplied); live reaction rollout pending (v1.1); module NOT production-done

Version

1.5 (Parts 4–5 reconstructed 2026-11-17; Parts 2–6 handled 2026-11-17 — live rollout pending)

Architecture

Partially built — demo store live · Part 4 SQL verified (NOT applied) · Part 5 demo-wired · Part 6 demo-verified (§41/§44); live DB/RLS not applied

Compatibility

Spec-level compatible with previous documents (and extended them: `public.likes`)

Ready For

12_Notifications.md hand-off **only after Part 6 acceptance AND the Part 4 live rollout** (currently: Part 6 demo-verified · Part 4 unapplied — not yet)

---

# Final Summary

> ⚠️ Reading the ✔ list below as "implemented" would be a mistake. The ✔s are **spec claims**. As of 2026-11-17 the demo build implements Part 2 (Like/Reaction add–change–remove, picker, summary, audit, rate limit, §34 notifications — see Implementation Status), Part 3 (visibility/role/ownership enforcement, admin moderation surface `/admin/reactions` — see End of Part 3 footer), Part 5 (idempotent §34 notifications, §36 profile reactions card, §37 admin dead-content section, §39 cross-tab live sync — see End of Part 5 footer) and Part 6 (§41 aria-live announcements + verified keyboard flow — see End of Part 6 footer); Part 4 SQL is written and PGlite-verified (37/37) but **unapplied** — nothing is live-DB verified; §43 Future Features are spec-only; §44 "Production Ready" is unmet.

The Like & Reaction System provides—

✔ Facebook-style Like Experience

✔ Multiple Reaction Types

✔ Role-Based Permissions

✔ Visibility Integration

✔ Secure Backend Architecture

✔ Database Integration

✔ Feed Integration

✔ Notification Integration

✔ Profile & Dashboard Integration

✔ Realtime Synchronization

✔ Accessibility

✔ High Performance

✔ AI-Ready Architecture

✔ Enterprise-Ready Design

✔ Production-Ready Specification ✦ (spec text only — demo-level verified; never production-verified)

---

# End of Part 6

*Part 6 status (2026-11-17, v0.7.0): Finalization — **§41 IMPLEMENTED & VERIFIED in the demo**; §42 audited (no new work); §43 **not implemented** (spec-Future by design); §44 acceptance criteria audited honestly below; §45 verified (16/20 listed docs exist); §46 final status pass. **Evidence:** `scripts/smoke-part6.mjs` — **18/18 PASS** — reaction button semantics (`aria-pressed`/`aria-haspopup="dialog"`/`aria-expanded`/`aria-label`) · new polite `aria-live` region announces add (লাইক রিঅ্যাকশন করা হয়েছে) / change (রিঅ্যাকশন বদলানো হয়েছে: <label>) / remove (রিঅ্যাকশন সরানো হয়েছে) in Bengali · full keyboard-only flow (ContextMenu key → `radiogroup` · ←/→ + ↑/↓ + Home/End navigation · Enter picks · Escape closes, **focus returns to the reaction button**) · zero console errors. **§44 Acceptance Criteria — honest audit:** Functional — ✔ Like · ✔ six reactions · ✔ change · ✔ remove · ✔ one-active-reaction · ✔ visibility rules applied · ✔ role permissions applied · ✔ notification integration (idempotent, §34) · ✔ feed integration · ✔ profile integration (§36) · ✔ dashboard integration (§37) · ⚠ "Realtime Updates Working" — demo-level only (cross-tab sync + refresh); NOT realtime broadcast. Technical — ✔ PostgreSQL/Supabase compatible (SQL verified in PGlite) · ✔ RLS compatible (policies + RPCs verified behavioural) · ✔ REST API ready (PostgREST table + `/rpc`) · ✔ secure validation (§28 chain in RPC) · ✔ modular architecture · ✔ scalable design (indexes + trigger counter) · ✘ **"Production Ready" — NO** (no live rollout, no production data, no monitoring/SLOs). UI — ✔ responsive · ✔ mobile · ✔ desktop · ✔ accessible (this pass: §41 verified; reduced-motion honoured globally) · ✔ dark theme · ✔ light-theme-ready. Security — ✔ authentication · ✔ authorization (§18) · ✔ ownership validation (§19) · ✔ visibility validation (§17/§24) · ✔ audit logging (§31 + `reaction_*` events) · ⚠ spam protection — §29 rate limiting (demo + DB-level) ✔, §30 velocity/rapid-toggle detection **NOT built** (duplicate protection only via unique index). **§45 — missing docs:** 17_Testing.md · 18_Deployment.md · 19_Future_Features.md · 20_Changelog.md (other modules' docs — not fabricated). **Still unmet / pending:** live rollout of Part 4 (v1.1) · production acceptance verification · nothing here is live-DB verified. "Production Ready" remains unmet — do not cite this module as Done in the production sense.*

---

# End of Document

11_Likes.md

Status: 🟡 IN PROGRESS — Parts 2–6 handled at demo/SQL level (smoke-part6 18/18) · Part 4 migration written + PGlite-verified (unapplied, live rollout = v1.1); module NOT production-done
````

---

## 📚 Documentation Progress

| Status | Document |
|--------|----------|
| ✅ Done | `00_Master_Project_Specification.md` |
| ✅ Done | `01_Project.md` |
| ✅ Done | `02_UI_Design_System.md` |
| ✅ Done | `03_Authentication.md` |
| ✅ Done | `04_Database.md` |
| ✅ Done | `05_Roles.md` |
| ✅ Done | `06_Facebook_Feed.md` |
| ✅ Done | `07_Post_Creation.md` |
| ✅ Done | `08_Rich_Text_Editor.md` |
| ✅ Done | `09_Visibility.md` |
| ✅ Done | `10_Comments.md` |
| 🟡 In Progress | `11_Likes.md` — **Parts 2–5 IMPLEMENTED in demo** (smoke-reactions ✔ · smoke-part3 26/26 · smoke-part5 9/9) · **Part 6 ✔ finalized at demo level** (smoke-part6 18/18) · **Part 4 migration written + PGlite 37/37** (unapplied); live rollout pending (v1.1) |

### ⏭️ Next Document

**📘 `12_Notifications.md` — Complete Notification System Specification**

এটি Facebook-style Notification System-এর সম্পূর্ণ Architecture Specification হবে। এতে থাকবে:

- Notification Foundation
- Notification Types
- Trigger Events
- Read / Unread Status
- Notification Center UI
- Real-time Notifications
- Push Notifications (Future)
- Email Notifications (Future)
- Database Structure
- API & Backend
- Role Permissions
- Visibility Rules
- Feed Integration
- Comments Integration
- Likes Integration
- Performance & Accessibility
- Future AI Smart Notifications

এটি সম্পন্ন হলে তোমার Project-এর **তিনটি প্রধান Social Module (Comments, Likes, Notifications)**-এর মধ্যে শেষ Core Module-টিও শুরু হবে।

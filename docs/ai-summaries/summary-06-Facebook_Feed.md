# Summary: 06_Facebook_Feed.md

## Overview
Facebook Style Work Planning Feed System এর Complete UI + Behaviour Specification (flagship UI document)। Feed Layout, Post Card, Create Post Box, Filters, Sorting, Search, Infinite Scroll, States, Moderation, Responsive, Performance, Security/Integration — সব এখানে define। v1.4.0 (2026-11-14) — Part 6 (Security/Integration) implemented (admin announce broadcast + `smoke-announce.mjs`); v1.3.0 — Part 5 (Responsive & Performance); v1.2.0 — Part 4 (Post Management); v1.1.0 — Part 3 (Feed Discovery); v1.0.0 — raw planning chat থেকে distill। Historical raw chat: `docs/Done/006_Facebook_Feed_Raw_Chat.md` (📦 preserved, source of truth নয়)।

## Current Implementation (2026-11-14 — demo mode v0.2)
- Route `/feed` (`RequireAuth`); left SidebarNav (lg+) · centered `max-w-2xl` feed · right aside (xl) · hamburger drawer (<lg) · mobile bottom nav · **mobile search row (<md)** · skip-to-content
- Create Post Box: avatar + `/create` link, `প্ল্যান লিখো` quick action; `ছবি (শীঘ্রই)`/`প্রোগ্রেস (শীঘ্রই)` placeholders
- **Filters (multi-select, AND, URL-synced):** My Posts / Saved / Pinned / Featured / Public / Private / With Images / With Attachments + tag & category dropdowns + **admin-only row** (Paid Students / Users / Admin Posts / 🚩 Reported / Deleted / Archived) — chips + `?f=` params
- **Sort:** Newest (default) / Oldest / Most Liked / Most Commented (`?sort=`); **lanes: Pinned → Featured → chosen sort**
- **Infinite scroll** (page 6, IntersectionObserver rootMargin 240px) + "আরও পোস্ট লোড করো" fallback button; "তুমি সব পোস্ট দেখে ফেলেছো" end row
- **Skeleton loading** (~650 ms) + refresh button (re-skeletons)
- **Search:** `?q=` client-side substring (title/body/authorName/category/tags), **debounced 250 ms**, Escape clears, **`<mark>` highlighting** in title/body, result-count chip + clear; topbar search + mobile row; `smoke-search.mjs` → PASS
- Post Card (`PostCard.tsx`): avatar, name, role badge, relative time, visibility badge, **📌/⭐/📦 badges**, **clickable tags** (`/feed?tag=`), plain-text body, search highlighting, stats row (+ **⚑ রিপোর্ট** button), Like/Comment/Save, inline `CommentSection`
- Like = demo flag toggle; Comment = demo (owner/admin delete, count bump, author notification); Save = localStorage + `/saved`
- **Report:** flag → Modal (7 reasons + ≤500-char detail) → `reports` localStorage (seeded post-2) → admin "🚩 Reported" filter
- **⋮ overflow menu (Part 4):** লিংক কপি · শেয়ার করো (share modal: copy link + X/Facebook/WhatsApp/Telegram/Email/LinkedIn — public only) · আমার ফিড থেকে লুকাও (`hidden-post-ids`, 🙈 toolbar toggle) · এডিট করো (`/create?edit=<id>` prefill + ক্যাটাগরি + `editedAt` → "Edited" লেবেল, 403/404 states) · Pin/Unpin · Feature/Unfeature · Archive/Restore (admin) · Delete/Restore (soft, admin restore via 🗑 Deleted filter) — সব admin action `SecurityEvent`-এ log হয়
- **Part 5:** 4-viewport verified (`smoke-responsive.mjs`: 390/768/1024/1600 — no overflow, card ≤900px, breakpoint-correct visibility) · memoized `PostCard`/`CommentSection` + single stable `onAction` dispatcher + `useCallback` · window-focus/online auto-refresh (800 ms throttle) · ArrowUp/Down menu keyboard nav · `aria-live` polite banners · feed column `max-w-[900px]` · reduced-motion ✅ · focus-visible ✅
- **Part 6 (security/integration):** authZ chain with real demo status ✅ · `canSee()` mirrors `can_view_post()` semantics (cross-role tested) · **admin announcement broadcast** ✅ (`demo-store.addPost()` — admin post → every other approved account gets "নতুন ঘোষণা" notification; `smoke-announce.mjs` PASS — student + user receive, admin excluded, unread badge counts) · all ⋮-menu admin actions → `SecurityEvent` · F09 acceptance criteria refreshed
- **Deep link** `/feed?post=<id>` → scroll + flash; missing/hidden deep-link → warning banner with "লুকানো পোস্ট দেখাও" button
- Empty states (contextual Bangla, CTAs) ✅ · feed-load `ErrorState` + retry ✅ · end-of-feed ✅
- `seeded.v8`: pinned (post-3/6), featured (post-1 with 2 rendered SVG images, archived post-5), categories, 1 attachment (post-3), rendered SVG terminal image (post-4), 1 report (post-2)

## Not implemented (spec-এ আছে)
rich HTML rendering · Share analytics · Views counter · reactions beyond Like · admin CMS moderation queue (warn/suspend/ban) · hidden-posts persistence in Supabase · real Storage-backed media (composer upload works via localStorage demo)

## Verification (2026-11-14)
`npm run build` ✅ · `npm run lint` ✅ (0 errors) · `smoke.mjs` · `smoke-flows.mjs` · `smoke-comments.mjs` · `smoke-search.mjs` · `smoke-manage.mjs` · `smoke-responsive.mjs` · **`smoke-announce.mjs`** (announce broadcast end-to-end) — all PASS

## Feed Philosophy
Facebook copy নয় — professional Work Planning Feed। Productivity First। Facebook-style পরিচিত UX + planning-based workflow। Privacy Control integrated (Public/Private/Admin audience)।

## Post Card Anatomy
Header (avatar/name/role badge/📌⭐📦 badges/🗑 deleted badge/hidden badge + time/visibility badge/Edited) → Title + Body (plain text now, search-highlighted) → Tags (clickable) → Stats row (likes/comments/⚑ রিপোর্ট) → Actions (Like/Comment/Save + ⋮ ⋮ menu = copy link/share/hide/edit/pin/feature/archive/delete) → expandable CommentSection

## Must Follow For Coding
- Post Card structure `PostCard.tsx` pattern follow করো
- Visibility check render-এর আগে (`can_view_post()` semantics — demo: `canSee()`); badge শুধু display — demo filters = UX, DB = truth
- Audience Selector শুধু Admin UI তে; pin/feature/delete-any শুধু admin (two-layer: UI + RLS/grant-lock)
- Filters AND semantics + URL-synced params; pin/feature lanes sort-er আগে
- Delete = soft delete + confirm; infinite scroll keyset-ready (`posts_feed_idx`)
- Image gallery 1–9 fixed grid rules ✅ (spec layout); alt text mandatory when seeds land a real user-author alt field; lazy load ✅
- Actions destructive = confirm; buttons keyboard-accessible `aria-pressed/expanded`
- Empty states contextual + CTA; skeleton ~650ms; refresh re-reads store

## Deviations (details: canonical doc §F08)
Numbering fixed to canon (08/09/10/12/13/14) · left rail minimal · bottom nav implemented · **Part 3 + Part 4 implemented** (filters/sort/scroll/skeleton/report + ⋮ menu/hide/edit/delete/pin/feature/archive + share + deep-link) · plain-text body until 08_Rich_Text_Editor · Views counter absent · reactions = Like only

## Related
06 depends on: 02 (tokens) · 03 (auth) · 04 (posts/RLS) · 05 (roles) · 07 (composer) · 08 (rich HTML enabler) · 09 (visibility) · 10 (comments) · 11 (likes) · 12 (notifications) · 13 (search)

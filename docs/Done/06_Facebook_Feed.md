# 📘 06_Facebook_Feed.md

# Document Information

| Field | Value |
| --- | --- |
| **Document name** | `06_Facebook_Feed.md` |
| **Document type** | Feed system — UI/UX & behaviour specification (flagship UI document) |
| **Project** | BTL Connect — Connect • Learn • Share • Grow — Facebook-Style Work Plan Feed System |
| **Version** | 1.4.0 |
| **Status** | Canonical — aligned with the current canon (2026-11-14) |
| **Last updated** | 2026-11-14 (v1.4.0: Part 6 implemented — F01 security table with real demo status, F04 **admin announcement broadcast** (`addPost` → all approved members; `smoke-announce.mjs` PASS), F09 acceptance criteria refreshed with all Puppeteer suites, F11 at-a-glance appendix) |
| **Owner** | Project owner |
| **Purpose** | Facebook-Style Work Plan Feed-এর সম্পূর্ণ UI + Behaviour নির্ধারণ — Layout, Create Post Box, Post Card, Filters, Sorting, Search, Infinite Scroll, States, Security & Integration। |
| **Precedence** | `RuleOfThisWev.md` > `Done/00_Master_Project_Specification.md` > `Done/01_Project.md` > `Done/03_Authentication.md` > `Done/04_Database.md` > `Done/05_Roles.md` > this file |
| **Related documents** | [`Done/02_UI_Design_System.md`](02_UI_Design_System.md), [`Done/03_Authentication.md`](03_Authentication.md), [`Done/04_Database.md`](04_Database.md), [`Done/05_Roles.md`](05_Roles.md), [`Done/07_Post_Creation.md`](07_Post_Creation.md), [`Done/08_Rich_Text_Editor.md`](08_Rich_Text_Editor.md), [`Done/09_Visibility.md`](09_Visibility.md), [`Done/10_Comments.md`](10_Comments.md), [`Done/11_Likes.md`](11_Likes.md), [`Done/12_Notifications.md`](12_Notifications.md), [`Done/13_Search.md`](13_Search.md) |
| **Code source of truth** | `src/pages/Feed.tsx` · `src/components/feed/PostCard.tsx` · `src/components/feed/CommentSection.tsx` · `src/pages/CreatePost.tsx` · `src/pages/Saved.tsx` · `src/components/ui/state.tsx` (`EmptyState`) · `src/lib/demo-store.ts` (`postStore`, `savedPostStore`) · `src/types/index.ts` |
| **Historical record** | [`Done/006_Facebook_Feed_Raw_Chat.md`](006_Facebook_Feed_Raw_Chat.md) — the raw planning chat this document was distilled from. Preserved, not a source of truth. |

---

# Purpose

এই Document **Prompt/Implementation-reference** হিসেবে ব্যবহৃত হবে — Lovable.dev/developer যেকোনো Feed-সম্পর্কিত কাজ করলে এই architecture-ই অনুসরণ করবে।

পুরো Feed behaviour সংজ্ঞায়িত: Create Post Box → Post Card → Stats → Actions → Discovery (Filter/Sort/Search) → States (Loading/Empty/Error) → Management (Save/Pin/Feature/Report/Hide/Edit/Delete) → Responsive → Performance → Security/Integration।

Legend: **✅** implemented (demo mode) · **🟡** partial · **⏳** planned (canon spec, not built) · **📦** future/roadmap

---

# Document Map

**Part A — Feed Foundation**
[A01 Philosophy](#a01-feed-philosophy) · [A02 Goals](#a02-feed-goals) · [A03 Architecture & Route](#a03-feed-architecture--route) · [A04 Layout](#a04-feed-layout) · [A05 Navigation](#a05-feed-navigation) · [A06 Sections & Flow](#a06-feed-sections--flow) · [A07 Create Post Box](#a07-create-post-box) · [A08 Quick Actions](#a08-quick-actions) · [A09 UI States](#a09-ui-states)

**Part B — Post Card Design**
[B01 Anatomy](#b01-post-card-anatomy) · [B02 Author Information](#b02-author-information) · [B03 Role Badge](#b03-role-badge) · [B04 Time Display](#b04-time-display) · [B05 Visibility Badge](#b05-visibility-badge) · [B06 Rich Content](#b06-rich-content) · [B07 Image Gallery](#b07-image-gallery) · [B08 Attachments](#b08-attachments) · [B09 Action Buttons](#b09-action-buttons)

**Part C — Discovery & Navigation**
[C01 Feed Filters](#c01-feed-filters) · [C02 Feed Sorting](#c02-feed-sorting) · [C03 Search](#c03-search) · [C04 Infinite Scroll](#c04-infinite-scroll) · [C05 Pagination](#c05-pagination) · [C06 Empty State](#c06-empty-state) · [C07 Loading State](#c07-loading-state) · [C08 Error State](#c08-error-state)

**Part D — Post Management & Moderation**
[D01 Save](#d01-save-post) · [D02 Pin](#d02-pin-post) · [D03 Featured](#d03-featured-post) · [D04 Share](#d04-share) · [D05 Report](#d05-report-post) · [D06 Hide](#d06-hide-post) · [D07 Edit](#d07-edit-post) · [D08 Delete](#d08-delete-post) · [D09 More Menu](#d09-more-menu-) · [D10 Admin Moderation](#d10-admin-moderation)

**Part E — Responsive Design & Performance**
[E01 Strategy & Breakpoints](#e01-responsive-strategy--breakpoints) · [E02 Mobile Feed](#e02-mobile-feed) · [E03 Tablet Feed](#e03-tablet-feed) · [E04 Desktop Feed](#e04-desktop-feed) · [E05 Accessibility](#e05-accessibility) · [E06 Performance Rules](#e06-performance-rules) · [E07 Caching](#e07-caching) · [E08 Lazy Loading](#e08-lazy-loading) · [E09 Image Optimization](#e09-image-optimization) · [E10 Performance Metrics](#e10-performance-metrics--testing) · [E11 Part 5 at a glance](#e11-part-5-at-a-glance-2026-11-14)

**Part F — Security, Integration & Roadmap**
[F01 Feed Security](#f01-feed-security) · [F02 Visibility Integration](#f02-visibility-integration) · [F03 Role Integration](#f03-role-integration) · [F04 Notification Integration](#f04-notification-integration) · [F05 Database Integration](#f05-database-integration) · [F06 Audit & Moderation Logging](#f06-audit--moderation-logging) · [F07 Future Features](#f07-future-features) · [F08 Deviations from the raw chat](#f08-deviations-from-the-raw-chat) · [F09 Acceptance Criteria](#f09-acceptance-criteria) · [F10 Related Documents](#f10-related-documents) · [F11 Part 6 at a glance](#f11-part-6-at-a-glance-2026-11-14)

---

# Current Implementation (2026-11-14)

**Demo mode.** The feed runs on `localStorage` (`src/lib/demo-store.ts`) — Supabase is prepared but returns `null` until configured; the migration is written + PGlite-tested but **not applied**. Demo seeds re-seed to `seeded.v8` once (pinned/featured/archived/category seeds · post-3 attachment + synthetic SVG images on post-1 + post-4 · one report). `npm run build`/`lint` ✅; Puppeteer smokes (`smoke.mjs`, `smoke-flows.mjs`, `smoke-comments.mjs`, `smoke-search.mjs`, **`smoke-manage.mjs`**, **`smoke-responsive.mjs`**, **`smoke-announce.mjs`**) → all **PASS**.

| Area | Status |
| --- | --- |
| Route `/feed` — `RequireAuth` guard | ✅ implemented (`App.tsx`) |
| Layout — left SidebarNav (lg+: Feed/Create/Saved/Notifications/Profile + admin items + "Demo mode চলছে" card) · centered `max-w-[900px]` feed · right aside (xl only: profile stats + "আজকের ফোকাস" + admin panel card) · hamburger drawer (<lg) · fixed bottom nav (<lg) · skip-to-content link | ✅ implemented |
| Create Post Box — avatar + link to `/create`, quick actions row (`প্ল্যান লিখো` link; `ছবি (শীঘ্রই)` / `প্রোগ্রেস (শীঘ্রই)` placeholders) | 🟡 partial — image/file quick actions are "শীঘ্রই" placeholders |
| Post list — client-side, sorted newest first (`useMemo`), `postStore.list()` | ✅ implemented (all seed posts, no server pagination) |
| Filters — multi-select chips (`mine`/`saved`/`pinned`/`featured`/`public`/`private`/`images`/`attachments`), AND semantics, URL-synced (`?f=`), tag + category selects; admin-only row (role: PS/Users/Admin; status: Reported/Deleted/Archived) | ✅ implemented (demo) |
| Search — `?q=` query param; client-side match on title/body/authorName/category/tags; 250 ms debounce; Escape clears; `<mark>` highlighting; result-count chip; mobile `<md` dedicated search row in `AppShell`; `scripts/smoke-search.mjs` → **PASS** | ✅ implemented — advanced search (date range/file type) still spec |
| Post Card — avatar, name, role badge (admin=brand / paid_student=success / user=neutral), relative time, visibility badge (Globe2/Lock/Users), 📌/⭐/📦 badges, clickable tag chips, title+body with search highlight, stats row (likes/comments/report flag), Like/Comment/Save buttons, inline `CommentSection` | ✅ implemented — plain text (rich HTML **not** yet — `08_Rich_Text_Editor.md`) |
| Like | 🟡 partial — demo toggle (`likedByMe`, localStorage counter); DB unique one-active-like constraint in migration, **not applied** |
| Comments | ✅ demo (`CommentSection`) — add/delete (owner or admin), `comment_count` bump, post-author notification in demo store |
| Save / Saved Posts page | ✅ implemented (`toggleSavedPost`, `SavedPage`) |
| Infinite scroll (6/batch, IntersectionObserver, 240 px rootMargin) + "আরও পোস্ট লোড করো" fallback + end row; skeleton loading (~650 ms) + refresh button; pinned (📌) → featured (⭐) → sort lanes | ✅ implemented (demo) |
| Post actions | ✅ implemented (demo) — ⋮ overflow menu per card: copy link, share modal, hide/show (per-user, `hidden-post-ids`), edit (`/create?edit=` incl. category prefill), pin/unpin, feature/unfeature, archive/restore, soft delete + admin restore via 🗑 Deleted filter; all admin actions log `SecurityEvent` |
| Deep link & back from edit | ✅ `/feed?post=<id>` scrolls to + flashes the card; `Edited` indicator after edits |
| Image gallery + Lightbox · attachment cards | ✅ implemented (demo) — `PostCard` renders 1–9-image grid (spec layout) + inline attachment list with View/Download; click image → `Lightbox` (arrows/thumbnails/zoom/Escape) |
| Empty state (contextual, Bangla, with CTA) | ✅ implemented (`EmptyState`) |
| "End of feed" row | ✅ implemented |
| Feed load failure UX | ✅ implemented (`ErrorState` + retry — see C08) |
| Feed column width cap | ✅ `max-w-[900px]` (spec §E04/B01) |
| Memoization & stable dispatcher | ✅ `memo(PostCard)` · `memo(CommentSection)` · single `onAction` dispatcher · `useCallback` handlers · window-focus/online revalidation (800 ms throttle) |
| Mobile bottom nav (<lg: Feed/Create/Notifications/Profile) | ✅ implemented (`AppShell.tsx`) |
| Realtime, views counter | ⏳ not implemented |
| Visibility enforcement | 🟡 demo (client-side filter) — DB truth (`can_view_post()`) tested 16/16 in PGlite, **not applied live** |

---

# Part A — Feed Foundation

---

## A01 Feed Philosophy

Feed-এর উদ্দেশ্য Facebook copy করা নয় — এটি একটি **Professional Work Planning Feed** (Connect • Learn • Share • Grow)।

প্রতিটি user এখানে —

- নিজের কাজের পরিকল্পনা লিখতে পারবে
- Learning progress শেয়ার করতে পারবে
- Image/Files upload করতে পারবে (⏳ v1.1+)
- Community-র সাথে collaborate করতে পারবে
- Privacy control ব্যবহার করতে পারবে (Public / Private / Audience — admin)

Feed হবে — Professional · Modern · Fast · Minimal · Responsive · Scalable · Secure।

**Productivity First** — feed content-first, not engagement-first: no like-bait surfaces, no infinite algorithm gamification; chronological, humane, work-oriented.

---

## A02 Feed Goals

- ✔ পরিচিত Facebook-style UX (low learning curve)
- ✔ Planning-based workflow (post = work plan/note/update)
- ✔ Rich content (v1.1+: HTML + images + attachments)
- ✔ Private & public posting (audience-aware)
- ✔ Fast navigation, responsive, production-ready
- ✔ Future-ready (LMS, events, goals, AI)

---

## A03 Feed Architecture & Route

| Item | Value |
| --- | --- |
| Route | `/feed` — wrapped in `RequireAuth` (login mandatory; pending/rejected never reach it) |
| Page | `FeedPage` (`src/pages/Feed.tsx`) |
| Shell | `AppShell` (top bar + aside slot) — aside passed via prop |
| Main column | `mx-auto max-w-2xl space-y-4` — centered feed column |
| Data source | `postStore.list()` (demo) → future: Supabase `posts` query with `can_view_post()` RLS (04 §A15) |
| State | `useState` + `useMemo` (filter/search derivation); `?q=` URL param via `useSearchParams` |

**Route map (current):** `/feed` ✅ · `/create` ✅ · `/saved` ✅ · `/notifications` ✅ · `/profile` ✅ · `/settings/delete-account` ✅ · `/admin/*` (adminOnly) ✅ — all from `App.tsx`.

---

## A04 Feed Layout

**Target (spec):** 3-column desktop — Left Sidebar (nav/shortcuts/saved/my posts/categories/tags) · **Center Feed** · Right Sidebar (activities/notifications preview/announcements/upcoming events).

**Current (demo v0.2):** Left `SidebarNav` (≥lg, `w-60`, sticky — Feed / Create Post / Saved / Notifications / Profile + admin-only Security Center & Admin Panel + "Demo mode চলছে — Supabase key দিলেই লাইভ হবে" card) · centered `max-w-2xl` feed column · right aside (xl only: profile summary card with stats — posts/likes/saved; "আজকের ফোকাস" card; admin panel card with registration-open badge + pending applications count; footer "BTL Connect · Work Plan Feed v0.2") · hamburger drawer (<lg, off-canvas with brand + nav) · fixed mobile bottom nav (<lg) · dedicated mobile search row under the top bar (<md).

| Breakpoint | Layout |
| --- | --- |
| Desktop (≥lg) | Left sticky SidebarNav (w-60) + centered feed ≤2xl (max-w-2xl) + right aside (xl) — spec target: feed ≤900px + shortcuts/Categories/Tags groups in rail (⏳) |
| Tablet (768–991px) | Hamburger off-canvas drawer (lg:hidden) + top bar · feed full width · aside stacks below (xl only) |
| Mobile (<768px) | Single column · top bar · composer · cards · fixed bottom nav (Feed/Create/Notifications/Profile) ✅ · safe-area padding |

Layout is incremental toward the 3-column spec; left rail exists but is minimal (5 member items + admin items + demo card) — shortcuts/categories/tags/activity groups are the remaining ⏳ work. Do not remove the aside; left rail extensions are additive.

---

## A05 Feed Navigation

**Current navigation (implemented):** Top bar (AppShell): brand → skip-to-content link · search (`?q=` wiring ✅) · notifications bell (admin: pending-count badge) · profile/avatar menu (Profile · Security Center + Admin Panel for admins · Logout) · "🔒 Registration Locked" badge when closed. **Left sidebar (≥lg):** Feed · Create Post · Saved · Notifications · Profile (+ admin: Security Center, Admin Panel) · "Demo mode" backend card. **Drawer (<lg):** hamburger → brand + same nav. **Bottom nav (<lg):** fixed Feed · Create · Notifications · Profile, safe-area padding. `/feed` is the default post-login destination (admin → `/admin`).

**Spec nav (target):**

- Top: Home · Feed · My Posts · Saved Posts · Notifications · Profile · Search · Settings (dark-mode toggle 📦)
- Sidebar (when left rail ships): Dashboard → Home Feed → Create Post → My Posts → Saved Posts → Categories → Tags → Activity → Profile → Settings → Logout
- Breadcrumb (future): Dashboard → Feed → Post

Rules: unread badge only where data exists (never fake counts); admin items render only for `isAdmin`; every nav item maps to a real route — no dead links.

---

## A06 Feed Sections & Flow

**Spec sections (in render order):**

1. Create Post Box
2. Pinned Posts (Admin) — ⏳
3. Featured Posts (Admin) — ⏳
4. Latest Posts (chronological, filtered/searched)
5. Popular Posts — 📦 future
6. Recommended Posts — 📦 future
7. My Posts (filter `mine`) ✅
8. Saved Posts (`/saved`) ✅
9. Filtered Posts ✅ (Filter chips, C01)
10. Search Results ✅ (`?q=`, C03)
11. Empty / Loading / Error states ✅/⏳/⏳ (C06–C08)

**Flow:**

```text
Login → /feed
   ↓
Scroll: Create Post Box → [Pinned] → [Featured] → Latest (filters/search applied)
   ↓
Scroll down → [Load more — ⏳ infinite scroll, C04]
   ↓
Each card → Like / Comment / Save (share ⏳)
```

Pinned/Featured sections render **before** the chronological list and never conflict with filter/search semantics (C01 rules apply to the chronological lane only).

---

## A07 Create Post Box

**Current implementation** (`Feed.tsx`):

```text
[ avatar ]  [ "কী প্ল্যান করছো, {firstName}?" → /create ]
────────────────────────────────────────
[ ✎ প্ল্যান লিখো → /create ] [ 📷 ছবি (শীঘ্রই) ] [ 📋 প্রোগ্রেস (শীঘ্রই) ]
```

- Placeholder personalized with the caller's first name (Bangla) — matches spec's "What's your work plan today?" intent, localized.
- Quick actions: `প্ল্যান লিখো` links to `/create`; image/progress are "শীঘ্রই" (soon) **placeholders, not buttons** — never fake interactivity.

**Composer page (`/create`)** (`CreatePost.tsx` — current):

- Fields: `title` (required), `body` (required), `visibility` select (`public`/`private` + admin-only audiences filtered for non-admins), `tags` (comma-separated)
- Validation: non-empty title/content; audience validation client + (target) DB policy
- On submit: post created with `authorId/authorName/authorRole`, demo store, redirect to feed
- Image/file upload: ⏳ not in composer yet

**Spec (full Create Post Box, target):** avatar + placeholder; tap → full editor (`07_Post_Creation.md`, `08_Rich_Text_Editor.md`); inline title + rich text; image grid attach; file attach; visibility selector (Public/Private) — **admin** also sees audience selector (Only Admin / Paid Students / Users / Public); Publish / Save Draft (⏳) / Cancel; draft indicator (⏳ future).

**Validation rules (canonical):** title required · content required · visibility required · max content length (editor-config, 08 doc) · image size/count (v1.1) · attachment type/size (v1.1) · audience only admin may set.

---

## A08 Quick Actions

**Spec quick actions ( composer/below box ):**

| Action | Status | Roles |
| --- | --- | --- |
| Write Plan (rich text) | ✅ link to `/create` | All |
| Upload Image | ⏳ v1.1 | All |
| Attach File | ⏳ v1.1 | All |
| Tags | ✅ (on `/create`) | All |
| Category | ⏳ | All |
| 🎯 Goal / 📅 Schedule / 📍 Location / 😊 Mood | 📦 future | All |
| 📋 Templates / ✅ Checklist / 🎙 Voice / 🎥 Video / 🤖 AI assist | 📦 future | All |
| Audience Selector | ✅ admin-only (UI) + RLS | **Admin only** |
| Pin / Feature / Announcement | ⏳ | **Admin only** |

Rules: spec row ordering — All-roles actions first, admin-only last; admin-only items never render for non-admins (not disabled — hidden); future items hidden until implemented.

---

## A09 UI States

Every interactive surface in the feed defines all states — never "default only":

| State | Spec | Example |
| --- | --- | --- |
| Normal | rest styling | card, button |
| Hover | subtle bg/ring | `hover:bg-surface-hover` |
| Focus (keyboard) | visible focus ring | `focus-visible:ring` (ui primitives) |
| Active/selected | tinted bg + brand text | `bg-brand-soft` (active filter chip) |
| Disabled | muted + `cursor-not-allowed` + tooltip why | upload while 🔒 |
| Loading | skeleton / spinner inline | C07 |
| Error | inline message + retry | C08 |
| Empty | contextual illustration + CTA | C06 |

States apply uniformly to composer, cards, filter chips, save/like buttons, dialogs.

---

# Part B — Post Card Design

---

## B01 Post Card Anatomy

**Implemented** (`PostCard.tsx`) — the reference card:

```text
┌─────────────────────────────────────────────┐
│ [avatar]  Name  [ Role Badge ]              │
│           time · VisibilityBadge            │  ← header
├─────────────────────────────────────────────┤
│ Title (17px semibold)                       │
│ Body (plain text, whitespace-pre-line)      │
│ #tags…                                      │
├─────────────────────────────────────────────┤
│ N জন লাইক দিয়েছে        N কমেন্ট            │  ← stats row
├─────────────────────────────────────────────┤
│ [ 👍 Like ] [ 💬 Comment ] [ 🔖 Save ]      │  ← actions
├─────────────────────────────────────────────┤
│ (expandable) CommentSection                 │
└─────────────────────────────────────────────┘
```

**Card states:** Normal ✅ · Hover ✅ (subtle) · Focused ✅ (ring) · Loading ✅ (initial-load skeleton ~650 ms + refresh skeleton) · Pinned ✅ (📌 badge + lane) · Featured ✅ (⭐ badge + lane) · Archived ✅ (📦 badge; visible to author/admin only) · Deleted (hidden; query excludes `deleted_at`) — **soft-deleted posts never render**.

**Card size:** Desktop max-width 900px (spec) — current centered ≤2xl; Tablet/Mobile 100%. `rounded-card`, `border-line/70`, `shadow-card` (design tokens from `02_UI_Design_System.md`).

---

## B02 Author Information

| Element | Status | Notes |
| --- | --- | --- |
| Avatar | ✅ | `Avatar` — circle, initials fallback (no image upload yet ⏳ v1.1) |
| Full name | ✅ | `full_name` (demo: `name`); truncate long names |
| Role badge | ✅ | B03 |
| Time | ✅ | B04, `<time dateTime>` |
| Visibility badge | ✅ | B05 |
| Clickable author → Profile | ⏳ | `/profile?user=…` or profile route — card author not yet a link (planned: card hover preview with bio ⏳) |
| Username | ⏳ | handle display (profiles.username) |
| Verified badge | 📦 future | |

---

## B03 Role Badge

**Implemented:** `Badge` tone maps role → color (`PostCard.tsx`, `Profile.tsx`, `Feed.tsx`):

| Role | Badge | Tone |
| --- | --- | --- |
| Admin | 👑 Admin | `brand` |
| Paid Student | 🎓 Paid Student | `success` |
| User | 👤 User | `neutral` |
| Moderator/Teacher/Organization | 📦 future | — |

Position: next to author name (`flex-wrap` row) — implemented exactly so.

---

## B04 Time Display

**Implemented:** `formatRelativeTime(createdAt)` from `lib/utils` — Bangla relative time (e.g. "২ মিনিট আগে" / "আজ"); wrapped in `<time dateTime={createdAt}>`.

**Spec additions:** hover tooltip with full date+time ("15 June 2026 · 08:30 PM") ⏳ · "Edited" indicator when post edited ⏳ (needs `is_edited`-style signal or `updated_at > created_at`).

---

## B05 Visibility Badge

**Implemented** (`VisibilityBadge` in `PostCard.tsx`):

| Visibility | Icon | Label (`VISIBILITY_LABEL`) |
| --- | --- | --- |
| `public` | 🌐 Globe2 | Public |
| `private` | 🔒 Lock | Private |
| `admin_only` | 🔒 Lock | Only Admin |
| `paid_students` | 👥 Users | Paid Students |
| `users` | 👥 Users | Users |

Position: next to time, after the `·` separator. Semantics follow `can_view_post()` — badge is **display**, enforcement is RLS/policy (see F02).

---

## B06 Rich Content

**Current:** plain text — `whitespace-pre-line text-sm leading-relaxed`. Tags below body. Safe by construction (no HTML injection).

**Target** (with `08_Rich_Text_Editor.md`): rendered sanitized HTML — headings H1–H6, paragraph, bold/italic/underline/strike, blockquote, bullet/number lists, code block + inline code, horizontal rule, links, emoji; tables ⏳; mentions ⏳; link preview 📦.

Rules when enabled: **Safe HTML only** (sanitize server-side + client double-check) · responsive typography · copy-text supported · no raw `<script>` ever · long posts get **Show more / Show less** clamp (e.g. >~500 chars) ⏳.

---

## B07 Image Gallery

**Status:** ⏳ not implemented (composer upload is "শীঘ্রই"). Spec to build (v1.1):

| Count | Layout |
| --- | --- |
| 1 | Full width |
| 2 | Two columns |
| 3 | Facebook-style grid |
| 4 | 2×2 grid |
| 5–9 | Responsive grid (2–3 cols) |

Features: tap → lightbox (zoom, fullscreen) · swipe on mobile · alt text (required) · lazy loading · (future) captions + download.
Storage: `post-images` bucket (A16 in 04) — path `post_images/<post_id>/<uuid>.webp`; DB rows `post_images` (04 §B15).

---

## B08 Attachments

**Status:** ⏳ not implemented. Spec: attachment card — file icon by MIME · file name · size · download button · preview where supported (PDF/images). Allowed: PDF, DOCX, XLSX, PPTX, TXT, ZIP, RAR, MP3 (+ MP4 ⏳). Validation client + storage-policy; max size per project settings (TBD v1.1); AV scan 📦.

---

## B09 Action Buttons

**Implemented footer:**

| Action | Status | Details |
| --- | --- | --- |
| 👍 Like | ✅ | toggle, `aria-pressed`, brand color when liked; count in stats row (`{n} জন লাইক দিয়েছে`) |
| 💬 Comment | ✅ | toggles inline `CommentSection`; count (`{n} কমেন্ট`); `aria-expanded` |
| 🔖 Save | ✅ | toggle, bookmark icon fills when saved; `aria-pressed`; flips via `toggleSavedPost` |
| 📤 Share | ✅ (via ⋮ menu → share modal, public only, D04) |
| ⋮ More | ✅ | spec D09 — header `⋮` menu: Copy Link / Share / Hide / Edit / Pin / Feature / Archive / Delete (conditional) |

**Stats row:** Likes + Comments counts + **report flag button (⚑ রিপোর্ট)** — **Views counter not implemented** (no view tracking column; ⏳ with `activity_logs` or dedicated `view_count` migration).

**Admin overflow (⏳):** Pin · Feature · Archive (R9-checked) · Audience change (admin).

**Feedback rules:** like → optimistic UI + persist; comment → in-place expand + count bump; save → immediate icon state; destructive actions → confirmation dialog (D08 pattern); keyboard-accessible menus; toast on action (spec).

---

# Part C — Discovery & Navigation

---

## C01 Feed Filters

**Implemented** (`Feed.tsx` filter panel — horizontal chip row + admin group):

| Chip | `id` | Match |
| --- | --- | --- |
| সব পোস্ট | reset | clears every param (`?f=&q=&tag=&cat=&role=&admin=&sort=`) |
| আমার পোস্ট | `f=mine` | `authorId === user.id` |
| সেভড | `f=saved` | `saved-post-ids` contains post |
| 📌 Pinned | `f=pinned` | `isPinned` (seeded/DB flag) |
| ⭐ Featured | `f=featured` | `isFeatured` |
| 🌐 Public | `f=public` | `visibility === 'public'` |
| 🔒 Private | `f=private` | `visibility === 'private'` |
| 📷 With Images | `f=images` | `imageUrls.length > 0` |
| 📎 With Attachments | `f=attachments` | `attachments.length > 0` |
| 🏷 Tag | `?tag=<name>` | `tags` includes selected tag |
| 📂 Category | `?cat=<name>` | `category ===` selected category |
| Admin · 🎓 PS / 👤 Users / 👑 Admin posts | `?role=paid_student\|user\|admin` | `authorRole ===` |
| Admin · 🚩 Reported | `?admin=reported` | ≥1 report in `reports` store |
| Admin · 🗑 Deleted | `?admin=deleted` | `deletedAt` set (spec; nothing seeds it in demo) |
| Admin · 📦 Archived | `?admin=archived` | `isArchived` (or author/admin auto-visibility) |

Multi-select, **AND** semantics; `useMemo`-derived; URL-synced (`?f=mine,saved` …); active chip = `bg-brand-soft`; "ফিল্টার মুছো" reset button when any param is active; Pinned/Featured float above the chronological lane (see C02).

**Still spec ⏳:** ⊞ multi-tag main filter row (current: dropdown) · 📅 Scheduled (future) · 🏷 Tagged posts overview page · combined search+filter empty deep-linking · persisting chip state server-side · real report counts in admin chips (demo reads `reports` store).

Rules: filters apply to the whole visible set (AND), then lanes order Pinned → Featured → chosen sort; filter change resets `visibleCount` to page 1 (C04); `?f=` accepts comma-separated ids; unknown/extra params are ignored gracefully.

---

## C02 Feed Sorting

**Implemented:** Newest (`?sort=newest`) · Oldest (`oldest`) · Most Liked (`liked`) · Most Commented (`commented`) — `<Select>` in the filter panel; URL-synced; default `newest`.

**Canon lane rule (always):** Pinned (newest pin first) → Featured (newest feature first) → chosen sort; filters and search apply before lanes resolve (C01); ties break by `createdAt` desc → `id` stability.

**Spec ⏳:** Most Popular · Most Viewed (no view counter yet) · Recommended 📦 · AI Personalized 📦. Pinned-first / Featured-first are not separate sort modes — they are the universal lane order.

---

## C03 Search

**Implemented:** `/feed?q=<term>` — `useSearchParams`; case-insensitive substring over `title + body + authorName + category + tags`; **250 ms debounce** in the top bar (`SearchBox`), Escape clears, Enter submits immediately; dedicated **mobile search row** (<md) under the top bar; **`<mark>` highlighting** of matches in title and body (`splitByQuery` helper); non-empty `q` renders a result-count chip ("সার্চ: ‘<q>’ — N টি ফলাফল") + clear button; empty result → contextual EmptyState (C06); tags in cards are clickable → `/feed?tag=`; `?q=` is shareable and back-button safe. `scripts/smoke-search.mjs` → **PASS**.

**Spec ⏳:** suggestions (recent/trending) · search comments ⏳ · hashtag search · advanced filters (date range, role, visibility, file type, has-image/has-attachment — UI not built; role/visibility/tags do exist via C01) · FTS index (`to_tsvector`) + GIN index (13_Search.md) · server-side search endpoint.

Rules: `q` in URL is shareable & back-button safe; clearing `q` restores prior filter state; no-result is a first-class state, never a blank feed.

---

## C04 Infinite Scroll

**Implemented (demo):** page size **6** (`PAGE_SIZE`); IntersectionObserver sentinel at list end (`rootMargin: 240 px`); initial 6 → +6 per intersection; duplicate-fetch guard (`loadingMore` flag + 250 ms timer); visible-count resets on filter/sort/search change; end row "তুমি সব পোস্ট দেখে ফেলেছো" (CheckCircle2); trailing "আরও পোস্ট লোড করো" button doubles as a11y/no-observer fallback; scroll position never jumps (cards render above the sentinel).

**Spec ⏳:** page size per admin setting (default 20) · keyset pagination `(created_at, id)` + `posts_feed_idx` (04 §A13) when on Supabase — **never OFFSET** · realtime prepend must not steal scroll position (silent prepend + "N নতুন পোস্ট" jump-top toast) 📦 · configurable throttle.

---

## C05 Pagination

**Implemented (demo):** Infinite scroll is the default; traditional fallback = the trailing **"আরও পোস্ট লোড করো"** button (keyboard/no-observer safe). `?page=N` URL paging still ⏳; page sizes 20/50/100 (admin may exceed 100) ⏳ with the admin settings surface.

---

## C06 Empty State

**Implemented:** `EmptyState` (`components/ui/state.tsx`) — `icon` · `title` · `body` · `action`. Current variants:

| Context | Title (BN) | Body (BN) | CTA |
| --- | --- | --- | --- |
| Filter empty | "এই ফিল্টারে কোনো পোস্ট নেই" | "প্রথম প্ল্যানটা তুমিই লিখে ফেলো।" | `নতুন পোস্ট` + (when filters active) `ফিল্টার মুছো` |
| Search empty | "‘{q}’ দিয়ে কোনো পোস্ট নেই" | "বানান ঠিক করে আবার চেষ্টা করো…" | `সব ফিল্টার মুছো` (resets q + filters) |

**Spec variants ⏳:** My Posts (first plan CTA) · Saved ("No saved posts found") · Category/tag empty · Combined filters+search unified empty (implemented — resets everything) · No permission body ("🔒 You don't have permission") · "🔄 Refresh Feed" action on network-recoverable empties (refresh button exists in the filter toolbar ✅).

---

## C07 Loading State

**Implemented (demo):** skeleton feed on initial mount (3 card skeletons: avatar circle + bars, `aria-busy`); refresh button re-reads the store and re-shows skeletons (~450 ms); "Load more" spinner row (`RefreshCw` spin + "আরও পোস্ট লোড হচ্ছে…"); search/filter changes re-render inline without full-page loader.

**Spec ⏳:** skeleton-sized media block; pull-to-refresh (mobile); searching/filtering inline shimmer (150–250 ms); upload progress on composer media; never a blocking full-screen loader for the feed.

CLS target: skeletons sized to card geometry (CLS ≈ 0).

---

## C08 Error State

**Implemented (demo):** feed-load failure renders `ErrorState` (code `500`, "ফিড লোড করা যায়নি", retry button re-reads the store) — the failure path exists and is wired, though demo storage almost never throws.

**Spec ⏳:** Network error (📡 "Connection lost." + retry) · Permission error (🔒) · Deleted post tombstone · Search error ("Unable to search.") · Upload error (retry/cancel) · Recovery: Retry · Reload · Go Feed · Contact support. Errors are first-class citizens, not console.logs.

---

# Part D — Post Management & Moderation

---

## D01 Save Post

**Status:** ✅ implemented (demo) — `toggleSavedPost` writes `saved-post-ids` (localStorage); `/saved` page lists saved posts; Bookmark icon fills when active; toggle from card.

**Spec:** Available to all approved roles · per-user private collection · surfaced in `/saved` + sidebar shortcut (future) · remove = same toggle · save counter ⏳ · collections/favorites 📦 future · saved list sort (newest saved) ⏳ · **not** counted as engagement visible to others.
Persistence (DB): `bookmarks` table (planned — 04 §B16), unique `(user_id, post_id)`.

---

## D02 Pin Post

**Status:** ✅ demo implemented — pinned lane renders above featured/latest; 📌 badge; **admin ⋮ menu "পিন করুন/Unpin করুন"** (admin only) toggles the flag with instant lane reorder; `logSecurityEvent` writes `pin_post`/`unpin_post`; DB `posts.is_pinned` grant-locked to admins in migration (04 §B06).

**Spec remainder ⏳:** max **10** pinned (configurable setting — seeds pin 2); ordering among pinned = newest pin first; pin never overrides filter/search semantics; formal admin setting to tune limit; no pin UI for non-admins (already enforced).

---

## D03 Featured Post

**Status:** ✅ demo implemented — featured lane below pinned (post-1 seeded featured); ⭐ badge; **admin ⋮ menu "Feature করুন/Unfeature করুন"** toggles instantly + `SecurityEvent` `feature_post`/`unfeature_post`; DB `posts.is_featured` grant-locked + published-only CHECK in migration (04 §B06).

**Spec remainder ⏳:** optional highlight border/background tint; 📦 AI/popular/trending auto-selection; 📦 feature counts toward admin aside announcements; server-side enforcement at mutation (demo currently UI-gated + grant-locked columns in migration).

---

## D04 Share

**Status:** ✅ implemented (demo) — ⋮ menu "শেয়ার করো" opens a `Modal`: **Copy Link** (`${origin}/feed?post=<id>`, clipboard + textarea fallback, "লিংক কপি হয়েছে" banner), **X · Facebook · WhatsApp · Telegram · Email · LinkedIn** (share URLs in a new window). **Public posts only** — non-public posts show no share/copy affordance; deep link falls back to the "এই পোস্ট দেখা যাচ্ছে না" banner with a "লুকানো পোস্ট দেখাও" action when applicable. `?post=<id>` deep-link scrolls to + flashes the card.

**Spec remainder 📦:** Facebook Messenger · QR · Embed · native share sheet (`navigator.share`) ⏳ · share analytics (`share_events`).

---

## D05 Report Post

**Status:** ✅ demo flow implemented — flag (⚑) button on the post stats row (hidden on own posts) → `Modal` with reason list (spam/harassment/fake/violence/adult/copyright/other — `REPORT_REASON_LABEL`) + optional ≤500-char detail → `addReport()` writes `reports` (localStorage; seeded with post-2 so admin filter shows results); admin "🚩 Reported" filter chip surfaces reported posts; success banner after submit.

**Spec remainder ⏳:** reporter outcome notification; one-active-report-per-user-per-post unique guard (demo has none); admin review UI in CMS queue (`14_Admin_CMS.md`); action path (approve/reject/warn/suspend/ban) defined there; admin actions → `admin_logs` + `SecurityEvent` (planned with the CMS); report counts on admin chips (demo counts via `reports` store ✅).

---

## D06 Hide Post

**Status:** ✅ implemented (demo) — ⋮ menu "আমার ফিড থেকে লুকাও" adds the post id to `hidden-post-ids` (localStorage); hidden posts vanish from feed + search + infinite scroll; a toolbar chip "🙈 লুকানো N — দেখাও / বাদ দাও" toggles visibility of hidden items; posts render with a 🙈 badge while shown via the toggle.

**Spec remainder ⏳:** hide user / hide category / hide tag mute lists; DB-backed `hidden_posts` when Supabase lands (demo = localStorage); hidden count/management in user settings page.

---

## D07 Edit Post

**Status:** ✅ implemented (demo) — ⋮ menu "এডিট করো" (owner or admin) → `/create?edit=<id>` composer prefilled (title, body, visibility, tags, **category**); invalid/missing post → 404 ErrorState; not owner/admin or soft-deleted → 403 ErrorState; submit updates in place (like/comment counts, pin/feature/archive flags preserved), stamps `editedAt` → card renders "Edited" with full timestamp tooltip; deep-link back to the post (`/feed?post=<id>`). Non-owners/admins editing others' **published** content is the RLS `posts_update_admin` path in DB (04 §A15); demo enforces client-side + identical semantics.

- **Who** — Admin: any post; Paid Student/User: own posts only
- **Not editable** — created_at/author; `is_pinned`/`is_featured` (pin/feature are ⋮-menu actions, not fields); soft-deleted posts
- **Editable fields** — title, body, visibility (audience rights respected: only admin can pick admin-only/audience), tags, category; images/attachments ⏳ (v1.1)
- **Version history / undo** 📦 future

DB (target): `updated_at`/`updated_by` stamped by trigger (04 §A09) — no client `updated_at` writes.

DB: `updated_at`/`updated_by` stamped by trigger (04 §A09) — no client `updated_at` writes.

---

## D08 Delete Post

**Status:** ✅ implemented (demo) — ⋮ menu "Delete করুন" (owner or admin) → confirmation `Modal` ("পোস্ট ডিলিট করবে?" with Cancel / **Delete করো**; danger button) → **soft delete** (`deletedAt` stamped) → post disappears from feed for everyone except admin in the 🗑 **Deleted** filter view, where ⋮ menu flips to **"Restore করুন"** (confirm → `deletedAt` cleared) → `SecurityEvent` `delete_post` / `restore_post` written either way; notice banner confirms; likes/comments preserved for audit. Admin deleted view is the only place deleted posts render (badge 🗑 **Deleted**).

**Spec remainder ⏳:** trash view shows full restore metadata (who/when/why — needs `deleted_by` on demo posts); archived+deleted interactions; hard delete = admin backend-only maintenance job (never client); 📦 owner restore within retention window.

---

## D09 More Menu (⋮)

**Status:** ✅ implemented (demo) — card header trailing `⋮` button (`MoreVertical`), keyboard accessible (Escape closes, outside-click closes, `aria-expanded`/`aria-haspopup`); ⚑ report stays in the stats row (D05).

Menu contents (all conditional on caller, enforced in `Feed.tsx` + demo store):

| Item | Shown when |
| --- | --- |
| লিংক কপি | public post |
| শেয়ার করো | public post (share modal, D04) |
| আমার ফিড থেকে লুকাও / আবার দেখাও | all logged-in (D06) |
| এডিট করো | owner or admin, not deleted (D07) |
| পিন / Unpin করুন | admin only, not deleted (D02) |
| Feature করুন / Unfeature | admin only, not deleted (D03) |
| Archive করুন / Archive থেকে ফেরত | admin only, not deleted (matches DB archive semantics) |
| Delete করুন / Restore করুন | owner or admin; danger styling when deleting (D08) |

Separator groups: [copy/share] [hide] [edit] [admin] [danger]. Menu hides on selection or outside click; danger item uses `hover:bg-danger-soft` styling; every admin action writes `SecurityEvent` (`pin_post`/`feature_post`/`archive_post`/`delete_post`/`restore_post`).

---

## D10 Admin Moderation

**Implemented (demo):** card ⋮ menu for **admin only** — **Pin/Unpin · Feature/Unfeature · Archive/Restore · Delete (soft)/Restore** on *any* post (instance also covers owner). Each action: (1) updates demo store, (2) flips lanes/badges instantly, (3) writes `SecurityEvent` (`pin_post`/`unpin_post`/`feature_post`/`unfeature_post`/`archive_post`/`unarchive_post`/`delete_post`/`restore_post`) visible in `/admin/security/audit`, (4) shows a notice banner. Delete respects confirmation modal; restore uses the same. Own posts: edit/delete.

**Still ⏳:** Warn User · Suspend User · Ban User · Approve/Reject content queue in CMS · notify target user on moderation action · `admin_logs` (migration table) wiring — these live in `14_Admin_CMS.md` scope; suspension flips `profiles.status` → `suspended` blocks login (demo flips nothing yet); moderation queue UI reads `reports` store (today: filter chip only).

**Spec rules:** every moderation action → confirm (≥ reason where destructive) → audit log + `SecurityEvent` + notify target user ⏳; no action is reversible by the target (only admin restores); warning counts toward automated suspension threshold 📦 future.

---

# Part E — Responsive Design & Performance

---

## E01 Responsive Strategy & Breakpoints

**Strategy:** Mobile First → Tablet → Desktop → Ultra-wide. Breakpoint table:

| Tier | Range | Target |
| --- | --- | --- |
| xs | 0–479px | Large phones (portrait) |
| sm | 480–767px | Phones/landscape |
| md | 768–991px | Tablets |
| lg | 992–1199px | Laptops |
| xl | 1200–1599px | Desktops |
| 2xl | 1600px+ | Ultra-wide |

Breakpoints implemented in `src/styles/globals.css` `@theme` + `02_UI_Design_System.md` tokens. Feed column: 100% mobile → centered ≤672px current / ≤900px spec desktop.

**Test matrix:** Android Chrome · iPhone Safari · iPad Safari · Windows Chrome/Edge/Firefox · macOS Chrome/Safari · 375/390/768/1024/1280/1536/1920 widths. Cross-browser: Chrome/Edge/Firefox/Safari/Opera.

---

## E02 Mobile Feed

**Spec:** Single column · top bar (brand, search, notifications, avatar) · composer card · cards full-width (borderless or edge-to-edge) · **bottom navigation** — **✅ implemented** (`AppShell.tsx`: Feed · Create · Notifications · Profile, fixed, safe-area padding); spec evolution: center ➕ FAB 📦 · 🏠 Home item 📦 · cards edge-to-edge with `px-3` gutters · touch targets ≥44px · swipe gestures (refresh ⏳, save 📦) · tap-outside closes menus · pull-to-refresh (mobile) ⏳.

**Current mobile reality:** Top bar + dedicated search row under it (full-width `md:hidden`) ✅ + single-column feed + filter row horizontally scrollable + fixed bottom nav ✅ (4 items). Composer reachable via bottom nav & sidebar/drawer.

---

## E03 Tablet Feed

**Spec:** ≥768px — collapsible sidebar (hamburger) as icon rail with labels on hover, feed 70% + optional aside 30% below/beside · landscape/portrait both supported · keyboard unchanged · touch + pointer both work · aside moves **below** feed in portrait · content max-width comfortable (~640–720px).

**Current:** behaves like desktop minus aside density (aside stacks below on smaller widths per AppShell grid) — fine; left rail exists but icon-rail collapse ⏳.

---

## E04 Desktop Feed

**Spec:** Full 3-column (left nav 260px · feed ≤900px centered · right rail 320px) · **left rail ✅ (basic)** — AppShell sticky sidebar (Desktop+large laptops) · hover elevations on cards · hover previews (author mini-card) ⏳ · keyboard shortcuts 📦 (`j/k` navigate posts, `l` like, `c` comment) · right rail: Recent Activity · Notifications preview · Announcements (admin-posted) · Trending/Online/Events 📦 · ultra-wide: centered with generous gutters, feed never stretches >900px.

**Current:** left rail ✅ (minimal — 5 member items + admin items + demo-mode card) + centered ≤672px + right aside ✅ (profile/stats/ফোকাস/admin); shortcuts/categories/tags/activity groups ⏳; hover previews ⏳.

---

## E05 Accessibility

**Target:** WCAG 2.1 AA, keyboard-first equality with mouse.

- **Keyboard** — Tab / Shift+Tab / Enter / Space / Escape (menus) / **Arrow Up/Down** (menu items; Home/End in future)
- **Focus** — visible focus ring everywhere (`:focus-visible` in `globals.css`), never `outline:none` without replacement
- **Actions** — Like/Save/Comment expose `aria-pressed`/`aria-expanded` ✅; icon-only buttons have `aria-label` ✅
- **Menus** — `role="menu"`/`aria-haspopup`/`aria-expanded` ✅; Escape/outside-click close ✅; ArrowUp/ArrowDown cycles items ✅ (added Part 5)
- **Screen readers** — semantic `<article>`/`<header>`/`<footer>` ✅; `<time dateTime>` ✅; alt text required on post images (⏳ with gallery); `aria-live="polite"` / `role="status"` on banners + result-count chip ✅
- **Contrast** — tokens ≥4.5:1 body / ≥3:1 UI (design system); high-contrast mode 📦
- **Motion** — `prefers-reduced-motion: reduce` disables animation/transition durations ✅ (`globals.css`)
- **Forms** — labels tied to inputs (`htmlFor` ✅ composer, `aria-label` on search); error messages `role="alert"` ✅
- **Content** — headings hierarchy H1 page → H2 card title ✅; no skipping levels
- **Language** — mixed-script content tags `lang` where feasible; UI copy bilingual ✅
- **Skip link** — skip-to-content on keyboard focus ✅ (`#main-content`)

---

## E06 Performance Rules

- Feed derivation memoized (`useMemo`) — re-renders only on data change ✅
- One pass per render — filter+search+sort composed once ✅
- **`memo(PostCard)` + `memo(CommentSection)`** with a single stable `onAction` dispatcher + `useCallback` handlers (`toggleSave`, `handleCommentsChanged`, `copyLink`, `handleCardAction`) ✅ (Part 5)
- N+1 free — card needs author/name/role only (denormalized in demo; view `profile_cards` in DB canon)
- No `COUNT(*)` at render — counters are maintained fields (`like_count`/`comment_count`)
- Image lazy-loading + webp variants ⏳ (E09)
- Bundle — feed imports only demo-store + ui primitives; virtualization ⏳/📦 for very long sessions
- Realtime only when visible (tab visibility API) ⏳
- Like toggle updates only the changed card's props (stable dispatcher) — parent re-renders do not re-render unaffected cards ✅

---

## E07 Caching

**Status:** ✅ demo — localStorage is the cache-of-truth (in-memory + persistent); manual refresh ✅; **automatic background revalidation on window focus/online** (throttled 800 ms) ✅ (Part 5); own-mutation invalidation = direct store write + optimistic replace ✅; categories/tags derived once per render-load ✅.

**Spec / target:** browser cache (static assets, avatars — immutable hash URLs) · API response cache with `stale-while-revalidate` semantics for feed pages · image CDN cache · categories/tags cache (rarely change) · 📦 offline: cached feed read + queued composer drafts (IndexedDB) · never cache other users' private content beyond session.

---

## E08 Lazy Loading

**Implemented (demo):** comments & replies lazy-render on card toggle ✅ · images: `loading="lazy"` convention adopted, no images in seeds yet ⏳ · attachments: ⏳ · infinite scroll ✅ (page 6, rootMargin 240 px) · deferral order respected.

**Spec ⏳:** images (IntersectionObserver srcset) · attachments/files (metadata first, body on tap) · recommended lane · video posters 📦 · deferral order: media → comments → suggestions. Infinite-scroll compatible by construction.

---

## E09 Image Optimization

**Status:** ⏳ (no image pipeline yet — composer has no upload; `imageUrls` metadata seeded but unused).

**Spec:** server-side resize on upload → thumbnail/small/medium/large/original (5 sizes) · **WEBP** default (AVIF 📦) · JPEG fallback · SVG sanitized (no scripts) · GIF allowed (size-capped) · strip EXIF (privacy — GPS!) · compression target ≤ ~200KB for feed media · responsive `srcset`/`sizes` · CDN (Supabase Storage built-in transforms or imgproxy) · lazy + LQIP placeholders 📦 · max input 10MB, count 9/post · alt text mandatory · dedup via content hash (storage path contains uuid ⏳). **Target version: v1.1.0 with `post_images` migration.**

---

## E10 Performance Metrics & Testing

**Targets (field, mobile mid-tier):** FCP ≤1.5s · LCP ≤2.5s (feed hero = poster/first image) · CLS ≤0.1 (skeletons) · TBT ≤200ms · INP ≤200ms · TTI ≤3.5s · Lighthouse Performance ≥90 (mobile).

**Test plan (partially implemented):** `scripts/smoke-responsive.mjs` — 4 viewports (390/768/1024/1600) verifying breakpoint behavior (sidebar/aside/bottom-nav/search-row/hamburger visibility), horizontal overflow, card width ≤ ~900px ✅ · Lighthouse CI on `/feed` (login-gated — run with seeded session) ⏳ · WebPageTest on 3G/Slow-4G ⏳ · React Profiler on like/comment bursts ⏳ · memory snapshot per 100-scroll session ⏳ · visual regression (Playwright) for card states 📦.

**Budgeted complexity:** card ≤300 render-units; aside hydrates independently; composer code-split from feed (⏳).

**Benchmark recorded (2026-11-14):** build ✓ 481 ms · bundle 573 kB JS (150 kB gzip) — over the 500 kB warning threshold; code-splitting is the planned fix (Phase 9/10 roadmap) · all Puppeteer suites green including new `smoke-responsive.mjs`.

---

## E11 Part 5 at a glance (2026-11-14)

| § | Section | Status |
| --- | --- | --- |
| 34 | Responsive Design | ✅ Breakpoints verified — 4 viewport-এ test (390/768/1024/1600); overflow নেই; feed column spec-অনুযায়ী `max-w-[900px]` |
| 35 | Mobile Feed | ✅ Single column · top bar + mobile search row · bottom nav (4 items) · hamburger drawer · ≥44px tap targets · horizontal scroll filters |
| 36 | Tablet Feed | ✅ Drawer nav (md) + topbar search · portrait/landscape · touch + keyboard |
| 37 | Desktop Feed | ✅ Left sidebar (≥lg) · centered feed ≤900px · right aside (≥xl) · hover elevation |
| 38 | Accessibility | ✅ baseline — `:focus-visible` ring · `prefers-reduced-motion` · Arrow Up/Down menu nav · Escape/outside-click · `aria-live="polite"` banners · `role="status"` · `aria-pressed`/`aria-expanded` · skip-to-content · semantic `<article>`/`<time>` · icon-buttons `aria-label` · `htmlFor` forms · **full WCAG audit ⏳** |
| 39 | Performance Rules | ✅ `memo(PostCard)` + `memo(CommentSection)` + single stable `onAction` dispatcher + `useCallback` → parent re-render-এ অসম্পর্কিত card re-render হয় না · `useMemo` derivation · no `COUNT(*)` · infinite scroll |
| 40 | Caching | ✅ demo — localStorage in-memory cache · manual refresh (skeleton + re-read) · **window-focus/online auto-refresh (800 ms throttle)** · own-mutation optimistic replace · **server stale-while-revalidate ⏳** |
| 41 | Lazy Loading | ✅ comments lazy-render · images `loading="lazy"` convention · infinite scroll · infinite-load |
| 42 | Image Optimization | ⏳ — no upload/image pipeline yet (spec target v1.1, `post_images` migration); documented explicitly |

Companion verification (same 2026-11-14 session): `smoke-responsive.mjs` (new suite — 4 viewports × 7 checks + overflow guard + card-width check) · `smoke.mjs` · `smoke-search.mjs` · `smoke-comments.mjs` · `smoke-flows.mjs` · `smoke-manage.mjs` — **all PASS**.

---

# Part F — Security, Integration & Roadmap

---

## F01 Feed Security

**Chain (every action):** Identity → Role → Permission → Ownership → Visibility → Response (05 §A06).

| Action | Required gate | Demo status |
| --- | --- | --- |
| Create Post | login + `is_approved()` + role check | ✅ auth gate + approved-caller assumption (pending gate at login) |
| Edit Post | owner-or-admin + same gates | ✅ `?edit=` route guards (owner/admin, `deletedAt` blocks) + DB `posts_update_own`/`posts_update_admin` |
| Delete Post | owner-or-admin + ownership check | ✅ confirm modal + ownership predicate (owner or admin) |
| Comment | login + `allow_comments` + viewable post | ✅ demo check (canSee gates) + DB policy |
| Like | login + `allow_reactions` + viewable post + one-active-like | 🟡 demo flag toggle; unique constraint ready in DB, migration unapplied |
| Save/Report/Hide | login (report: any visible post) | ✅ |
| Upload | login + type/size validation + storage policy | ⏳ no upload pipeline (spec target v1.1) |
| Pin/Feature | `is_admin()` — server-side always | ✅ UI `canAdmin` + `is_admin()`/grant-lock in DB (migration unapplied); `SecurityEvent` audit |
| Admin actions | `is_admin()` | ✅ every ⋮-admin action logs `SecurityEvent` |

**Input validation (implemented):** title ≥ 5 chars · body ≥ 15 chars, length caps (120/2000) · visibility ∈ enum · audience ∈ enum (admin-subset enforced client+policy) · tags ≤ 5 (comma-separated, `#`-stripped, length-bounded) · category sanitized trim · HTML sanitized (when rich lands via 08) · unique filenames (future uploads use uuid paths).
**API security:** authenticated sessions only; rate limiting (login/register/search) ⏳ production concern; CSRF via JWT bearer (no cookie-auth ambiguity) ✅; JWT validation server-side ⏳ (migration unapplied, PGlite-verified); parameter-bound queries (PostgREST/supabase-js safe) ✅; **audit log required** for admin actions ✅ (`SecurityEvent` demo; `admin_logs` in DB migration).
**Privacy:** private/audience posts never in public caches ✅; hidden posts filtered per-user ✅; email/phone never in feed queries ✅ (demo stores emails locally only; DB `profile_cards` exposes none); KYC never anywhere near feed ✅.

> Demo-mode honesty: authorization in the demo app is **client-side only** — the database (RLS + guards + column grants) is the real boundary once the migration is applied; the demo mirrors the same predicates (`canSee`) so behavior is identical by construction, not by accident.

---

## F02 Visibility Integration

Feed **never decides visibility itself** — it consumes `can_view_post()` semantics (09_Visibility.md; implemented in SQL, PGlite-tested):

- Feed query (DB canon): `select … where deleted_at is null and can_view_post(author_id, visibility, status) order by created_at desc` + keyset cursor.
- Client-side filter in demo (`private` chip) is **UX only** — the DB is the boundary; a client that lies sees nothing.
- Badges (B05) display the stored value; they grant nothing.
- Own-audience posts (`paid_students`/`users`/`admin_only`) appear for matching approved members automatically via policy — no client branching for authorization, ever.
- Draft/archived posts invisible to everyone but author+admin (`status <> 'published'` gate inside `can_view_post`).
- Feed renders **zero** posts the caller can't see — including counts (like/comment counts of invisible posts never leak).

---

## F03 Role Integration

| Surface | Admin 👑 | Paid Student 🎓 | User 👤 |
| --- | --- | --- | --- |
| Audience selector | ✅ | ❌ | ❌ |
| Pin / Feature / Archive any | ✅ | ❌ | ❌ |
| Delete any | ✅ | ❌ | ❌ |
| ⋮ admin items | ✅ | ❌ | ❌ |
| Create/edit own/like/comment/save | ✅ | ✅ | ✅ |
| Admin aside card (reg-open badge, pending count) | ✅ | ❌ | ❌ |
| Role badge | 👑 brand | 🎓 success | 👤 neutral |

Admin unlocks come from `isAdmin` (demo) / `is_admin()` (DB) — two independent checks, same answer; if they ever diverge, **DB wins** and the UI is stale (bug report).

---

## F04 Notification Integration

**Events → inbox (canon):** new comment on your post → notify author ✅ (demo) · reply → notify comment author ⏳ · like → notify author (batched/debounced — **deliberately not implemented**: like-spam, revisit with 11_Likes.md batching) · admin announce → **broadcast to all approved members** ✅ (demo, Part 6 pass — see below) · mention ⏳ · report outcome → reporter ⏳ · system notices (maintenance, policy) → all approved ⏳.

**Implemented (demo):**

- `addComment()` notifies the post author ✅ (inbox row, localStorage, Notifications page)
- **`addPost()` — admin creates a post → every other approved account gets a "নতুন ঘোষণা" notification** ✅ (Part 6, `scripts/smoke-announce.mjs` — **PASS**: admin creates → student + user receive; admin excluded; unread badge counts)
- Notifications page: list + per-item mark-read + **"সব পড়া হয়েছে"** (mark all read) + unread counter + per-user visibility ✅; seed inbox shows registration/comment/approval items ✅; admin bell badge (pending applications) ✅
- Notification `targetId` → deep-linked post reference (future: `/feed?post=<targetId>` navigation from inbox rows)

**Spec/planned:** writers = SECURITY DEFINER functions only (04 §A14); client never inserts ⏳ (demo inserts via store — acceptable demo-only, replace in Step 3); realtime toast + badge increment (Supabase Realtime, 12_Notifications.md) ⏳; email/push 📦; per-type preferences ⏳.

---

## F05 Database Integration

When the migration is applied, the feed is pure SQL + RLS:

- Feed page → `posts` select with cursor `where can_view_post(...) and deleted_at is null and status='published' order by created_at desc,id desc limit 21` — served by `posts_feed_idx (created_at desc) where deleted_at is null and status='published'` ✅ in migration
- Author cards → `profile_cards` view join (no email/phone) — `profile_cards_idx`? (view read is fine on PK)
- Like toggle → insert/update `likes`; trigger maintains `like_count`; unique partial index stops duplicates; unlike = set `deleted_at`
- Comments → `comments`; trigger maintains `comment_count`; `comments_post_idx (post_id, created_at)`
- Saved → `bookmarks` (planned v1.3)
- No `COUNT(*)`, no per-row RLS round trips, no client counters (**grant-locked**)
- Every feed query is RLS-evaluated — the app can request anything and receive exactly the allowed set

---

## F06 Audit & Moderation Logging

- Admin feed actions (pin/feature/archive/delete/warn/suspend/ban/decide) → `admin_logs` row in the same transaction as the action (pattern from 04 §B13) — action, target_table='posts', target_id=post, description, actor=auth.uid()
- Security-relevant demo events → `SecurityEvent` list (`security-events`) shown at `/admin/security/audit` — registration lock toggles, decisions, deletion requests **and Part 4 feed actions** (pin/unpin, feature/unfeature, archive/restore, delete/restore, all via the card ⋮ menu)
- Comment/like counter syncs opt out of audit identity stamping (`btl.system_update`) so counters never fake user activity
- Feed-read is **not** logged (noise); moderation writes are
- Log retention/export: per `14_Admin_CMS.md`; admin_logs append-only, no delete path ever

---

## F07 Future Features

Roadmap candidates (not scheduled): Stories · Polls · Events · Checklists · Milestones/Goals · Progress trackes · Hashtags · Mentions · Bookmarks/Collections · AI suggestions/summaries/auto-tags/moderation · Voice & video posts · Live streams/collab · Groups/Teams/Class/Course feeds · Mentorship · Q&A/KB · Leaderboards/Badges/Achievements · Productivity suite (tasks/calendar/deadlines/Kanban/planners) · Enterprise (analytics, exports, API/webhooks, SSO, multi-org). Each future feed module = one migration + this doc's Part B/C/D update + 23_Implementation_Status flip — never a silent behavior change.

---

## F08 Deviations from the raw chat

| # | Raw chat | Canon / reality |
| --- | --- | --- |
| 1 | Doc refs `07_Rich_Text_Editor.md`, `08_Visibility.md`, `09_Comments.md`, `11_Notifications.md`, `12_Search.md`, `13_Admin_CMS.md`, `15_Testing.md`… | Canon numbering is 07 Post_Creation · **08 Rich_Text_Editor · 09 Visibility · 10 Comments · 11 Likes · 12 Notifications · 13 Search · 14 Admin_CMS · 15 Student_Dashboard · 16 User_Profile · 17 Roadmap · 18 Testing · 19 Deployment · 20 Future_Features · 21 Changelog** — all references fixed |
| 2 | 3-column layout Day 1 | Left rail **implemented** (minimal: 5 member nav items + admin items + demo-mode card); feed centered ≤672px (spec target ≤900px); shortcuts/Categories/Tags groups ⏳; left rail extensions additive |
| 3 | Bottom navigation | **Implemented** (`AppShell.tsx`): Feed · Create · Notifications · Profile (<lg, safe-area padding); center ➕ FAB ⏳ |
| 4 | Infinite scroll + "No more posts" | **Implemented** in demo (page 6, IntersectionObserver, fallback button, end-row copy); server keyset pagination lands with the Supabase migration |
| 5 | Image gallery (1–9), attachments, lightbox | **Implemented** in demo (Part 3 pass) — seed SVG images render (post-1: atom + kanban; post-4: terminal); Post-card `ImageGallery` (1/2/3-col FB-style, 4:2×2, 5–9:3-col +N overlay); `Lightbox` modal (arrows/thumbnails/zoom/Escape); composer upload (drag-drop/click/paste → sniff → canvas-compress → data-URI store); attachment list cards with View/Download |
| 6 | Pin/Feature post | **Implemented** in demo (pin/feature lanes + 📌/⭐ badges; `is_pinned`/`is_featured` columns + grant-lock in migration); admin toggle UI pending (seeds only) |
| 9 | Report / Hide / Edit / Delete / ⋮ menu | **Implemented** in demo (report ✅ stats-row flag; hide ✅ `hidden-post-ids`; edit ✅ `/create?edit=` prefill; delete ✅ soft + admin restore; ⋮ menu ✅ with conditional admin/owner items + audit) |
| 10 | Filters: full set + admin filters + multi-select | **Implemented** in demo (multi-select AND, URL `?f=`, tag/category dropdowns, admin role+status chips); ⊞ Scheduled ⏳ |
| 11 | Search suggestions + highlight + advanced | Substring + debounce ✅ + `<mark>` highlight ✅ + `?q=` URL · suggestions/advanced/FTS ⏳ |
| 12 | Skeleton feed on load | **Implemented** in demo (card skeletons + `aria-busy`; refresh button re-skeletons) |
| 7 | Rich Text rendering | Plain text today; editor + sanitizer required first (08 doc) |
| 8 | Views statistic | No view counter anywhere (posts table has like/comment counts only) — ⏳ with counter migration or activity_logs |
| 13 | Reactions beyond Like | Like only (reactions v1.3+) |
| 14 | Loading skeleton of pinned/featured lanes | N/A until lanes exist |
| 15 | "Save Counter", "Collections", offline | Future |
| 16 | Raw spec claimed full doc order `07_Rich_Text_Editor` next | Actual canon next after 06 = 07_Post_Creation; 08 = Rich_Text_Editor; this doc's "Next" section corrected |
| 17 | Verified badges, Stories, Live, AI | Future only |
| 18 | Sidebar "My Posts / Saved / Categories / Tags / Activity" quick links | Only via routes today; sidebar itself ⏳ |

Anything not listed is still aspirational until built — see ⏳ markers.

---

## F09 Acceptance Criteria

| Criterion | Status (2026-11-14) |
| --- | --- |
| `/feed` behind auth; approved-only content | ✅ route guard + admin gating patterns |
| Professional 3-lane order (Pinned→Featured→Latest) | ✅ implemented (lanes + badges; seeds) |
| Create Post Box wired to `/create`; admin audience option gated | ✅ (create); 🟡 (inline box simplicity) |
| Post Card: header/content/stats/actions/expandable comments | ✅ implemented & match design system |
| Role badge & visibility badge integrated | ✅ |
| Filter chips (all/mine/saved/pinned/featured/public/private/images/attachments + tag/category + admin row) | ✅ |
| Search `?q=` + result count + highlight + clear + mobile row | ✅ |
| Pin/Feature admin-only | ✅ implemented (⋮ menu toggles + audit; grant-lock in migration) |
| Like toggle unique-per-user | 🟡 demo flag; DB constraint ready, migration unapplied |
| Comment add/delete (owner/admin) + counter bump | ✅ demo |
| Save/unsave + `/saved` page | ✅ |
| Empty states contextual w/ CTA | ✅ (incl. combined filters reset) |
| Image gallery 1–9 + lightbox (PostCard `ImageGallery`, `components/ui/Lightbox.tsx`) | ✅ demo |
| Infinite scroll (6/batch, rootMargin 240 px) | ✅ demo (keyset on server ⏳) |
| Loading skeleton feed | ✅ demo |
| Edit post UI (`/create?edit=`, prefill, Edited label) | ✅ demo |
| Delete post UI + confirm dialog + admin restore | ✅ demo (soft delete) |
| Report flow (flag → reason modal → `reports` store) + admin 🚩 filter | ✅ demo |
| Hide post (per-user, `hidden-post-ids`, 🙈 toggle) | ✅ demo |
| Share modal (copy link + 6 targets, public only) + `?post=` deep-link | ✅ demo |
| RLS-backed feed query (`can_view_post`) | 🟡 policies + 16/16 PGlite green; **not applied** |
| Admin moderation from card/⋮ menu | ✅ demo (pin/feature/archive/delete/restore + `SecurityEvent` audit); warn/suspend/ban → CMS ⏳ |
| Admin announcement broadcast (Notification event) | ✅ demo (admin post → all approved accounts; `smoke-announce.mjs` PASS) |
| Comment → author notification | ✅ demo |
| Mark all read / per-item read / unread counter | ✅ demo |
| Accessibility: keyboard + aria-pressed/expanded + semantic articles | ✅ baseline; ⏳ remainder |
| Performance: memoized derivation, no N+1, no COUNT(*) | ✅ demo scale |
| Mobile bottom nav | ✅ implemented (4 items; FAB/❖ Home 📦) |
| Compatibility with canon (02/03/04/05/07/08/09) | ✅ this rewrite |
| Responsive — 4 viewports (390/768/1024/1600) verified, no overflow | ✅ (`smoke-responsive.mjs`) |
| Memoized components (PostCard/CommentSection) + stable action dispatcher | ✅ Part 5 |
| Accessibility baseline (skip-link, aria-pressed/expanded, `:focus-visible`, reduced-motion, aria-live, menu keyboard nav) | ✅ (remaining: full audit) |
| Focus/online auto-refresh (800 ms throttle) | ✅ Part 5 |
| Security — auth gate chain (route/context/component/RLS) with defense-in-depth | ✅ demo mirror; DB boundary 🟡 (unapplied) |
| Publish-time validation (title/body/length/visibility/audience/tags) | ✅ |

---

## F10 Related Documents

- [`Done/000_ChatgptWithMePlanProjectOverview.md`](000_ChatgptWithMePlanProjectOverview.md) — project map
- [`Done/02_UI_Design_System.md`](02_UI_Design_System.md) — tokens/components used here (rounded-card, shadow-card, badges)
- [`Done/03_Authentication.md`](03_Authentication.md) — login gate
- [`Done/04_Database.md`](04_Database.md) — `posts`/`comments`/`likes`, `can_view_post()`, counters, RLS
- [`Done/05_Roles.md`](05_Roles.md) — badge tones, admin-only affordances
- [`Done/07_Post_Creation.md`](07_Post_Creation.md) — composer
- [`Done/08_Rich_Text_Editor.md`](08_Rich_Text_Editor.md) — rich rendering (enabler for B06)
- [`Done/09_Visibility.md`](09_Visibility.md) — matrix behind B05/F02
- [`Done/10_Comments.md`](10_Comments.md) · [`Done/11_Likes.md`](11_Likes.md) · [`Done/12_Notifications.md`](12_Notifications.md) · [`Done/13_Search.md`](13_Search.md) · [`Done/14_Admin_CMS.md`](14_Admin_CMS.md)
- [`Done/006_Facebook_Feed_Raw_Chat.md`](006_Facebook_Feed_Raw_Chat.md) — 📦 raw planning chat (historical, not a source of truth)

---

## F11 Part 6 at a glance (2026-11-14)

| § | Section | Status |
| --- | --- | --- |
| 43 | Feed Security | ✅ demo — authZ chain (route → context → component → demo store + DB RLS policies PGlite-tested) · ownership validation ✅ (edit/delete/hide) · input validation ✅ · audit (`SecurityEvent`) ✅ · upload security ⏳ (no uploads) · API rate limiting ⏳ (server-side concern, Step 3+) |
| 44 | Visibility Integration | ✅ demo — `canSee()` mirrors `can_view_post()` with identical semantics (tested cross-role); DB boundary ready, **migration unapplied** |
| 45 | Role Integration | ✅ demo — Admin/Paid Student/User matrices enforced (menu gates, RLS-ready predicates); admin-only audiences; admin aside panel |
| 46 | Notification Integration | ✅ comment→author · ✅ **admin announcement broadcast** (`addPost` → all approved members, `smoke-announce.mjs` PASS) · mark-all-read ✅ · reply/like/mention ⏳ · realtime ⏳ (12_Notifications.md) |
| 47 | Future Features | 📦 roadmap only — no implementation claims |
| 48 | Acceptance Criteria | ✅ refreshed — all Parts 1–6 sections verified (`npm run build`, lint 0 errors, six Puppeteer suites all PASS) |
| 49 | Related Documents | ✅ canon numbering + links verified (anchors resolve) |

Implementation this session (Part 6): **admin announcement broadcast** (`demo-store.addPost()`) wired into `/create`; verified end-to-end by `smoke-announce.mjs` — admin creates a public post → both approved members (Rafi, Nusrat) receive "নতুন ঘোষণা" unread notifications; admin does not receive own announcement; inbox badges count correctly.

---

# End of Document

v1.4.0 — 2026-11-15. Doc 06 of the BTL Connect documentation series.
Next canon step: `08_Rich_Text_Editor.md` — unlocks B06/B07 here.

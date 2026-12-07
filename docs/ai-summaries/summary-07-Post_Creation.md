# Summary: 07_Post_Creation.md

## Overview
Post Creation System এর Complete Specification (flagship composer document)। Workflow: Create → Validation → Draft → Preview → Publish → Feed refresh. v1.6.0 (2026-11-15) — **review sweep**: per-image alt text (`imageAlts[]` capture/restore/render), attachment magic-byte verification (PDF/ZIP/RAR/7Z), error-item retry, doc-state lines swept · v1.5.0 — **Part 6 (Integration) implemented**: post-lifecycle activity logs end-to-end (`post_published` all roles · `post_edited` · `draft_saved`), member "আমার Activity" card on `/profile` (own log) + admin audit all/per-user, shared action-labels module; **07_Post_Creation.md is complete in the demo build** · v1.4.0 — Part 5 (Validation & Security) implemented: shared validator (composer + drafts publish), demo rate limiter (8 posts/h · 20 comments/h + cooldown + audit), duplicate-post hard block (normalized 24h + `publish_blocked` audit), spam heuristics warnings, upload dedup (FNV-1a hash) · v1.3.0 — Part 4 (Publishing) implemented: multi-draft registry (`btl.drafts`), My Drafts page at `/drafts` (owner+admin scoped, preview/edit/one-click publish/delete with confirm + `draft_deleted` audit), registry-backed autosave with visible 🟡/🟢/🔴 status + Retry, legacy single-slot migration, publish consumes drafts, admin publish → `post_published` audit; v1.2.1 — Part 3 hardened (magic-byte sniff enforced, AVIF major-brand check, image-path + publish projected-quota guards, `smoke-media.mjs` 12/12); v1.2.0 (2026-11-15) — **Part 3 (Media & Upload) implemented**: drag-drop/click/paste upload, magic-byte sniff + canvas compression, 10-image/5-attachment limits, per-item progress + ✓/⚠, preview grid with reorder/remove, storage quota guard (~4.2 MB localStorage), PostCard gallery (1–9 FB-style) + Lightbox; v1.1.0 — Part 2 features আসলেই implement (emoji picker, templates, drafts, preview); v1.0.0 — raw planning chat থেকে distill। Historical raw chat: `docs/Done/007_Post_Creation_Raw_Chat.md` (📦 preserved)।

## Current Implementation (2026-11-15 — demo mode, v1.6.0)
- Route `/create` (RequireAuth) — **full-page composer** (modal নয়), avatar + role badge + context label
- **Title**: plain text, min 5 / **maxLength 150** (spec), trim + role=alert error + **character counter** + **autoFocus**
- **Body**: plain-text `<Textarea>`, min 15 / maxLength 2000 + **counter** + **emoji picker** (searchable popover, 9 groups, recent via localStorage, Escape/outside-click close); rich HTML এখনও নেই (08 doc)
- **Visibility select**: public / private (+ admin-only audience — non-admin দেখতে পায় না)
- **Category**: **searchable combobox** — spec §12 list with icons + colors, search filter, **"+ নতুন ক্যাটাগরি"** for any new name (hash-derived color/icon)
- **Tags**: chips-style input — **Enter/comma adds**, **× removes**, Backspace-on-empty removes last, **autocomplete suggestions** from store, dedupe case-insensitive, max **10** (spec), ≤30 chars
- **Templates dropdown** ("টেমপ্লেট" in composer header) — 8 default templates (Daily Plan, Study Plan, Freelancing Goal, Weekly Target, Monthly Progress, Meeting Notes, Project Update, Learning Summary); overwrite-confirmation modal when fields non-empty
- **Draft system**: **autosave to localStorage** (1.2 s debounce) + **"খসড়া সেভ"** button + **recovery banner** on mount (ফিরিয়ে আনো / মুছে ফেলো); publish clears the key
- **Preview modal** ("প্রিভিউ" footer button) — live `PostCard` render of in-progress state
- **Notices**: `role="status"` banner for save-draft / template / tag outcomes (auto-dismiss)
- **Edit mode**: `?edit=<id>` — prefill + 403/404 guards + `editedAt` → "Edited" label + deep-link flash (unchanged)
- **Part 3 (2026-11-15)**: **upload zone** (click/browse/drag-and-drop/**Ctrl+V paste**) · validate (ext + MIME + size) · **magic-byte sniff — enforced (v1.2.1)** · **canvas compression** (1600 px, JPEG q0.72, thumbnail 320 px) · **per-item progress bar** (animated 20→45→78→100) · **✓/⚠ status rows** · reorder ↑↓ · × remove · localStorage quota guard (~4.2 MB, image path + publish gate since v1.2.1) · **feed gallery** (PostCard 1–9 images, FB-style layout) · **Lightbox** modal (zoom/keyboard/thumbnail strip) · **attachment cards** (icon-by-ext · View new tab · Download) · `addPost()` carries `imageUrls[]`/`attachments[]` → persists through create/edit paths; seeds `seeded.v8` with rendered SVG demo images (post-1: 2 images; post-4: terminal) · publish blocked while any media is `processing`/`error`
- **Part 6 remainder (2026-11-15, v1.6.0)**: per-image alt text (`imageAlts[]` — composer input → store → feed/Lightbox; edit + draft restore paths) · attachment magic-byte verification (PDF/ZIP/RAR/7Z headers must match; mismatch rejects with retry offer) · media retry on error items (`sourceFile` kept in-session; "আবার চেষ্টা করো" re-runs the exact pipeline) · `smoke-media.mjs` → **17 checks** · dev servers restarted fresh (5173/5174) after the old 5173 process served a stale `media.ts` transform
- **Part 6 (2026-11-15, v1.5.0)**: activity logs end-to-end — `post_published` (সব রোল; media count + visibility in detail) · `post_edited` (edit path) · `draft_saved` (explicit button) · feed pin/feature/archive/delete/restore was already logging · member **"আমার Activity"** card on `/profile` (own 8 events, read-only) · admin all-logs `/admin/security/audit` (+ `/admin/users/:userId/audit`) · `src/lib/activity-labels.ts` shared labels · F01–F05 docs rewritten to demo reality (formative gaps: migration v1.1 unapplied; `post_images`/`attachments`/`activity_logs` dedicated tables absent; view counter absent)
- **Part 5 (2026-11-15, v1.4.0)**: shared validator `src/lib/validation.ts` (composer + `/drafts` publish একই নিয়ম — title/body/visibility/tags/category · emoji/URL/CAPS/repeat/keyword/zero-width spam-warnings · **duplicate-post hard block**, গত ২৪h normalized title + `publish_blocked` audit) · rate limiter `src/lib/rate-limit.ts` — **৮ পোস্ট/ঘণ্টা/ইউজার · ২০ কমেন্ট/ঘণ্টা/ইউজার**, sliding window, `rate_limited` audit + cooldown UI (composer/drafts/comment box) · upload dedup `src/lib/upload-registry.ts` — FNV-1a hash; আগে আপলোড করা ফাইলে 🔁 chip · HTML-like input → warning (React escape by construction)
- **Draft system v2 (2026-11-15, v1.3.0)**: multi-draft registry `btl.drafts` (`src/lib/drafts.ts`) — id/author/timestamps/media; **`/drafts` page**: card list (updated-time, visibility, category, tags, media thumb strip), **পূর্বরূপ** (inert PostCard) · **এডিট** (`/create?draft=<id>` owner+admin guard → 404/403) · **পোস্ট করো** (one-click publish, ≥5/≥15 validation blocks invalid drafts) · **মুছে ফেলো** (confirm modal → `draft_deleted` audit); sidebar Create badge (own drafts) + Profile card link; registry-backed autosave (1.2 s) সঙ্গে **🟡 Saving…/🟢 Saved/🔴 Failed + Retry** indicator; publish consumes draft; admin publish → `post_published` audit; legacy `btl.composer-draft` one-time migration
- **Part 3 hardening (2026-11-15, v1.2.1)**: sniff result was computed but never checked → now enforced (corrupt .png → ⚠ + publish blocked, `smoke-media.mjs` covers it) · AVIF `avif`/`avis` major-brand check (renamed MP4 rejected) · deterministic batch limit accounting · publish-time projected-quota gate (silent post loss closed)
- **Submit**: `addPost()` — id/author/timestamp/counter stamp → admin-এর post হলে **announce broadcast** to all approved accounts
- Validation: title ≥5 + body ≥15; `role="alert"` error banner; partial writes impossible
- Verified: `smoke-flows.mjs` · `smoke-manage.mjs` · `smoke-announce.mjs` · `smoke-media.mjs` (17 checks) · `smoke-drafts.mjs` (10 checks) · `smoke-security.mjs` (9 checks) · `smoke-editor.mjs` (9 checks) → ✅ · build/lint ✅ (0 errors) · 14 suites PASS

## What exists vs spec (honest)
| Area | Status |
| --- | --- |
| Create/validation/redirect/publish | ✅ |
| Edit mode | ✅ |
| Visibility/Audience selector (admin-only) | ✅ (UI + RLS CHECK) |
| Category (combobox — search + icons + colors + "+ নতুন ক্যাটাগরি") | ✅ |
| Tags (chips + suggestions; ≤10) | ✅ (aligned to spec) |
| Title character counter + autoFocus | ✅ |
| Rich Text body | ⏳ (08 doc) |
| Draft system | ✅ (v1.3.0) — registry + /drafts + publish consumes · DB-backed `status='draft'` ⏳ |
| Preview post (read-only card render) | ✅ demo (modal; not `/preview` route) |
| Emoji picker | ✅ demo |
| Templates dropdown (8) | ✅ demo |
| Image upload (1–10 · validate · compress · preview grid · feed gallery + Lightbox) | ✅ demo |
| Attachment upload (≤5 · ext/MIME/size whitelist · View/Download) | ✅ demo |
| Scheduling | 📦 future |
| Validation (shared validator + spam heuristics + duplicate block) | ✅ (v1.4.0) — server CHECK constraints remain in migration |
| Rate limiting / spam protection | ✅ demo-level (8 posts/h · 20 comments/h + cooldown + audit) · server-side 📦 |
| HTML sanitization | ⏳ (no HTML accepted today — plain text) |

## Core Flow (today)
Login → `/feed` → Create Post Box → `/create` → Title (≥5) + Body (≥15) → Visibility → Publish → `/feed` (+ admin: announce → inbox)

## Candidate contract for implementers
- `/create` = full page, single form, no modal
- Edit at `/create?edit=<id>` — same form prefilled; forbidden edits get 403/404 `ErrorState`
- Composer submits via `addPost()` (admin posts broadcast announcements; regular members create silently)
- Validation minimums: title ≥5 chars, body ≥15 chars — no partial writes
- Visibility: exactly the five `post_visibility` enum values; audience values admin-only (UI filter + RLS)
- Tags: chips (Enter/comma add, ×/Backspace remove) · autocomplete suggestions · max 10, strip `#` prefix · category: searchable combobox (spec §12 icons/colors + "+ নতুন ক্যাটাগরি") · media: drag-drop/click/Ctrl+V upload, sniff + compress, gallery grid + Lightbox in feed
- Plain text only in v1 (rich HTML deferred to 08 + mandatory sanitizer)

## Not implemented (spec preserved; not in demo)
Draft posts (`status='draft'`) · DB-backed drafts (localStorage only today) · scheduling · rate limiting · spam detection · notifications on member posts (deliberately deferred) · category admin registry · rich text body (08 doc) · unsaved-exit warning · real `post_images`/`attachments` Storage rows (everything is data-URI + localStorage) · AVIF/HEIC ingest · PDF preview thumbnails (PDF.js) · SVG upload (unsafe inline)

## Must Follow For Coding
- Composer remains a full-page route (`/create`); reuse the same form for edit (`?edit=<id>`) — no modal drift without an explicit canon change
- Never lower the title/body minimums without a spec amendment (F06 deviation is recorded)
- Public/private/admin-audience values must map 1:1 to the `post_visibility` enum + `can_view_post()` matrix
- Audience selector stays admin-only, always (UI filter + RLS `posts_insert_own` with-check)
- Plain text in v1; once 08 ships, sanitize **before** persistence, never trust the client
- Publish path must keep `addPost()` so admin announcements keep working (`smoke-announce.mjs` is the guard)

# 📘 07_Post_Creation.md

# Document Information

| Field | Value |
| --- | --- |
| **Document name** | `07_Post_Creation.md` |
| **Document type** | Post Creation system — complete spec (UI + behaviour + validation + security) |
| **Project** | BTL Connect — Connect • Learn • Share • Grow — Facebook-Style Work Plan Feed System |
| **Version** | 1.6.0 |
| **Status** | Canonical — aligned with the current canon (2026-11-15) |
| **Last updated** | 2026-11-15 (v1.6.1: Part 2 of 08_Rich_Text_Editor live — composer body is now rich HTML; `RichTextEditor` (Parts 1–2) with Toolbar H1–H6/Bold/Italic/Underline/Strike/Lists/Quote/Code/HR/Alignment/Undo-Redo; whitelist sanitizer on write + at render (`sanitizeRichHtml`); title remains plain text; plain-text bodies keep the highlight fast path · v1.7.0: sanitizer inline-style allowlist — text color · highlight · font size · font-weight preserved end-to-end) · v1.6.0: Review sweep — per-image alt text via `imageAlts[]` (composer capture → feed/Lightbox render · edit + draft restore), attachment magic-byte sniff (PDF/ZIP/RAR/7Z), media retry on error items, stale ⏳/📦 doc lines swept to demo reality, fresh dev servers on 5173/5174 · v1.5.0: Part 6 (Integration) implemented in the demo — post-lifecycle activity logs end-to-end (`post_published` all roles · `post_edited` · `draft_saved` · publish blocks/limits), member "আমার Activity" card on `/profile` (own log) + admin `/admin/security/audit` (all logs), shared action labels module, F01–F05 rewritten to demo reality (migration unapplied) · v1.4.0: Part 5 (Validation & Security) implemented in the demo — shared validator `src/lib/validation.ts` for both publish paths (title/body/visibility/tags/category rules + spam heuristics warnings + duplicate-post hard block with `publish_blocked` audit), demo sliding-window rate limiter `src/lib/rate-limit.ts` (8 posts/h/user · 20 comments/h/user, cooldown UI + `rate_limited` audit), upload dedup via FNV-1a content hash (`src/lib/upload-registry.ts`, amber chip), HTML-like input warning (`containsHtmlLike`), comment-box cooldown, `scripts/smoke-security.mjs` (9 checks ALL PASS) · v1.3.0: Part 4 (Publishing) implemented in the demo — multi-draft registry (`btl.drafts`) with My Drafts page at `/drafts` (preview/continue/publish/delete + confirmation + `draft_deleted` audit), registry-backed autosave with visible 🟡/🟢/🔴 status + Retry, legacy `btl.composer-draft` auto-migration, sidebar Create badge + profile link, publish consumes drafts, admin publishes → `post_published` audit, post-status badges (📌⭐📦🗑🙈 Edited) surfaced; `scripts/smoke-drafts.mjs` (10 checks)) · v1.2.1: Part 3 hardening — magic-byte sniff enforced with AVIF major-brand check, image-path + publish projected-quota guards, deterministic batch MAX_* accounting, `scripts/smoke-media.mjs` (12 checks) · v1.2.0: Part 3 implemented — media upload zone (drag-drop / click / Ctrl+V paste), magic-byte sniff + canvas compression, 10-image / 5-attachment limits, per-item progress + ✓/⚠ rows, inline thumbnail/file-icon grid with reorder/remove, storage quota guard, `ImageGallery` in `PostCard` (1–9 FB-style layout), `Lightbox` modal (keyboard nav / thumbnails / zoom), attachment cards with icon-by-extension + View + Download, `addPost()` carries `imageUrls[]`/`attachments[]` through to feed, seeds upgraded to `seeded.v8` with rendered SVG demo images |
| **Owner** | Project owner |
| **Purpose** | Post তৈরির সম্পূর্ণ Workflow + UI + Validation + Security নির্ধারণ — Feed বানানোর পর user কীভাবে পোস্ট করবে, সেটা ঠিক করা। |
| **Precedence** | `RuleOfThisWev.md` > `Done/00_Master_Project_Specification.md` > `Done/01_Project.md` > `Done/03_Authentication.md` > `Done/04_Database.md` > `Done/05_Roles.md` > `Done/06_Facebook_Feed.md` > this file |
| **Related documents** | [`Done/02_UI_Design_System.md`](02_UI_Design_System.md), [`Done/03_Authentication.md`](03_Authentication.md), [`Done/04_Database.md`](04_Database.md), [`Done/05_Roles.md`](05_Roles.md), [`Done/06_Facebook_Feed.md`](06_Facebook_Feed.md), [`Done/08_Rich_Text_Editor.md`](08_Rich_Text_Editor.md), [`Done/09_Visibility.md`](09_Visibility.md), [`Done/10_Comments.md`](10_Comments.md), [`Done/13_Search.md`](13_Search.md) |
| **Code source of truth** | `src/pages/CreatePost.tsx` (composer + edit mode) · `src/lib/demo-store.ts` (`addPost`, `postStore`) · `src/components/layout/AppShell.tsx` (nav + bottom bar) · `src/types/index.ts` (`Post`, `Visibility`) · `src/lib/drafts.ts` (draft registry) · `src/lib/media.ts` + `src/lib/upload-registry.ts` (validation/dedup/sniff) · `src/lib/validation.ts` · `src/lib/rate-limit.ts` · `src/lib/activity-labels.ts` |
| **Historical record** | [`Done/007_Post_Creation_Raw_Chat.md`](007_Post_Creation_Raw_Chat.md) — the raw planning chat this document was distilled from. Preserved, not a source of truth. |

---

# Purpose

এই Document পুরো Create Post System-এর Complete Specification।

এখানে শুধু editor নয় — Post তৈরির **পুরো workflow** নির্ধারণ করা হবে: Create flow → Validation → Draft system (✅ demo, registry-backed) → Preview (✅ demo) → Publish (✅) → **Upload (✅ demo)** → Visibility/Audience selector (✅) → Error handling (✅) → Success flow (✅/demo)।

**Scope boundary:** এই doc শুধু Post Creation module নিয়ে; Feed layout/behavior (`06_Facebook_Feed.md`), Rich Text toolbar/sanitization (`08_Rich_Text_Editor.md`), Comments (`10_Comments.md`) — সব নিজস্ব doc-এ।

Legend: **✅** implemented (demo mode) · **🟡** partial · **⏳** planned (canon spec, not built) · **📦** future/roadmap

---

# Document Map

**Part A — Foundation (01–08)**
[A01 Document Information](#document-information) · [A02 Purpose](#purpose) · [A03 Philosophy](#a03-post-creation-philosophy) · [A04 Create Post Flow](#a04-create-post-flow) · [A05 Create Post UI](#a05-create-post-ui) · [A06 Modal vs Page](#a06-create-post-modal-vs-page) · [A07 Required Fields](#a07-required-fields) · [A08 Optional Fields](#a08-optional-fields)

**Part B — Content (09–16)**
[B01 Title Rules](#b01-title-rules) · [B02 Description Rules](#b02-description-rules) · [B03 Rich Text Integration](#b03-rich-text-integration) · [B04 Categories](#b04-categories) · [B05 Tags](#b05-tags) · [B06 Mentions/Emojis/Templates](#b06-mentions--emojis--templates)

**Part C — Media & Upload (17–23)**
[C01 Image Upload](#c01-image-upload) · [C02 Attachment Upload](#c02-attachment-upload) · [C03 File Validation](#c03-file-validation) · [C04 Upload Progress](#c04-upload-progress) · [C05 Image Preview](#c05-image-preview) · [C06 Attachment Preview](#c06-attachment-preview) · [C07 Media Management](#c07-media-management)

**Part D — Publishing (24–31)**
[D01 Visibility Selector](#d01-visibility-selector) · [D02 Admin Audience Selector](#d02-admin-audience-selector) · [D03 Draft System](#d03-draft-system) · [D04 Autosave & Recovery](#d04-autosave--recovery) · [D05 Preview Post](#d05-preview-post) · [D06 Publish Flow](#d06-publish-flow) · [D07 Scheduling (future)](#d07-scheduling-future) · [D08 Post Status](#d08-post-status)

**Part E — Validation & Security (32–39)**
[E01 Validation Rules](#e01-validation-rules) · [E02 Ownership](#e02-ownership) · [E03 Permissions](#e03-permissions) · [E04 Rate Limiting](#e04-rate-limiting) · [E05 Spam Protection](#e05-spam-protection) · [E06 HTML Sanitization](#e06-html-sanitization) · [E07 Upload Security](#e07-upload-security) · [E08 Error Handling](#e08-error-handling)

**Part F — Integration (40–46)**
[F01 Database Integration](#f01-database-integration) · [F02 Feed Integration](#f02-feed-integration) · [F03 Notification Integration](#f03-notification-integration) · [F04 Activity Logs](#f04-activity-logs) · [F05 Analytics (future)](#f05-analytics-future) · [F06 Deviations from the raw chat](#f06-deviations-from-the-raw-chat) · [F07 Acceptance Criteria](#f07-acceptance-criteria) · [F08 Related Documents](#f08-related-documents)

---

# Current Implementation (2026-11-15)

**Demo mode.** The composer runs entirely on `localStorage` (`src/lib/demo-store.ts`); Supabase prepared but unused. The migration is written + PGlite-tested but **not applied**.

| Area | Status |
| --- | --- |
| Route `/create` — `RequireAuth` guard | ✅ implemented (`App.tsx`) |
| Composer — full-page (not modal); avatar + role badge + context label ("নতুন ওয়ার্ক প্ল্যান" / "পোস্ট সম্পাদনা") | ✅ implemented (`CreatePost.tsx`) |
| Title input — plain text, trim, maxLength=150 (spec), ≥5 chars, clear error + **character counter** + **autoFocus** | ✅ implemented |
| Body — plain-text `<Textarea>`, maxLength=2000, ≥15 chars; **character counter**; **emoji picker** (`components/ui/EmojiPicker.tsx`: searchable popover, 9 groups, recent via localStorage, Escape/outside-click close); **rich HTML not yet** | 🟡 partial (editor = 08_Rich_Text_Editor.md) |
| Visibility select — `public` / `private` (+ admin-only `admin_only` / `paid_students` / `users` for admins; `adminOnly` filter) | ✅ implemented |
| Audience Selector — admin-only, hidden from non-admins (UI + RLS in migration) | ✅ implemented |
| Category — **searchable combobox** (`components/ui/CategoryPicker.tsx`): spec §12 list with icons + fixed colors, search filter, **"+ নতুন ক্যাটাগরি"** (any new name renders with hash-derived color/icon), store categories merged in | ✅ implemented |
| Tags — comma-separated → **chips with × removal**, **autocomplete suggestions** from store, dedupe (case-insensitive), max **10** (spec), ≤30 chars each | ✅ implemented |
| Templates — **"টেমপ্লেট" dropdown in composer header** — 8 default templates from spec (Daily Plan, Study Plan, Freelancing Goal, Weekly Target, Monthly Progress, Meeting Notes, Project Update, Learning Summary); applies title/body/category/tags; overwrite confirmation modal | ✅ implemented |
| Draft system — **multi-draft registry (`btl.drafts`, v1.3.0)** + **My Drafts page at `/drafts`** (preview/edit/publish/delete) + sidebar Create badge + profile link + **autosave (1.2 s, 🟡/🟢/🔴 status + Retry)** + recovery banner ("আগের অসমাপ্ত পোস্ট" + সব ড্রাফ্ট) | ✅ implemented |
| Preview — **"প্রিভিউ" modal renders live `PostCard`** preview of in-progress post (title/body/tags/visibility) — read-only, inert actions | ✅ implemented |
| Edit mode — `?edit=<id>` — prefill, 403/404 ErrorStates, `editedAt` stamp → "Edited" indicator on card | ✅ implemented (2026-11-14) |
| Submit — `addPost()` helper stamps id/author/time/counters; **admin posts broadcast "নতুন ঘোষণা" to all approved accounts** | ✅ implemented (2026-11-14) |
| Validation — title ≥5, body ≥15, visibility valid, unknown fields rejected; `role="alert"` error banner | ✅ implemented |
| Edit API — owner/admin only; soft-deleted posts blocked from editing; likes/counts/flags preserved | ✅ implemented |
| Draft system / autosave / preview / scheduling UI | ✅ registry-based drafts + autosave + publish (2026-11-15) · ⏳ DB-backed `posts.status='draft'`; ⏳ scheduling |
| **Upload zone** — drop-zone card (click to browse · drag-and-drop · **Ctrl+V paste**) · per-file validate (extension + MIME + size ≤ image 10 MB / attachment 5 MB) · **magic-byte sniff** · **canvas compression** (1600 px, JPEG q0.72) · canvas thumb 320 px | ✅ implemented (`src/lib/media.ts`) |
| **Media grid** — thumbnail/file-icon + name · size · MIME · animated progress bar · ✓ ready / ⚠ error rows · **reorder ↑↓** · × remove · storage quota guard (~4.2 MB localStorage) | ✅ implemented |
| **Feed rendering** — `PostCard` renders **image gallery** (1/2/3/4/5–9 spec layout) + click → **`Lightbox`** (`components/ui/Lightbox.tsx`: arrows, keyboard, thumbnail strip, zoom toggle, Escape); **attachment cards** with icon-by-extension + View (new tab) + Download + "demo metadata" chip for seeds without data URL | ✅ implemented |
| **Publish media persistence** — `imageUrls[]` / `attachments[]` flow composer → `addPost()` → demo store → feed card | ✅ implemented |
| Sanitizer (HTML) | ✅ implemented (whitelist — `src/lib/sanitize.ts`, v1.6.1 / 08 Part 2 — sanitizes on write + at render) |
| Smoke tests for create flow | ✅ `smoke-media.mjs` 17/17 · `smoke-drafts.mjs` 10/10 · `smoke-security.mjs` 9/9 · `smoke-flows.mjs` · `smoke-manage.mjs` · `smoke-announce.mjs` |

---

# Part A — Foundation

---

## A03 Post Creation Philosophy

Post creation এখানে **একটি Goal/Learning Progress-এর public commitment** — plan-নামের একটি post শুধু "update" নয়; এটি accountability-এর হাতিয়ার।

- **Productivity First** — post লেখা হালকা রাখো; friction <৯০ সেকেন্ড হওয়া উচিত।
- **Privacy First** — user সবসময় জানবে কে দেখবে (Public/Private/audience)।
- **Simple · Clean · Modern · Professional · Responsive · Fast · Secure · Scalable**।
- **Not a clone of Facebook** — এই composer, card, lane, badge; সব BTL Connect-এর work-planning context-এ।

---

## A04 Create Post Flow

```text
LOGIN → /feed → Create Post Box → /create
   ↓
Fill title (≥5) → body (≥15) → [images ✅] → [attachments ✅]
   ↓
Select visibility (public / private / audience*)   (*admin only)
   ↓
[Preview ✅] → Publish
   ↓
posts store updated → [feed refreshes] → [announce broadcast to approved members]* (admin only)
```

Variants (implemented):

- **Edit flow** — `/create?edit=<id>` — same form prefilled; Save → `editedAt` stamp → feed deep-link `?post=<id>` with flash. **403** for non-owners/admins and for soft-deleted posts; **404** if id missing.
- **Cancel** — goes back to `/feed` (or `?post=<id>` in edit mode). No destructive action without confirmation (delete is a ⋮-menu confirm on the card, not here).
- **Validation failure** — `role="alert"` banner lists the first error (title or body); no partial writes possible.
- **Success** — navigate to `/feed` (or `/feed?post=<id>` for edits). No toast system; the feed's notice banner covers it.

---

## A05 Create Post UI

Implemented layout (`/create`):

```text
┌─ back link ("← ফিডে ফিরে যাও") ──────────────┐
│  Header — Avatar · Name · Role Badge · Context label │
├────────────────────────────────────────────────┤
│  শিরোনাম   [title input, maxLength 150]        │
│  বর্ণনা     [textarea, min-h-40, maxLength 2000]      │
│  ┌──────────────┬──────────────┐             │
│  │ কে দেখতে পাবে │ ক্যাটাগরি     │             │
│  │ (select)      │ (combobox — icons) │           │
│  └──────────────┴──────────────┘             │
│  ট্যাগ (ঐচ্ছিক) [chip input, autocomplete]    │
│  ⓘ একই পোস্টারে ফিরে আসবে — demo note        │
│  [✕ error, role=alert if any]                │
│  নির্বাচিত: {visibility}   🟢 Saved (autosave → draft registry)   [বাতিল] [পোস্ট করো]│
└───────────────────────────────────────────────┘
```

Principles — Minimal · Clean · Readable · Consistent · Responsive (single-column mobile, 2-col grid for visibility/category on `sm+`) · Professional · Bengali-first microcopy with English tech terms.

---

## A06 Create Post Modal vs Page

| Mode | Status | Notes |
| --- | --- | --- |
| **Full-page** (`/create`, dedicated route) | ✅ implemented (current) | Composer with form submit + redirect; works on all devices |
| Modal dialog | ⏳ spec preserved | Raw chat proposed "Desktop: Modal OR Page; Mobile: Full page" — canon keeps **page everywhere** (simpler nav, deep-linkable, no focus-trap complexity in v1) |

**Decision (documented):** single full-page composer; a future modal variant can reuse the same form component (extract `ComposerForm` when and if that ships).

---

## A07 Required Fields

| Field | Rule | Implementation |
| --- | --- | --- |
| Title | Required; min 5 chars; trimmed; plain text (no HTML); max 150 chars (`maxLength`) | ✅ |
| Body / Description | Required; min 15 chars; rich HTML (08 Part 2, v1.6.1); `maxLength` 2000 on the text projection (`htmlToPlainText`) | ✅ |
| Visibility | Required; one of `public` / `private` (+ `admin_only` / `paid_students` / `users` for admins) | ✅ default `public` |
| Author / Role / Created / id | Server-stamped (uuid, auth.uid()) | ✅ (demo: client-side stamp; DB: trigger-stamped `created_at`) |
| Created timestamp | `createdAt: new Date().toISOString()` at submit | ✅ |

Empty title → `role="alert"` error: "শিরোনাম কমপক্ষে ৫ অক্ষরের হতে হবে।" · Empty body → "বর্ণনা কমপক্ষে ১৫ অক্ষরের হতে হবে।" — both block the submit; no partial writes.

---

## A08 Optional Fields

| Field | Status | Notes |
| --- | --- | --- |
| Category | ✅ implemented | Searchable combobox (spec §12 list + icons + hash-derived colors for new names); not admin-managed yet (⏳ admin CMS → 14_Admin_CMS.md) |
| Tags | ✅ implemented | Chip-style input — Enter/comma adds, × removes, Backspace-on-empty removes last, dedupe case-insensitive, autocomplete from store, max **10** (spec), 30-char each |
| Images | ✅ implemented (demo) | Spec max 10/post — Part C (sniff-enforced since 2026-11-15 hardening) |
| Attachments | ✅ implemented (demo) | Spec max 5 files; demo cap ≤5 MB each (spec 25 MB target — localStorage limit) — Part C |
| Cover/Thumbnail | 📦 future | |
| Mentions | 📦 future | @username with notification fan-out (12_Notifications.md) |
| Emojis | 📦 future | Unicode emojis work natively in v1 |
| Polls/Checklists/Schedule/AI | 📦 future | |

---

# Part B — Content

---

## B01 Title Rules

- Required, plain text (no HTML/markdown), Unicode-friendly (Bangla + English mixed fine), trimmed before validation.
- Length: **min 5**, **recommended 20–80**, **max 150** (implemented v1.1.0, aligned to spec — see F06 #1).
- No line breaks (`<input>` single line — physically impossible to embed).
- No script/style injection possible in plain text (rendered via `<h2>` — browser escapes entities by default).
- Duplicate title detection — ✅ (shared validator: normalized title within 24h → hard block; v1.4.0).
- Placeholder (current): `যেমন: আজকের স্টাডি প্ল্যান — Day 43`.

---

## B02 Description Rules

- Required, **min 15** chars (implemented); spec min 1 — canon requires the higher floor (F06).
- **Rich HTML body** (08 Part 2, v1.6.1) — editor emits sanitized markup (`h1–h6`, lists, quote, code, `a[href]` only); plain-text bodies keep the existing render path with search highlights; HTML bodies render via `sanitizeRichHtml()` in `PostCard` (defense in depth — the composer sanitizes on write too).
- Rich HTML after `08_Rich_Text_Editor.md` lands (mandatory sanitizer — E06).
- Auto-save of body draft — ✅ (registry-backed autosave, v1.3.0 — see [D04](#d04-autosave--recovery)).
- Placeholder: `কী প্ল্যান করেছো, কী শিখলে, কী বাকি রইলো...`
- 2000-char cap aligns with DB constraint (04 §B06 future `length ≤ 5000` headroom).

---

## B03 Rich Text Integration

| Aspect | Canon |
| --- | --- |
| Integration point | Editor lives in 08_Rich_Text_Editor.md; composer embeds the editor component when available |
| Expected HTML input | Sanitized server-side; sanitizer is **mandatory** for `content` (Postgres store) |
| Render in feed | Safe HTML via sanitizer (DOMPurify or Postgres `strip_tags` on write) |
| Today | Rich HTML (08 Part 2, v1.6.1) — whitelist sanitizer on write + at render; plain-text bodies keep the highlighted-search fast path (no markup → plain rendering) |
| Integration rule | Composer never renders raw HTML; feed renders editor output only through the sanitizer |

---

## B04 Categories

- **One category per post** (implemented; single `category` string column in `Post` type).
- **Searchable combobox** with spec §12 icon+color list (📚 Learning · 💼 Freelancing · 💻 Programming · 🎨 Graphic Design · 📈 Digital Marketing · 🎥 Video Editing · 🤖 AI Tools · 🎯 Goals · 📅 Daily Plan · 📝 Notes) plus store-derived values; search filters live; **"+ নতুন ক্যাটাগরি"** creates any new name with hash-derived color/icon.
- Admin-managed category registry (create/edit/hide/delete) — ✅ demo (`/admin/cms` — Part-03 v1.5.0: custom registry + bulk rename/delete, 2026-11-15) · ⏳ hide/delete at scale, server-side slugs (14_Admin_CMS.md §categories).
- Filter effect: `?cat=<name>` chip in feed filters posts to that category (06 §C01) — verified.
- Icons + color badges ✅ implemented (composer + preview; feed cards still render plain text).

---

## B05 Tags

- Chip-style input: Enter/comma adds, Backspace-on-empty removes last, × per chip removes; dedupe case-insensitive; trim; `#` strip; ≤10 per post; ≤30 chars per tag.
- Autocomplete: all tags from demo store surface as suggestions when typing; click (or Enter/click) to add.
- Tag chips render on cards; click → `/feed?tag=<tag>` (06 §C01).
- Trending/suggested/analytics — 📦 future.

---

## B06 Mentions · Emojis · Templates

| Feature | Status |
| --- | --- |
| @mentions | 📦 future — needs notification fan-out + user picker; lives in 12_Notifications.md scope |
| Emoji picker | ✅ implemented — `components/ui/EmojiPicker.tsx`: searchable popover, 9 groups (😀/❤️/👍/🎯/📚/💻/🌍/🚀), recent via localStorage, Escape/outside-click close; inserts at end of the **body** field (the field with the smile button) |
| Templates ("Daily Plan", "Study Plan", …) | ✅ implemented — "টেমপ্লেট" menu in composer header (8 templates); applies title/body/category/tags; overwrite confirmation modal if fields are non-empty |

---

# Part C — Media & Upload

*Status: implemented in the demo build (localStorage) — production target is Supabase Storage + `post_images`/`attachments` migration v1.1 (written, not applied). Hardened 2026-11-15: magic-byte sniff is enforced (not decorative), AVIF brand check, image-side storage-quota guard, projected-quota publish gate, and a repeatable `scripts/smoke-media.mjs` suite.*

---

## C01 Image Upload

**Implemented (demo):**

- **Formats:** JPG · JPEG · PNG · WEBP · GIF · AVIF (SVG rejected — unsafe inline; rasterized alternatives required).
- **Count:** max **10** per post (`MAX_IMAGES`); attachments max **5** (`MAX_ATTACHMENTS`).
- **Methods:** file picker · **drag-and-drop onto the composer drop zone** · **paste from clipboard (Ctrl+V)** — all three working.
- **Pipeline (browser, demo):** File → `validateFile()` (extension + MIME) → **magic-byte sniff — enforced** (`sniffImageMagic` for PNG/JPEG/GIF/WebP/AVIF; mismatch or unreadable bytes rejects the item) → **canvas compression** (max 1600 px, JPEG q0.72) → **canvas thumbnail** (320 px) → data-URI store (localStorage).
- **Seed data:** post-1 seeds 2 SVG demo images (atom + kanban), post-4 seeds 1 terminal screenshot SVG — gallery renders in feed via `PostCard`.
- **Storage:** localStorage (`btl.*`), ~5 MB cap; ~4.2 MB warns and blocks new additions (`localStorageUsageBytes`) — enforced on the image path too (pre-check + post-compression projected check; GIFs bypass compression so they get an accurate byte count), and again as a projected-quota gate at publish time. **This is a demo limit; Supabase Storage remains the production target** (migration unapplied).
- **Alt text / dimensions** ✅ (v1.6.0) — per-image alt capture in the composer (index-aligned `imageAlts[]` on `Post`), rendered in feed gallery + Lightbox; restores through edit mode and the draft registry; falls back to `ছবি N`. Per-image **dimensions** (intrinsic probe) remain ⏳.

**Spec remainder:** AVIF/HEIC ingest · camera capture (mobile) · progressive/incremental upload · real Storage bucket + `post_images` rows via migration v1.1.

---

## C02 Attachment Upload

**Implemented (demo):**

- **Formats:** PDF · DOC · DOCX · XLS · XLSX · PPT · PPTX · TXT · CSV · ZIP · RAR · JSON · MD.
- **Limit:** max **5** attachments (`MAX_ATTACHMENTS`), each **≤ 5 MB** (`MAX_ATTACHMENT_BYTES`); demo cap because of localStorage (spec default 25 MB is a project setting target).
- **Pipeline:** File → `validateFile()` (extension + MIME + size) → data-URI read → list item with icon (PDF/DOC/TXT/CSV→FileText; ZIP/RAR→FileArchive) · name · size · **View/Download** anchor buttons (`target="_blank"` for view, `download=` for save).
- **Seed:** post-3 carries `editor-release-notes.pdf` (metadata-only, renders a "demo metadata" chip).
- **Storage:** localStorage data URIs (demo); Supabase Storage targets 04 §B15 (`attachments` bucket, signed URLs, 15-min TTL) — migration unapplied.

**Spec remainder:** DOC/XLS/PPT preview (via Office Online) ⏳ · virus scan 📦 · dedup by content hash ✅ (v1.4.0 — device-wide FNV-1a registry, advisory chip) · signed URLs ⏳ · quota enforcement ⏳.

---

## C03 File Validation

**Implemented (demo):**

- **Extension whitelist** for both images and attachments (`IMAGE_EXTENSIONS`, `ATTACHMENT_EXTENSIONS`); unknown extensions rejected (`.exe`, `.sh`, `.bat`, `.js` never enter the set).
- **MIME + extension** cross-check against known lists (`IMAGE_MIME`).
- **Size caps:** image ≤ 10 MB, attachment ≤ 5 MB.
- **Minimum size check:** empty file (0 B) rejected; sub-4-byte images rejected.
- **Magic-byte sniff** (`sniffImageMagic`) for PNG / JPEG / GIF / WebP / AVIF — enforced at runtime: sniff failure marks the item `⚠` and blocks publish (validation runs before compression). AVIF requires the `ftyp` box **and** `avif`/`avis` major brand (a renamed MP4 no longer passes).
- **Compression integrity** (`compressImage` → canvas `drawImage` → data URL) *is* the decompression test — corrupt images fail loudly.
- **Errors** surface inline (`⚠ {message}`) on the specific item, with a re-upload path.

**Spec remainder ⏳:** content-hash dedup ✅ (v1.4.0) · EXIF strip for photos (privacy — GPS!) · SVG rasterize-then-strip (spec's SVG support) · executable blocklist beyond extension · virus scan 📦 · attachment magic-byte sniff ✅ (v1.6.0 — PDF/ZIP/RAR/7Z header verification, mismatch rejected before upload).

---

## C04 Upload Progress

**Implemented (demo):** per-item progress bar inside each media list item (`progress` 0→100 driven by the async pipeline: 20 → 45 (after magic-byte sniff) → 78 (after compression) → 100 (after thumbnail)). Status chip flips from `processing` (animated bar) → `✓ প্রস্তুত` (green) or `⚠ {error}` (red, blocks publish). All processing is local; there is deliberately **no fake network time** — the pipeline genuinely compresses then stores.

**Spec remainder ⏳:** cancel (abort) button — today cancel = × remove per item · **retry ✅ (v1.6.0, error items get a "আবার চেষ্টা করো" button that re-runs the exact pipeline)** · aggregate/total progress · concurrent-limit queue · real XHR upload progress when Supabase Storage lands (Phase 3).

---

## C05 Image Preview

**Implemented (demo):**

- **Composer grid** — each item renders as a 64 px thumbnail with name · size · MIME · progress / ✓ / ⚠ · **drag-reorder** via ↑/↓ buttons · **remove** (×). Reorder is honoured at publish (order = state order).
- **Feed card gallery** (`ImageGallery` in `PostCard`) — 1 (full-width) · 2 (2-col) · 3 (1 big + 2 stacked, Facebook-style) · 4 (2×2) · 5–9 (3-col grid with **+N** overlay on the last tile).
- **Lightbox** (`components/ui/Lightbox.tsx`) — opens on any gallery image click; full-screen dark backdrop · prev/next arrows (keyboard ←/→) · thumbnail strip with active ring · **zoom toggle** (fit ↔ natural) · Escape / × / backdrop click to close · `aria-label="ইমেজ ভিউয়ার"`.
- **Publish gate** — any item stuck in `processing`/`error` blocks the submit button with an inline `role="alert"` message; user must clear or fix red items first.

**Spec remainder ⏳:** drag-and-drop reorder with full pointer events (HTML5 drag) · replace image in-place · crop tool (library) · rotate · client-side image annotation 📦.

## C06 Attachment Preview

**Implemented (demo):**

- **Icon by extension** — PDF · DOC · DOCX · XLS · XLSX · PPT · PPTX · TXT · CSV · JSON · MD → `FileText`; ZIP · RAR · 7z → `FileArchive`; unknown → generic file icon.
- **Inline card** in composer list AND in the feed card — shows name (truncated) · size (`formatBytes`) · MIME · ✓/⚠ status.
- **Actions** — inline **View** (`target="_blank"` to data-URI, PDFs/docs render in a new tab) and **Download** (`download=` attribute).
- **Metadata-only demo chip** — seeds without data URL (post-3's PDF) render a "demo metadata" badge instead of dead buttons.

**Spec remainder ⏳:** PDF thumbnail preview (PDF.js) · inline doc viewer (Office Online embed) · open-in-Google-Docs 📦 · download audit log.

---

## C07 Media Management

**Implemented (demo):**

- Uploaded media lives **inline in the draft registry** (`btl.drafts[].media[]` via `src/lib/drafts.ts`) — dragged/pasted/picked files are compressed client-side and stored as data-URIs inside the draft; autosaved every 1.2 s; recovered on remount (and across `?draft=<id>` sessions); removed on publish (publish consumes the draft).
- **Reorder** — ↑/↓ buttons on each item (order is honoured in feed gallery + preview modal).
- **Remove** — × per item (invalid/error rows included, no confirmation needed).
- **Storage accounting** — `localStorageUsageBytes()` guards additions; ~4.2 MB threshold blocks new files with a friendly notice (demo-only limit).
- **Preview parity** — feed card gallery + composer preview modal both render the same `ImageGallery`.

**Spec remainder ⏳:** `media_library` central registry (04 §B18) · global orphan cleanup · per-user quota · `supabase` Storage bucket + RLS-backed object-level policies · signed URLs for attachments · per-file audit.

---

# Part D — Publishing

*Status: implemented in the demo build (2026-11-15) — see [D03](#d03-draft-system)/[D04](#d04-autosave--recovery) (draft registry, My Drafts, visible autosave) and each section below. Scheduling (D07) remains 📦 spec-only. Real `posts.status='draft'` rows + `published_at` stamps wait for migration v1.1.*

---

## D01 Visibility Selector

**Implemented:**

| Option | Who can set | Who can see | Notes |
| --- | --- | --- | --- |
| `public` | all approved roles | all approved members (+ future Guest) | ✅ default |
| `private` | all approved roles | same-role members + author + admin | ✅ own-role semantics per `can_view_post()` |
| `admin_only` | admin | admin | ✅ adminOnly option (hidden from non-admins) |
| `paid_students` | admin | paid_student role + admin | ✅ adminOnly option |
| `users` | admin | user role + admin | ✅ adminOnly option |

- Non-admins never see `admin_only`/`paid_students`/`users` options — the select's options are filtered client-side (`adminOnly` flag) **and** RLS rejects those visibility values from non-admin inserts (migration).
- DB-level enum (`post_visibility`, 04 §B02) carries the same five values; `can_view_post()` implements the identical matrix.
- Icon beside submit button reflects selected value (Globe2 / Lock / Users).

---

## D02 Admin Audience Selector

Same control as D01 — the constraint is only *who may pick*: admin. Two-layer enforcement: UI filter + RLS `posts_insert_own` CHECK (`visibility NOT IN ('admin_only','paid_students','users') OR is_admin()`). Paid Student and User never see these options (never disabled — simply not rendered).

---

## D03 Draft System

**Implemented (demo, v1.3.0 — multi-draft registry):** drafts are first-class records (`src/lib/drafts.ts`, key `btl.drafts`) — each with `id`, `authorId`, `authorName`, `authorRole`, title, body, tags[], category, visibility, media[] (data-URI), createdAt/updatedAt. **"আমার ড্রাফ্ট" page at `/drafts`**: card list with live counts, relative updated-time, visibility/category/tags, thumbnail strip, **পূর্বরূপ** (inert `PostCard` preview), **এডিট** (`/create?draft=<id>` — owner + admin guard, 404/403 error states), **পোস্ট করো** (direct one-click publish — validation still enforced ≥5/≥15; invalid drafts stay put with an explanatory notice), and **মুছে ফেলো** (confirmation modal → `draft_deleted` audit event). Owner + admin see a draft; non-owners get 403. Sidebar badge on "Create Post" (own-draft count); profile card links to `/drafts` (own count). Publish **consumes** the draft (registry removal is silent — feed is the record). Feed/search/notifications never surface drafts (separate store).

**Legacy migration:** the v1.2.1 single-slot `btl.composer-draft` key is migrated into the registry once (owner = current user) on first load; the old key is removed.

**Spec remainder (⏳, DB-backed):** draft rows as `posts.status='draft'` in one table; server-side validation + `published_at` stamp; 24 h expiry eviction; cross-device sync via DB.

---

## D04 Autosave & Recovery

**Implemented (demo, v1.3.0 — registry-backed):** every field change (debounced 1.2 s) → **upsert into the `btl.drafts` registry** (shared with D03) — composer footer shows the live status badge: 🟡 **Saving…** → 🟢 **Saved** (+ relative time of last save) · 🔴 **Save failed** with an inline **Retry** button. On composer mount for a new post with drafts → banner "⚠️ আগের অসমাপ্ত পোস্ট পাওয়া গেছে — [title snippet]" with **[ফিরিয়ে আনো]** (restores the latest own draft — composer switches to `?draft=<id>`-less session mode bound to that draft) and **[সব ড্রাফ্ট]** (→ `/drafts`). Consumed on publish. Tags survive the round-trip (stored as array).

**Spec remainder ⏳:** 24 h expiry eviction; draft sharing/preview links 📦; DB-backed sync across devices.

---

## D05 Preview Post

**Implemented (demo):** footer **"প্রিভিউ"** button opens a `Modal` rendering the live `PostCard` for the in-progress state (title, body, visibility, tags, created-at placeholder) — exact fidelity with the published card; buttons inert (no actions wired); empty title/body render as "(শিরোনাম লেখা হয়নি)"/"(বর্ণনা লেখা হয়নি)". Edit-mode buttons apply the "আপডেট করো" path semantics.

**Spec remainder ⏳:** Ctrl/Cmd+P shortcut; preview with real media grid (v1.1); share-draft-preview link 📦.

---

## D06 Publish Flow

**Implemented (demo):**

1. Click **পোস্ট করো** → validation pass (title ≥5, body ≥15; media must be `ready`)
2. `addPost()` → uuid, author, timestamps, counters = 0, store insert (`[post, ...list]`)
3. **Every publish** → `post_published` SecurityEvent written to the audit trail (activity log; member + admin alike — v1.5.0 · media count + visibility in the detail)
4. **Admin broadcast:** every other approved account gets an unread "নতুন ঘোষণা" notification (`addPost` — see 06 §F04/F03; `announcementBroadcast` toggle off in `/admin/cms` disables fan-out)
5. Composer removes the session draft from the registry (publish consumes it) — no orphan drafts
6. `navigate('/feed')` — feed re-reads store; new post appears (newest-first lane), flash-on-insert (`?post=<id>`) for edit/draft-publish paths

**Spec extras (⏳):** draft publish from DB rows (`status='draft'` → `published` + `published_at`); scheduled publish (D07).

---

## D07 Scheduling (Future)

Publish at future time → `scheduled_at` timestamp; background job publishes when due; "Scheduled Posts" admin filter reads it; `post_status` gains `scheduled` enum value via migration ⏳. **Spec only — not built.**

---

## D08 Post Status

**Implemented (demo, v1.3.0):** the demo keeps the canon orthogonal design — `deletedAt` (soft delete + admin restore via 🗑 filter), `isPinned`, `isFeatured`, `isArchived`, per-user hidden (🙈), `editedAt` (Edited indicator). Feed badges render **📌 Pinned · ⭐ Featured · 📦 Archived · 🗑 Deleted · 🙈 লুকানো · Edited**. Composer session status surfaces through the draft registry (D03/D04) rather than a `posts.status` column. Draft/Deleted/Hidden are never "published" to the feed by construction.

**Spec remainder ⏳:** explicit `posts.status` enum (`draft` · `published` · `archived` — `hidden`/`locked`/`under_review` still 📦), DB trigger stamps, admin-only "Under Review" queue. **Scheduled** remains 📦 future-only (no migration yet).

---

# Part E — Validation & Security

*Status: implemented in the demo build (2026-11-15, v1.4.0) — shared validator (`src/lib/validation.ts`) powers both publish paths (composer + `/drafts`), rate limiting (`src/lib/rate-limit.ts`), upload dedup (`src/lib/upload-registry.ts`), spam-ish heuristics (warnings) + duplicate-post hard block + audit logging. Server-side layers remain pending (migration v1.1 unapplied) — see each section.*

---

## E01 Validation Rules

| Level | Rule | Implementation |
| --- | --- | --- |
| Presence | Title/body non-empty | ✅ (trimmed, shared validator) |
| Length | Title ≥5 (maxLength 150) · Body ≥15 (maxLength 2000) | ✅ shared validator (both publish paths) |
| Type | Title plain text · body rich HTML (sanitized — `sanitizeRichHtml`) | ✅ |
| Enum | `visibility` ∈ 5-value set; unknown values rejected | ✅ shared validator |
| HTML injection | Title plain; body rich HTML — whitelist sanitizer on write + at render; `containsHtmlLike` warning kept for the title only | ✅ |
| Whitespace-only | Rejected by trim + length checks | ✅ |
| Zero-width chars | Invisible format chars flagged | ✅ warning (spec §36 "Hidden Characters") |
| Tags | ≤10, ≤30 chars each, trimmed | ✅ shared validator |
| Duplicate | Same author + normalized title within 24h | ✅ **hard block** + `publish_blocked` audit |
| Rate limiting | 8 posts/hour/user · 20 comments/hour/user | ✅ demo (`btl.rate-limits`, sliding window) |
| Large-emoji / caps / URL-density / keyword abuse | Advisory | ✅ warnings only (spec §36) |
| Server (target) | DB CHECK constraints `(length(btrim(title)) > 0)`, `(length(btrim(content)) > 0)` · `posts_title_not_blank` · `posts_content_not_blank` | migration ready, unapplied |

**Validation result states:** *Valid* (publish proceeds) · *Warning* (advisory inline `role="status"`, never blocks) · *Error* (returns to composer with `role="alert"` + reason) · *Blocked* (duplicate post / rate limit — publish refused + `publish_blocked` / `rate_limited` SecurityEvent).

---

## E02 Ownership

Create: `author_id = auth.uid()` (trigger/RPC enforces server-side — demo client stamp is convenience, not trust). Edit: owner or admin (composer edit mode — 403/404 `ErrorState`s verified). Delete: owner or admin (soft delete + admin restore in 🗑 filter; UI confirmation required). Pin/feature/archive: admin only. Drafts: owner + admin only (`?draft=<id>` 403-guarded; `/drafts` scoped; admin sees all with owner badge).

---

## E03 Permissions

Create & publish — any approved role (admin/paid_student/user). Audience selection — admin only (5 options; non-admins never see the three audience values). Edit/delete — owner or admin. Pin/feature/archive/restore — admin only. Suspend/reactivate — admin (all actions audit-logged). Permission priority `system → role → ownership → visibility → status` unchanged; UI enforces client-side, RLS written (`posts_insert_own`, `posts_update_own`…) + PGlite-tested — live enforcement pending migration v1.1.

## E04 Rate Limiting

**Demo (2026-11-15, v1.4.0):** sliding-window limiter in `src/lib/rate-limit.ts` (`btl.rate-limits`, localStorage) — **8 posts/hour/user** and **20 comments/hour/user**; exceeded → composer/drafts/comment box blocks with cooldown (`Xm পর চেষ্টা করো`) and writes `rate_limited` SecurityEvent. Composer edits of own posts don't consume quota.

**Spec remainder (server-side):** registration/login/search 10/min · create 5/min · comment 30/min · like 100/min · upload 20/min · report 10/min · adaptive/AI rate limit 📦 — real enforcement requires the server (migration v1.1) + trusted config; client store is attacker-controlled.

## E05 Spam Protection

**Implemented (demo, v1.4.0):**
- **Duplicate content** — same author + normalized title (NFKC, punctuation-stripped, case-folded) within 24h → publish **blocked**; `publish_blocked` audit event.
- **Duplicate uploads** — FNV-1a content hash per file; previously-seen hash → amber 🔁 "আগে আপলোড করা" chip on the media row + notice (advisory, non-blocking).
- **Spam-ish heuristics (warnings, non-blocking):** excessive emoji · ≥3 URLs (link-density) · ALL-CAPS title · repeated characters (a×6+) · zero-width characters · suspicious keyword list.
- **Audit:** blocked attempts → SecurityEvent (`publish_blocked`, `rate_limited`) visible in `/admin/security/audit`.

**Spec remainder (📦 future):** shadow-ban on repeated 🚩 reports · AI spam score / toxic content · auto-hide · admin review queue integration. Today: manual 🚩 queue exists at `/admin/reports` (Part-03 canon) — an admin resolves reports with a mandatory ≥10-char audit note.

---

## E06 HTML Sanitization

**Today:** body is rich HTML — the whitelist sanitizer (`sanitizeRichHtml`) runs on **write** (composer + `/drafts` publish) and again on **render** (`PostCard`). `<script/iframe/object/form/…>` and `<a javascript:>` are rejected; event handlers and non-allowlisted attributes are stripped; unknown elements are unwrapped keeping their text. `stripZeroWidthChars` is applied at the editor boundary. Title remains plain text — `containsHtmlLike(title)` keeps its zero-digit advisory.

**08 doc will bring editor** with mandatory whitelist sanitizer (server + client double-check) before anything reaches the `content` column — DOMPurify-class: headings/bold/italic/underline/lists/quote/hr/links/images/code allowed; `script/iframe/embed/object/form/style/on*` blocked.

---

## E07 Upload Security

**Implemented (demo, v1.2.1 + v1.4.0):**
- Authentication required (composer behind `RequireAuth`) ✅ · ownership (posts owned by author; admin override) ✅
- Extension whitelist (images: jpg/jpeg/png/webp/gif/avif · attachments: pdf/doc/docx/xls/xlsx/ppt/pptx/txt/csv/zip/rar/json/md) ✅
- MIME + extension cross-check ✅ · **magic-byte sniff enforced** ✅ (PNG/JPEG/GIF/WebP/AVIF with brand check — corrupt files rejected, publish blocked) · 0-byte + sub-4-byte rejection ✅
- Executables never enter the whitelist (.exe/.sh/.bat/.js) ✅ · SVG rejected (unsafe inline) ✅
- Size caps (image ≤10 MB, attachment ≤5 MB demo; 25 MB spec target) ✅ · count caps (10 images/5 attachments per post) ✅ · localStorage quota guard ✅ · attachments cannot be backdoored via data-URI View (target=_blank, `rel="noreferrer"`) ✅
- Duplicate-upload detection via FNV-1a content hash (`src/lib/upload-registry.ts`) ✅

**Spec remainder (⏳):** EXIF/GPS strip (canvas re-encode currently drops most EXIF for JPEGs; not guaranteed for GIF/AVIF) · SVG rasterize-then-strip · virus scan 📦 · Storage RLS mirror (bucket policies in migration, unapplied) · private bucket + signed URLs (public KYC bucket forbidden by design — spec's "Private Bucket Support" pending) · content-hash dedup **per post** (registry is device-wide, advisory-only).

---

## E08 Error Handling

Implemented pattern (composer):

- Validation failure → inline `role="alert"` banner (`text-danger`) with the first error; focus moves to the field.
- Edit-not-found → `ErrorState` 404 card (`/create?edit=<bogus>`) with "ফিডে ফিরে যাও" CTA.
- Edit-forbidden → `ErrorState` 403 card (not owner/admin, or soft-deleted) with CTA back to the post.
- Submit failure (demo throw unlikely) → submit handler returns silently; user keeps input (no data loss).
- Publish/Redirect: `/create` → `/feed` always via `navigate()` — never a blank page.
- **Non-blocking outcomes surface as a `role="status"` notice banner** that auto-dismisses (~2.6 s): "খসড়া সেভ হয়েছে।" · "টেমপ্লেট লাগানো হয়েছে।" · "এই ট্যাগ আগেই আছে।" · "সর্বোচ্চ ১০টি ট্যাগ।" · "পূর্বরূপ বন্ধ।" · advisory spam warnings ("⚠ …" from the shared validator — never blocks publish).
- **Blocked publishes** → inline `role="alert"` with the first validator error (e.g. duplicate within 24h) + `publish_blocked` SecurityEvent; **rate limit** → amber alert with cooldown + `rate_limited` event. Comment box blocks likewise (20/hr) with the same pattern.
- **Recovery options**: existing composer (`Retry` for failed autosave · `Save Draft` · edit · reload — data persists in the draft registry on every change) · inline validation guidance (title/body minimums, duplicate reason, spam hints).
- **Logging**: user-visible (`role="status"` notices, inline alerts) · admin audit (`/admin/security/audit` — `publish_blocked`/`rate_limited`/moderation events) · no PII in any log.

**Spec remainder ⏳:** toast system with stacking/undo; retry on network failure (Supabase phase); unsaved-changes warning on composer exit (`beforeunload` + in-app guard).

---

# Part F — Integration

*Status: implemented in the demo build (2026-11-15, v1.5.0) — post lifecycle events are audit-logged end-to-end (composer + drafts + feed), member "আমার Activity" card renders own log, all admin-side surfaces exist. Server DB integration (F01) is written + PGlite-tested but the migration remains unapplied — demo mode persists to localStorage.*

---

## F01 Database Integration

Migration v1.0.0 (`202611140001_initial_schema.sql`) carries the full composer target:

- `posts` — `author_id` FK→`profiles`, `title`, `slug` (nullable), `content`, `excerpt`, `visibility` enum (5 values), `status` enum (`draft`/`published`/`archived`), `is_pinned`/`is_featured` CHECK-gated to `published`, `allow_comments`/`allow_reactions`, trigger-maintained `like_count`/`comment_count`, `published_at`, soft-delete columns, audit `*_by`.
- `posts_feed_idx` (partial, `status='published'`) · `posts_author_idx` · `posts_visibility_idx` (04 §B21).
- `can_view_post()` — audience matrix identical to D01/D02 (same five visibility values, same private-by-role semantics).
- Audit columns server-stamped via `set_audit_fields()` — client cannot spoof `author_id`/`updated_by`.
- Composer writes land as `posts` INSERT — RLS `posts_insert_own` rejects audience escalation and self-pin; counter triggers sync counts.
- Draft path (D03) is already representable in the current schema (`status='draft'`) — no migration needed for the draft UI itself.

**Demo reality:** `btl.*` localStorage keys; atomicity is best-effort (post+notifications are separate writes; failures don't roll back — documented). Server transaction semantics (single row + notification insert in one RPC with exception handling) are written and PGlite-tested (16/16); production atomicity arrives with the migration.

**Spec remainder (⏳):** `post_images` / `attachments` tables (v1.1) · `activity_logs` table as a dedicated 4-part (id/user_id/action/resource/resource_id) object — today `SecurityEvent` carries the same information · `saved_posts` rows · DB-enforced CHECK constraints.

**Soft delete integration** ✅ — post soft delete retains media + all events (restore works, 🗑 Deleted filter); admin media removal is an intentional hard delete (documented, §E07 remainder).

---

## F02 Feed Integration

Composer → feed contract (all implemented today):

1. Publish → post prepend in store → `/feed` re-reads on mount — newest-first, no duplicate render (single source of truth), deep-link `?post=<id>` flashes then renders.
2. Admin post → announce broadcast (F03) → every approved inbox gets an unread "নতুন ঘোষণা" (toggleable via `/admin/cms`).
3. Edited post → deep-link `?post=<id>` flash (2.6 s).
4. Tags/category → `#tag` chips → `/feed?tag=` and `?cat=` filters work immediately; role/visibility/tag/category/sort/q= URL-synced.
5. Images/attachments → FB-style gallery + Lightbox / attachment card (View/Download) — 06 §B07–B08.
6. Sorting lane: Pinned → Featured → Newest (canon) with multi-select AND-filters.
7. Lazy loading (PAGE_SIZE=6, IntersectionObserver + fallback) + pinned/deleted restore.

---

## F03 Notification Integration

Events implemented today:

- **Admin announce broadcast** — `addPost()` for admin publishes fans out to every other approved account (toggleable via `/admin/cms → অ্যাডমিন ব্রডকাস্ট`). `smoke-announce.mjs` PASS.
- **Comment → post author** — commenting notifies the owner (bell badge + `/notifications`). `smoke-search.mjs` PASS.
- **Verification / approval / security / deletion notices** — user-targeted notifications with unread badge.
- **Post published** — *not a notification* (admin posts announce; member posts log only — canon deferral per 06 §F04 noise-control).
- **Mention (`@user`)** — 📦 future (12_Notifications). **Reaction added** — 📦 future (deferred for spam/batching, same canon call as 11_Likes). **Reply added** — 📦 future (no reply model yet). **Saved post** — 📦 future.
- **Draft/private** never notify ✅ by construction.

**Spec remainder (⏳):** push/email/SMS channels · mention fan-out · like-fanout batching · retention windows.

---

## F04 Activity Logs

**Implemented (demo, v1.5.0):** every meaningful composer action writes a `SecurityEvent` (append-only — never modified, never deleted; audit-ready for all roles):

| Action | Where visible | Actor |
| --- | --- | --- |
| `post_published` (member + admin; media count + visibility in detail) | `/admin/security/audit` (all) · `/profile` → **আমার Activity** (own) | anyone |
| `post_edited` (title · visibility · tags count) | same | owner/admin |
| `draft_saved` (explicit button only — autosave never logs, by design) | same | owner/admin |
| `draft_deleted` · `post_published`/`post_edited` via draft publish | same | owner/admin |
| `pin_post` / `unpin_post` · `feature_post` / `unfeature_post` · `archive_post` / `unarchive_post` · `delete_post` / `restore_post` | same | admin (or owner for delete/restore) |
| `publish_blocked` · `rate_limited` · `report_resolved` / `report_dismissed` · tag/category renames · media removal · setting changes | same | admin/user as applicable |

- **User → own logs**: `/profile` → **আমার Activity** card (last 8 own events, read-only, relative time). ✅ spec "Visibility: Own Logs".
- **Admin → all logs**: `/admin/security/audit` (tone filter + search) · per-user view `/admin/users/:userId/audit`. ✅ spec "Admin: All Logs".
- **Retention**: append-only events; soft-delete never erases history; `audit_snapshots` in migration verifies admin-reads-only policies (PGlite PASS). IP/device/browser fields — 📦 future (not in demo).

**Spec remainder (⏳):** dedicated `activity_logs` table with (log_id/user_id/action/resource/resource_id) shape — today `SecurityEvent` carries the same information with less ceremony; export/SIEM hook.

---

## F05 Analytics (Future — partially available in demo)

- **Admin analytics**: `/admin/analytics` (Part-03 canon) — real-record stats: approved users · posts · likes · comments · open reports · storage, 14-day posts bar chart, role/visibility distribution, top tags/categories, engagement averages. ✅ exists.
- **Spec remainder (⏳)**: post-level **views counter** (no `view_count` column in migration yet; would need `activity_logs` aggregation or a new table) · per-post insights panel in admin ⏳ · user-level post analytics (best time, engagement score) 📦 future · AI analytics 📦.
- **Today:** all views = localStorage demo counters (likes/comments/saved); no view tracking exists anywhere in the product (documented gap, not a bug).

---

## F06 Deviations from the raw chat

| # | Raw chat | Canon / reality |
| --- | --- | --- |
| 1 | Title 5–**150** chars | **Implemented maxLength 150** (2026-11-15, aligned to spec) — was 120 in v1.0.0 |
| 2 | Description min **1** | Implemented min **15** — canon requires substantive content (boilerplate risk of 1-char posts) |
| 3 | Tags max **10** / 30 chars | **Implemented max 10**, 30-char/entry (2026-11-15, aligned to spec) — was 5 in v1.0.0 |
| 4 | Desktop **Modal / Mobile page** | Single full-page `/create` everywhere (canon decision; modal-ready via future `ComposerForm` extraction) |
| 5 | Draft system, autosave, preview | **Implemented 2026-11-15 (v1.3.0)** — multi-draft registry (`btl.drafts`), `/drafts` page (continue/preview/publish/delete + audit), registry-backed autosave with visible status (🟡/🟢/🔴 + Retry), composer recovery banner, publish consumes drafts; post_published audit for all roles (v1.5.0); DB-backed `posts.status='draft'` rows + 24 h eviction ⏳ |
| 6 | Image/Attachment upload, validation, progress, preview | **Implemented 2026-11-15** (Part 3 pass) — client-side validate → sniff (enforced) → canvas-compress → data-URI store; 1–9 feed gallery + Lightbox; attachment card with View/Download. Real `post_images`/`attachments` Storage rows still ⏳ (v1.1 migration, not applied). Hardening: magic-byte sniff now actually rejects (was computed-then-ignored), AVIF `avif`/`avis` major-brand check, image-path quota guard, publish-time projected-quota gate, batch-limit counters use validateFile's own classification (`scripts/smoke-media.mjs`, 12 checks) |
| 7 | Category dropdown (admin-managed) | **Searchable combobox with icons + colors** ✅ (spec §12 list + free-form "+ নতুন ক্যাটাগরি"); admin registry ⏳ |
| 8 | Success toast | Implemented as navigation to `/feed` + flash-on-insert (`?post=<id>`) plus `role="status"` notice banner for save-draft/template/tag outcomes |
| 9 | Notification on every publish | Canon: **admin announce broadcast only** (06 §F04); member posts don't fan out today |
| 10 | Rich-text editor expected | **Implemented in demo (08 Parts 1–2, v1.6.1)** — `RichTextEditor` (Toolbar H1–H6/Bold/Italic/Underline/Strike/Lists/Quote/Code/HR/Alignment/Undo-Redo), whitelist sanitizer on write + render (`sanitizeRichHtml`); title stays plain text |
| 11 | "Best Time Learn" branding in raw chat | Current canon brand: **BTL Connect** (Connect • Learn • Share • Grow) |
| 12 | Mentions @user, Emoji picker, Templates, Cover image | Emoji picker ✅ + Templates ✅ (2026-11-15) · mentions/cover 📦 future |
| 13 | Consent to delete unsaved composer on Cancel | Canon: Cancel navigates back without wiping; autosave persists to `localStorage` (recovery banner on remount) ✅ |
| 14 | "Notify triggered" for member posts | Deferred deliberately (noise control); revisit in 12_Notifications realtime pass |
| 15 | Rate limiting + duplicate detection (2026-11-15, v1.4.0) | **Implemented in demo** — sliding-window limiter (8 posts/h/user · 20 comments/h/user, localStorage), composer/drafts/comment paths wired; duplicate-post hard block (normalized title, 24h) + `publish_blocked`/`rate_limited` audit; spam heuristics warnings; real sliding windows belong to the server (migration v1.1 + edge config) ⏳ |
| 16 | Activity logs everywhere (2026-11-15, v1.5.0) | **Implemented in demo** — `post_published` (all roles, media count + visibility) · `post_edited` · `draft_saved` · member **আমার Activity** card on `/profile` (own log) alongside admin `/admin/security/audit` (all logs) · retention append-only, soft-delete never erases · per-user audit view shared with Part-03 |
| 17 | Alt text · attachment magic bytes · media retry (2026-11-15, v1.6.0) | **Implemented in demo** — per-image alt capture (`imageAlts[]`, a11y, restores through edit + draft restore + feed/Lightbox) · PDF/ZIP/RAR/7Z magic-byte verification on attachments (mismatch rejected — sniff mismatch) · **retry button** on error media items (re-runs the exact pipeline; `sourceFile` kept in-session) · stale doc lines swept (⏳/📦 corrected to reality) |
| 18 | Rich HTML body (2026-11-15, v1.6.1→v1.7.0) | **Implemented in demo** — `RichTextEditor` (08 Parts 1–2): Toolbar H1–H6/Bold/Italic/Underline/Strikethrough/Alignment/Lists/Quote/Code/HR/Undo-Redo/**Text Color**/**Background Highlight**/**Font Size**; body is rich HTML; **whitelist sanitizer on write + at render** (`sanitizeRichHtml`) including an inline-style allowlist (`color/background-color/font-size/text-align/font-weight` only); title stays plain text; plain-text bodies keep the highlighted-search fast path (marked markup → `containsRichMarkup` branch in `PostCard`) |

Everything not listed remains aspirational.

---

## F07 Acceptance Criteria

| Criterion | Status (2026-11-15) |
| --- | --- |
| `/create` behind auth; composer reachable from feed quick actions | ✅ |
| Title/body required with real minimums (≥5/≥15) | ✅ |
| Visibility select (public/private + admin audiences), non-admin exclusion | ✅ |
| Audience escalation blocked in UI **and** RLS | ✅ (UI + `posts_insert_own` with-check; migration unapplied live) |
| Category combobox (search + icons + colors + "+ নতুন ক্যাটাগরি") | ✅ |
| Tags — chips + suggestions + Enter/comma add + Backspace remove + ≤10 | ✅ |
| Title character counter + autoFocus | ✅ |
| Edit mode (`?edit=`) with prefill + 403/404 guards + `editedAt` + card "Edited" | ✅ |
| Templates dropdown (8 templates + overwrite confirm) | ✅ |
| Emoji picker (search + groups + recent) | ✅ |
| Draft save (explicit button + autosave 1.2 s debounce) | ✅ |
| Draft recovery (banner + restore/discard) | ✅ |
| Preview modal (live `PostCard` render) | ✅ |
| Admin announce broadcast on publish | ✅ (`smoke-announce.mjs`) |
| Create → feed propagation | ✅ (`smoke-flows.mjs` CREATE POST) |
| Build ✅ · lint ✅ (0 errors) · all smoke suites ✅ | ✅ 2026-11-15 |
| Feed propagation of compose tags to `?tag=` | ✅ (06 §C01) |
| Image upload — drag-drop/click/paste · magic-byte sniff · canvas compress · preview grid · feed gallery + Lightbox | ✅ demo |
| Attachment upload — ≤5 files · extension/MIME/size whitelist · icon-by-ext card · View/Download | ✅ demo |
| Upload progress — per-item animated progress bar + ✓/⚠ status | ✅ demo |
| Upload pipeline — magic-byte sniff enforced · corrupt .png blocked · publish gate · `smoke-media.mjs` | ✅ 2026-11-15 (17 checks PASS) |
| Activity log — post lifecycle events (publish/edit/draft-save/delete/restore/pin/feature/archive) | ✅ 2026-11-15 (v1.5.0) |
| Per-image alt text (a11y, all render paths) | ✅ 2026-11-15 (v1.6.0) |
| Attachment magic-byte verification (PDF/ZIP/RAR/7Z) | ✅ 2026-11-15 (v1.6.0) |
| Media retry on error items | ✅ 2026-11-15 (v1.6.0) — `smoke-media.mjs` 17 checks |
| Rich HTML body (08 Parts 1–2, v1.7.0) | ✅ — `RichTextEditor` (incl. text color · highlight · font size) · `smoke-editor.mjs` 13/13 |
| Own-log view for members (`/profile` → আমার Activity) | ✅ 2026-11-15 (v1.5.0) |
| `post_images`/`attachments` Storage rows + dedicated `activity_logs` table | ⏳ migration v1.1 |
| Draft system — registry + `/drafts` (continue/preview/publish/delete + confirm + audit) · sidebar & profile entry points · publish consumes draft | ✅ 2026-11-15 (v1.3.0) — `smoke-drafts.mjs` 10/10 |
| Autosave — registry-backed, visible status (Saving…/Saved/Failed + Retry) | ✅ 2026-11-15 (v1.3.0) |
| HTML sanitization (after editor lands) | ⏳ (08 doc) |
| Rate limiting — slide-window demo (8 posts/h · 20 comments/h), cooldown UI, `rate_limited` audit | ✅ 2026-11-15 (v1.4.0) |
| Rate limiting (server) | ⏳ (migration/edge config) |
| Duplicate post detection (normalized title, 24h, hard block + audit) | ✅ 2026-11-15 (v1.4.0) — `smoke-security.mjs` |
| Spam heuristics (emoji/URL-density/caps/repeat/keyword/zero-width — warnings) | ✅ 2026-11-15 (v1.4.0) |
| Duplicate upload detection (FNV-1a content hash, amber chip) | ✅ 2026-11-15 (v1.4.0) |
| Unsaved-exit warning | ⏳ |
| Scheduling | 📦 future |

---

## F08 Related Documents

- [`Done/000_ChatgptWithMePlanProjectOverview.md`](000_ChatgptWithMePlanProjectOverview.md) — project map & status
- [`Done/02_UI_Design_System.md`](02_UI_Design_System.md) — tokens, inputs, buttons, cards
- [`Done/03_Authentication.md`](03_Authentication.md) — auth gate (login before composer)
- [`Done/04_Database.md`](04_Database.md) — `posts` schema, `post_visibility` enum, `can_view_post()`, RLS, `post_images`/`attachments` (B15), `media_library` (B18)
- [`Done/05_Roles.md`](05_Roles.md) — admin vs member composer rights
- [`Done/06_Facebook_Feed.md`](06_Facebook_Feed.md) — feed contract (lane order, badges, PostCard)
- [`Done/08_Rich_Text_Editor.md`](08_Rich_Text_Editor.md) — rich HTML (enabler for B02→B03)
- [`Done/09_Visibility.md`](09_Visibility.md) — visibility matrix implemented by `can_view_post()`
- [`Done/12_Notifications.md`](12_Notifications.md) — announce/reply/comment inbox federation
- [`Done/007_Post_Creation_Raw_Chat.md`](007_Post_Creation_Raw_Chat.md) — 📦 raw planning chat (historical, not a source of truth)

---

# End of Document

v1.7.0 — 2026-11-15. Doc 07 of the BTL Connect documentation series.
**07_Post_Creation.md is complete in the demo build** — Parts C (Media & Upload), D (Publishing), E (Validation & Security) and F (Integration) are implemented and verified (**14 smoke suites, all PASS**). Production claims remain gated on migration v1.1 (DB CHECK constraints live, real Storage buckets, `post_images`/`attachments`, realtime) — migration is written and PGlite-tested, **not yet applied**. Composer body is rich HTML (08 Parts 1–2) with the whitelist sanitizer on write + render; title remains plain text. Next canon step: complete `08_Rich_Text_Editor.md` (Part 3 — embeds & hyperlinks).

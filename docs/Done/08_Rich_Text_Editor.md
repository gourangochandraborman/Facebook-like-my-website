`08_Rich_Text_Editor.md`-কে `07_Post_Creation.md`-এর মতোই Modular রাখা সবচেয়ে ভালো হবে।

কারণ এটি পুরো Project-এর সবচেয়ে বড় Core Module-গুলোর একটি। পরে শুধু **Create Post** নয়, **Comments**, **Admin CMS**, **Profile Bio**, **Announcements**, **Course Description**, **Notes**, **Assignments**—সব জায়গায় একই Editor Reusable Component হিসেবে ব্যবহার করা যাবে।

---

````md
📘 08_Rich_Text_Editor.md

Status: 🟢 Complete (spec v1.0) — Parts 1–6 (Editor Foundation · Toolbar & Formatting · Media & Links · HTML Output & Security · User Experience · Integration, Performance & Future AI) implemented in the demo build (2026-11-15)

Version: 1.0 (Demo build: v0.7.0)

Priority: Critical

Module: Rich Text Editor

---

# Implementation Status (2026-11-15, v0.7.0 — Parts 1–6 complete per spec)

**Implemented in the demo build** — `src/components/ui/RichTextEditor.tsx`:

- **Part 1 (Foundation, v0.1.0)** — reusable controlled editor (`value`/`onChange`/`maxLength`/`placeholder`/`autoFocus`/`id`) — **sticky** Toolbar (top · responsive · horizontally scrollable · Bengali `aria-label`s) · Content Area (`#body`, `contenteditable`) · Footer status (char counter · word counter · reading time @200 wpm). Spec-conformance fixes:
  - **Sticky toolbar** (spec §06 · position: top / sticky / responsive / scrollable).
  - **H4/H5/H6** added — toolbar covers the full H1…**H6** range; `.btl-rich` typography extended for h4/h5/h6.
  - **Paste-time sanitization** — `onPaste` strips hostile `script/iframe/…` before the editor DOM ever sees them.
  - **Anchor sanitizer fix** — safe `href`+`target=_blank`+`rel=noopener noreferrer` now preserved; `javascript:` dropped.
- **Part 2 (Toolbar & Formatting, v0.2.0)** — `contenteditable` editing surface: **History** (Undo / Redo, browser-native) · **Headings** H1–H6 · **Emphasis** (Bold / Italic / Underline / Strikethrough) · **Alignment** (Left / Center / Right / Justify) · **Lists** (Bullet / Numbered) · **Blocks** (Quote · Code Block · Inline Code · Horizontal Rule). Buttons `onMouseDown preventDefault` — selection survives.
- **Part 2 spec-completion (v0.4.0)** — the spec's Part 2 "Complete" items were actually **Text Color · Background Color · Font Size** (Font **Family** stays Future per the spec's own marker; **Checklist** stays Future):
  - **Text Color** — 8 swatches (blue · red · green · yellow · teal · violet · pink · bright) + **Remove text color**. Applies via `execCommand('foreColor')` with `styleWithCSS` (produces `<span style="color: rgb(…); …">`).
  - **Highlight** — 6 pastels (yellow · mint · rose · blue · violet · teal) + **Remove highlight** (`hiliteColor('transparent')`).
  - **Font Size** — Small / Normal / Medium / Large / **Extra Large** (`execCommand('fontSize', 1|3|4|5|6)`).
  - **Sanitizer upgraded**: `<span>` with a strict inline-style whitelist — colour (`color/background-color/background`, hex / rgb / safe-named / `transparent`) · `font-size` (keyword set + `10–28 px`) · `text-align` (left/right/center/justify) · `font-weight` (`bold|normal|600|700`). Everything else in `style` is stripped; `<a>` stays href-safe. Verified end-to-end: occurrences styled via the toolbar survive **write → store → feed render** intact (`.btl-rich` wrapper; `<span style="color: rgb(216, 180, 254); background-color: rgb(254, 240, 138); font-size: xx-large;">`).
- **Part 3 (Media & Links, v0.4.x — built as part of the composer pass)** — Image embed (`onInsertImage` pipeline — validate · compress · insert `<img>` at caret) · File attachment (`onAddAttachment` — post-level attachment cards) · Hyperlink (popover — safe `href` + forced `target=_blank rel=noopener noreferrer` · edit/remove) · Emoji picker. Marked done 2026-11-15; see `smoke-media.mjs` (stale suite repaired — selector now targets the media drop-zone input, was matching the editor's inline image picker).
- **Part 4 (HTML Output & Security, v0.5.0)** — spec §36–§45 wired end-to-end:
  - **§38 Attributes** — global allowlist on **every** allowed element: `class` **app-namespaced `btl-*` tokens only** (arbitrary utility classes would let pasted markup paint an overlay over the feed — UI-redress without script), `id` (strict `^[A-Za-z_][A-Za-z0-9_:.-]{0,63}$`), `title` (control chars stripped, ≤200), `lang` (BCP-47-ish), `dir` (`ltr|rtl|auto`). Link: safe `href` + forced `target`/`rel` + `title`. Image: safe `src` (`https?://…` or `data:image/(png|jpeg|gif|webp|avif)` — `data:image/svg+xml` deliberately **not** allowed in body-images), `alt` ≤200, `width`/`height` integers 1–2000, forced `loading="lazy"`, `title`.
  - **§39 Sanitization hardened** — `sanitizeRichHtml` v2: comments (`<!--…-->`, incl. `<!--[if mso]>`) stripped · NUL bytes stripped · **empty-element pruning** (nested fixpoint post-order — empty `<span>/<p>/<div>/<li>/…` disappear; `<br>/<hr>/<img>` kept) · **tracking-pixel drop** (a `≤2×2` `<img>` is removed) · **structure validation gate** (serialized output re-parsed; any surviving active-content element demotes the payload to text-only) · `svg`/`math` now drop-with-content. Allowed-tag set unchanged (§37 ✔).
  - **§40 Paste Rules** — three modes in the toolbar (নতুন "পেস্ট মোড" group, cycles): **Keep Formatting** (default — sanitize + normalize; Word/Docs junk unwraps/prunes) · **Remove Formatting** (`stripFormattingHtml` — block structure (p/ul/ol/li/h1–h6/blockquote/pre/hr/img) kept, every inline formatting element + all attributes stripped) · **Paste as Plain Text** (raw text, line breaks → `<br>`). **`Ctrl/Cmd+Shift+V`** forces plain text for a single paste regardless of mode. Paste-as-Markdown conversion is **not** implemented (§40 "Smart Paste / AI Formatting" stay Future) — Markdown pasted as text inserts as plain text.
  - **§41 Clipboard Handling** — `onCopy`/`onCut` now serialize the live selection (`cloneContents`), run the sanitizer, and put **both** `text/html` (sanitized rich) and `text/plain` on the clipboard — selection copy, multi-block copy, lists/headings survive; hostile styles/events never leave the editor. Cut = same flavors + delete selection.
  - **§43 Safe Rendering** — single choke point: `src/components/ui/SafeHtml.tsx` (re-sanitizes at render); PostCard renders through it; the old inline `dangerouslySetInnerHTML` is gone from the feed. Comments/reaction paths are plain React-escaped text (no HTML). Visibility/role filtering happens before the card renders (feed-level, unchanged).
  - **§44 HTML Export** — `src/lib/html-export.ts`: `exportHtmlFragment` (sanitized fragment) · `exportHtmlDocument` (standalone HTML5 — UTF-8 meta · viewport · escaped `<title>` · semantic minimal responsive CSS · **no scripts**) · `exportPrintableHtml` (+`@page` A4 print CSS). Editor footer gets an **Export popover** (download icon, disabled when empty): HTML ডকুমেন্ট / HTML ফ্র্যাগমেন্ট / প্রিন্টযোগ্য HTML (hidden-iframe `srcdoc` → print dialog, no popup blockers). Filenames via `slugifyFilename(exportName)` (CreatePost passes the post title).
  - **§36 HTML Structure** — unchanged by design: `contenteditable → innerHTML → sanitize (write) → store → sanitize (render)`; HTML5 + UTF-8 everywhere; `.btl-rich` semantic typography remains the render contract.
  - **§37 Allowed Tags** — unchanged set (verified): h1–h6 · p · div · br · hr · strong · b · em · i · u · s · ul/ol/li · blockquote · pre · code · a · span · img.
  - **§42 XSS Protection** — client validation ✔ (sanitizer + `isSafeUrl`) · HTML sanitization ✔ · safe rendering ✔ (SafeHtml) · **database tripwire**: new `supabase/migrations/202611150001_rich_html_tripwire.sql` — `posts.content` / `comments.content` CHECK constraints rejecting active-content markup, inline `on*=` handlers and `javascript:`/`vbscript:` in href/src (markup-context only). **Written, NOT applied** (demo mode never reaches this database; apply with migration v1.1 when a live project links). Server-side (Edge Function) validation remains pending on a live project — the honest status line.
  - **§45 Markdown Export** — deliberately unimplemented (spec's own "Future" marker).
- **Part 5 (User Experience, v0.6.0)** — spec §46–§59 wired end-to-end:
  - **§46 Keyboard Shortcuts** — cross-platform handler in the editor (`Ctrl` Win/Linux · `Cmd` macOS): `B/I/U` bold/italic/underline · `Shift+S` strikethrough · `Shift+7/8` numbered/bullet list (layout-proof `event.code`) · `Alt+1/2/3` H1–H3 · `Shift+C` code block · `/` inline code · `K` link popover · `Enter` **Ctrl/Cmd+Enter → publish** (consumer-owned `onSubmitShortcut` — CreatePost extracts the exact `publish()` used by the form button) · `Esc` closes popovers · `Ctrl/Cmd+Z`/`Shift+Z`/`Y` native undo/redo · `Ctrl/Cmd+Shift+V` plain-paste (Part 4). `aria-keyshortcuts` on toolbar buttons (§56). Known browser reserves (documented, not fixable from the page): Chrome binds `Ctrl+Shift+S` to "Save As" and `Ctrl+Shift+C` to DevTools — both still work via preventDefault on the editing commands, and the toolbar buttons are unaffected.
  - **§47 Context Menu** — new `src/components/ui/EditorContextMenu.tsx`: right-click on the content surface (mouse position, viewport-clamped, `role="menu"`, Arrow/Home/End navigation, Enter/Space, Esc/outside-click close) with আনডু · রিডু · কাট · কপি · পেস্ট · ফরম্যাটিং ছাড়া পেস্ট · সব সিলেক্ট · বোল্ড · ইটালিক · আন্ডারলাইন · লিংক · ইমেজ + ইমোজি strip (recents from `btl.recent-emojis`). Paste items are best-effort — Chrome blocks programmatic `execCommand('paste')` (menu shows the shortcut hint instead).
  - **§48 Floating Toolbar** — appears above a non-collapsed selection (document `selectionchange` → rAF-throttled, clamped to the editor box): Bold · Italic · Underline · 5 color swatches + remove · Link (`Ctrl+K`) · Quote · Inline Code (`Ctrl+/`) · Emoji picker. `animate-fade-in`, `onMouseDown preventDefault` (selection survives), hides on collapse.
  - **§49 Slash Commands** — deliberately NOT implemented (spec's own "Future Feature" status; commands planned: /h1 /h2 /h3 /p /hr /image /link /code /quote /list /checklist /table /video /audio /emoji).
  - **§50 Placeholder** — placeholder now driven by `data-empty` (auto-hides while typing; Chrome's stray `<br>` no longer defeats the `:empty` rule). **Dynamic** localized defaults via `editorContext="post|comment|reply|announcement|course|bio"` (Bengali) — explicit `placeholder` prop always wins; CreatePost passes `editorContext="post"` (same rendered string).
  - **§51 Auto Save Integration** — composer-level, already live since Post-Creation Part 4 (1.2 s debounce → `btl.drafts` registry; Saving…/Saved/Failed + Retry; tracks `title/body/tags/category/visibility/media` — covers Typing · Image/Attachment Upload · Visibility Change · Title Change). "Offline Queue" remains Future per the spec.
  - **§52 Draft Integration** — already live: create · update · delete · restore · publish (`/drafts`, owner+admin visibility). "Duplicate Draft" remains Future per the spec.
  - **§53 Character Counter** — `current/max` kept; added **বাকি N** (remaining) figure when `maxLength` is set; `aria-invalid` flips when over the limit. "Per-field counter / live validation" remain Future per the spec.
  - **§54 Word Counter** — `src/lib/sanitize.ts` adds `paragraphCountOf()` (block-level count: p/h1–h6/li/blockquote/pre; plain text → double-newline split; ≥1 when non-empty). Footer now shows **N প্যারাগ্রাফ** alongside শব্দ/মিনিট. "Sentences / average word length" remain Future per the spec.
  - **§55 Reading Time** — already live (≈200 wpm); unchanged. "Language-aware" remains Future per the spec.
  - **§56 Accessibility (WCAG)** — `aria-keyshortcuts` on mapped controls · `aria-invalid` on the content surface when over limit · Esc closes popovers/menu · logical Tab order (native) · focus-visible styles already global · toolbar is `role="toolbar"` with Bengali group labels + `aria-pressed` on toggles · footer counters announced via `aria-live="polite"`. Hands-on WCAG audit + high-contrast mode remain NOT done (spec-listed, not yet scheduled — honest line).
  - **§57 Mobile Editor** — toolbar stays horizontally scrollable < md; buttons grow to `size-9` + `touch-manipulation` on small screens; sticky toolbar kept. "Bottom Action Sheet" remains unbuilt (documented).
  - **§58 Tablet Editor** — toolbar now **wraps into a two-row layout ≥ md** (`md:flex-wrap md:overflow-visible`) with split groups; two-row matrix + drag-and-drop already exists at the composer level (file drop zone).
  - **§59 Desktop Editor** — right-click menu ✔ · floating toolbar ✔ · keyboard shortcuts ✔ · full toolbar ✔. "Multi Window Editing / Split View / Live Preview" remain Future per the spec (Live Preview exists at the composer level since Post-Creation Part 2).
- **Part 6 (Integration, Performance & Future AI, v0.7.0)** — spec §60–§68 wired/honest-mapped:
  - **§60 Database Integration** — honest connected-table map (demo mode is localStorage; the real schema ships in `supabase/migrations/202611140001_initial_schema.sql`): `posts` ✔ (HTML in `content`; **tripwire** `posts_content_no_active_html` in the unapplied `202611150001_rich_html_tripwire.sql`) · `comments` ✔ (adjacency list — **no separate `comment_replies` table**; the spec's own `parent_id` design IS the reply mechanism; tripwire `comments_content_no_active_html` covers it; `test-schema` verifies RLS + parent-validation + counter 16/16) · `draft_posts` → demo: `btl.drafts` localStorage (no table; posts `status='draft'` in migration v1.1, unapplied) · `attachments` → demo: post-embedded (migration v1.1 unapplied) · `activity_logs` → demo: `security-events` JS store (publish_blocked/rate_limited/draft_deleted/media_removed/…); SQL carries `admin_logs` + `audit_snapshots` (11 tables, 34 policies ✔) · `notifications` ✔ (both stores) · `future_templates`/`future_ai_history` → future modules, don't exist. **Save flow** (Editor→Validation→Sanitize→Permission→Store) is live on BOTH rich surfaces (composer · replies), with sanitize on write *and* render.
  - **§61 Post Creation Integration** — complete since Parts 3–5 (title · description · media · visibility · audience · preview · publish · draft · validation, all through the shared editor). "Reusable Editor / Course Description / Lesson Editor / Blog Editor / CMS Pages" → future modules (none exist in this app).
  - **§62 Comments Integration** — **new**: comment composer is now the shared `RichTextEditor` in a new **`lightweight` mode** (History · Bold · Italic · Underline · Link · Emoji only · smaller min-height + `max-h-48` · footer reduced to char counter · `≤5000` via `htmlToPlainText` projection · `aria-invalid` over-limit · no export popover) — satisfies "Lightweight Mode · Fast Rendering · Mobile Optimized". **§62 Replies**: one-level threading via `Comment.parentId` (types + `addComment(parentId)` + store-level sanitize) — "উত্তর দাও" inline editor per top-level comment; **Admin Replies** use the same UI (admin badge); seeded admin reply `cmt-303` (`seeded.v9`). Reply count shown on the toggle button. Delete rules unchanged (own/admin).
  - **§63 Admin CMS Integration** — announcements flow through the same composer (admin post = announcement broadcast, verified by the historical `smoke-announce` suite + Part 4/5 runs) — there is no separate announcement editor (nothing to wire). `/admin/cms` itself is toggles/renames (not a rich-content surface). Course Content · Lessons · Blogs · Pages · FAQ · Policies · Email Templates · Notifications → modules don't exist yet (future).
  - **§64 Notification Integration** — event map (In App only; Email/Push/SMS future): **Comment Added** ✔ (owner notify, platform toggle honored) · **Reply Added** ✔ **NEW** — parent comment author gets "তোমার কমেন্টের উত্তর এসেছে" (self-replies and replier's own comments fire nothing) · **Post Published** — admin publish broadcasts to all approved users (the "Announcement" path); regular publishes notify nobody (no subscriber graph — documented) · **Draft Restored** — self-action; no notification (documented decision) · **Admin Announcement** ✔ · **Template Updated** — no templates system → future · **Mention** → future.
  - **§65 Performance Rules** — **React.lazy code splitting across all 24 routes** (Landing/Login stay eager); Suspense renders a branded boot splash (`RouteFallback`). **Main bundle 729.60 kB → 304.56 kB (gzip 195.66 → 94.00 kB)**; per-route chunks e.g. `CreatePost` 35.40 kB · `Feed` 28.70 kB. Already-live optimization: memoized PostCard/CommentSection with a single stable `onAction` dispatcher · debounced 1.2 s autosave · canvas image compression · search debounce. "Virtual Rendering" stays Future per the spec; "Editor Health / Performance Metrics" are NOT wired (no metrics infra in the demo — honest line).
  - **§66 Acceptance Criteria** — all items verified by the suite (see Evidence).
  - **§67 Related Documents** — traceability unchanged (08 depends on 00–07 + 09–13 canonical docs).
  - **§68 Future AI Features** — Future module; NOT built (spec's own Status marker).
- **06/08 Content Area** — same element id `#body`, placeholder via `data-placeholder`, `contenteditable`.
- **Theme** — dark (default); light/high-contrast future.

**Sanitization boundary (the honest version):**
- Composer writes HTML into state; **submit path and `/drafts` publish path both `sanitizeRichHtml()` before validation/persistence** (defense in depth).
- Feed (`PostCard`) renders the body through `sanitizeRichHtml()` again at render time (on top of the `containsRichMarkup()` branch — seeded plain-text posts keep the old `<Highlighted>` search path, rich posts render via the sanitized path with `.btl-rich` typography).
- Plain-text bodies also still pass through the old rendering path unchanged (seeds are all plain). `splitByQuery` highlights preserved there; rich posts do not highlight search terms in-place (documented trade-off).
- `sanitizeRichHtml` = whitelist-based (DOMParser):
  Allowed tags `h1–h6, p, div, br, hr, strong, b, em, i, u, s, ul, ol, li, blockquote, pre, code, a, span, img` (+ strict inline-style whitelist on `span`/`p`/`div`/`h1`–`h6`/`ul`/`ol`/`li`/`blockquote`/`pre`/`code`: `color`/`background`/`background-color` (hex/rgb/named `transparent`)/`font-size`/`text-align`/`font-weight` only).
  §38 global subset survives on all allowed elements: `class` (btl-* tokens only) · `id` (strict) · `title` (≤200, control chars stripped) · `lang` · `dir` — everything else removed (`on*` always stripped); `<a>` keeps `href` (safe protocols only), gets `target=_blank rel=noopener noreferrer`; `<img>` keeps safe `src`/`alt`/`width`/`height` + forced `loading="lazy"` (1×1/2×2 tracking pixels dropped); HTML comments never survive; empty elements pruned; output re-parsed as a final §39 structure gate (active content surviving → text-only fallback).
  Active-content elements (`script/style/iframe/form/meta/link/base/template/svg/math…`) are removed **with content**; unknown elements are unwrapped (text preserved).
- `htmlToPlainText` used by validator/counters/spam heuristics — text checks (min 15, max 2000 chars, duplicate detection, emoji ratio, caps ratio, URL count, zero-width) operate on the text projection.

**Honest mechanism decision (revised):** Part-1 kept a real `<textarea>`; Part 2 switches to `contenteditable` because the formatting engine now exists. Plain-text flows downstream are preserved by the `containsRichMarkup()` split at render time and `htmlToPlainText()` at validation time. `#body` id preserved so smoke suites keep resolving their target.

**Evidence:** `scripts/smoke-editor.mjs` — **13/13 PASS** (color + highlight + font size + alignment round-trip all verified through publish) · `scripts/smoke-editor-part4.mjs` — **23/23 PASS** (sanitizer v2 · §38/§39/§40/§41/§44 round-trips through the real page modules) · `scripts/smoke-editor-part5.mjs` — **23/23 PASS** (§46 shortcuts · §46 Ctrl+Enter publish round-trip · §47 context menu · §48 floating toolbar · §50 data-empty placeholder · §53/§54/§56 counters & aria-invalid — verified end-to-end in headless Chromium) · `scripts/smoke-editor-part6.mjs` — **10/10 PASS** (thread mounts on seeded admin-reply post · lightweight toolbar trim verified · rich comment round-trip renders through SafeHtml · inline reply submits nested · §64 "Reply Added" fires in `btl.notifications` · hostile comment neutralized · over-limit blocks submit) · `smoke-media.mjs` — **17/17 PASS** · `smoke-security.mjs` — **9/9 PASS** (same stale file-input selector fixed: was grabbing the editor's inline picker) · full regression — **14/14 suites re-run green** (smoke · flows · drafts 10/10 · comments (3× stable after lazy-route Suspense-wait fix) · search · responsive · security · media · manage · admin/CMS 13/13 · editor ×4) · build ✅ (**main chunk 729.60 → 304.56 kB; gzip 195.66 → 94.00 kB**) · lint ✅ (0 errors) · typecheck ✅ · `verify:sql` ✅ · `test:schema` 16/16 ✅. Round-trip verified in headless Chromium: toolbar → store → feed `PostCard` (via `SafeHtml`) `.btl-rich` wrapper renders `<span style="color: rgb(216, 180, 254); background-color: rgb(254, 240, 138); font-size: xx-large;">`.

**Explicitly NOT built yet:** HTML persistence in DB (migration v1.1 unapplied — posts are HTML in `content`, renders via sanitizer), server-side (Edge Function) sanitize enforcement (needs a live project; the §42 DB tripwire migration is written but not applied), light/high-contrast theme, mentions · hashtags · emoji-publish · table/video/audio · **slash commands** (§49 — spec's own Future marker; commands planned) · paste-as-Markdown ("Smart Paste / AI Formatting", §40 Future) · **Markdown export** (§45 — spec's own Future marker) · §51 offline queue · §52 duplicate draft · §53 per-field counter · §55 language-aware reading time · **high-contrast/WCAG audit** (§56 spec-listed; checklist items implemented, audit not run) · **mobile bottom action sheet** (§57) · **split-view / multi-window editing** (§59) · **AI features** (§68 — spec's own "Future Module" marker) · **admin CMS rich surfaces** (Course Content · Lessons · Blogs · Pages · FAQ · Policies · Email Templates — modules don't exist yet) · **notification delivery beyond In App** (Email/Push/SMS) · **"Template Updated" notification** (no templates system) · **virtual rendering** (§65) · **editor health metrics** (§65 — no metrics infra).

---

# Document Purpose

এই Document Best Time Learn Project-এর সম্পূর্ণ Rich Text Editor System-এর Architecture, UI, Security, HTML Output এবং Future Expansion নির্ধারণ করবে।

এটি Project-এর সকল Content Writing Module-এর জন্য একটি Common Reusable Editor হবে।

---

# Document Structure

## Part 1 — Editor Foundation

01 Document Information

02 Purpose

03 Editor Philosophy

04 Editor Goals

05 Editor Architecture

06 Editor Layout

07 Toolbar Overview

08 Content Area

---

## Part 2 — Toolbar & Formatting

09 Headings (H1–H6)

10 Paragraph

11 Bold

12 Italic

13 Underline

14 Strikethrough

15 Text Color

16 Background Color

17 Font Size

18 Font Family (Future)

19 Alignment

20 Lists

21 Checklist (Future)

22 Quote

23 Code Block

24 Inline Code

25 Horizontal Rule

26 Undo / Redo

---

## Part 3 — Media & Links

27 Image Embed

28 File Attachment

29 Hyperlink

30 Video Embed (Future)

31 Audio Embed (Future)

32 Table (Future)

33 Emoji

34 Mentions (Future)

35 Hashtags (Future)

---

## Part 4 — HTML Output & Security

36 HTML Structure

37 Allowed HTML Tags

38 Allowed Attributes

39 HTML Sanitization

40 Paste Rules

41 Clipboard Handling

42 XSS Protection

43 Safe Rendering

44 HTML Export

45 Markdown Export (Future)

---

## Part 5 — User Experience

46 Keyboard Shortcuts

47 Context Menu

48 Floating Toolbar

49 Slash Commands (Future)

50 Placeholder

51 Auto Save Integration

52 Draft Integration

53 Character Counter

54 Word Counter

55 Reading Time

56 Accessibility (WCAG)

57 Mobile Editor

58 Tablet Editor

59 Desktop Editor

---

## Part 6 — Integration & Future

60 Database Integration

61 Post Creation Integration

62 Comments Integration

63 Admin CMS Integration

64 Notification Integration

65 Performance Rules

66 Acceptance Criteria

67 Related Documents

68 Future AI Features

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

09_Visibility.md

---

# Development Notes

এই Editor Project-এর Single Source Rich Text Component হবে।

অর্থাৎ—

Create Post

Comments

Replies

Admin CMS

Course Description

Profile Bio

Announcements

Assignments

Documentation

সব Module একই Editor Component ব্যবহার করবে।

Duplicate Editor তৈরি করা যাবে না।

---

# Development Rules

✔ Reusable Component

✔ Modular Architecture

✔ Production Ready

✔ Secure HTML

✔ Responsive

✔ Accessible (WCAG)

✔ Mobile First

✔ Keyboard Friendly

✔ Future Ready

✔ AI Ready

---

# End of Outline
````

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
| ✅ Done (Parts 1–6 implemented) | `08_Rich_Text_Editor.md` |

----
---


#
#


# 📚 Documentation Progress
| Status         | Document                                                                                                                                                                                  |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ✅ Done         | `00_Master_Project_Specification.md`                                                                                                                                                      |
| ✅ Done         | `01_Project.md`                                                                                                                                                                           |
| ✅ Done         | `02_UI_Design_System.md`                                                                                                                                                                  |
| ✅ Done         | `03_Authentication.md`                                                                                                                                                                    |
| ✅ Done         | `04_Database.md`                                                                                                                                                                          |
| ✅ Done         | `05_Roles.md`                                                                                                                                                                             |
| ✅ Done         | `06_Facebook_Feed.md`                                                                                                                                                                     |
| ✅ Done         | `07_Post_Creation.md`                                                                                                                                                                     |
| ✅ Done (Parts 1–6 implemented, 2026-11-15) | `08_Rich_Text_Editor.md` (Parts 1–6 — `src/components/ui/RichTextEditor.tsx` (lightweight mode) · `src/components/ui/EditorContextMenu.tsx` · `src/components/ui/SafeHtml.tsx` · `src/components/feed/CommentSection.tsx` (replies) · `src/lib/sanitize.ts` · `src/lib/html-export.ts` · `src/App.tsx` (route code-splitting) · smoke-editor-part6 10/10)                                      |




# 📘 08_Rich_Text_Editor.md

# Part 1 — Editor Foundation

---

# 01 Document Information

## Document Name

Rich Text Editor System

---

## Module

Core Editor

---

## Version

1.0

---

## Status

Planning

---

## Priority

Critical

---

## Project

Best Time Learn

Facebook-Style Work Planning Platform

---

## Owner

Best Time Learn

---

## Category

Core UI Component

Reusable Module

---

## Related Documents

00_Master_Project_Specification.md

01_Project.md

02_UI_Design_System.md

03_Authentication.md

04_Database.md

05_Roles.md

06_Facebook_Feed.md

07_Post_Creation.md

09_Visibility.md

10_Comments.md

---

## Dependencies

Authentication

Database

Roles

Post Creation

Visibility

Storage

Notifications

Comments

Future CMS

---

# 02 Purpose

## Overview

Rich Text Editor হলো পুরো Project-এর সবচেয়ে গুরুত্বপূর্ণ UI Component।

Project-এর যেসব জায়গায় User লিখবে, সব জায়গায় এই একই Editor ব্যবহার হবে।

---

## Primary Objectives

✔ Professional Writing Experience

✔ Rich Formatting

✔ Secure HTML Output

✔ Responsive Design

✔ Reusable Component

✔ Keyboard Friendly

✔ Accessibility Support

✔ Production Ready

---

## Usage Modules

Create Post

Comments

Replies

Announcements

Course Description

Profile Bio

Assignments

Admin CMS

Documentation

Future Blog

Future Notes

---

## Business Goal

একটি Unified Writing Experience তৈরি করা।

Project-এর সব Content একই Standard অনুযায়ী তৈরি হবে।

---

# 03 Editor Philosophy

## Core Idea

এটি শুধুমাত্র একটি Textarea নয়।

এটি একটি Professional Content Authoring Platform।

---

## Design Philosophy

Minimal

Modern

Clean

Professional

Fast

Responsive

Accessible

Reusable

---

## Writing Experience

Distraction Free

Instant Formatting

Fast Editing

Keyboard Friendly

Simple Learning Curve

---

## Security First

সব HTML Output Sanitized হবে।

Unsafe Content কখনো Database-এ Save হবে না।

---

## Future Ready

Architecture এমন হবে যাতে ভবিষ্যতে—

AI Writing

Markdown

Templates

Collaboration

Version History

সহজে যুক্ত করা যায়।

---

# 04 Editor Goals

## User Goals

সহজে লেখা

Professional Formatting

Image Embed

File Attachment

Copy Paste Support

Mobile Editing

Fast Editing

---

## Technical Goals

Reusable Component

Modular Code

Secure HTML

Fast Rendering

Optimized Performance

Easy Maintenance

---

## Developer Goals

Single Editor Component

Shared Toolbar

Shared HTML Parser

Shared Validation

Shared Sanitization

Shared Configuration

---

## Future Goals

AI Writing Assistant

Grammar Check

Translate

Rewrite

Summarize

Smart Templates

Voice Typing

Live Collaboration

---

# 05 Editor Architecture

## Architecture Type

Component Based

Reusable

Modular

Production Ready

---

## High-Level Architecture

Editor UI

↓

Toolbar

↓

Content Area

↓

Formatting Engine

↓

HTML Generator

↓

Sanitizer

↓

Database

↓

Renderer

---

## Internal Components

Editor Container

Toolbar

Content Area

Selection Manager

Formatting Engine

History Manager

Clipboard Manager

Image Manager

Link Manager

Shortcut Manager

HTML Parser

Sanitizer

Preview Renderer

---

## Data Flow

User Input

↓

Editor State

↓

Formatting

↓

Generate HTML

↓

Sanitize HTML

↓

Validate

↓

Save Database

↓

Render Feed

---

## Architecture Principles

Loose Coupling

High Cohesion

Reusable

Scalable

Maintainable

Secure

---

# 06 Editor Layout

## Overall Layout

────────────────────────────

Toolbar

────────────────────────────

Content Area

────────────────────────────

Footer Status

────────────────────────────

---

## Layout Sections

Header

Toolbar

Editor Canvas

Media Area

Footer

---

## Header

Document Title (Optional)

Editor Status

Save Indicator

---

## Toolbar Position

Top

Sticky

Responsive

Scrollable (Mobile)

---

## Content Area

Rich Text Canvas

Editable Region

Auto Expand

Placeholder

Cursor Tracking

---

## Footer

Character Counter

Word Counter

Reading Time

Draft Status

Selection Info (Future)

---

## Theme Support

Dark Theme

(Default)

Light Theme

(Future)

High Contrast (Future)

---

# 07 Toolbar Overview

## Purpose

Toolbar User-কে Rich Formatting করার সব Tools প্রদান করবে।

---

## Toolbar Groups

### Group 01

Undo

Redo

---

### Group 02

H1

H2

H3

H4

H5

H6

Paragraph

---

### Group 03

Bold

Italic

Underline

Strike

---

### Group 04

Text Color

Background Color

---

### Group 05

Alignment

Left

Center

Right

Justify

---

### Group 06

Bullet List

Number List

Checklist (Future)

---

### Group 07

Quote

Code Block

Inline Code

Horizontal Rule

---

### Group 08

Link

Image

Attachment

Emoji

---

### Group 09

Table (Future)

Video (Future)

Audio (Future)

Mention (Future)

Hashtag (Future)

---

## Toolbar Rules

Responsive

Scrollable

Sticky

Accessible

Keyboard Friendly

Touch Friendly

---

# 08 Content Area

## Purpose

এখানেই User তার মূল Content লিখবে।

---

## Features

Editable Region

Rich Formatting

Live Preview

Paste Support

Drag & Drop

Image Insert

Emoji Support

Selection Support

Undo / Redo

---

## Placeholder

Start writing your work plan...

Share your learning progress...

Write something meaningful...

---

## Content Rules

Auto Expand

No Fixed Height

Responsive

Supports Long Articles

Smooth Scrolling

---

## Cursor Behavior

Smart Position

Selection Restore

Multi-line Editing

Block Navigation

---

## Input Support

Keyboard

Mouse

Touch

Stylus

Voice Input (Future)

---

## Paste Support

Plain Text

Formatted Text

Images

Links

Lists

Tables (Future)

---

## Performance

Large Document Support

Fast Rendering

Virtual DOM Compatible

Efficient Re-rendering

---

## Accessibility

ARIA Labels

Keyboard Navigation

Screen Reader Support

Focus Indicators

High Contrast Ready

---

## Acceptance Criteria

✔ Document Information Complete

✔ Purpose Defined

✔ Editor Philosophy Defined

✔ Goals Defined

✔ Architecture Complete

✔ Layout Defined

✔ Toolbar Overview Complete

✔ Content Area Complete

✔ Compatible with Previous Documentation

✔ Ready for Part 2

---

# End of Part 1
📚 Documentation Progress

| Status         | Document                                                                                                                                                                                                                                               |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ✅ Done         | `00_Master_Project_Specification.md`                                                                                                                                                                                                                   |
| ✅ Done         | `01_Project.md`                                                                                                                                                                                                                                        |
| ✅ Done         | `02_UI_Design_System.md`                                                                                                                                                                                                                               |
| ✅ Done         | `03_Authentication.md`                                                                                                                                                                                                                                 |
| ✅ Done         | `04_Database.md`                                                                                                                                                                                                                                       |
| ✅ Done         | `05_Roles.md`                                                                                                                                                                                                                                         |
| ✅ Done         | `06_Facebook_Feed.md`                                                                                                                                                                                                                                  |
| ✅ Done         | `07_Post_Creation.md`                                                                                                                                                                                                                                  |
| ✅ Done         | `08_Rich_Text_Editor.md (Parts 1–6 implemented, 2026-11-15)` — Foundation + Toolbar & Formatting + Media & Links + HTML Output & Security + User Experience + Integration in code · `smoke-editor.mjs` 13/13 · `smoke-editor-part4.mjs` 23/23 · `smoke-editor-part5.mjs` 23/23 · `smoke-editor-part6.mjs` 10/10
| ⏳ Next         | `09_Visibility.md` — Public/Private/Audience visibility, feed filtering, RLS integration (per the document roadmap) |


`````md
# 📘 08_Rich_Text_Editor.md

# Part 2 — Toolbar & Formatting

*Status: implemented in the demo build (2026-11-15, v0.3.0) — see [Implementation Status](#implementation-status-2026-11-15-v030--parts-1--2--part-1-spec-conformance-pass). Headings ↔ Horizontal Rule all wired; color/size/family deliberately kept "Future" per scope decision. Mentions/tables/video/audio remain future work (Part 3).*

---

# 09 Headings (H1–H6)

## Purpose

Heading System বড় ও ছোট শিরোনাম তৈরির জন্য ব্যবহৃত হবে।

এটি Document Structure এবং SEO-Friendly Content তৈরিতে সহায়তা করবে।

---

## Supported Headings

H1

Main Title

---

H2

Major Section

---

H3

Sub Section

---

H4

Content Group

---

H5

Minor Heading

---

H6

Small Heading

---

## HTML Output

```html
<h1>Main Title</h1>

<h2>Section</h2>

<h3>Sub Section</h3>

<h4>Heading</h4>

<h5>Heading</h5>

<h6>Heading</h6>
```

---

## Rules

One Click Apply

Live Preview

Keyboard Accessible

Undo Supported

Responsive

---

# 10 Paragraph

## Purpose

Default Writing Block।

---

## HTML Output

```html
<p>Your content here...</p>
```

---

## Features

Auto Paragraph

Line Break Support

Paste Support

Responsive Width

Readable Typography

---

# 11 Bold

## Purpose

Important Text Highlight করা।

---

## HTML Output

```html
<strong>Important</strong>
```

---

## Shortcut

Ctrl + B

---

## Rules

Toggle

Multiple Selection

Nested Formatting Compatible

---

# 12 Italic

## Purpose

Emphasis প্রদান করা।

---

## HTML Output

```html
<em>Italic Text</em>
```

---

## Shortcut

Ctrl + I

---

## Rules

Toggle

Nested Support

Undo Compatible

---

# 13 Underline

## Purpose

বিশেষ Text Highlight করা।

---

## HTML Output

```html
<u>Underline</u>
```

---

## Shortcut

Ctrl + U

---

## Rules

Toggle

Accessible

Undo Compatible

---

# 14 Strikethrough

## Purpose

Removed অথবা Completed Text দেখানোর জন্য।

---

## HTML Output

```html
<s>Completed Task</s>
```

---

## Rules

Toggle

Undo Supported

Nested Formatting

---

# 15 Text Color

## Purpose

Text-এর Color পরিবর্তন করা।

---

## Features

Color Picker

Preset Colors

Custom Color

Recent Colors

---

## HTML Output

```html
<span style="color:#2563eb;">
Text
</span>
```

---

## Rules

Safe Colors

Accessible Contrast

Sanitized Output

---

# 16 Background Color

## Purpose

Highlight Effect তৈরি করা।

---

## Features

Preset Colors

Custom Colors

Remove Highlight

---

## HTML Output

```html
<span style="background:#fef08a;">
Highlighted
</span>
```

---

## Rules

Readable Contrast

Undo Compatible

Sanitized

---

# 17 Font Size

## Purpose

লেখার আকার পরিবর্তন করা।

---

## Supported Sizes

Small

Normal

Medium

Large

Extra Large

---

## Future

Custom Size

Responsive Font Scale

---

## HTML Output

```html
<span style="font-size:18px;">
Text
</span>
```

---

## Rules

Maximum Limit

Minimum Limit

Accessible Scaling

---

# 18 Font Family (Future)

## Status

Future Module

---

## Planned Fonts

Sans Serif

Serif

Monospace

System Font

Custom Fonts

---

## Future Output

```html
<span style="font-family:Inter;">
Text
</span>
```

---

# 19 Alignment

## Purpose

Text Position নিয়ন্ত্রণ করা।

---

## Options

Align Left

Align Center

Align Right

Justify

---

## HTML Output

```html
<p style="text-align:center;">
Centered Text
</p>
```

---

## Rules

Responsive

Undo Supported

Keyboard Friendly

---

# 20 Lists

## Supported Lists

Bullet List

Number List

Nested List

---

## Bullet HTML

```html
<ul>

<li>Item</li>

</ul>
```

---

## Number HTML

```html
<ol>

<li>Item</li>

</ol>
```

---

## Rules

Nested

Indent

Outdent

Paste Compatible

---

# 21 Checklist (Future)

## Status

Future

---

## Example

☐ Learn HTML

☐ Build Feed

☑ Deploy Website

---

## HTML

```html
<ul class="checklist">

<li>

<input type="checkbox">

Task

</li>

</ul>
```

---

# 22 Quote

## Purpose

Important Quote অথবা Highlight প্রদর্শন করা।

---

## HTML Output

```html
<blockquote>

Learning never stops.

</blockquote>
```

---

## Rules

Nested Paragraph

Responsive

Accessible

---

# 23 Code Block

## Purpose

Programming Code দেখানোর জন্য।

---

## HTML Output

````html
<pre>

<code>

const app = "Best Time Learn";

</code>

</pre>
`````

---

## Features

Monospace Font

Horizontal Scroll

Syntax Highlight (Future)

Copy Button (Future)

---

# 24 Inline Code

## Purpose

Sentence-এর ভিতরে Code দেখানো।

---

## HTML Output

```html
<code>npm install</code>
```

---

## Features

Inline Display

Monospace

Accessible

---

# 25 Horizontal Rule

## Purpose

Section Divider।

---

## HTML Output

```html
<hr>
```

---

## Rules

Responsive Width

Theme Compatible

Accessible

---

# 26 Undo / Redo

## Purpose

Editing History পরিচালনা করা।

---

## Actions

Undo

Redo

---

## Shortcuts

Ctrl + Z

Ctrl + Shift + Z

Ctrl + Y

---

## History Rules

Multiple Steps

Session History

Fast Recovery

No Data Loss

---

## Future

Persistent History

Version Timeline

---

# Toolbar Groups Summary

## Group 1

Undo

Redo

---

## Group 2

H1

H2

H3

H4

H5

H6

Paragraph

---

## Group 3

Bold

Italic

Underline

Strikethrough

---

## Group 4

Text Color

Background Color

Font Size

Font Family (Future)

---

## Group 5

Alignment

---

## Group 6

Bullet List

Number List

Checklist (Future)

---

## Group 7

Quote

Code Block

Inline Code

Horizontal Rule

---

# Acceptance Criteria

✔ Heading System Complete

✔ Paragraph Complete

✔ Bold Complete

✔ Italic Complete

✔ Underline Complete

✔ Strikethrough Complete

✔ Text Color Complete

✔ Background Color Complete

✔ Font Size Complete

✔ Font Family Planned

✔ Alignment Complete

✔ Lists Complete

✔ Checklist Planned

✔ Quote Complete

✔ Code Block Complete

✔ Inline Code Complete

✔ Horizontal Rule Complete

✔ Undo / Redo Complete

✔ Compatible with Previous Documentation

✔ Ready for Part 3

---

# End of Part 2

```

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
| ✅ Done (Parts 1–6 implemented, 2026-11-15) | `08_Rich_Text_Editor.md (Part 1–6 Complete)` |
| ⏳ Next         | `09_Visibility.md` — Public/Private/Audience visibility, feed filtering, RLS integration (per the document roadmap) |
```


# 📘 08_Rich_Text_Editor.md

# Part 3 — Media & Links

---

# 27 Image Embed

## Purpose

Rich Text Editor-এর ভিতরে Image Embed করার সুবিধা প্রদান করা।

User তার Post-এর মধ্যে সরাসরি Image যোগ করতে পারবে।

---

## Supported Image Types

JPEG

PNG

WEBP

GIF

SVG (Future)

AVIF (Future)

---

## Upload Methods

Upload Button

Drag & Drop

Copy & Paste

Clipboard Image

Mobile Gallery

Camera (Mobile Future)

---

## Features

Multiple Images

Image Preview

Image Replace

Image Remove

Image Caption (Future)

Image Alt Text

Image Resize (Future)

Image Alignment (Future)

Lazy Loading Compatible

---

## HTML Output

```html
<img
  src="image-url"
  alt="Image Description"
/>
```

---

## Validation

Allowed File Types

Maximum File Size

Maximum Image Count

Duplicate Detection

Corrupted Image Detection

---

## Security

Authentication Required

Ownership Validation

Secure Upload

Sanitized URL

Secure Storage

---

# 28 File Attachment

## Purpose

Post-এর সাথে বিভিন্ন ধরনের File সংযুক্ত করা।

---

## Supported File Types

PDF

DOC

DOCX

PPT

PPTX

XLS

XLSX

TXT

ZIP

RAR (Future)

---

## Features

Upload

Preview

Download

Replace

Remove

Multiple Files

Progress Bar

---

## Attachment Information

File Name

File Size

File Type

Upload Date

Owner

---

## Validation

Allowed Extension

Allowed MIME Type

Maximum Size

Virus Scan (Future)

---

## HTML Output

Stored as Attachment Reference

Database Linked

Rendered as Attachment Card

---

# 29 Hyperlink

## Purpose

Text-এর সাথে External অথবা Internal Link যুক্ত করা।

---

## Link Types

Website URL

Internal Page

Course Link

Profile Link

Email Link

Phone Link

Future Deep Link

---

## Features

Insert Link

Edit Link

Remove Link

Open New Tab

Copy Link

---

## HTML Output

```html
<a
href="https://example.com"
target="_blank"
rel="noopener noreferrer">

Visit Website

</a>
```

---

## Validation

Valid URL

HTTPS Preferred

Blocked Dangerous URLs

Safe Rendering

---

## Security

Sanitized URLs

No JavaScript Links

No XSS

No Unsafe Redirects

---

# 30 Video Embed (Future)

## Status

Future Feature

---

## Planned Sources

YouTube

Vimeo

Loom

Self Hosted

Course Videos

---

## Features

Embed Preview

Responsive Player

Thumbnail

Auto Detect Provider

---

## Future HTML

```html
<iframe>

Video

</iframe>
```

---

# 31 Audio Embed (Future)

## Status

Future Feature

---

## Planned Sources

MP3

WAV

OGG

Podcast

Voice Recording

---

## Features

Inline Player

Playback Speed

Download

Waveform (Future)

---

## Future HTML

```html
<audio controls>

</audio>
```

---

# 32 Table (Future)

## Status

Future Feature

---

## Planned Features

Insert Table

Add Row

Delete Row

Merge Cells

Split Cells

Alignment

Responsive Table

---

## Future HTML

```html
<table>

<tr>

<td>

</td>

</tr>

</table>
```

---

# 33 Emoji

## Purpose

Content আরও Expressive করার জন্য Emoji Support।

---

## Emoji Categories

Smileys

People

Animals

Food

Travel

Objects

Symbols

Flags

---

## Features

Emoji Picker

Recent Emojis

Search Emoji

Keyboard Support

Mobile Friendly

---

## Insert Behavior

Cursor Position

Selection Replace

Undo Compatible

---

## Storage

Unicode

UTF-8

No Image Conversion

---

# 34 Mentions (Future)

## Status

Future Feature

---

## Purpose

User Mention করা।

---

## Syntax

@username

---

## Planned Features

Search Users

Autocomplete

Mention Notification

Profile Link

Role Badge

---

## Future Flow

@

↓

Search User

↓

Select

↓

Mention Created

↓

Notification

---

# 35 Hashtags (Future)

## Status

Future Feature

---

## Purpose

Content Categorization এবং Search উন্নত করা।

---

## Syntax

#WebDevelopment

#BestTimeLearn

#Freelancing

---

## Planned Features

Auto Suggest

Trending Tags

Tag Search

Clickable Tags

Analytics

---

## Future Flow

#

↓

Autocomplete

↓

Select

↓

Tag Stored

↓

Search Index

---

# Media Toolbar Group

Image

Attachment

Link

Emoji

Video (Future)

Audio (Future)

Table (Future)

Mention (Future)

Hashtag (Future)

---

# Integration Rules

Integrated with

Post Creation

Feed

Database

Storage

Notifications

Search

Future CMS

---

# Security Rules

Authentication Required

Ownership Validation

Upload Validation

URL Sanitization

HTML Sanitization

Safe Rendering

Role Validation

Permission Check

---

# Performance Rules

Lazy Loading

Progressive Upload

Optimized Images

Responsive Media

Caching Compatible

Production Ready

---

# Acceptance Criteria

✔ Image Embed Complete

✔ File Attachment Complete

✔ Hyperlink Complete

✔ Video Embed Planned

✔ Audio Embed Planned

✔ Table Planned

✔ Emoji Complete

✔ Mentions Planned

✔ Hashtags Planned

✔ Compatible with Previous Documentation

✔ Ready for Part 4

---

# End of Part 3


# 📘 08_Rich_Text_Editor.md

# Part 4 — HTML Output & Security

*Status: implemented in the demo build (2026-11-15, v0.5.0) — see [Implementation Status](#implementation-status-2026-11-15-v050--parts-1-4-complete-per-spec). §36–§44 wired (allowed tags/attrs, sanitizer v2, paste modes, clipboard flavors, SafeHtml, HTML export) · §45 Markdown Export stays Future per the spec's own marker · §42 database tripwire written but not applied. Paste-as-Markdown ("Smart Paste") deliberately deferred.*

---

# 36 HTML Structure

## Purpose

Rich Text Editor-এর সমস্ত Content একটি Standard, Clean এবং Production-Ready HTML Structure অনুসরণ করবে।

Database-এ শুধুমাত্র Sanitized HTML সংরক্ষণ করা হবে।

---

## HTML Generation Flow

User Input

↓

Formatting Engine

↓

Generate HTML

↓

Validate HTML

↓

Sanitize HTML

↓

Database Storage

↓

Safe Rendering

---

## HTML Principles

Semantic HTML

Clean HTML

Readable HTML

Minimal Markup

Accessible HTML

Responsive HTML

Reusable HTML

Future Compatible

---

## Supported Block Elements

Heading

Paragraph

List

Quote

Code Block

Horizontal Rule

Image

Attachment

---

## Supported Inline Elements

Bold

Italic

Underline

Strikethrough

Inline Code

Link

Text Color

Background Color

---

## HTML Version

HTML5

UTF-8 Encoding

---

# 37 Allowed HTML Tags

## Purpose

Editor শুধুমাত্র অনুমোদিত HTML Tag Generate করবে।

অজানা বা বিপজ্জনক Tag গ্রহণ করা হবে না।

---

## Heading Tags

```html
<h1></h1>

<h2></h2>

<h3></h3>

<h4></h4>

<h5></h5>

<h6></h6>
```

---

## Text Tags

```html
<p></p>

<strong></strong>

<em></em>

<u></u>

<s></s>

<br>

<hr>
```

---

## List Tags

```html
<ul>

<ol>

<li>
```

---

## Quote

```html
<blockquote></blockquote>
```

---

## Code

```html
<pre></pre>

<code></code>
```

---

## Link

```html
<a></a>
```

---

## Image

```html
<img>
```

---

## Container

```html
<div>

<span>
```

---

## Future

Table

Video

Audio

Figure

Figcaption

---

# 38 Allowed Attributes

## Purpose

প্রতিটি HTML Tag-এর জন্য নিরাপদ Attribute নির্ধারণ করা।

---

## Global Attributes

class

id

title

lang

dir

---

## Link Attributes

href

target

rel

title

---

## Image Attributes

src

alt

width

height

loading

title

---

## Text Attributes

style

class

---

## Future

data-id

data-user

data-role

---

## Blocked Attributes

onclick

onload

onerror

onmouseover

onfocus

onblur

style with JavaScript

Any Event Attribute

---

# 39 HTML Sanitization

## Purpose

Database-এ Save করার আগে HTML নিরাপদ করা।

---

## Sanitization Process

Generate HTML

↓

Remove Unsafe Tags

↓

Remove Unsafe Attributes

↓

Escape Dangerous Characters

↓

Validate Structure

↓

Store Safe HTML

---

## Remove

Script

Iframe

Embed

Object

Form

SVG Script

JavaScript URLs

Inline JavaScript

---

## Clean

Broken HTML

Duplicate Tags

Nested Errors

Invalid Structure

Unused Attributes

---

## Security Standards

XSS Protection

HTML Validation

Attribute Validation

Safe URLs

Content Filtering

---

## Future

Custom Sanitizer Rules

AI HTML Validation

---

# 40 Paste Rules

## Purpose

বাইরের Website বা Document থেকে Paste করলে Clean Content রাখা।

---

## Supported Sources

Plain Text

Microsoft Word

Google Docs

Markdown

HTML

Web Browser

Mobile Clipboard

---

## Paste Modes

Keep Formatting

Remove Formatting

Paste as Plain Text

---

## Paste Processing

Paste

↓

Read Clipboard

↓

Remove Unsupported HTML

↓

Normalize HTML

↓

Sanitize

↓

Insert Editor

---

## Clean Up

Extra Styles

Inline CSS

Unknown Fonts

Hidden Elements

Tracking Code

Empty Tags

---

## Future

Smart Paste

AI Formatting

Paste Preview

---

# 41 Clipboard Handling

## Purpose

Clipboard-এর মাধ্যমে নিরাপদ Copy, Cut এবং Paste নিশ্চিত করা।

---

## Clipboard Actions

Copy

Cut

Paste

Paste Without Formatting

---

## Clipboard Features

Selection Copy

Multiple Block Copy

Rich Copy

Plain Copy

---

## Clipboard Rules

Preserve Structure

Preserve Lists

Preserve Headings

Preserve Images (Supported)

---

## Future

Clipboard History

Cross Device Clipboard

---

# 42 XSS Protection

## Purpose

Cross Site Scripting Attack প্রতিরোধ করা।

---

## Protection Layers

Client Validation

↓

HTML Sanitization

↓

Server Validation

↓

Database Validation

↓

Safe Rendering

---

## Blocked Elements

Script Tag

JavaScript URL

Inline Events

Iframe Injection

Object Injection

Unknown HTML

CSS Injection

---

## Secure Rendering

Escape HTML

Safe Attributes

Trusted URLs

Strict Validation

---

## Future

Content Security Policy

Trusted Types

Advanced Security Scanner

---

# 43 Safe Rendering

## Purpose

Database থেকে HTML Render করার সময় নিরাপত্তা নিশ্চিত করা।

---

## Rendering Flow

Read HTML

↓

Validate

↓

Safe Renderer

↓

Display

---

## Rendering Rules

Trusted HTML Only

No Script Execution

No Inline Events

No Dangerous URLs

Role Validation

Visibility Validation

---

## Performance

Optimized Rendering

Virtual DOM Compatible

Fast Updates

Responsive Rendering

---

# 44 HTML Export

## Purpose

Rich Content HTML Format-এ Export করা।

---

## Export Types

HTML

HTML Fragment

Printable HTML

Future PDF

Future DOCX

---

## HTML Output

Clean HTML

Semantic HTML

UTF-8

Responsive

Accessible

---

## Export Rules

Sanitized

Optimized

Production Ready

No Unsafe Content

---

## Future

HTML Template Export

Website Export

Course Export

---

# 45 Markdown Export (Future)

## Status

Future Feature

---

## Purpose

HTML Content Markdown Format-এ Export করা।

---

## Planned Output

```markdown
# Heading

## Heading

Paragraph

**Bold**

*Italic*

> Quote

- List

1. Number

`Inline Code`

```language

Code

```
```

---

## Planned Features

One Click Export

Import Markdown

Sync HTML

Version History

Git Compatible

---

# HTML Processing Pipeline

User Writes

↓

Editor

↓

Formatting Engine

↓

HTML Generator

↓

Validation

↓

Sanitization

↓

Database

↓

Renderer

↓

Feed

---

# Security Principles

Never Trust User HTML

Always Sanitize

Validate Server-side

Allow Only Safe Tags

Allow Only Safe Attributes

Escape Dangerous Content

Secure Rendering

Production Ready

---

# Acceptance Criteria

✔ HTML Structure Defined

✔ Allowed HTML Tags Defined

✔ Allowed Attributes Defined

✔ HTML Sanitization Complete

✔ Paste Rules Defined

✔ Clipboard Handling Complete

✔ XSS Protection Defined

✔ Safe Rendering Complete

✔ HTML Export Defined

✔ Markdown Export Planned

✔ Compatible with Previous Documentation

✔ Ready for Part 5

---

# End of Part 4

📚 Documentation Progress
| Status         | Document                                                                                                                                                                                                                                                                                  |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ✅ Done         | `00_Master_Project_Specification.md`                                                                                                                                                                                                                                                      |
| ✅ Done         | `01_Project.md`                                                                                                                                                                                                                                                                           |
| ✅ Done         | `02_UI_Design_System.md`                                                                                                                                                                                                                                                                  |
| ✅ Done         | `03_Authentication.md`                                                                                                                                                                                                                                                                    |
| ✅ Done         | `04_Database.md`                                                                                                                                                                                                                                                                          |
| ✅ Done         | `05_Roles.md`                                                                                                                                                                                                                                                                             |
| ✅ Done         | `06_Facebook_Feed.md`                                                                                                                                                                                                                                                                     |
| ✅ Done         | `07_Post_Creation.md`                                                                                                                                                                                                                                                                     |
| ✅ Done (Parts 1–6 implemented, 2026-11-15) | `08_Rich_Text_Editor.md (Part 1–6 Complete)`                                                                                                                                                                                                                                              |
| ⏳ Next         | `09_Visibility.md` — Public/Private/Audience visibility, feed filtering, RLS integration (per the document roadmap) |



# 📘 08_Rich_Text_Editor.md

# Part 5 — User Experience

*Status: implemented in the demo build (2026-11-15, v0.6.0) — see [Implementation Status](#implementation-status-2026-11-15-v060--parts-1-5-complete-per-spec). §46–§48 wired (shortcuts incl. Ctrl/Cmd+Enter→publish · `aria-keyshortcuts` · right-click context menu · selection floating toolbar) · §50 data-empty placeholder + localized `editorContext` defaults · §51–§55 already live from the composer passes (autosave · drafts · counters — now with **বাকি** remaining characters and a paragraph counter) · §56 checklist items wired (WCAG audit NOT run) · §57/§58 responsive (scroll < md, two-row ≥ md) · §49 slash commands deliberately Future · §45/§51-offline-queue/§52-duplicate etc. stay Future per the spec's own markers.*

---

# 46 Keyboard Shortcuts

## Purpose

Keyboard ব্যবহারকারী যেন Mouse ছাড়াই দ্রুত Content Edit করতে পারে।

---

## Standard Shortcuts

Ctrl + B

Bold

---

Ctrl + I

Italic

---

Ctrl + U

Underline

---

Ctrl + Shift + S

Strikethrough

---

Ctrl + Z

Undo

---

Ctrl + Shift + Z

Redo

---

Ctrl + Y

Redo

---

Ctrl + K

Insert Link

---

Ctrl + Shift + 7

Number List

---

Ctrl + Shift + 8

Bullet List

---

Ctrl + Alt + 1

Heading 1

---

Ctrl + Alt + 2

Heading 2

---

Ctrl + Alt + 3

Heading 3

---

Ctrl + Shift + C

Code Block

---

Ctrl + /

Inline Code

---

Ctrl + Enter

Publish Post

---

Esc

Close Popup

---

## Rules

Customizable (Future)

Cross Platform

Windows

macOS

Linux

Accessible

---

# 47 Context Menu

## Purpose

Right Click করলে দ্রুত Action দেখানো।

---

## Menu Items

Copy

Cut

Paste

Paste Without Formatting

Undo

Redo

Select All

Bold

Italic

Underline

Insert Link

Insert Image

Emoji

---

## Future

AI Rewrite

AI Translate

AI Summarize

Grammar Check

---

## Rules

Responsive

Keyboard Friendly

Touch Compatible

---

# 48 Floating Toolbar

## Purpose

Text Select করলে Mini Toolbar দেখানো।

---

## Visible On

Text Selection

---

## Actions

Bold

Italic

Underline

Text Color

Link

Quote

Inline Code

Emoji

---

## Behavior

Fade Animation

Auto Position

Hide on Blur

Responsive

---

## Future

AI Actions

Quick Comment

Quick Highlight

---

# 49 Slash Commands (Future)

## Status

Future Feature

---

## Purpose

"/" টাইপ করলে Quick Insert Menu।

---

## Planned Commands

/h1

/h2

/h3

/p

/hr

/image

/link

/code

/quote

/list

/checklist

/table

/video

/audio

/emoji

---

## Workflow

/

↓

Command Search

↓

Preview

↓

Insert

---

## Future

AI Commands

Templates

Snippets

---

# 50 Placeholder

## Purpose

User-কে লেখা শুরু করার নির্দেশনা দেওয়া।

---

## Default Placeholders

Start writing your work plan...

Share today's learning progress...

Write your ideas...

What are you working on today?

---

## Dynamic Placeholder

Create Post

Comment

Reply

Announcement

Course Description

Profile Bio

---

## Rules

Auto Hide on Typing

Localized

Accessible

---

# 51 Auto Save Integration

## Purpose

লেখা হারিয়ে যাওয়া প্রতিরোধ করা।

---

## Auto Save Events

Typing

Image Upload

Visibility Change

Title Change

Attachment Upload

---

## Save Interval

Configurable

Default Auto Save

---

## Status

Saving...

Saved

Failed

Offline Queue (Future)

---

## Recovery

Restore Draft

Discard Draft

Manual Save

---

# 52 Draft Integration

## Purpose

অসম্পূর্ণ Post Draft হিসেবে সংরক্ষণ করা।

---

## Features

Create Draft

Update Draft

Delete Draft

Restore Draft

Duplicate Draft (Future)

---

## Draft Information

Title

Content

Media

Visibility

Last Updated

Owner

---

## Workflow

Create

↓

Draft

↓

Edit

↓

Publish

---

# 53 Character Counter

## Purpose

Character Count দেখানো।

---

## Display

Current Characters

Maximum Characters

Remaining Characters

---

## Future

Per Field Counter

Live Validation

---

## Rules

Live Update

Accessible

Responsive

---

# 54 Word Counter

## Purpose

Word Count দেখানো।

---

## Information

Words

Paragraphs

Sentences (Future)

Average Word Length (Future)

---

## Updates

Real Time

Fast Calculation

---

# 55 Reading Time

## Purpose

Post পড়তে আনুমানিক কত সময় লাগবে তা দেখানো।

---

## Calculation

Based on Average Reading Speed

---

## Example

1 min read

3 min read

8 min read

---

## Future

Language Aware

Reading Difficulty

---

# 56 Accessibility (WCAG)

## Purpose

Editor সকল ব্যবহারকারীর জন্য ব্যবহারযোগ্য করা।

---

## Standards

WCAG 2.2 Ready

ARIA Labels

Keyboard Navigation

Screen Reader Support

Focus Indicator

High Contrast

Color Blind Friendly

---

## Accessibility Features

Logical Tab Order

Accessible Toolbar

Semantic HTML

Descriptive Labels

Error Announcements

---

## Future

Voice Navigation

Speech Output

Accessibility Preferences

---

# 57 Mobile Editor

## Purpose

ছোট Screen-এর জন্য Optimized Editor।

---

## Features

Responsive Toolbar

Horizontal Toolbar Scroll

Touch Friendly Buttons

Large Tap Area

Image Picker

Mobile Keyboard Support

---

## Mobile Behavior

Sticky Toolbar

Bottom Action Sheet

Auto Expand

Responsive Layout

---

# 58 Tablet Editor

## Purpose

Tablet Device-এর জন্য Balanced Layout।

---

## Features

Two Row Toolbar

Large Editor Area

Split Toolbar Groups

Drag & Drop Support

Stylus Friendly

---

## Optimization

Landscape Support

Portrait Support

Responsive Panels

---

# 59 Desktop Editor

## Purpose

Desktop User-এর জন্য Full Featured Experience।

---

## Features

Complete Toolbar

Keyboard Shortcuts

Drag & Drop

Right Click Menu

Floating Toolbar

Large Editing Area

Multiple Selection

---

## Future Desktop Features

Multi Window Editing

Split View

Live Preview

Version History

---

# User Experience Flow

Open Editor

↓

Start Writing

↓

Auto Save

↓

Formatting

↓

Media Insert

↓

Preview

↓

Publish

---

# UX Principles

Simple

Fast

Responsive

Accessible

Minimal

Professional

Reusable

Future Ready

---

# Acceptance Criteria

✔ Keyboard Shortcuts Complete

✔ Context Menu Complete

✔ Floating Toolbar Complete

✔ Slash Commands Planned

✔ Placeholder Complete

✔ Auto Save Integration Complete

✔ Draft Integration Complete

✔ Character Counter Complete

✔ Word Counter Complete

✔ Reading Time Complete

✔ Accessibility Defined

✔ Mobile Editor Complete

✔ Tablet Editor Complete

✔ Desktop Editor Complete

✔ Compatible with Previous Documentation

✔ Ready for Part 6

---

# End of Part 5

📚 Documentation Progress
| Status         | Document                                                                                                                                                                                                                                  |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ✅ Done         | `00_Master_Project_Specification.md`                                                                                                                                                                                                      |
| ✅ Done         | `01_Project.md`                                                                                                                                                                                                                           |
| ✅ Done         | `02_UI_Design_System.md`                                                                                                                                                                                                                  |
| ✅ Done         | `03_Authentication.md`                                                                                                                                                                                                                    |
| ✅ Done         | `04_Database.md`                                                                                                                                                                                                                          |
| ✅ Done         | `05_Roles.md`                                                                                                                                                                                                                             |
| ✅ Done         | `06_Facebook_Feed.md`                                                                                                                                                                                                                     |
| ✅ Done         | `07_Post_Creation.md`                                                                                                                                                                                                                     |
| ✅ Done (Parts 1–6 implemented, 2026-11-15) | `08_Rich_Text_Editor.md (Part 1–6 Complete)`                                                                                                                                                                                              |
| ⏳ Next         | `09_Visibility.md` — Public/Private/Audience visibility, feed filtering, RLS integration (per the document roadmap) |



# 📘 08_Rich_Text_Editor.md

# Part 6 — Integration, Performance & Future AI

*Status: implemented in the demo build (2026-11-15, v0.7.0) — see [Implementation Status](#implementation-status-2026-11-15-v070--parts-1-6-complete-per-spec). §60 honest connected-table map (adjacency replies via `parent_id`; tripwire written-not-applied; security-events as the activity trail) · §61 complete since Parts 3–5 · §62 lightweight `RichTextEditor` in comments/replies + inline reply UI + seeded admin reply · §63 announcements ride the same rich composer (no separate editor exists) · §64 event map wired (**Reply Added** NEW; Email/Push/SMS & Template Updated stay Future) · §65 **React.lazy route code-splitting** (main 729.60 → 304.56 kB) · §68 AI features deliberately Future, per the spec's own marker.*

---

# 60 Database Integration

## Purpose

Rich Text Editor Database-এর সাথে সম্পূর্ণভাবে সংযুক্ত থাকবে।

Editor নিজে কোনো Data Store করবে না।

সব Content Database Layer-এর মাধ্যমে সংরক্ষণ হবে।

---

## Connected Tables

posts

comments

comment_replies

draft_posts

attachments

activity_logs

notifications

future_templates

future_ai_history

---

## Save Flow

Editor

↓

Validation

↓

HTML Sanitization

↓

Permission Check

↓

Database

↓

Success Response

---

## Database Rules

UUID Primary Key

Created At

Updated At

Created By

Last Modified By

Soft Delete Support

Version Compatible

---

## Future

Revision History

Content Versions

Rollback Support

---

# 61 Post Creation Integration

## Purpose

Rich Text Editor Create Post Module-এর Core Component হবে।

---

## Integration Points

Post Title

Post Description

Image Upload

Attachment Upload

Visibility Selector

Audience Selector

Preview

Publish

Draft

---

## Workflow

Open Create Post

↓

Write Content

↓

Insert Media

↓

Preview

↓

Publish

↓

Feed

---

## Validation

Required Fields

Media Validation

Content Validation

Permission Validation

---

## Future

Reusable Editor

Course Description

Lesson Editor

Blog Editor

CMS Pages

---

# 62 Comments Integration

## Purpose

Comments এবং Replies-এর জন্য একই Editor ব্যবহার করা হবে।

---

## Supported Areas

Comments

Replies

Admin Replies

Future Notes

---

## Features

Bold

Italic

Emoji

Link

Image (Future)

Mention (Future)

---

## Rules

Lightweight Mode

Fast Rendering

Mobile Optimized

---

## Future

Comment Templates

AI Reply Suggestions

Voice Reply

---

# 63 Admin CMS Integration

## Purpose

Admin Dashboard-এর বিভিন্ন Module-এ একই Rich Text Editor ব্যবহার করা হবে।

---

## CMS Areas

Announcements

Course Content

Lessons

Blogs

Pages

FAQ

Policies

Email Templates

Notifications

---

## CMS Benefits

Reusable

Consistent UI

Shared Toolbar

Shared Validation

Centralized Updates

---

## Future

Component Library

Editor Configuration

Role Based Toolbar

---

# 64 Notification Integration

## Purpose

Editor-এর গুরুত্বপূর্ণ Action অনুযায়ী Notification Trigger করা।

---

## Notification Events

Post Published

Draft Restored

Mention (Future)

Comment Added

Reply Added

Admin Announcement

Template Updated

---

## Notification Types

In App

Email (Future)

Push (Future)

SMS (Future)

---

## Future

Realtime Notification

Smart Notification

Digest Notification

---

# 65 Performance Rules

## Purpose

Editor সব Device-এ দ্রুত ও স্থিতিশীলভাবে কাজ করবে।

---

## Performance Goals

Fast Startup

Smooth Typing

Instant Formatting

Optimized Rendering

Minimal Re-render

Responsive Interaction

---

## Optimization

Lazy Loading

Code Splitting

Virtual Rendering (Future)

Image Optimization

Efficient State Management

Debounced Auto Save

Memoization

---

## Resource Management

Memory Efficient

Optimized DOM

Reduced Bundle Size

Minimal Dependencies

---

## Monitoring

Error Logging

Performance Metrics

Editor Health

Future Analytics

---

# 66 Acceptance Criteria

## Functional

✔ Rich Text Editing

✔ Formatting

✔ Media Support

✔ Hyperlinks

✔ HTML Output

✔ Sanitization

✔ Clipboard Support

✔ Keyboard Shortcuts

✔ Auto Save

✔ Draft Support

✔ Responsive

✔ Accessibility

---

## Integration

✔ Database Connected

✔ Post Creation Connected

✔ Comments Connected

✔ CMS Connected

✔ Notifications Connected

---

## Security

✔ HTML Sanitized

✔ Safe Rendering

✔ Permission Validation

✔ Ownership Validation

✔ Secure Upload

---

## Quality

✔ Production Ready

✔ Modular

✔ Reusable

✔ Responsive

✔ Future Ready

---

# 67 Related Documents

This document depends on and integrates with the following documentation:

00_Master_Project_Specification.md

01_Project.md

02_UI_Design_System.md

03_Authentication.md

04_Database.md

05_Roles.md

06_Facebook_Feed.md

07_Post_Creation.md

09_Comments.md

10_Likes.md

11_Notifications.md

12_Admin_CMS.md

---

## Integration Order

Authentication

↓

Roles

↓

Database

↓

Post Creation

↓

Rich Text Editor

↓

Feed

↓

Comments

↓

Likes

↓

Notifications

↓

CMS

---

# 68 Future AI Features

## Status

Future Module

---

## AI Writing

Continue Writing

Rewrite Text

Improve Grammar

Shorten Content

Expand Content

Translate

Summarize

Professional Tone

Friendly Tone

Formal Tone

---

## AI Productivity

Generate Work Plan

Generate Task List

Generate Weekly Plan

Generate Learning Plan

Generate Freelancing Plan

Generate Study Notes

Generate Checklist

---

## AI Formatting

Auto Heading

Auto Paragraph

Auto Lists

Auto Quote

Auto Table (Future)

Auto Highlight

---

## AI Media

Generate Image Prompt

Suggest Image

Generate Alt Text

Caption Generator

Hashtag Generator

Emoji Suggestions

---

## AI Quality

Grammar Check

Spell Check

Duplicate Detection

Readability Score

SEO Score (Future)

Tone Analysis

---

## AI Collaboration

Suggest Mentions

Suggest Tags

Related Posts

Smart Templates

Content Recommendations

---

## AI Workflow

Write

↓

AI Assist

↓

Preview

↓

Edit

↓

Approve

↓

Publish

---

## AI Principles

Human Control First

Transparent Suggestions

Editable Output

Privacy Respect

No Automatic Publishing

Secure Processing

---

# Rich Text Editor Architecture

User

↓

Editor UI

↓

Toolbar

↓

Formatting Engine

↓

Validation

↓

Sanitization

↓

Database

↓

Feed

↓

Comments

↓

CMS

↓

Notifications

↓

Future AI

---

# Final Acceptance Criteria

✔ Complete Rich Text Editor Specification

✔ Toolbar Defined

✔ Formatting Rules Complete

✔ HTML Output Defined

✔ HTML Sanitization Complete

✔ Clipboard Rules Complete

✔ Keyboard Shortcuts Complete

✔ Media Support Complete

✔ Responsive Design Complete

✔ Accessibility Ready

✔ Database Integration Complete

✔ Post Creation Integration Complete

✔ Comments Integration Complete

✔ CMS Integration Complete

✔ Notification Integration Complete

✔ Performance Rules Complete

✔ Future AI Roadmap Defined

✔ Compatible with Previous Documentation

✔ Production Ready Architecture

---

# End of Document

## Document Status

Status: 🟢 Parts 1–6 (Editor Foundation · Toolbar & Formatting · Media & Links · HTML Output & Security · User Experience · Integration, Performance & Future AI) implemented in the demo build — 2026-11-15 (§45 Markdown export · §49 slash commands · §68 AI · §64 Email/Push/SMS delivery remain Future per the spec’s own markers; server-side sanitize pending live project)

(All six parts implemented in the demo build 2026-11-15 — see Implementation Status. Remaining Future items are the spec’s own "Future" markers: §45 Markdown export · §49 slash commands · §68 AI features · notification Email/Push/SMS · virtual rendering.)

Document Version: 1.0 (Demo build: v0.7.0)

Module: Rich Text Editor

Project: Best Time Learn – Facebook Style Work Plan Feed System


📚 Documentation Progress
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
| ✅ Done (Parts 1–6 of 6 — implemented in demo, 2026-11-15) | `08_Rich_Text_Editor.md` |


⏭️ Next Recommended Document

09_Visibility.md

কারণ তোমার Project-এর সবচেয়ে গুরুত্বপূর্ণ Business Logic হলো Public / Private / Audience / Role-based Visibility। এই ডকুমেন্টে আমরা সম্পূর্ণভাবে নির্ধারণ করব:

🌐 Public Visibility
🔒 Private Visibility
👤 Admin Audience Selector
🎓 Paid Student Visibility Rules
👥 User Visibility Rules
👁️ Feed Visibility Filtering
🛡️ Database RLS Integration
🔍 Search & Visibility Rules
🔔 Notification Visibility
🧪 Acceptance Criteria
🚀 Future Visibility Features

এটি শেষ হলে Project-এর Core Business Logic সম্পূর্ণ হবে।












# Summary: 08_Rich_Text_Editor.md

> **Implementation status (2026-11-15, v0.7.0):** 🟢 **সব ৬ পার্ট demo build-এ implemented — spec v1.0 complete** — `src/components/ui/RichTextEditor.tsx` (v0.7.0) · `src/lib/sanitize.ts` (v2) · `src/lib/html-export.ts` · `src/components/ui/SafeHtml.tsx` · `src/components/ui/EditorContextMenu.tsx` · `src/components/feed/CommentSection.tsx` (lightweight mode + one-level replies) · `src/App.tsx` (route code-splitting). **Composer body এখন rich HTML** (create · `/drafts` publish — দুই boundary-এই `sanitizeRichHtml()` on write) · rendering `PostCard`/`CommentSection` এ SafeHtml দিয়ে (render-time re-sanitize) · plain-text seeds/exploration paths unchanged. `rich text বিল্ট — migration v1.1 (posts/comments HTML persistence) এখনো unapplied` — data localStorage-এ; real DB-তে content HTML থাকবে (tripwire migration `202611150001_rich_html_tripwire.sql` written-not-applied)। **§45 Markdown export · §49 slash commands · §68 AI features · notification Email/Push/SMS — spec-এর Future markers অনুযায়ী বাদ রাখা হয়েছে। Server-side (Edge Function) sanitize enforcement pending live Supabase project.**

## Overview
Central reusable Rich Text Editor for the entire project. Used by Create Post, Comments, Replies, Admin CMS, Course/Lesson, Announcements, Profile Bio and more. Must follow secure HTML output, sanitization and accessibility.

## Architecture (implemented)
Editor UI → Toolbar (sticky, scrollable < md / two-row ≥ md) → Content Area (`contenteditable`) → Formatting engine (browser `execCommand` + `styleWithCSS`) → HTML Generator (innerHTML) → Validation (`validatePostDraft`) → **Sanitization (`sanitizeRichHtml` v2 — write & render)** → Store (demo localStorage / posts table) → **Safe Renderer (`SafeHtml`)** → Feed / Comments.

## Part 1 — Editor Foundation (v0.1.0, DONE)
- Controlled component (`value`/`onChange`), reusable; `#body` id kept for smoke suites; controlled `contenteditable` (v0.2.0 replaced the `<textarea>` foundation).
- Sticky toolbar (top · responsive · overflow-x scrollable) · footer status: char/word counter + reading time (≈200 wpm) + paragraph counter.

## Part 2 — Toolbar & Formatting (v0.2.0 → v0.4.0, DONE)
- History (undo/redo) · Headings H1–H6 + Paragraph · Emphasis (Bold/Italic/Underline/Strikethrough) · Alignment (Left/Center/Right/Justify) · Lists (Bullet/Numbered) · Blocks (Quote/Code Block/Inline Code/HR) · **Text Color** (8 swatches + remove, `foreColor`) · **Background Highlight** (6 pastels + remove, `hiliteColor`) · **Font Size** (S/N/M/L/XL) · `styleWithCSS` spans round-trip through the inline-style whitelist.
- Font Family = Future (spec marker). Checklist = Future.

## Part 3 — Media & Links (2026-11-15, DONE)
- **Image Embed** (the `onInsertImage` contract — validate · magic-byte sniff · canvas compress 1600px/0.72 · 320px thumb · insert `<img>` at caret) · **File Attachment** (`onAddAttachment` — post-level attachment cards, magic-byte verified PDF/ZIP/RAR/7Z) · **Hyperlink** popover (safe `href` + forced `target=_blank rel=noopener noreferrer`, edit/remove) · **Emoji picker** (9 groups + search + recents).
- Video/Audio embed · Tables · @Mentions · #Hashtags · Mentions publish = Future (spec markers).

## Part 4 — HTML Output & Security (2026-11-15, v0.5.0, DONE)
- **Sanitizer v2** (`src/lib/sanitize.ts`): comments stripped (`<!--[if mso]>`-সহ) · NUL stripped · empty-element pruning (nested fixpoint) · **1×1–2×2 tracking pixels dropped** · **§39 structure gate** (re-parse; surviving active content → text-only fallback) · `svg`/`math` drop-with-content. Tag allowlist unchanged (h1–h6 · p · div · br · hr · strong/b · em/i · u · s · ul/ol/li · blockquote · pre · code · a · span · img).
- **§38 attributes**: global `class` (**btl-* app-namespaced tokens only**) · strict `id` · `title` ≤200 (control chars stripped) · `lang` · `dir`; link keeps safe href + forced rel; img keeps src/alt/width/height/`loading=lazy`.
- **§40 Paste modes** (নতুন "পেস্ট মোড" group): Keep Formatting (default) → Remove Formatting (`stripFormattingHtml` — blocks রাখো, inline format বাদ) → Paste as Plain Text; **Ctrl/Cmd+Shift+V** = single plain paste.
- **§41 Clipboard**: `onCopy`/`onCut` → sanitized `text/html` + `text/plain` flavors (cloneContents).
- **§43 Safe Rendering**: single choke point `SafeHtml.tsx` — PostCard + CommentSection render through it.
- **§44 HTML Export**: editor footer Export popover — `exportHtmlDocument` (standalone UTF-8 HTML5, escaped title, responsive print CSS, **no scripts**) · `exportHtmlFragment` · `exportPrintableHtml` (+`@page` A4). Filenames slugified from the post title.
- **§42 XSS**: client (sanitizer) → write boundary → render boundary + **DB tripwire** `202611150001_rich_html_tripwire.sql` (posts/comments CHECK — written, **NOT applied** — tripwire, not a sanitizer). Server-side Edge Function sanitize = pending live project.
- **§45 Markdown Export** = Future (spec's own marker).

## Part 5 — User Experience (2026-11-15, v0.6.0, DONE)
- **§46 Shortcuts** (Ctrl Win/Linux · Cmd macOS): B/I/U · Shift+S strike · Shift+7/8 lists (layout-proof `event.code`) · Alt+1/2/3 H1–H3 · Shift+C code block · `/` inline code · `K` link · **Enter → publish** (`onSubmitShortcut`, CreatePost `publish()`) · Esc closes popovers · `aria-keyshortcuts`. (Chrome reserves Ctrl+Shift+S = Save As · Ctrl+Shift+C = DevTools — documented caveat.)
- **§47 Context Menu** (`EditorContextMenu.tsx`): right-click · viewport-clamped `role="menu"` · Arrow/Home/End/Enter/Esc nav · Undo/Redo/Cut/Copy/Paste(×2)/Select All/Bold/Italic/Underline/Link/Image + recent-emoji strip.
- **§48 Floating Toolbar**: on selection (selectionchange→rAF) · auto-positioned+fade · Bold/Italic/Underline · 5 swatches+remove · Link · Quote · Inline Code · Emoji.
- **§49 Slash commands** = Future. **§50 Placeholder**: `data-empty`-driven (hides on typing, `<br>`-tolerant) · dynamic localized defaults via `editorContext` (post/comment/reply/announcement/course/bio).
- **§51/§52** (autosave 1.2 s → `btl.drafts` · Saving/Saved/Failed+Retry; multi-draft registry + `/drafts`) — live since Post-Creation Part 4, unchanged.
- **§53/§54/§55**: char counter + **বাকি N** remaining · `aria-invalid` over-limit · new `paragraphCountOf()` → footer **N প্যারাগ্রাফ** · reading time ≈200 wpm.
- **§56 Accessibility**: keyshortcut hints, `aria-invalid`, Esc affordances, footer `aria-live`, focus-visible — **WCAG audit NOT run** (honest line; spec-listed).
- **§57 Mobile** (scroll toolbar · `size-9` buttons · touch-manipulation) · **§58 Tablet** (two-row toolbar ≥ md) · **§59 Desktop** (menu + floating toolbar + shortcuts).

## Part 6 — Integration, Performance & Future AI (2026-11-15, v0.7.0, DONE)
- **§60 DB map** (honest): posts/comments → tripwire-unapplied · `parent_id` adjacency (**no separate comment_replies table**) · drafts/attachments → migration v1.1 unapplied · activity trail = `security-events` (SQL `admin_logs`/`audit_snapshots`) · future_templates/ai_history = future modules.
- **§61 Post Creation**: complete since Parts 3–5 (title/media/preview/publish/draft/validation — same editor). **§63 CMS**: announcements ride the same rich composer; `/admin/cms` is toggles/renames; other CMS surfaces = future modules.
- **§62 Comments**: comment composer = shared editor in new **`lightweight` mode** (History+B/I/U+Link+Emoji only · min-h · char counter only · ≤5000) · **one-level replies** via `parentId` + "উত্তর দাও" inline editor · **admin replies** same UI · seeded admin reply (`seeded.v9`) · render via SafeHtml. Sanitize on write (demo-store) + render.
- **§64 Notifications**: **Reply Added** (new; parent author; self-reply silent; platform toggle honored) · Comment Added ✔ · Admin Announcement (broadcast via composer) ✔ · Post Published (regular → nobody) · Email/Push/SMS/Template-Updated = future.
- **§65 Performance**: **React.lazy on all 24 routes** (Landing/Login eager) + `Suspense` branded boot splash — **main bundle 729.60 → 304.56 kB (gzip 195.66 → 94.00 kB)** · per-route chunks. Memo PostCard/CommentSection · stable `onAction` · debounced autosave ✔.
- **§68 Future AI** = Future module, deliberately not built.

## Verified (demo build, 2026-11-15)
`smoke-editor.mjs` 13/13 · `smoke-editor-part4.mjs` 23/23 · `smoke-editor-part5.mjs` 23/23 · `smoke-editor-part6.mjs` 10/10 · `smoke-media.mjs` 17/17 · `smoke-security.mjs` 9/9 · `smoke-drafts` 10/10 · `smoke-admin` 13/13 · flows/comments/search/responsive green · `test:schema` 16/16 · `verify:sql` ✅ · `tsc`/`oxlint`/build ✅ (0 errors · 304.56 kB).

## What exists vs spec (honest)
| Area | Status |
| --- | --- |
| Editor, toolbar, formatting | ✅ (v0.7.0) |
| HTML output + sanitizer + export + SafeHtml | ✅ |
| Paste modes / clipboard | ✅ |
| Shortcuts / context menu / floating toolbar | ✅ (WCAG audit ✗) |
| Autosave / drafts | ✅ |
| Comments + replies (lightweight) | ✅ (DB persistence in migration v1.1, unapplied) |
| Announcements (via composer) | ✅ — same rich editor |
| Admin CMS rich surfaces (Course/Lessons/Blogs) | ⏳ future (modules don't exist) |
| Video/Audio/Table/Mention/Hashtag embeds | ⏳ future (spec markers) |
| Slash commands · Markdown export · AI (§68) | ⏳ Future |
| DB persistence of HTML (migration v1.1) · server-side sanitize · applied tripwire | ⏳ pending live Supabase project |

## Must Follow For Coding
- Use single reusable editor component everywhere (`lightweight` for comments) — never a second editor
- Always sanitize HTML before save and before render (`sanitizeRichHtml`; SafeHtml for render)
- Never allow inline JS or event handlers; href only safe protocols
- Use secure links (`target=_blank rel=noopener noreferrer`)
- Validate all media uploads (magic bytes)
- Support keyboard shortcuts + `aria-keyshortcuts`
- Mobile-first responsive toolbar (scroll < md, two-row ≥ md)
- Integrate with autosave/draft from Post Creation
- Follow allowed tags/attributes strictly (btl-* class tokens only)
- Keep output clean and semantic

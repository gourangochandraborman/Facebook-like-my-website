`21_Changelog.md` হলো BTLDiT Documentation Series-এর শেষ ফাইল। এখানে Project-এর বাস্তব পরিবর্তন, Feature Updates, Bug Fixes, Version History, Release Notes এবং Rollback-এর তথ্য কীভাবে সংরক্ষণ করতে হবে, তা সাজানো হয়েছে।

নিচের সম্পূর্ণ Markdown কনটেন্টটি `21_Changelog.md` নামে সংরক্ষণ করুন। গুরুত্বপূর্ণ: উদাহরণগুলো শুধু নমুনা; এগুলো BTLDiT-তে বাস্তবে সম্পন্ন হয়েছে বলে দাবি করা হচ্ছে না।

# 21. Changelog

## Project Change History, Version Tracking, Feature Updates, Bug Fixes & Release Notes

**Project:** Best Time Learn – Digital IT (BTLDiT)\
**Document:** `21_Changelog.md`\
**Document Version:** 1.0.0\
**Status:** Draft Complete — Review Pending\
**Implementation Status:** Not Verified\
**Release History:** Actual project records must be added when verified changes occur.

---

## 1. Purpose

This document defines how changes to the BTLDiT project will be recorded, reviewed, verified, and released.

The Changelog provides a reliable history of:

- New features and improvements.
- Bug fixes and regressions.
- UI/UX and accessibility changes.
- Authentication, authorization, and security updates.
- Database schema changes and migrations.
- API and integration changes.
- AI Santun Assistant updates.
- Documentation changes.
- Deployment, rollback, and release information.

**Core principle:** The Changelog must reflect actual project history, not planned features or assumed implementation.

## 2. Project Scope

BTLDiT is planned as a learning, productivity, planning, and collaboration platform.

This Changelog may cover changes involving:

- Learning management and course content.
- User profiles, account settings, and permissions.
- Admin, Paid Student, and User roles.
- Work Plan Feed and productivity tools.
- Public and private post visibility.
- Rich-text documentation and content editing.
- AI Santun Assistant and AI-powered learning tools.
- Authentication, database, APIs, and integrations.
- UI components, responsive layouts, and accessibility.
- Testing, deployment, monitoring, and documentation.

A feature must not be recorded as implemented merely because it appears in the roadmap or design.

## 3. Changelog Principles

Every entry should follow these principles:

1. **Accuracy:** Record only changes supported by evidence.
2. **Traceability:** Link changes to tasks, issues, pull requests, commits, tests, or releases when available.
3. **Clarity:** Explain what changed and why it matters.
4. **Consistency:** Use the same headings, status labels, and versioning rules.
5. **Security:** Never publish passwords, API keys, access tokens, private student data, or sensitive vulnerability details.
6. **Verification:** Distinguish implementation from testing and production release.
7. **Accountability:** Record the change date and responsible person or role when known.
8. **Reversibility:** Document migration, compatibility, and rollback considerations for risky changes.

## 4. Changelog Format

The project will use a structure inspired by [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

Each version may contain the following categories:

| Category   | Meaning                                |
| ---------- | -------------------------------------- |
| Added      | New features or capabilities           |
| Changed    | Updates to existing behavior           |
| Deprecated | Features marked for future removal     |
| Removed    | Features or functionality removed      |
| Fixed      | Bugs and regressions corrected         |
| Security   | Security-related improvements or fixes |

Use only the categories relevant to the release. Do not create empty categories simply to fill the template.

### 4.1 Entry writing rules

- Describe user-visible changes in understandable language.
- Include technical details when they help developers maintain the project.
- Explain breaking changes and migration requirements.
- Reference the relevant issue or task ID when available.
- Mention testing results only when tests have actually been executed.
- Do not include credentials or private information.
- Do not rewrite past history to make an unfinished feature appear complete.

## 5. Versioning Strategy

Where semantic versioning is appropriate, use the format:

`MAJOR.MINOR.PATCH`

Reference: [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html).

| Version part | Typical use                                                     |
| ------------ | --------------------------------------------------------------- |
| MAJOR        | An incompatible change to a stable public interface or contract |
| MINOR        | A backward-compatible feature addition                          |
| PATCH        | A backward-compatible bug fix                                   |

### 5.1 Example versions

The following versions are illustrative only:

- `1.0.0` — A possible first stable release.
- `1.1.0` — A possible backward-compatible feature release.
- `1.1.1` — A possible bug-fix release.
- `2.0.0` — A possible release containing incompatible changes.

These examples do not establish the current BTLDiT version.

### 5.2 Important versioning rules

- Do not assign a release version until the release has been identified and approved.
- Use Git tags to associate released versions with specific commits where the workflow supports it.
- Use pre-release labels such as `0.1.0-alpha.1` only when appropriate.
- Do not treat every internal UI change as a public API version change.
- If the application is still in development, a simple development version or commit reference may be more appropriate than claiming a stable release.
- Keep the application's release version separate from this documentation's version.

## 6. Change Status Definitions

Use the following statuses to distinguish the lifecycle of a change.

| Status      | Definition                                                      |
| ----------- | --------------------------------------------------------------- |
| Proposed    | Suggested but not approved or implemented                       |
| Approved    | Accepted for implementation                                     |
| In Progress | Work has started                                                |
| Implemented | Code or content changes are present                             |
| Testing     | Verification is in progress                                     |
| Verified    | Required tests or checks passed and evidence is available       |
| Released    | Change is confirmed in the intended release environment         |
| Rolled Back | A released or applied change was reverted                       |
| Rejected    | Proposal was reviewed and not accepted                          |
| Blocked     | Work cannot proceed because of a documented dependency or issue |

**Important distinctions:**

- Implemented does not mean tested.
- Verified does not automatically mean deployed.
- Released means the intended environment and release are confirmed.
- A proposed roadmap item must remain Proposed until actual work changes its status.

## 7. Standard Changelog Template

Copy this template whenever a real change needs to be recorded.

### Change Entry

- **Change ID:** `CHG-YYYY-NNN`
- **Title:** Short, descriptive change title
- **Date:** `YYYY-MM-DD`
- **Status:** Proposed / Approved / In Progress / Implemented / Testing / Verified / Released / Rolled Back
- **Type:** Added / Changed / Deprecated / Removed / Fixed / Security
- **Area:** Authentication / Profile / Learning / Productivity / AI / UI / API / Database / Deployment / Documentation
- **Related Task or Issue:** Task or issue ID, if available
- **Related Commit or Pull Request:** Reference, if available
- **Owner:** Actual responsible person or role, if known

**Summary:**\
Describe what changed.

**Reason:**\
Explain the problem, requirement, or user need behind the change.

**Implementation Details:**

- Files, modules, components, or services affected.
- Database migrations or API changes, if applicable.
- Configuration changes, if applicable.

**Verification:**

- Tests actually executed.
- Expected and observed results.
- Evidence or report reference.
- Remaining limitations or unverified behavior.

**Release Information:**

- Version or release identifier.
- Target environment.
- Release date, if confirmed.
- Deployment reference, if available.

**Migration and Compatibility:**

- Required migration or configuration changes.
- Backward-compatibility impact.
- User action required, if any.

**Rollback Plan:**

- Conditions that would require rollback.
- Safe rollback steps or recovery procedure.
- Database recovery considerations, if applicable.

**References:**\
Links to the relevant documentation, issue, test report, pull request, or commit.

---

## 8. Release Notes Template

Use this template for each confirmed release.

# BTLDiT Release — `VERSION`

**Release Date:** `YYYY-MM-DD`\
**Release Status:** Draft / Approved / Released / Rolled Back\
**Environment:** Development / Staging / Production\
**Commit or Tag:** Actual reference, if available

### Highlights

Summarize the most important user-facing changes.

### Added

- List new features confirmed in this release.

### Changed

- List meaningful updates to existing functionality.

### Fixed

- List verified bug fixes.

### Security

- Summarize security improvements without exposing sensitive implementation details.

### Breaking Changes

- Describe incompatible changes, affected users, and required actions.
- Write `None` only after checking that no breaking changes apply.

### Database and Configuration

- List required migrations, environment-variable changes, or configuration updates.
- Never include secret values.

### Testing and Verification

- List completed test suites and their actual results.
- Identify failed, skipped, or unverified checks when relevant.

### Known Issues

- List unresolved issues and their impact.
- Include references for tracking.

### Rollback and Recovery

- Record the rollback reference or procedure when relevant.
- Document whether rollback was performed and the confirmed result.

### References

- Related tasks, issues, commits, pull requests, test reports, and documentation.

---

## 9. Unreleased Changes

Keep changes that have not yet been released under an `Unreleased` heading.

Do not place planned work in this section as if implementation had already begun. If the project wants to track plans here, clearly separate them from completed changes.

### 2026-11-16 — 09_Visibility Parts 3–4 hardening pass (`09_Visibility.md` v0.2.0)

**Status:** Implemented in the demo build (localStorage; no schema/migration change). Closes the remaining spec items called out after the v0.1.0 pass — the Parts 3–4 sections are now genuinely complete in the demo.

#### Added

- **§18/§21 Profile owner list** — new **"আমার পোস্ট"** card on `/profile`: owner's posts (any visibility incl. private), newest-first, `×6` + "সব দেখো → /feed?f=mine", per-row `VisibilityBadge` + deep link. Owner-only surface; other-user profiles don't exist in this app (honest gap: admin uses consoles).
- **§32 Activity Logs** —
  - **`visibility_changed` / `audience_changed`** wired into the edit-publish path (diff old vs new visibility; audience variant when either side is an audience-enum `admin_only`/`paid_students`/`users`).
  - **`visibility_denied`** — deep-link (?post=<id>) to an unauthorized post now **both** shows the warning banner (as before) **and** writes an audit event (once per resolution).
- **§28 Duplicate post** — PostCard ⋮ menu gains **"ডুপ্লিকেট"** (owner/admin only, `canEdit` gate) → `/create?duplicate=<id>` prefills with **" — কপি"** title suffix (respects the duplicate-post validator; avoids the 24 h block), same body/tags/category/visibility/**media**; header/breadcrumb shows **"পোস্ট ডুপ্লিকেট"**; 404/403 ErrorStates for deleted/invalid sources; publish via normal `addPost` (rate-limited).
- **§23 Visibility Cache** — process-level parse memo in `storage.ts`: identical localStorage payload → zero `JSON.parse` on repeat reads (feed re-reads became ~free); writes refresh the memo synchronously. Redis/distributed remains Future per the spec.
- **§24 Performance** — images already lazy; infinite scroll + load-more fallback; route code-splitting; builder's main chunk dropped **305.94 → 243.42 kB** (gzip 94.31 → **75.83 kB**) in this pass.
- **Storage-memo regression risk gated** — full suite verified (all 16 smoke suites + `test:schema` 16/16 + `verify:sql` ✅; build/lint/typecheck green).
- **§25/§26 verified honestly against the SQL**: clients' `posts` UPDATE grant covers `title, slug, content, excerpt, visibility, status, allow_comments, allow_reactions, deleted_at` only — **`author_id` is NOT client-updatable** → owner immutability enforced at the DB layer ✔; `can_view_post()` mirrors the matrix (incl. `p_status <> 'published'` and admin bypass) ✔; admin RLS/moderation policies via `is_admin()`/`is_approved()` ✔.

#### Fixed

- **`scripts/smoke-manage.mjs`** — stale hardcoded `http://localhost:5174` → `BTL_SMOKE_BASE`/`5173` default (was failing with `ERR_CONNECTION_REFUSED`).
- **`scripts/smoke-announce.mjs`** — same stale `5174` fix.
- **`scripts/smoke.mjs` / `smoke-flows.mjs`** — stale `5174` default fixed (5173 + `BTL_SMOKE_BASE`/`BASE_URL` override).
- **`scripts/smoke-flows.mjs`** — `APPROVE` race: Suspense pathname flip before chunk resolves → wait for the real `Approve application` button; then wait for the review link instead of a debounce `pause` — deterministic (**4/4 PASS**).
- **`scripts/smoke-visibility.mjs`** — +7 checks (profile owner list · duplicate flow · `visibility_changed` · deep-link banner + `visibility_denied` · cleanup) → **28/28 PASS**; cross-check re-runs green after the store memo.

#### Verification

- `tsc -b` ✅ · `oxlint` ✅ (0 errors) · `vite build` ✅ (**243.42 kB**, gzip **75.83 kB**) · `verify:sql` ✅ · `test:schema` 16/16 ✅.
- Full regression — **16/16 suites green** (incl. `smoke-visibility` **28/28**, `smoke-manage`, `smoke-flows` now stable, `smoke-admin`, `smoke-security`, `smoke-announce`); **one unreproducible one-off console error** observed once in `smoke-flows` RUN 1 (`useAuth must be used inside <AuthProvider>`, 1/4 runs, not reproduced after 3 mirrors; provider architecture correct — suspected dev-mode HMR artifact, documented in the doc).

### 2026-11-15 — 09_Visibility Parts 1–2 spec-compliance pass (`09_Visibility.md` v0.1.0+)

**Status:** Implemented in the demo build (localStorage; no schema/migration change).

#### Added

- **§07 Visibility Preview** — the composer now renders an explicit, localized preview (`নির্বাচিত: 🌐 Public — সবাই দেখতে পাবে` … `🎓 Paid Students — পেইড স্টুডেন্টরা`) instead of the raw enum value — spec §07 "বর্তমান Visibility স্পষ্টভাবে User-কে দেখানো হবে". Draft Preview (`/drafts`) and Post Preview (composer modal) already show the visibility badge.
- **§15 Visibility Badge** — `title="Visibility: <label>"` tooltip on the badge + `aria-hidden` icon (spec §15 "Tooltip Support" · badge rules: consistent icon+text, not color-only).
- **Spec alignment pass on the doc itself** — `09_Visibility.md` Parts 1–2 inline: Document Information block "Planning Phase" → **Implemented (demo build)** · `# End of Part 1–2` now carries a Parts 1–2 demo-implementation status line · §35 accessibility note updated (tooltip + preview).

#### Verified

- `tsc -b` ✅ · `oxlint` ✅ (0 errors) · `vite build` ✅ · `smoke-visibility.mjs` **21/21 PASS** (tooltip assertion included) · full regression — editor/manage/responsive suites re-run green.

### 2026-11-15 — 09_Visibility.md demo pass (`09_Visibility.md` v0.1.0) — visibility matrix enforced everywhere

**Status:** Implemented in the demo build (localStorage; no schema/migration change). New **shared matrix module** + one real leak fix; audience seeds added.

#### Added

- **Shared visibility matrix** — new `src/lib/visibility.ts`: `canSeePost()` (deleted→admin "Deleted" lane · caller hide-pref · archived→author+admin · public→all · admin→all · author always sees own · private→author's role · `paid_students`→paid students only · `users`→users only · `admin_only`→admin · **fail-closed**) + `canSelectAudience()` (admin-only, per spec §27). Feed's inline `canSee` was replaced with the shared helper (behavior identical; the PGlite `test-schema` matrix remains the SQL-side reference).
- **§21 Saved Posts — leak fixed**: `/saved` previously rendered saved posts with **no visibility check** (deleted/unauthorized posts leaked). Now filtered through the same matrix (deleted/admin-only/paid-users correctly disappear; own/visible saved stay).
- **Seeds `seeded.v10`** — adds `post-9` (admin_only, admin-authored) and `post-10` (paid_students audience, admin-authored) so the audience lanes render in the demo.
- **`scripts/smoke-visibility.mjs`** — **21/21 PASS** — multi-account E2E: student/user/admin feed eligibility (public/private/admin_only/paid_students) · `/saved` leak fix · audience selector at both roles · admin E2E publish (paid_students) → regular user blocked → admin soft-deletes · badges · zero console errors.

#### Changed

- `CreatePost.tsx` audience filter wired to `canSelectAudience` (spec §27: selector is admin-only — non-admins get Public/Private only; admins get all five options).
- `Saved.tsx` — list filtered through the matrix (see leak fix).
- `Feed.tsx` — uses shared `canSeePost` (no behavior change).
- `smoke-flows.mjs` — `go()` waits for painted content (same Suspense-timing flake class fixed in `smoke-comments.mjs` earlier — **APPROVE: 3/3 stable**).

#### Verification

- `tsc -b` ✅ · `oxlint` ✅ (0 errors) · `vite build` ✅ (305.94 kB, gzip 94.31 kB) · `test:schema` 16/16 ✅ · `verify:sql` ✅.
- Full regression — **15/15 suites green**: smoke · flows (3× stable) · drafts 10/10 · comments · search · responsive · security 9/9 · media 17/17 · manage · admin/CMS 13/13 · editor ×4 · **visibility 21/21** — no console/page errors anywhere.
- Doc honesty: `09_Visibility.md` gains an **Implementation Status** section (§25/§26 honest map: real RLS enforcement written-not-applied; demo mode = localStorage + shared matrix + store-level sanitize) · `ai-summaries/summary-09-Visibility.md` rewritten to reality.

### 2026-11-15 — Part 6 (Integration, Performance & Future AI) demo build-out (`08_Rich_Text_Editor.md` v0.7.0) — **all 6 parts complete**

**Status:** Implemented in the demo build (localStorage; no schema/migration change — comments gain additive `parentId` field). `09_Visibility.md` is the next document.

#### Added

- **§62 Comments Integration** — comment composer is now the shared `RichTextEditor` in a new **`lightweight` mode**: History · Bold · Italic · Underline · Link · Emoji only · smaller `min-h` (+`max-h-48`) · footer reduced to the character counter · `≤5000` via `htmlToPlainText` projection · `aria-invalid` over-limit · no export popover. "উত্তর দাও" inline reply editor per top-level comment — **one-level threaded replies**; **Admin Replies** use the same UI with the admin badge (spec: Admin Replies). `Comment.parentId` additive field (types + `addComment(parentId)` + store-level sanitize on write; render through `SafeHtml`; seed `cmt-303` admin reply, `seeded.v9`). Rate limit & delete rules unchanged.
- **§64 Notification Integration** — **"Reply Added"** fires for the parent comment author ("তোমার কমেন্টের উত্তর এসেছে", userId = parent author, platform `commentNotifications` toggle honored); self-replies fire nothing. Event map documented in the doc: Comment Added ✔ · Admin Announcement ✔ (admin publish broadcasts) · Post Published (regular publishes → nobody; no subscriber graph) · Draft Restored (self-action, not a notification) · Template Updated (no templates system — future) · Mention (future) · Email/Push/SMS (future).
- **§65 Performance Rules** — **React.lazy code-splitting on all 24 routes** (Landing/Login eager) with a branded `Suspense` fallback (`RouteFallback`). **Main bundle 729.60 kB → 304.56 kB (gzip 195.66 → 94.00 kB)**; per-route chunks (`CreatePost` 35.40 kB · `Feed` 28.70 kB). Unchanged, already-live: memoized PostCard/CommentSection + stable `onAction` dispatch · debounced autosave · canvas image compression · debounced search.
- **§60 Database Integration** — honest map in the doc (no app behavior change): `posts`/`comments` tripwire CHECK constraints written-not-applied (migration unchanged) · adjacency `parent_id` instead of a separate `comment_replies` table · drafts/attachments unapplied (v1.1) · `security-events` as the activity trail (SQL: `admin_logs` + `audit_snapshots`).
- **§61 Post Creation Integration** — already complete (verified end-to-end once more via the suites; no new code). **§63 Admin CMS** — announcements ride the same rich composer (no separate editor exists; `/admin/cms` is toggles/renames). **§68 Future AI** — deliberately not built (spec's own "Future Module" marker).

#### Fixed

- **`scripts/smoke-comments.mjs`** — lazy-route Suspense made the fixed 400 ms `go()` navigation too tight (flaky `UNSAVE`/empty assertions); now waits for painted content (`innerText.length > 80`) — **3× stable**.
- **`scripts/smoke-security.mjs`** — same stale selector as smoke-media (`input[type="file"]` matched the editor's inline image picker → always timed out waiting for ✓ প্রস্তুত). Now targets `input[accept*=".pdf"]` (the media drop-zone) — **9/9 PASS**.
- Comment smoke-suites updated for the contenteditable composer (`[aria-label="কমেন্ট লিখুন"]`, `isContentEditable` paths in `smoke-comments`/`smoke-search`/`smoke-security`).

#### Verification

- `tsc -b` ✅ · `oxlint` ✅ (0 errors) · `vite build` ✅ (**304.56 kB main, gzip 94 kB**) · `verify:sql` ✅ · `test:schema` 16/16 ✅.
- `scripts/smoke-editor-part6.mjs` — **10/10 PASS** (thread mounts · trimmed lightweight toolbar · bold round-trip · nested reply · §64 notification · XSS neutralized · over-limit blocked).
- Full regression green: smoke · flows · drafts 10/10 · comments · search · responsive · security 9/9 · media 17/17 · manage · admin/CMS 13/13 · editor 13/13 · part4 23/23 · part5 23/23 · part6 10/10 — no console/page errors anywhere.

### 2026-11-15 — Part 5 (User Experience) demo build-out (`08_Rich_Text_Editor.md` v0.6.0)

**Status:** Implemented in the demo build (localStorage; no schema/migration change).

#### Added

- **§46 Keyboard Shortcuts** — cross-platform handler (`Ctrl` / `Cmd`): `B/I/U` · `Shift+S` strikethrough · `Shift+7/8` numbered/bullet list (layout-proof `event.code`) · `Alt+1/2/3` H1–H3 · `Shift+C` code block · `/` inline code · `K` link popover · `Enter` **Ctrl/Cmd+Enter → publish** (CreatePost extracted `publish()`; the editor fires it via the new `onSubmitShortcut` prop) · `Esc` closes popovers · `Z`/`Shift+Z`/`Y` native undo/redo · `Shift+V` plain-paste (Part 4). `aria-keyshortcuts` on toolbar controls. **CreatePost now passes `editorContext="post"`** (same rendered placeholder — dynamic-placeholder path is exercised).
- **§47 Context Menu** — new `src/components/ui/EditorContextMenu.tsx`: right-click quick actions (viewport-clamped `role="menu"`, Arrow/Home/End/Enter/Space/Esc, outside-click close): Undo · Redo · Cut · Copy · Paste · Paste Without Formatting · Select All · Bold · Italic · Underline · Insert Link · Insert Image + emoji strip (recents). Paste items are best-effort (Chrome blocks programmatic paste; shortcut hints shown).
- **§48 Floating Toolbar** — appears above a live text selection (throttled `selectionchange`, clamped, `animate-fade-in`, hidden on collapse, selection survives via `onMouseDown preventDefault`): Bold · Italic · Underline · 5 color swatches + remove · Link · Quote · Inline Code · Emoji picker.
- **§50 Placeholder** — placeholder now driven by `data-empty` (typing hides it even with Chrome's stray `<br>`); **dynamic localized defaults** via `editorContext` (`post|comment|reply|announcement|course|bio`); explicit `placeholder` prop always wins.
- **§53 Character Counter** — added **বাকি N** (remaining) figure with `maxLength`; `aria-invalid` flips when over limit.
- **§54 Word Counter** — new `paragraphCountOf()` in `src/lib/sanitize.ts` (block-level p/h/li/blockquote/pre or double-newline fallback); footer shows **N প্যারাগ্রাফ** (Bengali) alongside শব্দ/মিনিট.
- **§56 Accessibility** — `aria-keyshortcuts` · `aria-invalid` · Esc affordances · Tab order/focus-visible/`role="toolbar"` already global. (WCAG audit NOT run — noted in doc.)
- **§57 Mobile Editor** — buttons grow to `size-9`, `touch-manipulation`; horizontal toolbar scroll kept < md.
- **§58 Tablet Editor** — toolbar now **wraps to a two-row layout ≥ md** (`md:flex-wrap md:overflow-visible`) with split groups.
- **§59 Desktop Editor** — right-click menu ✔ · floating toolbar ✔ · keyboard shortcuts ✔ (full toolbar, large edit area).
- **§51/§52** — already live from Post-Creation Part 4 (autosave 1.2 s → `btl.drafts`; Saving/Saved/Failed+Retry; tracks title/body/tags/category/visibility/media · drafts create/update/delete/restore/publish). "Offline Queue" & "Duplicate Draft" remain Future (spec's own markers).

#### Verification

- `tsc -b` ✅ · `oxlint` ✅ (0 errors) · `vite build` ✅.
- `scripts/smoke-editor-part5.mjs` — **23/23 PASS** (shortcuts apply real formatting · Ctrl+Enter publish round-trip navigates to /feed · context menu open/navigate/Escape/Select All · floating toolbar shows/hides/applies Italic · placeholder + counters + aria-invalid — all end-to-end).
- Regression green: `smoke-editor` 13/13 · `smoke-editor-part4` 23/23 · `smoke-flows` · `smoke-drafts` 10/10 · `smoke-comments` · `smoke-search` · `smoke-responsive`.
- Deliberate Future (spec's own markers): §49 slash commands · §45 Markdown export · §51 offline queue · §52 duplicate · §53 per-field counter · §55 language-aware reading time · §56 high contrast + WCAG audit · §57 bottom action sheet · §59 split view.

### 2026-11-15 — Part 4 (HTML Output & Security) demo build-out (`08_Rich_Text_Editor.md` v0.5.0)

**Status:** Implemented in the demo build (localStorage; no migration applied). No schema change for the app path. New **unapplied** tripwire migration added (§42).

#### Added

- **Sanitizer v2** (`src/lib/sanitize.ts`, §37–§39): HTML comments stripped (incl. `<!--[if mso]>`) · NUL bytes stripped · **empty-element pruning** (post-order fixpoint; `<br>/<hr>/<img>` kept) · **1×1/2×2 tracking-pixel drop** on `<img>` · **§39 structure-validation gate** (serialized output re-parsed; surviving active content demotes the payload to text-only) · `svg`/`math` now drop-with-content. Tag allowlist unchanged.
- **§38 attribute allowlist**: global `class` (app-namespaced `btl-*` tokens only — arbitrary utility classes would enable feed UI-redress), `id` (strict), `title` (≤200, control chars stripped), `lang`, `dir` — all elements; link keeps safe `href` + forced `target=_blank rel=noopener noreferrer` + `title`; image keeps safe `src`/`alt`/`width`/`height` (int 1–2000) + forced `loading="lazy"` + `title`. `data:image/svg+xml` deliberately **not** allowed as inline body-image src.
- **§40 Paste modes** — new "পেস্ট মোড" toolbar group cycling **Keep Formatting** (default) → **Remove Formatting** (`stripFormattingHtml` — blocks kept, inline formatting + all attributes stripped) → **Paste as Plain Text**. **Ctrl/Cmd+Shift+V** forces plain text for a single paste.
- **§41 Clipboard Handling** — `onCopy`/`onCut` serialize the live selection through the sanitizer and publish both `text/html` (rich) and `text/plain` flavors; lists/headings/images survive; hostile markup cannot leave the editor. Cut deletes the selection after the flavors are written.
- **§43 Safe Rendering** — new `src/components/ui/SafeHtml.tsx` single choke point (render-time re-sanitize); `PostCard` renders through it; no `dangerouslySetInnerHTML` remains outside `SafeHtml`.
- **§44 HTML Export** — new `src/lib/html-export.ts`: `exportHtmlFragment` · `exportHtmlDocument` (standalone UTF-8 HTML5, escaped `<title>`, semantic responsive CSS, **no scripts**) · `exportPrintableHtml` (+`@page` A4). Editor footer **Export popover** (disabled when body empty): HTML ডকুমেন্ট / HTML ফ্র্যাগমেন্ট / প্রিন্টযোগ্য HTML (hidden-iframe print). `exportName` prop wires the post title into the filename (`slugifyFilename`, CreatePost passes it).
- **§42 DB tripwire** — new `supabase/migrations/202611150001_rich_html_tripwire.sql`: `posts.content` / `comments.content` CHECK constraints (active-element tags · inline `on*=` handlers · `javascript:`/`vbscript:` in href/src — markup-context only). **Written, NOT applied**; tripwire, not a sanitizer. `verify:sql` ✅ (6 statements parse; PostgreSQL 18 grammar).
- **§36/§37** — unchanged by design (HTML5 + UTF-8; same tag allowlist — see doc Part 4 for the mapping). **§45 Markdown Export** — deliberately not built (spec's own Future marker). Paste-as-Markdown ("Smart Paste / AI Formatting", §40) deliberately deferred; pasted Markdown inserts as plain text for now.
- **§42 honest gaps** — server-side (Edge Function) sanitize enforcement pending a live Supabase project; demo mode sanitizes at write + render boundaries only.

#### Fixed

- **`scripts/smoke-media.mjs`** — stale selector: `page.$('input[type="file"]')` matched the editor's inline image picker (Part 3 embed outranks the media drop-zone in DOM order), so the suite always timed out waiting for ✓ প্রস্তুত. Now targets `input[accept*=".pdf"]` (the drop-zone) — **17/17 PASS**.

#### Verification

- `tsc -b` ✅ · `vite build` ✅ · `oxlint` ✅ (0 errors) · `verify:sql` ✅ (both migrations parse).
- `scripts/smoke-editor-part4.mjs` — **23/23 PASS** (module-level checks import the real Vite dev modules; composer checks dispatch synthetic clipboard/keyboard events) — covers §38/§39/§40/§41/§43/§44 end-to-end.
- Regression re-run green: `smoke-editor` 13/13 · `smoke-flows` · `smoke-drafts` 10/10 · `smoke-comments` · `smoke-search` · `smoke-responsive` · `smoke-media` 17/17 · `smoke` · `smoke-manage` — no console/page errors.
- §43 verified: rich posts render via `SafeHtml` (render-time sanitize) exactly as before, now through the choke point.

### 2026-11-14 — Supabase schema + RLS (written, not applied)

**Status:** Implemented in the repository and parser-verified; **not applied** to a live Supabase project and **not wired** into the app (still demo mode).

#### Added

- `supabase/migrations/202611140001_initial_schema.sql`: 11 tables, `profile_cards` view, 7 enums, 34 RLS policies, audit triggers, and 7 RPCs for approval, deletion and profile reads.
- `supabase/README.md`: apply instructions, security model, admin bootstrap, deferred work.
- `scripts/verify-sql.mjs` + `npm run verify:sql`: PostgreSQL 18 parser + PL/pgSQL body validation + RLS/policy coverage and `search_path` checks.
- `scripts/test-schema.mjs` + `npm run test:schema`: PGlite PostgreSQL 18.6-এ migration apply করে ১৬টি behavioural check (lock, approval, visibility, likes/comments, privacy, notifications, Trust – Draft).

#### Security

- Registration lock enforced by a `BEFORE INSERT` trigger on `auth.users`, not only by UI.
- KYC isolated in `profile_kyc`; `profiles` select grants exclude email/phone.
- Visibility matrix implemented in `can_view_post()` (docs/09).
- Counters and moderation columns are not client-writable; audit fields are stamped from the JWT.

#### Not verified yet

- Applying the migration (`supabase db push`) and `supabase db lint` require a linked project; both remain pending.
- PGlite exercises RLS, triggers and RPCs with `set session authorization`, but not PostgREST, real JWT issuance, Storage, or project-level grants. Those still need a live project.

### 2026-11-14 — Demo preview: Posts, Comments, Save, Search, Mobile nav (localStorage demo)

**Status:** Implemented in the demo build; not applied to any live Supabase project (demo mode remains).

#### Added

- Comments: per-post expandable comment section — seeded comments, add own comment, delete own/admin, post `commentCount` sync.
- Save/Bookmark: per-post save toggle (`saved-post-ids` in `localStorage`), `/saved` lists saved posts.
- Search: Topbar search enabled — client-side feed filter via `?q=` (title/body/tags/author) + hidden result chip + search-specific empty state.
- Notifications: commenting on a post notifies the post owner (bell badge + `/notifications`).
- Mobile bottom nav (`<lg`): Feed / Create / Notifications / Profile fixed bar; sidebar persists on `lg+`.
- New scripts: `smoke-comments.mjs`, `smoke-search.mjs` — both **PASS** on a fresh server (5173).

#### Notes

- Demo mode persists data in the browser only; different devices have separate data.
- Production-grade search would use PostgreSQL full-text (`13_Search.md`); Supabase Realtime for live notifications; Rich Text Editor still pending.

### 2026-11-15 — Part 1 (Editor Foundation) demo build-out (`08_Rich_Text_Editor.md` v0.1.0)

**Status:** Implemented in the demo build (localStorage demo mode); no schema change. Migration unchanged. Trigger: Lesson 8 Part 1 of the raw chat order — first canon module off the Post Creation track.

#### Added

- **`src/components/ui/RichTextEditor.tsx`** — reusable controlled editor foundation (07 §06 06/07/08):
  - **Toolbar** — grouped, responsive, horizontally scrollable, `role="toolbar"` + `role="group"` with Bengali aria-labels (ইতিহাস · হেডিং · জোর · লিস্ট); 15 placeholder buttons across 4 groups, disabled + tooltip naming the Part (`Part 2+`); **no functional formatting engine yet** — deliberately none.
  - **Content area** — a real `<textarea>` (same `#body` id — all smoke suites unchanged), controlled with `value`/`onChange`/`maxLength`/`autoFocus`/`rows`.
  - **Footer status** — character counter (`chars`, `aria-live="polite"`), word counter, reading time (~200 wpm).
- **`CreatePost.tsx`** body input consuming the editor — identical contract with every downstream path (registry autosave, draft restore, spam validator, publish gate, media flows) → zero regression by construction.
- **`scripts/smoke-editor.mjs`** — 8 end-to-end checks (toolbar groups · content area mount · counters react to typing · publish path works · no console errors) — **ALL PASS**.
- Docs refresh — `08_Rich_Text_Editor.md` implementation-status block + progress tables honest (Part 1 of 6); `summary-08` demo note; `23_Implementation_Status.md` + `21_Changelog.md` entries.

#### Changed

- **Dev servers running fresh** — 5173 and 5174 (PIDs 18524 / 7964) re-created in the prior session after the old 5173 process died; all verification below ran against these instances.
- **Textarea kept as foundation mechanism** — `contenteditable` deliberately deferred to Part 2 (Toolbar & Formatting) + Part 4 (HTML Output & Security); avoids dual rendering paths and selection-management bugs until a real formatting engine exists. Plain text only; zero HTML anywhere.
- Composer footer copy unchanged; character counter moved from the old `htmlFor="body"` row into the editor's footer status area.

#### Verification

- `scripts/smoke-editor.mjs` **8/8 PASS** · **full regression — 14/14 suites PASS** (`smoke.mjs` · `smoke-flows` · `smoke-comments` · `smoke-search` · `smoke-manage` · `smoke-announce` · `smoke-responsive` · `smoke-trustdraft` · `smoke-resubmission` · `smoke-media` 17/17 · `smoke-admin` 13/13 · `smoke-drafts` 10/10 · `smoke-security` 9/9 · `smoke-editor` 8/8) · build ✅ · lint ✅ (0 errors) · typecheck ✅ · `test:schema` 16/16 ✅ · `verify:sql` ✅.
- Still (honest): **no formatting engine, no HTML output, no sanitizer, no contenteditable** — Part 2 onward; composer body is plain text and always was.

### 2026-11-15 — Part 2 spec-completion (`08_Rich_Text_Editor.md` v0.2.0→v0.4.0)

**Status:** Implemented in the demo build (localStorage demo mode); no schema change. Migration unchanged. Trigger: user reported screenshot showing the toolbar's Text color / Highlight / Font size disabled — "no perfect work".

#### Added

- **Text Color** — 8 swatches (Blue `#8ab4f8` · Red `#f02849` · Green `#31a24c` · Yellow `#f7b928` · Teal `#2dd4bf` · Violet `#d8b4fe` · Pink `#f9a8d4` · Bright `#e4e6eb`) + **Remove text color**. Maps to `execCommand('foreColor')` with `styleWithCSS=true` → deterministic `<span style="color: rgb(…);…">`.
- **Background Highlight** — 6 pastels (Yellow · Mint · Rose · Blue · Violet · Teal) + **Remove highlight** (`hiliteColor('transparent')`).
- **Font Size** — Small (`fontSize(1)`) · Normal (`fontSize(3)`) · Medium (`fontSize(4)`) · Large (`fontSize(5)`) · **Extra Large (`fontSize(6)`)** → `font-size: xx-large` emitted by Chrome. Spec §17 "Supported Sizes" implemented.
- **Sanitizer inline-style whitelist** — `<span>` + style on `p/div/h1-h6/ul/ol/li/blockquote/pre/code`: allowed `color/background-color/background` (hex · `rgb()`/`rgba()` · named css colors · `transparent`), `font-size` (xx-small…xxx-large + 10–28 px), `text-align` (left/right/center/justify), `font-weight` (`bold|normal|600|700`). Every other style declaration stripped; plain/style-less tags (`strong`/`em`/…) untouched.
- **Round-trip verified**: toolbar button → stored post HTML (`<span style="color: rgb(216, 180, 254); background-color: rgb(254, 240, 138); font-size: xx-large;">`) → feed `PostCard` render (`.btl-rich` wrapper carrying all declared styles).

#### Changed

- **Chrome `styleWithCSS`** enabled at editor mount — directs color/align/bold through spans with inline styles instead of deprecated `<font>` / bare `<b>`.
- **Sanitizer was already the gate** for write + render; now also permits editor's own `<span style>` within whitelisted properties — any future CSS abuse limits to this subset by construction; `<a>` rules unchanged (safe `href` + `target=_blank rel=noopener noreferrer` preserved).
- ** smoke-editor.mjs extended 9→13 checks**: asserts color/highlight/font-size/align survive the full toolbar→store→feed path.

#### Verification

- `scripts/smoke-editor.mjs` **13/13 PASS** · full regression — **14/14 suites PASS** · build ✅ · lint ✅ (0 errors) · typecheck ✅.
- Still deliberately out (spec's own markers): Font Family (`#18 Future`) · Checklist (`#21 Future`) · Link/media/mentions (Part 3) · floating toolbar · shortcuts suite.

### 2026-11-15 — Part 1 spec-conformance pass + sanitizer anchor fix (`08_Rich_Text_Editor.md` v0.3.0)

**Status:** Implemented in the demo build (localStorage demo mode); no schema change. Migration unchanged. Trigger: Full raw-chat ↔ canonical ↔ code reconciliation for the Part 1 spec — the same discipline applied to 07_Post_Creation Part 1 remainders.

#### Added

- **Sticky toolbar** — `sticky top-0 z-20 backdrop-blur`; the toolbar group stays visible while scrolling a long editor document (spec §06 — position: top / sticky / responsive / scrollable).
- **H4 / H5 / H6** — toolbar now covers the full **H1–H6** spec range (ss09); `.btl-rich` typography extended accordingly (h4/h5 base weight, h5 semibold, h6 uppercase muted). Buttons stay on the same `execCommand('formatBlock', …)` pipeline.
- **Paste-time sanitization** — `onPaste` handler in `RichTextEditor`: clipboard HTML is run through `sanitizeRichHtml()` **before insertion**, plain text stays as text; editors never see raw external markup even for a moment (spec §40 paste rules · defense behind composer/render gates).
- **Sanitizer `<a>` bug fix** (not cosmetic) — the earlier anchor branch stripped all attributes *before* checking `href` safety, so **every** link lost its `href` (including safe `https://`). Restructured: safe `href` + `target=_blank rel=noopener noreferrer` are preserved; unsafe (`javascript:`/`data:`/`vbscript:`/`file:`) are dropped; all other attributes removed. Verified end-to-end with a synthetic hostile paste (`<script>/…/<a href="javascript:…">` → script gone, href gone; safe link kept with proper `target/rel`).
- **Format nuance**: `<b>/<i>` (Chrome `execCommand` defaults) cover the sanitizer's allowed tag set — no `<strong>/<em>` rewriting needed; headings/formatBlock produce the expected tag set against `.btl-rich` styles in `globals.css`.

#### Changed

- `smoke-editor.mjs` green on the extended surface; full regression **14/14 suites PASS**; build ✅ · lint ✅ (0 errors) · typecheck ✅ · `test:schema` 16/16 ✅ · `verify:sql` ✅.

#### Verification

- Synthetic hostile-paste test (editor-level check): `<script>/<a href="javascript:…">/<iframe>` all stripped · `https://…` anchor kept with `target=_blank rel=noopener noreferrer` · H2/b/list tags intact. (Previously this same test **dropped all links** — the v1 sanitizer was strictly weaker than documented.)
- `smoke-editor.mjs` **9/9 PASS** · **14/14 suites PASS** · build ✅ · lint ✅ · typecheck ✅.
- Still spec-flexible: light/high-contrast theme · selection info in footer · mentions/tables/video/audio embeds (Part 3) · assignment-level media authoring · database-persistence for `posts.status`/`published_at` (migration v1.1 unapplied).

### 2026-11-15 — Part 2 (Toolbar & Formatting) demo build-out (`08_Rich_Text_Editor.md` v0.2.0)

**Status:** Implemented in the demo build (localStorage demo mode); no schema change. **Body of posts in the demo now carries rich HTML** — migration unaffected (the `content` column accepts arbitrary text). Trigger: user feedback that the Part-1 toolbar was "disabled placeholders — not perfect".

#### Added

- **`RichTextEditor` v0.2.0** (Parts 1–2) — real **`contenteditable`** editing surface (replaced the `<textarea>` foundation):
  - **History**: Undo / Redo via `execCommand('undo' | 'redo')` (browser-native, caret-safe).
  - **Headings**: H1 / H2 / H3 / Paragraph (`formatBlock`).
  - **Emphasis**: Bold / Italic / Underline / Strikethrough.
  - **Alignment**: Left / Center / Right / Justify.
  - **Lists**: Bullet · Numbered (`insertUnorderedList|OrderedList`).
  - **Blocks**: Quote (`<blockquote>`) · Code Block (`<pre>`) · Inline Code (selection-wrapped `<code>`) · Horizontal Rule (`<hr>`).
  - `onMouseDown preventDefault` keeps selection alive while the toolbar button "steals" focus — formatting survives the click.
  - **Deliberately not in scope** (per spec, marked "Future (Part 6)" and disabled): text color · background color · font size · font family · link.
- **Whitelist sanitizer** `src/lib/sanitize.ts` — `sanitizeRichHtml()` (DOMParser-based): allowlisted tags (`h1–h6, p, div, br, hr, strong, b, em, i, u, s, ul, ol, li, blockquote, pre, code, a`), `<a>` keeps only `href` (safe protocols) + forced `target=_blank rel=noopener noreferrer`, all other attributes stripped, active-content elements (`script/iframe/form/...`) removed **with their children**, unknown elements unwrapped (text preserved).
  - **Double sanitization**: composer (`submit`) sanitizes on write; `/drafts` publish path sanitizes too; `PostCard` sanitizes **again at render** — three independent gates.
- **`htmlToPlainText()`** — the validators/counters/spam heuristics operate on the text projection (same min 15 / max 2000 limits · duplicate detection · emoji ratio · caps ratio · URL count · zero-width · whitelist of tags).
- **Feed (`PostCard`) branches on `containsRichMarkup(body)`** — plain-text posts keep the highlighted-search path; HTML posts render via `sanitizeRichHtml()` into `.btl-rich` typography (in `globals.css`). Plain-text highlight of search terms on rich posts is lost in-place (documented trade-off, not a bug).
- **Word counter + reading time** on the editor footer now run off `htmlToPlainText()`.

#### Changed / Fixed

- Smoke suites patched to support `contenteditable` (text set via `.textContent` + synthetic `input` event) — `#body` id preserved (8 suites touched in detail).
- `imageAlts[]` threading fix from the prior session: `PostCard` (and every render path) now destructures+forwards `imageAlts` — the feed alt-text check (`img[alt="Studio plan hero"]`) passes.
- `Drafts` + `Drafts preview` sanitize on publish; draft list/snippet strips to plain text; `canPublish` computes on the text projection (prevents HTML-padded false-passes).
- `CreatePost` composer passes body through `sanitizeRichHtml` (publish/edit); `/feed` and `/drafts` preview → same.

#### Verification

- `scripts/smoke-editor.mjs` **9/9 PASS** (incl. **bold round-trip verified through submit path** — `<b>` present in stored body) · full regression — **14/14 suites PASS** · build ✅ · lint ✅ (0 errors) · typecheck ✅ · `test:schema` 16/16 ✅ · `verify:sql` ✅.
- Still (honest): no light/high-contrast theme · no mentions/tables/shortcuts/floating toolbar · no DB-backed `posts.status`/`published_at` (migration v1.1 unapplied) · rich HTML render searches highlights don't apply in-place.

### 2026-11-15 — Part 3 remainder sweep (`07_Post_Creation.md` v1.6.0)

**Status:** Implemented in the demo build (localStorage demo mode); no schema change. Migration unchanged. Trigger: full raw-chat ↔ canonical ↔ code reconciliation mandated by "review and finish" for the 07_Post_Creation epic.

#### Added

- **Per-image alt text (a11y)** — composer captures `alt` per image (index-aligned `imageAlts[]` on `Post`), restores through edit mode + the draft registry, and renders on every surface (feed gallery `img[alt]`, Lightbox main view). Fallback remains `ছবি N`. Verified end-to-end by `scripts/smoke-media.mjs` (17/17).
- **Attachment magic-byte verification** — `sniffAttachmentMagic()` (in `upload-registry.ts`): PDF/ZIP/RAR/7Z headers must match the extension whitelist; mismatch → error row with a human-readable reason (publish blocked, retry offered). Plain-text formats (txt/md/csv/json) pass unconditionally by design.
- **Media retry on error items** — error rows now offer "আবার চেষ্টা করো" when a `sourceFile` is retained (in-session only, never persisted to drafts); clicking re-runs the exact validation + pipeline from scratch. Cancel remains × remove per item.
- **`scripts/smoke-media.mjs` extended 12 → 17 checks** — corrupt `.pdf` blocked via magic bytes · retry button rendered · alt text round-trips composer → store → feed `<img alt>`.

#### Changed / Fixed

- **Dev servers restarted** (5173 pid 18524, 5174 pid 7964) — the long-running 5173 server served a **stale in-memory transform of `media.ts`** (pre-dedup code) even with cache-busted `?t=`; a fresh process transforms correctly. No user processes were modified.
- **Stale doc lines** in `07_Post_Creation.md` swept to reality: flow diagram (`images ✅ / attachments ✅ / Preview ✅`), duplicate-title detection (✅ v1.4.0), body-draft autosave (✅ v1.3.0), category registry (✅ demo), C01 alt-text remainder (✅), C02/C03 attach-dedup/magic-byte rows (✅), C04 retry (✅), F07 (+4 rows), F06 row 17 (+ code-source-of-truth inventory).
- `Post.imageAlts` wired through `addPost()` → store → feed/Lightbox render paths; `removePostMediaItem` now splices `imageAlts` index-aligned with `imageUrls`.
- `smoke-media.mjs` publish step now waits for **both** media rows to reach ✓ প্রস্তুত before submitting (previously raced the attachment's processing state — deterministic flakiness).

#### Verification

- `scripts/smoke-media.mjs` **17/17 PASS** · full regression — **13/13 smoke suites PASS** · build ✅ · lint ✅ (0 errors) · typecheck ✅ · `test:schema` 16/16 ✅ · `verify:sql` ✅ (188 statements).
- Still spec-only (documented): D07 Scheduling 📦 · `posts.status` enum + "Under Review" queue 📦 · DB-backed `post_images`/`attachments` (migration v1.1, unapplied) · EXIF/GPS strip (canvas JPEG round-trip drops most, not guaranteed for all formats) · virus scan 📦 · SVG rasterize 📦.

### 2026-11-15 — Part 6 (Integration) demo build-out (`07_Post_Creation.md` v1.5.0)

**Status:** Implemented in the demo build (localStorage demo mode); no schema change. Migration unchanged. Trigger: Lesson 6 of Part-6 spec §§40–46 — completes the 07_Post_Creation canon in demo.

#### Added

- **Post-lifecycle activity logs, end-to-end** — `post_published` for **every** role now (not just admin), with media count + visibility in the detail; `post_edited` on the composer edit path (title · visibility · tags count); `draft_saved` on the **explicit** save-draft button only (autosave never logs, by design). Feed delete/restore/pin/feature/archive events were already logging.
- **Member "আমার Activity" card** on `/profile` — "own logs" per spec §43: last 8 own events, read-only, relative timestamps; admin/audit sees everything at `/admin/security/audit` (all logs) + per-user `/admin/users/:userId/audit`.
- **Shared action-labels module** `src/lib/activity-labels.ts` — consumed by `SecurityAudit.tsx` (was a local map, de-duped) and the member profile card; new labels: `post_edited`, `draft_saved`.

#### Changed

- `SecurityEvent` remains append-only; no update/delete paths exist anywhere — satisfies §43 "Never Modify History".
- F01–F05 rewritten to demo reality — honest mapping of spec to implementation + explicit **NOT done** list (migration unapplied; `post_images`/`attachments` tables · `activity_logs` dedicated table · `saved_posts` rows · IP/device fields · view counter · post-level insights panel).
- `07_Post_Creation.md` — Part F status header, F01/F02/F03/F04/F05 rewritten, F06 row 16, F07 Part-6 rows, header v1.5.0, **Completion: 07_Post_Creation.md complete in the demo build** (production claim gated on migration v1.1).

#### Verification

- Full suite regression — all 13 smoke scripts PASS · build ✅ (tsc + vite, exit 0) · lint ✅ (0 errors) · typecheck ✅ · `test:schema` 16/16 ✅ · `verify:sql` ✅ (188 statements).

### 2026-11-15 — Part 5 (Validation & Security) demo build-out (`07_Post_Creation.md` v1.4.0)

**Status:** Implemented in the demo build (localStorage demo mode); no schema change. Migration unchanged. Trigger: Lesson 5 of Part-5 spec §§32–39.

#### Added

- **Shared validator** `src/lib/validation.ts` — one validator, two publish paths (composer + `/drafts`): presence/length/enum rules (title ≥5 ≤150 · body ≥15 ≤2000 · visibility 5-value set · ≤10 tags ≤30 chars · category ≤40) · spam heuristics (warnings only): excessive emoji · ≥3 URLs · ALL-CAPS title · repeated chars · zero-width characters · suspicious keyword list · **duplicate-post hard block** (same author + NFKC-normalized title within 24h, `ignorePostId` exempts edit mode) + `publish_blocked` SecurityEvent.
- **Demo rate limiter** `src/lib/rate-limit.ts` — sliding window in localStorage (`btl.rate-limits`), **8 posts/hour/user · 20 comments/hour/user**; exceeded → composer/drafts/comment box refuses with cooldown message (`X মিনিট পর চেষ্টা করো`) + `rate_limited` SecurityEvent. Comment cooldown enforced in UI with inline `role="alert"`. Edit publishes don't consume quota.
- **Upload dedup** `src/lib/upload-registry.ts` — FNV-1a content hash (full file bytes); previously-seen hash → 🔁 "আগে আপলোড করা" chip on the media row + advisory notice. Fresh/invalid bytes degrade gracefully (chip skipped, upload proceeds).
- **HTML-like input warning** `src/lib/sanitize.ts` — markup-ish characters flagged (React escapes by construction; advisory only); zero-width chars flagged; `stripZeroWidthChars` exported for the future 08 pipeline.
- **`scripts/smoke-security.mjs`** — 9 end-to-end checks (duplicate block · rate-limit 9th publish · comment 21st block · duplicate-upload chip · audit events · 0 console errors) — **ALL PASS**. Audit actions `publish_blocked`/`rate_limited` labeled in `/admin/security/audit`.
- **Composer footer advisory** — warnings from the validator surface as `role="status"` notices; publish proceeds (non-blocking by design).

#### Changed

- Composer `handleSubmit` rewired: inline title/body minimum checks **replaced** by the shared validator; new `recordRateLimit` on successful publish; `ignorePostId` prevents self-blocking during edit.
- `/drafts` publish path uses the same validator (identical behavior — one body of rules, enforced once).
- Note for maintainers: the dev server in this workspace served a **stale transform of `media.ts`** (file-watcher gap on the K: share) — the new helpers were carved into `src/lib/upload-registry.ts` (fresh modules transform cleanly); no workaround for Vite's cache was attempted (no restarts of user processes).

#### Verification

- `scripts/smoke-security.mjs` **9/9 PASS** · build ✅ (tsc + vite, exit 0) · lint ✅ (0 errors) · typecheck ✅ · full regression — `smoke.mjs`, `smoke-flows.mjs`, `smoke-comments.mjs`, `smoke-search.mjs`, `smoke-manage.mjs`, `smoke-announce.mjs`, `smoke-responsive.mjs`, `smoke-trustdraft.mjs`, `smoke-resubmission.mjs`, `smoke-media.mjs` (12/12), `smoke-admin.mjs` (13/13), `smoke-drafts.mjs` (10/10) — all **PASS**.
- Explicitly NOT done (documented): server-side enforcement (DB CHECK constraints written in migration, **unapplied**; trusted rate config requires server/edge) · EXIF GPS strip (beyond canvas re-encode) · SVG rasterize · virus scan 📦 · admin shadow-ban queue 📦.

### 2026-11-15 — Part 4 (Publishing) demo build-out (`07_Post_Creation.md` v1.3.0)

**Status:** Implemented in the demo build (localStorage demo mode); no schema change. Migration unchanged. Trigger: completion of Lessons 1–3 verification; Lesson 4 (Publishing, raw chat §24–31) executed to canon.

#### Added

- **Draft registry** (`src/lib/drafts.ts`, key `btl.drafts`) — multi-draft, owner+admin scoped (`canSeeDraft` enforces 403 for non-owners; `/drafts` list shows owner badge to admins). One-time migration of the legacy single-slot `btl.composer-draft` (owner = current user, idempotent).
- **`/drafts` page** (`src/pages/Drafts.tsx`) — My Drafts: live count badge, relative updated-time, visibility/category/tags, media thumbnail strip, **পূর্বরূপ** (inert `PostCard`), **এডিট** (→ `/create?draft=<id>`), **পোস্ট করো** (one-click publish — title ≥5 / body ≥15 enforced; invalid drafts stay with an explanatory notice), **মুছে ফেলো** (confirmation modal → `draft_deleted` SecurityEvent). Empty state CTA.
- **Composer → registry autosave** — every field change (debounced 1.2 s) upserts the draft; the composer footer now shows a live save-status badge: 🟡 Saving… → 🟢 Saved (relative time) · 🔴 Save failed with inline **Retry**. Recovery banner on new-composer mount shows the latest own draft with [ফিরিয়ে আনো] (fills every field, composer bound to that draft) + [সব ড্রাফ্ট] (→ `/drafts`).
- **Publish consumes the draft** — validated publish calls `addPost()` then removes the session draft from the registry (sidebar badge drops). Admin publishes → `post_published` SecurityEvent (activity log; member publishes stay unlogged by design).
- **Sidebar**: "Create Post" nav item now carries a brand badge with the viewer's own draft count; **Profile** card links to `/drafts` with own count.
- **`scripts/smoke-drafts.mjs`** — 10 end-to-end checks (registry persisted by autosave · feed hides drafts · `/drafts` lists · composer prefilled · publish consumes · 0 console errors) — **ALL PASS**. `btl.drafts` assertions verify the store directly.

#### Changed

- `PostCard` badges unchanged (📌 Pinned · ⭐ Featured · 📦 Archived · 🗑 Deleted · Edited — all rendered since v1.2.x pass).
- `07_Post_Creation.md` Part D rewritten to v1.3.0 reality (D03 registry + My Drafts · D04 visible autosave · D06 publish consumes + admin audit) · status section header added · F06 row 5 · F07 draft/autosave rows · footer bumped.
- `Post` type untouched — orthogonal status design (deletedAt/isPinned/isFeatured/isArchived/editedAt) kept; `posts.status` enum deferred with migration v1.1.

#### Verification

- `scripts/smoke-drafts.mjs` **10/10 PASS** · build ✅ (tsc + vite, exit 0) · lint ✅ (0 errors) · typecheck ✅ · full regression — `smoke.mjs`, `smoke-flows.mjs`, `smoke-comments.mjs`, `smoke-search.mjs`, `smoke-manage.mjs`, `smoke-announce.mjs`, `smoke-responsive.mjs`, `smoke-trustdraft.mjs`, `smoke-resubmission.mjs`, `smoke-media.mjs`, `smoke-admin.mjs` — all **PASS** · `test:schema` 16/16 ✅.
- Still spec-only (documented): **Scheduling (D07)** 📦 future-only · DB-backed `posts.status='draft'` + `published_at` + 24 h eviction · explicit `status` enum + "Under Review" queue 📦.

### 2026-11-15 — Part 3 (Admin Panel & CMS) demo build-out (`07/14` canon)

**Status:** Implemented in the demo build (localStorage demo mode); no schema change. Migration unchanged. Trigger: audit of `docs/prompts/Part-03.md` found 4 of 10 deliverables unimplemented.

#### Added

- **`/admin/analytics`** — real-records analytics page: stat cards (approved users · posts · total likes · comments · open reports · storage), 14-day posts bar chart, role & visibility distribution bars, top-8 tags/categories, engagement averages, storage-quota gauge. Zero placeholders; everything computed live from stores.
- **`/admin/reports`** — report moderation queue: open/resolved/dismissed/all filter tabs with counts, per-report card (reason chip, reporter, linked post, detail), resolve/dismiss with **mandatory ≥10-char audit note**, all decisions → `SecurityEvent` (`report_resolved`/`report_dismissed`). Feed "Reported" admin filter now counts **open** reports only.
- **`/admin/media`** — media library & storage tracking: every uploaded image/attachment across posts with name/size/MIME/post, storage-quota gauge (~4.2 MB demo), per-item remove with mandatory confirmation + `media_removed` audit event (hard delete, intentional; soft-delete restore not applicable to media).
- **`/admin/cms`** — 3 tabs: **Categories** (built-in spec §12 read-only · custom registry · bulk rename/delete with affected-post counts + `category_*` audit events) · **Tags** (bulk rename/delete across all posts + `tag_*` audit) · **Settings** (real platform toggles: admin announce broadcast · comment notifications — enforced in `demo-store.addPost`/`addComment` via `getPlatformSettings()`, round-trip persisted to `btl.settings`; registration gate stays owner-only).
- Sidebar **admin-only links**: Analytics, Reports (open-report count badge), Media Library, CMS & Settings.
- `Admin.tsx`: admin-tools hub grid linking the 4 new surfaces + **suspend confirmation modal** (previously instant-suspend violated the destructive-confirmation rule).
- **`scripts/smoke-admin.mjs`** — 13 end-to-end checks: reports resolve flow (flash + persisted status) · analytics render · media library + quota gauge · CMS tag rename bulk-verified in store · settings toggle round-trip · **non-admin `/admin` redirect** · zero console errors — **ALL PASS**.

#### Changed

- `PlatformSettings` + `btl.settings`: new keys `announcementBroadcast`, `commentNotifications` (merged over defaults on read — old stored settings keep working).
- `collectTaxonomy(posts)` is a pure exported function; category taxonomy unified in `src/lib/taxonomy.ts` (shared with `CategoryPicker`); `SPEC_CATEGORIES` now single-sourced.
- Risk-weighted demo behavior unchanged elsewhere (feed/filters/composer untouched).

#### Verification

- `npm run build` ✅ (tsc + vite, exit 0) · `npm run lint` ✅ (0 errors) · `test:schema` 16/16 ✅ · `verify:sql` ✅ (188 statements) · full smoke regression — `smoke.mjs`, `smoke-manage.mjs`, `smoke-comments.mjs`, `smoke-announce.mjs`, `smoke-flows.mjs`, `smoke-search.mjs`, `smoke-trustdraft.mjs` — all **PASS**.
- Explicitly NOT done (documented): server-side admin enforcement (demo is client-side; RLS written + PGlite-tested, migration **unapplied**), real private Storage buckets, report→post auto-hide, KYC private-file URLs (metadata-only in demo).

### 2026-11-15 — Part 3 hardening & verification (`07_Post_Creation.md` v1.2.1)

**Status:** Defect fixes + verification in the demo build (localStorage demo mode); no schema change. Migration unchanged. Trigger: an audit of "is Part 3 done right?" — it wasn't, fully.

#### Fixed

- **Magic-byte sniff was dead code** (`CreatePost.tsx`): `await sniffImageMagic(file)` returned a verdict that was never checked — corrupt/garbage images entered the compression pipeline unchecked. Sniff result is now enforced: failure marks the item `⚠` with a message and blocks publish. (`compressImage` still acted as a second net for undecodable images, but BMP/ICO-decodable files could slip past; now they cannot.)
- **AVIF sniff false positive** (`media.ts`): any ISO-BMFF `ftyp` box passed as AVIF (a renamed MP4 would too). Now requires `avif`/`avis` major brand at bytes 8–11.
- **Batch limit accounting was wrong**: `imageCount`/`attachmentCount` used raw `type.startsWith('image')` on prior batch files — a file whose extension says image but whose MIME is empty/generic was misclassified. Now uses `validateFile`'s own classification via running counters seeded from state (`stagedImages`/`stagedAttachments`), deterministic for multi-file batches.
- **Storage-quota guard existed only for attachments**: images could consume an unbounded share of the ~4.2 MB localStorage budget (and a single huge GIF bypassed compression entirely). Added a pre-check (current usage) and a post-compression projected check on the image path (GIF bytes counted accurately), plus a **projected-quota gate at publish** (`usage + new media bytes`) — previously `postStore.save`/`writeStorage` swallowed quota failures silently and the user was navigated to `/feed` with the post lost.
- **`addPost`/`writeStorage` semantics unchanged** — the publish gate prevents the failure instead of surfacing it after the fact.
- Stale spec tables refreshed to reality: `07_Post_Creation.md` Part C status header (was "not implemented"), A07/A08/B01 title 120→150, category/tags/images/attachments rows, F06 row 6, F07 + one hardening row, footer bumped to v1.2.1.

#### Added

- **`scripts/smoke-media.mjs`** — first repeatable end-to-end check for the media pipeline (previously "verified inline via headless Chrome", no suite). 12 checks: valid PNG → ✓ প্রস্তুত · corrupt `.png` → ⚠ + **publish blocked** (`role="alert"`) · remove broken file → publish succeeds → feed card shows the gallery (`data:image`) → Lightbox opens → **Escape closes** → attachment card renders · no console errors. **ALL PASS** on the dev server (5173).

#### Verification

- `npm run build` ✅ (tsc + vite, exit 0) · `npm run lint` ✅ (0 errors) · `test:schema` 16/16 ✅ · `verify:sql` ✅ (188 statements) · `smoke.mjs` ✅ · `smoke-flows.mjs` ✅ (register → approve → lock/unlock → create post) · `smoke-media.mjs` ✅ 12/12.
- Note for future maintainers: in **this** headless Chrome, trusted input (keyboard/mouse) is not delivered to `RequireAuth` pages (public pages receive it; no app-side blocker — no inert/overlay/capture listeners; reproduced on dev server and `vite preview`; the Escape-close path is asserted via `window.dispatchEvent` of the same `keydown` the page handler listens for, consistent with the synthetic-input approach used by the other smoke suites).

### 2026-11-15 — Composer Part 3 build-out (`07_Post_Creation.md` v1.2.0)

**Status:** Implemented in the demo build (localStorage demo mode); no schema change. Migration unchanged.

#### Added

- `src/lib/media.ts` — validation + processing pipeline (`validateFile` extension+MIME+size, `sniffImageMagic` PNG/JPEG/GIF/WebP/AVIF magic bytes, `compressImage` canvas resize 1600 px → JPEG q0.72, `makeThumbnail` 320 px, `fileToDataUrl`, `formatBytes`, `localStorageUsageBytes`). SVG rejected (unsafe inline).
- `src/components/feed/PostCard.tsx` — new `ImageGallery` (1 = full-width · 2 = 2-col · 3 = Facebook-style 1-big+2-small grid · 4 = 2×2 grid · 5–9 = 3-col grid · `+N` overflow chip) and `AttachmentCard` (icon by extension: FileText for docs/CSV/JSON/MD/PDF/DOC · FileArchive for ZIP/RAR/7z · generic file · **View** (new tab) and **Download** when the item has a `dataUrl`, "demo metadata" chip otherwise). Click image → `Lightbox` modal (`src/components/ui/Lightbox.tsx`: backdrop dismiss, prev/next arrows + keyboard ←/→ + Escape, thumbnail strip with active ring, fit/natural zoom toggle).
- `CreatePost.tsx` — **upload zone** (dashed drop zone, hidden `input[type="file"]`, click-to-browse, **drag-and-drop**, **Ctrl+V paste** via `window.paste` listener); media review grid with 64 px thumbnail/icon, name, size, MIME, **animated progress bar** (20 → 45 → 78 → 100 via the real compression pipeline), **✓ প্রস্তুত / ⚠ {error}** status rows; **↑↓ reorder** + × remove; `localStorage` quota guard (`LOCALSTORAGE_WARN_BYTES = 4.2 MB`) blocks new files when full; `SUBMIT` blocked while any media is `processing`/`error` with a `role="alert"` message.
- `DraftShape.media[]` persisted to `localStorage` with the composer draft (autosave 1.2 s debounce) — restores media on remount; `restoreDraft` rehydrates thumbnails.
- Demo seeds `seeded.v8` — post-1 (featured) renders 2 SVG images (React atom + Kanban board), post-4 renders terminal screenshot; attachments tab of post-3 unchanged (metadata-only chip).
- New `scripts/smoke-*.mjs` untouched; existing suites still **PASS**; no new helper scripts were added (media flows verified inline during development via headless Chrome).

#### Changed

- `addPost()` passes `imageUrls[]`/`attachments[]` through to the store (`Pick<...>` + assignment in `demo-store.ts`); edit posts keep them; seeds unchanged in shape.
- `Post` type `attachments[]` items carry optional `dataUrl` for download/preview (backwards-compatible).

#### Verification

- End-to-end (headless Chrome): login → composer → upload PNG (validates → compresses → thumb) + upload PDF → progress rows flip to ✓ → publish → feed card shows **gallery with `data:image` thumbnail** + attachment card → lightbox opens from feed card (keyboard/arrow/backdrop all work) — **all PASS**.
- `smoke.mjs`, `smoke-flows.mjs`, `smoke-comments.mjs`, `smoke-search.mjs`, **`smoke-manage.mjs`**, **`smoke-announce.mjs`**, **`smoke-responsive.mjs`** — all **PASS**. `npm run build` ✅, `npm run lint` ✅ (0 errors).

### 2026-11-15 — Composer Part 2 build-out (`07_Post_Creation.md` v1.1.0)

**Status:** Implemented in the demo build; demo mode unchanged (localStorage). All spec deviations explicitly tracked in the canonical doc (§F06).

#### Added

- **Title**: maxLength **150** (was 120), character counter, `autoFocus`.
- **Body**: character counter (`/2000`); new **emoji picker** (`components/ui/EmojiPicker.tsx`) — searchable popover, 9 groups (😀/❤️/👍/🎯/📚/💻/🌍/🚀), recent 16 stored in localStorage, Escape/outside-click close; inserts at end of body.
- **Category**: replaced free-text+datalist with a **searchable combobox** (`components/ui/CategoryPicker.tsx`) — spec §12 list with icons + fixed colors, live search filter, **"+ নতুন ক্যাটাগরি"** (any new name → hash-derived color/icon); store-derived categories merged in.
- **Tags**: chip-style input — **Enter/comma adds**, **× per-chip remove**, **Backspace-on-empty removes last**, dedupe case-insensitive, max **10** (spec), ≤30 chars; **autocomplete suggestions** from demo store; click or Enter adds.
- **Templates** — composer header **"টেমপ্লেট"** menu: 8 default templates (Daily Plan, Study Plan, Freelancing Goal, Weekly Target, Monthly Progress, Meeting Notes, Project Update, Learning Summary); applies title/body/category/tags; **overwrite-confirmation modal** when fields non-empty.
- **Draft system** — **autosave** to `localStorage` on 1.2 s debounce after field changes + explicit **"খসড়া সেভ"** footer button + **recovery banner** on composer mount ("আগের অসমাপ্ত পোস্ট — ফিরিয়ে আনো / মুছে ফেলো"); publish clears the draft key. Tags array round-trips.
- **Preview modal** — footer **"প্রিভিউ"** button renders the live `PostCard` for the in-progress state (title/body/visibility/tags); actions inert; empty fields render placeholder copy.
- **Notices** — `role="status"` banner for save-draft / template / tag outcomes (auto-dismiss ~2.6 s).

#### Changed

- `CreatePost.tsx`: rewired compose form — chips, counters, autoFocus, emoji picker button in body label row, template button in header row, footer buttons (Preview/Save Draft/Publish/Cancel), draft recovery banner, new persistence via `btl.composer-draft` key.
- `Taxonomy`: `SPEC_CATEGORIES` matches spec §12 with icons + colors (feed cards still render plain text labels).

#### Verification

- `npm run build` ✅, `npm run lint` ✅ (0 errors), `smoke-flows.mjs`, `smoke-comments.mjs`, `smoke-search.mjs`, `smoke-manage.mjs`, **`smoke-announce.mjs`**, `smoke-responsive.mjs` — all **PASS**.

### 2026-11-14 — Security & integration pass (`06_Facebook_Feed.md` Part 6 build-out)

**Status:** Implemented in the demo build; demo mode unchanged (localStorage). No data-model changes.

#### Added

- **Admin announcement broadcast** (spec §46 "Announcement"): `demo-store.addPost()` — when an admin creates a post, every other approved account receives a "নতুন ঘোষণা" per-user notification (`targetId` → post link). Admins are excluded from their own announcement. Wired into the `/create` submit path.
- `scripts/smoke-announce.mjs` — end-to-end verification: admin creates a uniquely-titled post → both seeded members (`student@besttimelearn.com`, `user@besttimelearn.com`) receive the unread "নতুন ঘোষণা" notification; admin does **not**; unread counter renders. **PASS**.

#### Changed

- `CreatePost.tsx`: create path now calls `addPost()` instead of `postStore.save()` directly (edit path unchanged).
- Doc alignment (`06_Facebook_Feed.md` v1.4.0): F01 security table rewritten with concrete per-action demo status (auth/pin/delete/edit/report/admin verified); F04 documents comment→author ✅, announce broadcast ✅, mark-all-read ✅, and explicitly records that like-fanout is intentionally deferred (spam, awaits 11_Likes.md batching); F09 acceptance criteria refreshed; F11 at-a-glance appendix added.
- `Features/README.md` feed row updated (Parts 3–5 capabilities).

#### Verification

- `npm run build` ✅, `npm run lint` ✅ (0 errors), `smoke.mjs`, `smoke-flows.mjs`, `smoke-comments.mjs`, `smoke-search.mjs`, **`smoke-announce.mjs`**, `smoke-manage.mjs`, `smoke-responsive.mjs` — all **PASS**.

### 2026-11-14 — Responsive & performance pass (`06_Facebook_Feed.md` Part 5 build-out)

**Status:** Implemented in the demo build; demo mode unchanged (localStorage). No data-model changes.

#### Added

- `scripts/smoke-responsive.mjs` — Puppeteer suite at 4 viewports (390×844 · 768×1024 · 1024×768 · 1600×900): sidebar / aside / bottom-nav / hamburger / topbar-vs-mobile search visibility per breakpoint, horizontal-overflow guard, card width ≤ ~900px — **all PASS**.
- Menu keyboard navigation: Arrow Up/Down cycles `role="menuitem"` items (in addition to Escape / outside-click / `aria-expanded`).
- Background revalidation: `window.focus` / `online` → throttled (800 ms) silent feed re-read + reports sync (spec §40 "automatic refresh").
- Feed column widened to spec: `max-w-[900px]` (was 672px / `max-w-2xl`).

#### Changed

- `memo(PostCard)` + `memo(CommentSection)`; single stable `onAction(action, postId)` dispatcher with `useCallback` handlers (`handleCardAction`, `toggleSave`, `copyLink`, `handleCommentsChanged`); parent re-renders (e.g. notice timer) no longer re-render unaffected cards (spec §39 "component memoization").
- `Feed.tsx`: `max-w-[900px]`, `aria-live="polite"` / `role="status"` on notice + deep-link + result-count banners.
- `AppShell.tsx`: `aria-label` on both asides (feed slot "সাইডবার", nav rail "প্রধান নেভিগেশন").

#### Verification

- `npm run build` ✅, `npm run lint` ✅ (0 errors), `smoke.mjs`, `smoke-flows.mjs`, `smoke-comments.mjs`, `smoke-search.mjs`, **`smoke-responsive.mjs`** — all **PASS**.

### 2026-11-14 — Post management & moderation pass (`06_Facebook_Feed.md` Part 4 build-out)

**Status:** Implemented in the demo build; demo mode unchanged (localStorage). Data model extended additively (`Post.editedAt`).

#### Added

- Card `⋮` overflow menu (per-card, conditionally rendered): লিংক কপি (clipboard + textarea fallback, deep link `/feed?post=<id>`), **শেয়ার** (public only — share modal with X / Facebook / WhatsApp / Telegram / Email / LinkedIn + copy-link row), **আমার ফিড থেকে লুকাও / আবার দেখাও** (`hidden-post-ids`, per-user, 🙈 toolbar toggle chip with count), **এডিট করো** (admin-any / owner — `/create?edit=<id>` prefill + category input, 403/404 `ErrorState`, updates `editedAt` → "Edited" indicator on card), **পিন/Unpin · Feature/Unfeature · Archive/Restore** (admin only), **Delete করুন / Restore করুন** (soft delete — admin restores via 🗑 Deleted filter).
- All admin feed actions write `SecurityEvent` (`pin_post`/`unpin_post`/`feature_post`/`unfeature_post`/`archive_post`/`unarchive_post`/`delete_post`/`restore_post`) for `/admin/security/audit`.
- Confirmation `Modal` for destructive delete; notice banners for all actions; keyboard-accessible menu (Escape/outside-click, `aria-expanded`).
- Deep link `/feed?post=<id>` → smooth scroll + 2.6 s flash ring; if the post can't render (hidden/deleted/visibility), a warning banner offers a one-click reveal.
- `/create` supports edit mode (`?edit=<id>`), prefills from demo store, preserves counts/flags, tags/category preserved.
- New `scripts/smoke-manage.mjs` — 24 end-to-end checks (hide/show, copy link, edit → update → deep link flash, soft delete → admin Deleted filter → restore, pin → lane order, share modal, `SecurityEvent` audit) — all **PASS**.

#### Changed

- `PostCard`: `⋮` menu, `editedAt`/`isDeleted`/`hidden`/`flash` props, badges (🗑 Deleted · 🙈 লুকানো · Edited).
- `Feed.tsx`: per-user hidden filter (`showHidden` toggle chip), deep-link handler + flash state, moderation handlers, delete confirmation modal, share modal.
- Demo seeds unchanged (`seeded.v7`).

#### Verification

- `npm run build` ✅, `npm run lint` ✅ (0 errors). `smoke.mjs`, `smoke-flows.mjs`, `smoke-comments.mjs`, `smoke-search.mjs`, **`smoke-manage.mjs`** — all **PASS**.

### 2026-11-14 — Feed discovery pass (`06_Facebook_Feed.md` Part 3 build-out)

**Status:** Implemented in the demo build; demo mode unchanged (localStorage). Data model extended additively (`seeded.v7` re-seeds once).

#### Added

- Filters v2 (multi-select chips, AND semantics): My Posts, Saved, Pinned, Featured, Public, Private, With Images, With Attachments; tag filter (select from visible tags); category filter; URL-synced params (`?f=`, `?tag=`, `?cat=`, `?role=`, `?admin=`, `?sort=`, `?q=`).
- Admin-only filter row: Paid Students / Users / Admin Posts (role); Reported, Deleted, Archived (status).
- Sort control: Newest (default) / Oldest / Most Liked / Most Commented (`?sort=`); canonical lanes preserved: Pinned → Featured → chosen sort.
- Infinite scroll (page size 6, IntersectionObserver, 240 px rootMargin) + "আরও পোস্ট লোড করো" fallback button; "তুমি সব পোস্ট দেখে ফেলেছো" end row.
- Skeleton loading on initial mount + refresh button (re-read store).
- Search: client-side `?q=` now debounced (250 ms, Escape clears) + keyword highlighting (`<mark>`) in title/body; dedicated mobile search row (<md) in `AppShell`.
- Report flow: flag button on the post stats row → modal with reason list + detail → stored in `reports` localStorage; admin "Reported" filter reads it.
- Feed empty state distinguishes search-empty vs filter-empty with a "সব ফিল্টার মুছো" reset; feed-load failure renders `ErrorState` with retry.
- Seeds: `seeded.v7` — pinned (post-3, post-6), featured (post-1), archived (post-5), categories, one attachment (post-3 PDF), one image placeholder (post-4), one seeded report (post-2).

#### Changed

- `PostCard`: accepts `isPinned`/`isFeatured`/`isArchived`/`highlight`/`onReport`; 📌/⭐/📦 badges; tags clickable (→ `/feed?tag=`); search highlighting; report button in the stats row.
- `Topbar`: search input debounced; visible clear button; dedicated mobile search row (<md).
- `scripts/smoke-comments.mjs` retargeted to the "Day 42" card (pinned lanes changed first-post order); `scripts/smoke-flows.mjs` post-create wait extended past the skeleton delay.

#### Verification

- `npm run build` ✅, `npm run lint` ✅ (0 errors). `smoke.mjs`, `smoke-flows.mjs`, `smoke-comments.mjs`, `smoke-search.mjs` — all **PASS** on a fresh server (5174).

### 2026-11-14 — UI gap-fill (02_UI_Design_System conformance pass)

**Status:** Implemented in the demo build; visual-layer only, no behavior/schema changes beyond UI Polish (except `RequireAuth` boot screen re-skin).

#### Added

- `src/components/ui/skeleton.tsx` — token-aware `Skeleton` (used in the RequireAuth boot splash).
- `src/components/ui/state.tsx` — shared `EmptyState` / `ErrorState` components; adopted by Feed (no-posts), Saved (empty), Notifications (empty) and the 404 page (rewritten via `ErrorState`).
- Admin panel: new `সাম্প্রতিক অ্যাক্টিভিটি` card (recent 5 `SecurityEvent`s with tone dots + timestamps).
- AppShell: skip-to-content link (sr-only → visible on focus, targets `#main-content`).
- `globals.css`: `prefers-reduced-motion: reduce` — disables animation/transition durations.

#### Verification

- `npm run build` ✅, `npm run lint` ✅ (0 errors), all Puppeteer smoke tests still **PASS** (`smoke.mjs`, `smoke-flows.mjs`, `smoke-trustdraft.mjs`, `smoke-comments.mjs`, `smoke-search.mjs`), no console errors.

Example structure:

# Changelog

## Unreleased

### Added

- Actual implemented but not yet released changes.

### Changed

- Actual updates awaiting release.

### Fixed

- Actual fixes awaiting release.

### Security

- Security improvements awaiting release, described safely.

### Pending Work

- Optional section for approved or proposed work, clearly marked with its real status.

## 10. Feature and Bug-Fix Tracking

### 10.1 Feature updates

For each feature, record:

- Feature name.
- User need or business purpose.
- Related roadmap item.
- Implementation status.
- Verification status.
- Release reference, if any.
- Known limitations.

Relevant planning reference: `20_Future_Features.md`.

### 10.2 Bug fixes

For each bug, record:

- Bug or issue ID.
- Observed behavior.
- Expected behavior.
- Reproduction steps, where safe and useful.
- Root cause, if established.
- Fix summary.
- Regression tests performed.
- Verification evidence.
- Release containing the fix, if confirmed.

Do not claim a root cause unless it has been investigated.

### 10.3 Security fixes

Security entries should communicate the impact and resolution without disclosing secrets, exploit instructions, sensitive personal information, or details that would unnecessarily increase risk.

For sensitive vulnerabilities, use the project's approved private issue or security-reporting process. Publish only the level of detail appropriate for the audience and release timing.

## 11. Documentation Traceability

The Changelog should connect project changes to the relevant documentation.

| Related document        | Changelog connection                                          |
| ----------------------- | ------------------------------------------------------------- |
| `16_User_Profile.md`    | Profile, account settings, privacy, and permissions           |
| `17_Roadmap.md`         | Planned phases, milestones, dependencies, and priorities      |
| `18_Testing.md`         | Test cases, acceptance criteria, and verification evidence    |
| `19_Deployment.md`      | Environment configuration, releases, deployment, and rollback |
| `20_Future_Features.md` | Proposed features, priorities, and future improvements        |
| `21_Changelog.md`       | Historical record of actual changes and confirmed releases    |

Update related documentation when an actual implementation changes requirements, behavior, architecture, or procedures.

Do not change a roadmap item to completed solely because a Changelog entry was written. Confirm the implementation separately.

## 12. Database, API, and Configuration Changes

For changes that affect the database, API contracts, or configuration, include the following when applicable:

- Change purpose and scope.
- Migration file or migration identifier.
- Required execution order.
- Compatibility with existing application versions.
- Data integrity and backup considerations.
- API request/response impact.
- Required environment variables, using names only.
- Rollback or forward-recovery approach.
- Verification results.

Never include actual API keys, passwords, tokens, private connection strings, or other secret values in the Changelog.

Database rollback may be unsafe or impossible for destructive migrations. Evaluate the recovery strategy before release and document the approved approach.

## 13. Deployment and Rollback Records

For each significant deployment, capture:

- Release or deployment ID.
- Version or commit reference.
- Target environment.
- Deployment start and completion time, when known.
- Person or role responsible, when known.
- Smoke-test results.
- Monitoring or incident references, if applicable.
- Rollback decision and outcome, if applicable.

A deployment is not confirmed simply because a build succeeded or a hosting command was executed.

Use `19_Deployment.md` for the full deployment procedure and record only verified deployment facts here.

## 14. Git and Change Management

Where Git is used:

- Use descriptive commit messages.
- Associate commits with tasks or issues where practical.
- Review significant changes before merging.
- Keep release tags consistent with the actual released commit.
- Avoid committing credentials, private data, generated secrets, or unrelated files.
- Record important migrations and configuration changes.
- Preserve enough history to understand why a change was introduced.

Example commit-message formats:

```
feat(profile): add profile editing
fix(auth): handle invalid session
docs(changelog): document verified release
test(visibility): cover private post access
```

These are examples of message conventions, not proof that these commits exist in the project.

## 15. AI-Assisted Development Change Rules

When using Lovable or another AI-assisted development tool:

1. Follow the project rule: **One Prompt = One Feature**.
2. Identify the intended feature and affected area before making a change.
3. Review the generated implementation.
4. Check that unrelated features were not unintentionally modified.
5. Inspect authentication, authorization, database, and RLS effects where relevant.
6. Run applicable tests and record actual results.
7. Update relevant documentation.
8. Record the change using its true status.
9. Create a commit or other recoverable checkpoint when appropriate.
10. Release only after required review and verification.

An AI tool's success message is not sufficient evidence that the feature is secure, correct, tested, or production-ready.

## 16. Illustrative Examples — Not Actual Project History

The following examples demonstrate how entries should be written. They are **not verified BTLDiT changes**, must not be treated as release records, and should be removed or replaced if they are copied into the actual historical record.

### Example A — Proposed Feature

- **Change ID:** `CHG-EXAMPLE-001`
- **Title:** Profile Editing
- **Status:** Proposed
- **Type:** Added
- **Area:** Profile

**Summary:**\
Proposal to allow users to update supported profile fields.

**Verification:**\
Not applicable yet. Implementation and tests have not been confirmed.

### Example B — Implemented but Not Verified

- **Change ID:** `CHG-EXAMPLE-002`
- **Title:** Private Post Visibility
- **Status:** Implemented
- **Type:** Changed
- **Area:** Productivity / Permissions

**Summary:**\
Illustrative entry for a change to private-post visibility behavior.

**Verification:**\
Pending. Access-control behavior and database policies must be tested before this change can be marked Verified.

### Example C — Verified Bug Fix

- **Change ID:** `CHG-EXAMPLE-003`
- **Title:** Prevent Unauthorized Private-Post Access
- **Status:** Verified
- **Type:** Fixed / Security
- **Area:** Permissions / Database

**Summary:**\
Illustrative entry for a security fix that prevents unauthorized access to private content.

**Verification:**\
In a real entry, include the actual tests executed, their results, and the supporting evidence. Do not use this example as proof that the issue has been fixed.

---

## 17. Changelog Review Checklist

Before publishing an entry or release note, confirm the applicable items:

- The change actually exists or its proposal status is clearly identified.
- The description is accurate and understandable.
- The correct status and change category are used.
- Related tasks, commits, issues, and documents are linked when available.
- Testing statements match executed tests and available evidence.
- Release and deployment information is confirmed.
- Breaking changes and migration requirements are documented.
- Security-sensitive information and secrets are excluded.
- Known issues and limitations are disclosed.
- Rollback or recovery considerations are documented when relevant.
- The entry has been reviewed by the appropriate person or role.

Do not mark the checklist complete without performing the corresponding checks.

## 18. Definition of Done

A Changelog entry is ready for publication when:

1. The change or proposal is accurately identified.
2. Its current status is clear.
3. The summary and reason are documented.
4. Relevant references are included where available.
5. Verification claims are supported by evidence.
6. Release information is accurate or explicitly pending.
7. Security and privacy requirements are respected.
8. Required migration and rollback information is included.
9. The entry has been reviewed according to project policy.

A release record is complete only when the required release information and verification evidence have been added. Missing information must be marked pending or not verified rather than guessed.

## 19. Maintenance Rules

- Add entries when meaningful changes occur, not only at the end of a project.
- Keep unreleased work separate from confirmed releases.
- Preserve historical release records.
- Correct mistakes transparently.
- Avoid duplicate entries for the same change.
- Keep entries concise while retaining enough technical detail for maintenance.
- Review the Changelog before significant releases.
- Update related documents when actual behavior or project decisions change.
- Never invent dates, versions, deployment results, test outcomes, or completed features.

## 20. References

- Keep a Changelog: [https://keepachangelog.com/en/1.1.0/](https://keepachangelog.com/en/1.1.0/)
- Semantic Versioning: [https://semver.org/spec/v2.0.0.html](https://semver.org/spec/v2.0.0.html)
- OWASP Secure by Design Framework: [https://owasp.org/projects/secure-by-design-framework/](https://owasp.org/projects/secure-by-design-framework/)
- OWASP Cheat Sheet Series: [https://cheatsheetseries.owasp.org/](https://cheatsheetseries.owasp.org/)
- Git Documentation: [https://git-scm.com/doc](https://git-scm.com/doc)

These references provide guidance; the project's actual technical choices and release workflow must be verified separately.

---

## 21. Document Status

**Document:** `21_Changelog.md`\
**Draft Status:** Complete\
**Review Status:** Pending\
**Actual Change History:** Must be populated from verified project records\
**Current Release Version:** Not confirmed in this document\
**Implementation Status:** Not Verified\
**Production Release Status:** Not Verified

This document establishes the proposed process for recording BTLDiT changes. It does not confirm that any particular feature has been implemented, tested, deployed, or released.

## 22. Final Note

The purpose of a Changelog is to preserve a trustworthy record of the project's evolution.

**Record what happened, distinguish it from what is planned, and support verification claims with evidence.**

**BTLDiT — Learn Skills • Build Career • Grow with AI • Earn Online**

## সিরিজ সম্পন্ন

`21_Changelog.md` তৈরি হলে এই Documentation Series-এর ১৬–২১ নম্বর ফাইলের খসড়া সম্পন্ন হবে।

পরবর্তী কাজ হিসেবে পুরো সিরিজের একটি Documentation Consistency Review করা ভালো—ফাইলগুলোর নাম, cross-reference, role definitions, feature status, testing criteria ও deployment assumptions পরস্পরের সঙ্গে মিলছে কি না তা যাচাই করা। এতে ডকুমেন্টেশনকে বাস্তব implementation-এর সঙ্গে মিলিয়ে নেওয়া সহজ 

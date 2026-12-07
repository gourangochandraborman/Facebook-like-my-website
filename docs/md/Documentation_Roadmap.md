# 📚 BTL Connect — Documentation Roadmap

**Connect • Learn • Share • Grow** _(formerly Best Time Learn)_

> **Purpose:** Tracks the documentation build-out pass (raw/legacy → canon-aligned, verified cross-references, summaries refreshed) for every planned document.
> **Created:** 2026-11-14 · **Maintained by:** the docs workflow · **Scope:** `docs/` only — no code.
> **Archive:** all documentation is complete and archived in `docs/Done/` (2026-11-14: 000 overview pair, 001–003 raw chats, `00_Master_Project_Specification.md`, `01_Project.md` … `23_Implementation_Status.md` — 28 files). This tracker itself stays in `docs/md/`; remaining docs at `docs/` root: `RuleOfThisWev.md` (🔒 master rule) and `008One-Eight.md` (📦 frozen progress log).
> **Numbering note:** the original plan (below) used a `00`–`22` sequence with different file names. The canonical set on disk differs (see "Canonical file on disk" column). `13_Search_Filter.md` → `13_Search.md`, `20_Testing.md` → `18_Testing.md`, `21_Future_Features.md` → `20_Future_Features.md`, `22_Changelog.md` → `21_Changelog.md` (no doc 22 — intentional gap). Original `14_User_Profile.md` maps to `16_User_Profile.md`; original `15_Admin_CMS.md` maps to `14_Admin_CMS.md`.
> **Evidence-based rule:** file existing ≠ done. Status reflects the **setup pass** (banner/canon-align + summary alignment + reference fix), not file existence.

---

## Status legend

| Symbol | Meaning |
| --- | --- |
| ✅ | Done — canon-aligned, summary refreshed, references fixed |
| 🟡 | Current — known pending item, next up |
| ⏳ | Pending — setup pass not started |
| 📦 | Historical / raw — preserved, not the current spec |

---

## Roadmap (original plan → current canon)

| # | Original file (plan) | Current canonical file on disk | Status |
| --- | --- | --- | --- |
| 00 | `00_Master_Project_Specification.md` — Project Constitution | [`00_Master_Project_Specification.md`](../Done/00_Master_Project_Specification.md) (v1.2) | ✅ Done |
| 01 | `01_Project.md` — Project Overview + Business Goal + Future Vision | [`01_Project.md`](../Done/01_Project.md) (v1.0.0, rewritten 2026-11-14) | ✅ Done |
| 02 | `02_UI_Design_System.md` — UI/UX Design System | [`02_UI_Design_System.md`](../Done/02_UI_Design_System.md) (v1.0.0, rewritten 2026-11-14; grounded in actual `@theme` tokens/components) | ✅ Done |
| 03 | `03_Authentication.md` — Authentication | [`03_Authentication.md`](../Done/03_Authentication.md) (v1.0.0, rewritten 2026-11-14; grounded in actual lock/KYC/PBKDF2 demo implementation) | ✅ Done |
| 04 | `04_Database.md` — Database Design | [`04_Database.md`](../Done/04_Database.md) (full spec; migration written & PGlite-verified 16/16, not applied) | ✅ Done |
| 05 | `05_Roles.md` — Roles & Permissions | [`05_Roles.md`](../Done/05_Roles.md) (full spec) | ✅ Done |
| 06 | `06_Facebook_Feed.md` — Feed System | [`06_Facebook_Feed.md`](../Done/06_Facebook_Feed.md) (full spec) | ✅ Done |
| 07 | `07_Post_Creation.md` — Create Post | [`07_Post_Creation.md`](../Done/07_Post_Creation.md) (full spec) | ✅ Done |
| 08 | `08_Rich_Text_Editor.md` — Rich Text Editor | [`08_Rich_Text_Editor.md`](../Done/08_Rich_Text_Editor.md) (full spec) | ✅ Done |
| 09 | `09_Visibility.md` — Visibility Logic | [`09_Visibility.md`](../Done/09_Visibility.md) (full spec) | ✅ Done |
| 10 | `10_Comments.md` — Comments | [`10_Comments.md`](../Done/10_Comments.md) (full spec) | ✅ Done |
| 11 | `11_Likes.md` — Likes & Reactions | [`11_Likes.md`](../Done/11_Likes.md) (full spec) | ✅ Done |
| 12 | `12_Notifications.md` — Notifications | [`12_Notifications.md`](../Done/12_Notifications.md) (full spec) | ✅ Done |
| 13 | `13_Search_Filter.md` — Search & Filter | [`13_Search.md`](../Done/13_Search.md) (full spec) | ✅ Done |
| 14 | `14_User_Profile.md` — User Profile | [`16_User_Profile.md`](../Done/16_User_Profile.md) (full spec) | ✅ Done |
| 15 | `15_Admin_CMS.md` — Admin CMS | [`14_Admin_CMS.md`](../Done/14_Admin_CMS.md) (full spec) | ✅ Done |
| 16 | `16_Settings.md` — Settings | No standalone file in canon — merged into [`16_User_Profile.md`](../Done/16_User_Profile.md) (user settings) + [`14_Admin_CMS.md`](../Done/14_Admin_CMS.md) (platform settings) | ✅ Done (superseded — no standalone file; covered by 16_User_Profile.md / 14_Admin_CMS.md) |
| 17 | `17_API_Architecture.md` — API Architecture | No standalone file in canon — covered by [`19_Deployment.md`](../Done/19_Deployment.md), [`04_Database.md`](../Done/04_Database.md) (RLS/RPCs), [`00_Master_Project_Specification.md`](../Done/00_Master_Project_Specification.md) | ✅ Done (not in canon — covered by 19_Deployment.md / 04_Database.md / 00 spec) |
| 18 | `18_Security.md` — Security | No standalone file in canon — spread across [`03_Authentication.md`](../Done/03_Authentication.md), [`04_Database.md`](../Done/04_Database.md) (RLS), [`05_Roles.md`](../Done/05_Roles.md), [`09_Visibility.md`](../Done/09_Visibility.md), [`RuleOfThisWev.md`](../RuleOfThisWev.md) | ✅ Done (covered across canon: 03 / 04 / 05 / 09 + RuleOfThisWev.md) |
| 19 | `19_Deployment.md` — Deployment | [`19_Deployment.md`](../Done/19_Deployment.md) (full spec) | ✅ Done |
| 20 | `20_Testing.md` — Testing | [`18_Testing.md`](../Done/18_Testing.md) (full spec) | ✅ Done |
| 21 | `21_Future_Features.md` — Future Features | [`20_Future_Features.md`](../Done/20_Future_Features.md) (full spec) | ✅ Done |
| 22 | `22_Changelog.md` — Changelog | [`21_Changelog.md`](../Done/21_Changelog.md) — intentional numbering gap (no doc 22) | ✅ Done |

\* **04 note:** the Supabase migration itself is already **written, parser-verified and behaviour-tested (16/16 PGlite)** — "Pending" here means the documentation setup pass, not the implementation. Live apply remains pending (needs a linked Supabase project).

Not in the original plan but part of the canon: [`RuleOfThisWev.md`](../RuleOfThisWev.md) (🔒 master rule), [`000_ChatgptWithMePlanProjectOverview.md`](../Done/000_ChatgptWithMePlanProjectOverview.md) (map/status), [`23_Implementation_Status.md`](../Done/23_Implementation_Status.md) (reality check), [`008One-Eight.md`](../008One-Eight.md) (📦 early progress log), [`17_Roadmap.md`](../Done/17_Roadmap.md), [`21_Changelog.md`](../Done/21_Changelog.md).

---

## Progress update — 2026-11-14

### ✅ Done
- **`000_` overview pair** — raw legacy chat got a preservation banner; maintained overview refreshed to v1.3+ (Security Center routes/flows, `verify:sql` / `test:schema` 16/16 evidence, migration not-applied, §6.11 +15 line remap). Now v1.9.
- **`00` pair** — `00_Master_Project_Specification.md` aligned to **v1.2**; `summary-00-Master_Project_Specification.md` rewritten to match.
- **`01` pair** — raw planning chat preserved as [`001_Project_Raw_Planning_Chat.md`](../Done/001_Project_Raw_Planning_Chat.md) (banner, transcript unchanged); [`01_Project.md`](../Done/01_Project.md) rewritten as canonical project-identity spec (Document Information header, canon tech stack, evidence-based success criteria, current-reality pointer); [`summary-01-Project.md`](../ai-summaries/summary-01-Project.md) rewritten.
- **`02` pair** — raw planning chat preserved as [`002_UI_Design_System_Raw_Chat.md`](../Done/002_UI_Design_System_Raw_Chat.md) (banner, transcript unchanged); [`02_UI_Design_System.md`](../Done/02_UI_Design_System.md) rewritten as canonical design-system spec (actual `@theme` tokens, kit component APIs, layout, accessibility); [`summary-02-UI_Design_System.md`](../ai-summaries/summary-02-UI_Design_System.md) rewritten.
- **`03` pair** — raw planning chat preserved as [`003_Authentication_Raw_Chat.md`](../Done/003_Authentication_Raw_Chat.md) (banner, transcript unchanged); [`03_Authentication.md`](../Done/03_Authentication.md) rewritten as canonical authentication spec (actual demo auth: PBKDF2, lock/KYC flow, routes, acceptance evidence); [`summary-03-Authentication.md`](../ai-summaries/summary-03-Authentication.md) rewritten.
- **04–23 pass** — all remaining full specs (`04_Database.md` … `21_Changelog.md`, `23_Implementation_Status.md`) audited for stale canon claims (one spot fixed in `07_Post_Creation.md` — outdated 00–22 "Next Modules" list), cross-references rewritten, summaries verified; `summary-23-Implementation_Status.md` rewritten to the 2026-11-14 reality; everything archived in `docs/Done/` (28 files).
- **This tracker** created; `docs/README.md` and the 000 overview updated (v1.9).

### 🟡 Current
- None — all module docs are set up and archived.

### ⏳ Remaining / not docs work
- `008One-Eight.md` — kept as a frozen historical progress log (not a spec); no canon pass needed.
- `docs/prompts/` Parts 01–06 — replace scope checklists with finished copy-paste prompts.
- `summary-23` — done (see Done list above).

### ⏳ Blocked / needs the owner
- Two screenshots from 2026-11-13 (not readable) — must be saved by the owner into `docs/assets/`.
- Supabase migration live apply — requires a linked project + `supabase db push` / `db lint`.
- Whether/how to treat `008One-Eight.md` and the two untracked asset folders `1/`, `2/`.

---

## Maintenance rules

1. One document at a time; preserve raw/legacy content under a banner — never rewrite a transcript in place.
2. After each document passes its setup pass, update: this tracker, `docs/README.md`, the 000 overview (§10.2 + changelog), and `21_Changelog.md` only if behavior/schema/rules change (doc-only changes: overview changelog only).
3. Status claims must be evidence-based: file existing ≠ done; planned ≠ implemented ≠ verified ≠ released.
4. Canonical file names/numbering win over the original plan; note superseded plan names here rather than renaming files to match the plan.

---

# End of Document

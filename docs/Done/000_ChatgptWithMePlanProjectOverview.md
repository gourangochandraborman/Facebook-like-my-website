# 000 — ChatgptWithMePlanProjectOverview

> **Document type:** Project Overview / Onboarding Index
> **Project:** BTL Connect — Connect • Learn • Share • Grow (formerly **Best Time Learn**) — Facebook-Style Work Plan Feed System
> **Version:** 2.3
> **Status:** Living document (update when architecture, scope or status changes)
> **Last updated:** 2026-11-14
> **Owner:** Project owner
> **Audience:** The owner, future developers, and any AI agent continuing this project

---

## 0. Why this file exists

This is the **entry point** to the whole documentation set. Read this file first, then follow the links below.

It exists because:

- The project was planned through a long ChatGPT conversation, and that conversation is too large to use as working context.
- The documentation folder now contains detailed specs for every module.
- A new developer or AI must be able to understand **what the product is, what the rules are, what is already built, and what must not be broken** before touching code.

This file is a **map and a status board**, not a replacement for the detailed specs.

> **Legacy note:** `docs/Done/000 ChatgptWithMePlanProjectOverview.md` (with spaces) is the original raw planning chat. It is preserved for history only, now with a preservation banner on top (added 2026-11-14; the transcript below it is unchanged). **This** file (`000_ChatgptWithMePlanProjectOverview.md`, with underscores) is the maintained overview.

---

## 1. Project at a glance

| Item | Value |
| --- | --- |
| Product name | **BTL Connect** — Connect • Learn • Share • Grow (formerly **Best Time Learn**; later docs abbreviate as **BTLDiT**) |
| Product type | Learning + Productivity + Planning + Community platform |
| Core feature | Facebook-style **Work Plan Feed** |
| Not a | Facebook clone, general-purpose social network |
| Primary theme | Dark theme (light theme planned) |
| Frontend | React 19 + TypeScript + Vite + Tailwind CSS v4 |
| Backend target | Supabase (PostgreSQL, Auth, Storage, Realtime) |
| Current backend | **Demo mode** — browser `localStorage` (Supabase client prepared; migration written & verified at parser/PGlite level but **not applied/wired**) |
| Package name | `btl-connect` (`package.json`, renamed from `best-time-learn` on 2026-11-14; version `0.1.0`) |
| Documentation language | Bangla + English technical terms |
| Build status | `npm run build`, `npm run lint`, `npm run verify:sql` and `npm run test:schema` (16/16) pass (per `docs/Done/23_Implementation_Status.md`, 2026-11-14) |

### One-sentence description

> A private, verified community where Admin, Paid Students and Users publish work plans, learning progress and updates in a familiar Facebook-style feed, with strict role-based visibility and owner-controlled registration.

---

## 2. Product vision and philosophy

**Vision:** Build a professional learning ecosystem where students, freelancers, mentors and admins can plan work, track progress, share knowledge and collaborate in one place.

**Core philosophy:**

- Facebook's **UI patterns** are used, but the **purpose is planning, learning and productivity**.
- Privacy and security come before convenience.
- Every user is a real, verified person (see `RuleOfThisWev.md`).
- Features are built **one at a time**, without breaking completed work.
- Documentation is the source of truth for scope and rules.

**Main goals:** planning, learning community, collaboration, productivity, progress tracking, private knowledge sharing, organized documentation, foundation for a future LMS.

---

## 3. The owner's master rule (`RuleOfThisWev.md`)

This is the highest-priority business/security policy. If any other document conflicts with it, this rule wins and the other document must be updated.

| # | Rule | Meaning |
| --- | --- | --- |
| 1 | **Master lock** | Only the owner can open public access / registration. |
| 2 | **Registration toggle** | ON = public can apply for an account. OFF = nobody can register; a modal explains registration is closed. |
| 3 | **No self-service activation** | Signing up never grants access. The Admin manually reviews and approves every account. |
| 4 | **Mandatory KYC** | Phone, password, one government ID (NID front + back, or a passport image with number), and a ~30-second identity video are required — only one ID type at a time. |
| 5 | **Identity must match** | Account name must match the NID; photo and video stay on record. |
| 6 | **Accountability by design** | Because every user is verified, bad content can be traced to a real person without pre-checking every post. |
| 7 | **Deletion ≠ escape** | A user cannot hard-delete their account to avoid consequences. They submit a deletion request with a reason. |
| 8 | **Trust – Draft retention** | The account is preserved in **Trust – Draft** for the Admin to audit before deletion is approved. |
| 9 | **Full admin audit view** | Admin can see the public profile plus everything the user sees in their own account. |

**Non-negotiable implementation consequences:**

- The registration lock must be enforced **server-side**, not only by hiding UI.
- Pending/unapproved users cannot log in, post, comment, like, or see protected content.
- KYC files must be stored privately (signed URLs, access logs, encryption, retention policy).
- Admin review actions must be audit-logged.
- Account states must be explicit: `pending → approved / rejected`, plus `suspended`, `deletion_requested`, `trust_draft`.

---

## 4. Roles and permissions

### Roles (current)

| Role | Badge | Scope |
| --- | --- | --- |
| **Admin** | 👑 | Full platform control, moderation, approvals, CMS, audience selection, audit |
| **Paid Student** | 🎓 | Own plans/posts, public + private posts, comments/likes, student dashboard |
| **User** | 👤 | Own plans/posts, public + private posts, comments/likes, user dashboard |
| **Guest** (future) | — | Public content only, read-only |

Hierarchy: **Admin > Paid Student > User > Guest (future)**.

### Permission highlights

| Action | Admin | Paid Student | User |
| --- | --- | --- | --- |
| Create/edit/delete own post | ✅ | ✅ | ✅ |
| Delete any post | ✅ | ❌ | ❌ |
| Choose audience (Only Admin / Paid Students / Users / Public) | ✅ | ❌ | ❌ |
| Approve/reject accounts, suspend users | ✅ | ❌ | ❌ |
| Manage CMS, reports, logs, settings | ✅ | ❌ | ❌ |
| Comment / reply / like | ✅ | ✅ | ✅ |
| View private post of another role | ✅ (all) | Only Paid Student private + Admin | Only User private + Admin |

**Security rule:** every permission must be validated on the server/database. The frontend only hides/shows UI.

---

## 5. Visibility model (most important business logic)

| Visibility | Visible to |
| --- | --- |
| **Public** | Admin, Paid Student, User, future Guest |
| **Private (by Paid Student)** | Admin + Paid Student |
| **Private (by User)** | Admin + User |
| **Admin audience: Only Admin** | Admin only |
| **Admin audience: Paid Students** | Admin + Paid Student |
| **Admin audience: Users** | Admin + User |
| **Admin audience: Public** | Everyone authorized |

Rules:

- Only **Admin** sees the audience selector.
- Visibility must be checked **before rendering** any post, comment, like count, search result or notification.
- Comments inherit the parent post's visibility; they never have separate privacy.
- Private content must never leak through feed, search, profile, dashboard, notifications or realtime channels.
- Enforce at **UI + API + database (RLS)** levels.

Canonical spec: `docs/Done/09_Visibility.md`.

---

## 6. Documentation map

### 6.1 Core documents

| File | Topic | What it answers |
| --- | --- | --- |
| `Done/00_Master_Project_Specification.md` | Project constitution | Vision, roles, modules, rules, build order |
| `Done/01_Project.md` | Project identity | Why it exists, target users, sections, goals, future vision |
| `02_UI_Design_System.md` | Design system | Colors, typography, layout, components, states, responsive rules |
| `03_Authentication.md` | Auth blueprint | Login/register/session/redirects/guards/security |
| `04_Database.md` | Database constitution | Tables, UUIDs, soft delete, RLS, indexes, audit fields |
| `05_Roles.md` | RBAC | Role capabilities, permission matrix, visibility rules |
| `06_Facebook_Feed.md` | Feed | Layout, post card, filters, sorting, infinite scroll, moderation |
| `07_Post_Creation.md` | Post creation | Fields, media, drafts, preview, publishing, validation |
| `08_Rich_Text_Editor.md` | Editor | Toolbar, HTML output, sanitization, shortcuts, accessibility |
| `09_Visibility.md` | Visibility engine | Public/private/audience rules, filtering, RLS policies |
| `10_Comments.md` | Comments | Threading, inheritance, moderation, realtime, notifications |
| `11_Likes.md` | Likes/reactions | Reaction types, uniqueness, counters, realtime, audit |
| `12_Notifications.md` | Notifications | Types, bell/dropdown/center, preferences, realtime, privacy |
| `13_Search.md` | Search | Global/module search, full-text indexes, ranking, filtering |
| `14_Admin_CMS.md` | Admin CMS | User/content/media/report management, analytics, security, settings |
| `15_Student_Dashboard.md` | Dashboard | Overview, My Posts, Saved, Notifications, Activity, Settings |
| `16_User_Profile.md` | Profile | View/edit profile, avatar, email/password, privacy, RLS |
| `17_Roadmap.md` | Roadmap | Phases 0–12, priorities, milestones, evidence-based status |
| `18_Testing.md` | Testing | Test levels, security/RLS tests, regression, release gates |
| `19_Deployment.md` | Deployment | Environments, migrations, secrets, smoke tests, rollback |
| `20_Future_Features.md` | Future | LMS, productivity, AI assistant, monetization, research process |
| `21_Changelog.md` | Changelog | Verified change/release history and templates |
| `23_Implementation_Status.md` | **Reality check** | What is actually built, limitations, next steps, evidence |
| `RuleOfThisWev.md` | Owner's master rule | Registration lock, KYC, manual approval, Trust – Draft |
| `008One-Eight.md` | Documentation progress log | Early doc completion checklist |
| `000 ChatgptWithMePlanProjectOverview.md` | Raw planning chat | Historical context only |

> **Numbering note:** there is no `22_*.md`. The AI summary numbered `22` covers `RuleOfThisWev.md`. `23_Implementation_Status.md` is the current implementation audit.

### 6.2 AI summaries

`docs/ai-summaries/` contains compact summaries of docs 00–23 plus the owner's master rule. Use them for fast context loading, but always open the full spec before implementing a feature. Summaries are snapshots taken when they were written: if a summary and its full document disagree, the full document wins. (As of 2026-11-14, `summary-23-Implementation_Status.md` predates the Security Center, `verify:sql` and `test:schema` additions recorded in `23_Implementation_Status.md` — it needs a refresh.)

| Summary | Covers |
| --- | --- |
| `summary-00` … `summary-21` | Docs 00–21 |
| `summary-22-RuleOfThisWev.md` | Owner's master rule |
| `summary-23-Implementation_Status.md` | Current implementation audit |

### 6.3 Supporting material

| Path | Purpose |
| --- | --- |
| `docs/` | Specifications and status documents |
| `src/` | Current application source |
| `scripts/` | Puppeteer smoke tests + SQL/PGlite verification (`verify-sql.mjs`, `test-schema.mjs`) |
| `supabase/` | Migration SQL + apply instructions (written, **not applied** to a live project) |
| `public/` | Static assets |
| `_backup/other-build`, `_backup/my-build` | Earlier/parallel builds — **reference only, incompatible with current app** |
| `1/`, `2/` | Screenshots/assets |
| `dist/` | Production build output |

### 6.4 Documentation library structure

| Path | Purpose |
| --- | --- |
| [`README.md`](../README.md) | Master documentation index and reading order |
| [`responses/Response-01.md`](../responses/Response-01.md) | Historical Version 1 plan (feed-focused) |
| [`responses/Response-02.md`](../responses/Response-02.md) | Historical Version 2 plan (platform-focused) |
| [`responses/Final-Version.md`](../responses/Final-Version.md) | Combined architecture map |
| [`responses/Notes.md`](../responses/Notes.md) | Planning decisions, prompt rules, future ideas |
| [`prompts/README.md`](../prompts/README.md) | Prompt pack plan, naming convention, standard preamble |
| [`prompts/Part-01.md`](../prompts/Part-01.md) … [`Part-06.md`](../prompts/Part-06.md) | Scope checklists for each build part |
| [`features/README.md`](../features/README.md) | Feature → spec → implementation status register |
| [`assets/README.md`](../assets/README.md) | Screenshot and media index |
| [`ai-summaries/`](../ai-summaries/) | Compact summaries of docs 00–23 plus `RuleOfThisWev.md` |
| [`001_Project_Raw_Planning_Chat.md`](001_Project_Raw_Planning_Chat.md) | 📦 Raw planning chat behind `Done/01_Project.md` (preserved 2026-11-14) |
| [`002_UI_Design_System_Raw_Chat.md`](002_UI_Design_System_Raw_Chat.md) | 📦 Raw planning chat behind `Done/02_UI_Design_System.md` (preserved 2026-11-14) |
| [`003_Authentication_Raw_Chat.md`](003_Authentication_Raw_Chat.md) | 📦 Raw planning chat behind `Done/03_Authentication.md` (preserved 2026-11-14) |
| [`md/Documentation_Roadmap.md`](../md/Documentation_Roadmap.md) | Documentation build-out tracker (original 00–22 plan → current canon) and progress log |

### 6.5 Documentation organization options (from the original planning chat)

The original chat proposed three ways to store the project documentation. Option 2 was chosen.

| Option | Description | Verdict |
| --- | --- | --- |
| **Option 1** | GitHub-like folder: `README.md`, `Responses/`, `Prompt/`, `Database/`, `UI/`, `CHANGELOG.md` | Good, but too fragmented for a project this size |
| **Option 2** ⭐ | One master `README.md` plus numbered documents (`01_Project_Overview.md`, `02_Response_01.md`, …) | **Chosen** — professional, GitHub-friendly, easy to maintain |
| **Option 3** | A documentation website like Notion/Docusaurus (`Home`, `Social Feed`, `CMS`, `Dashboard`, `Database`, `Authentication`, `Prompt Library`, `API`, `Future Features`, `Changelog`) | Beautiful, but premature; can be built later from the Markdown |

**Why Option 2:** it keeps one clear index, separates module specs, works in a repository, and can be converted to Option 3 without rewriting content.

### 6.6 Response records and preservation rule

The original plans are preserved separately and must never be deleted.

| Record | Version | Focus | Original outline | Current file |
| --- | --- | --- | --- | --- |
| **Response 01** | 1.0 | Facebook-style plan feed | Overview, user roles, rich text editor, visibility, feed layout, database, features, build order, summary | [`responses/Response-01.md`](../responses/Response-01.md) |
| **Response 02** | 2.0 | Mini social platform | Overview, post system, editor, visibility rules, audience selector, database, feed, future features, roadmap, conclusion | [`responses/Response-02.md`](../responses/Response-02.md) |
| **Final Version** | 3.0 | Combined architecture | Response 01 + Response 02 → one architecture | [`responses/Final-Version.md`](../responses/Final-Version.md) |
| **Notes** | — | Decisions and future ideas | Documentation strategy, prompt rules, future ideas | [`responses/Notes.md`](../responses/Notes.md) |

**Preservation rules:**

- `Response-01.md` = first idea.
- `Response-02.md` = second idea.
- `Final-Version.md` = best of both.
- `Notes.md` = future additions.
- A later `Response-03.md` was shown in one example tree but **never existed**; the name is reserved for a future response.

> The full original text of Response 01/02 was not stored in the repository. The response files preserve their outlines and decisions; the canonical specs hold the implementation details.

### 6.7 Prompt pack (Parts, naming and deliverables)

The full build was split into six prompt parts because a single prompt would be 30,000–50,000+ words. Part 1 alone was estimated at 8,000–15,000+ words.

| Part | Scope | File |
| --- | --- | --- |
| **Part 01** | Project architecture, authentication, database, roles & permissions, Facebook feed, public/private logic, rich text editor, image upload, UI layout | [`prompts/Part-01.md`](../prompts/Part-01.md) |
| **Part 02** | Comments, likes, reactions, save post, share, report, notifications | [`prompts/Part-02.md`](../prompts/Part-02.md) |
| **Part 03** | Admin panel, CMS, moderation, analytics, logs | [`prompts/Part-03.md`](../prompts/Part-03.md) |
| **Part 04** | Search, filters, tags, categories, bookmarks | [`prompts/Part-04.md`](../prompts/Part-04.md) |
| **Part 05** | SEO, performance, security, responsive, production readiness | [`prompts/Part-05.md`](../prompts/Part-05.md) |
| **Part 06** | Future features, LMS, AI, monetization | [`prompts/Part-06.md`](../prompts/Part-06.md) |

**Each part was meant to contain:**

- README-style documentation
- Dark documentation layout
- Feature cards
- Tables
- Database schema
- Permission matrix
- UI structure
- Component tree
- Development roadmap
- Copy-paste prompt for Lovable.dev

**Prompt naming convention:**

| Prompt | Feature |
| --- | --- |
| Prompt 01 | Project foundation |
| Prompt 02 | Authentication |
| Prompt 03 | Database |
| Prompt 04 | Roles and permissions |
| Prompt 05 | Facebook feed |
| Prompt 06 | Rich text editor |
| Prompt 07 | Visibility logic |
| Prompt 08 | Comments |
| Prompt 09 | Likes |
| Prompt 10 | Notifications |

Later prompts extend the same sequence: Search (11), Admin CMS (12), Student Dashboard (13), User Profile (14), Testing & Deployment (15).

**Important:** `Prompt 01` is a **project foundation prompt**, not a code-writing prompt. It defines project structure, tech stack, folder structure, routing, theme, authentication framework and Supabase connection. `Prompt 02` onward implements features one by one.

**Build rule from the original chat:** finish Part 1 and make it stable before starting Part 2, then Part 3, and so on. This reduces AI mistakes and keeps each feature testable.

### 6.8 Original roadmap (Phase 1–6)

This is the roadmap from the original planning chat. It predates the more detailed Phase 0–12 roadmap in `docs/Done/17_Roadmap.md`.

| Phase | Focus | Items |
| --- | --- | --- |
| **Phase 1 — Foundation** | Project base | Authentication (Admin / Paid Student / User), Database (Supabase), Roles & Permissions, Basic Layout, Navigation |
| **Phase 2 — Facebook Style Feed** | Posting | Create Post, Feed UI, Image Upload, Rich Text Editor, Public/Private Logic, Admin Audience Selector |
| **Phase 3 — Community** | Engagement | Like, Comment, Reply, Share, Save, Pin |
| **Phase 4 — Smart Features** | Discovery | Search, Filter, Tags, Categories, View Counter, Notifications |
| **Phase 5 — Admin CMS** | Management | Moderation, Delete, Block, Reports, Analytics, Logs |
| **Phase 6 — Production** | Release | Mobile Responsive, SEO, Performance, Security, Deployment |

Each original phase promised six deliverables: a professional Lovable.dev prompt, UI/UX specification, database design, role/permission logic, responsive requirement and an acceptance checklist.

### 6.9 Master Specification blueprint (the project "constitution")

The original chat defined a root document before any feature work. It became [`Done/00_Master_Project_Specification.md`](00_Master_Project_Specification.md).

Its planned outline was:

```
Project Vision
Project Goals
Project Scope
Target Users
User Roles
Authentication Strategy
Database Philosophy
Facebook Feed System
Rich Text Editor
Visibility Rules
Comments
Likes
Notifications
Search
Future Features
Development Rules
Prompt Rules
UI Rules
Coding Rules
Database Rules
Security Rules
File Structure
Naming Convention
Build Order
Milestones
Acceptance Rules
```

Purpose in the original words:

> "Lovable.dev প্রথমে পুরো Project-এর Architecture, Rules, Scope, Folder Structure, Development Order এবং Feature Dependency বুঝবে। এখনই কোনো Feature তৈরি করবে না।"

### 6.10 Documentation UI and style preferences

The owner liked the **dark documentation UI** style (cards, tables, feature boxes, badges) used for earlier responses and asked that future plans be stored in the same style.

Preferred visual language:

- 🌙 Dark theme
- 📦 Glassmorphism / soft cards
- 📊 Clean tables
- ✅ Feature boxes
- 📝 Code blocks
- 🎯 Status badges (Advanced, Confirmed, Recommended)
- 🎨 Color tags
- 📱 Responsive layout
- 📖 README.md-style structure
- ✨ Hero section
- 🗂️ Expandable sections
- 📈 Visual roadmap
- 💎 GitHub README-quality layout

This repository uses plain GitHub-flavoured Markdown so it stays portable; the same content can later be rendered in a dark documentation site.

### 6.11 Legacy content coverage map

This map proves that every topic from the original planning chat is preserved somewhere. Line numbers refer to [`000 ChatgptWithMePlanProjectOverview.md`](<000 ChatgptWithMePlanProjectOverview.md>) (the raw chat) **as of 2026-11-14, including the 15-line preservation banner** (banner added 2026-11-14; all original line numbers were shifted by +15).

| Legacy lines | Topic | Preserved in |
| --- | --- | --- |
| 16–181 | Documentation Option 1 / 2 / 3 and recommendation | §6.5, [`README.md`](../README.md) |
| 123–181 | How to keep Response 1 and Response 2 | §6.6, [`responses/`](../responses/) |
| 183–320 | README sample, response templates, Final Version | §6.6, [`responses/`](../responses/), [`README.md`](../README.md) |
| 324–452 | Dark documentation UI, two-document plan, UI style list, documentation library idea, premium README style | §6.10, [`responses/Notes.md`](../responses/Notes.md) |
| 453–568 | Prompt pack Part 01–06, part contents, spec + prompt pack decision, start with Part 1 | §6.7, [`prompts/`](../prompts/) |
| 569–589 | Base architecture accepted from screenshots; six deliverables per step | §6.8 |
| 590–661 | Original Roadmap Phase 1–6 | §6.8, cross-checked with [`17_Roadmap.md`](17_Roadmap.md) |
| 662–701 | Prompt naming convention | §6.7, [`prompts/README.md`](../prompts/README.md) |
| 702–713 | Development rules (Bangla summary) | §9, Appendix A |
| 714–763 | Docs / Prompts / Assets / Database / UI structure | §6.4, [`README.md`](../README.md) |
| 764–795 | Start with Prompt-01 as project foundation; then feature prompts | §6.7, [`prompts/Part-01.md`](../prompts/Part-01.md) |
| 796–844 | Chat context limitation; Master Project Specification / Blueprint | §0, §6.9 |
| 845–908 | Proposed docs 01–10 and later documentation order | §6.1, §6.9 |
| 909–948 | Permanent development rules (English) | Appendix A |
| 949–972 | Standard prompt preamble | Appendix B |
| 973–1025 | Recommended new numbering (00–20) and decision to start with Master Spec | §6.1, §6.9, §6.11 |

**Coverage result:** no topic from the legacy chat is omitted. Detailed module content lives in `docs/00`–`docs/23`; historical and meta content lives in `docs/responses/` and `docs/prompts/`.

---

## 7. Current implementation status (Phase 1 MVP)

Source of truth: `docs/Done/23_Implementation_Status.md` (2026-11-14). Summary below; open `23` for the full audit.

### 7.1 Roadmap status

| Phase | Name | Status |
| --- | --- | --- |
| 0 | Project audit and planning | ✅ Done |
| 1 | Foundation and architecture | ✅ Done (Vite + React 19 + TS + Tailwind v4) |
| 2 | Authentication and authorization | ✅ Demo backend; Supabase Auth pending (schema written & parser-verified) |
| 3 | User profile and account management | ✅ Profile + re-auth Trust – Draft deletion flow |
| 4 | Student dashboard core | 🟡 Partially covered by feed |
| 5 | Work plan feed | 🟡 Posts/likes/filters done; comments missing |
| 6 | Courses and learning resources | ⏳ Not started |
| 7 | Admin CMS and management tools | 🟡 Owner gate, Security Center, approval queue, users, Trust – Draft done |
| 8 | Notifications and activity | 🟡 In-app list + user-targeted security notices; realtime missing |
| 9 | Testing and QA | 🟡 Puppeteer smoke tests + PGlite schema tests (16/16) |
| 10 | Deployment and release | ⏳ Supabase + hosting pending |

> **Supabase migration status:** `supabase/migrations/202611140001_initial_schema.sql` (11 tables, `profile_cards` view, 34 RLS policies, 7 RPCs) is written, parser-verified (`npm run verify:sql`) and behaviour-tested on PGlite PostgreSQL 18.6 (`npm run test:schema`, 16/16 PASS). It is **not applied** to a live Supabase project and **not wired** into the app — the app still runs in demo mode.

### 7.2 What works today

- **Master registration lock** — owner-only Registration Control Center at `/admin/security` (alias `/admin/security/registration`); closing the lock shows a confirmation modal and a full-page closed state on `/register`; the owner session guard blocks non-owner changes; last-changed/history comes from `SecurityEvent`.
- **Registration + KYC form** — full name, email, phone, password strength check, NID (front + back) **or** passport (image + alphanumeric number), optional note, ~30-second identity video (duration/size probe), explicit privacy/verification consent with timestamp. Creates a `pending` account + rich `RegistrationRequest`; success screen shows a `BTL-<year>-<id>` application reference; `/application-status` lets applicants check status with ID + phone (no documents shown).
- **Manual admin approval** — pending queue lives in the Verification Center (`/admin/security/verification`, masked phone + document-type filter); review happens in Applicant Review (`/admin/security/verification/:requestId`) where a checklist (document/face/details/consent) must be complete before Approve is enabled; reject/resubmission requires a ≥10-character reason; decisions create audit events + applicant-targeted notifications; distinct login errors for pending/rejected/suspended; suspend/reactivate with audit.
- **Auth/session**: email + password, PBKDF2-SHA256 (150k iterations, per-user salt), `localStorage` session, `RequireAuth` guard.
- **Feed**: dark Facebook-style layout, seeded posts, optimistic like toggle, filters (All/Public/Private/My posts), visibility badges, tags, timestamps.
- **Create post**: title, plain-text body, visibility, tags, validation, feed update + notification.
- **Comments (demo)**: expandable comment section per post — seeded comments, owner/admin delete, `commentCount` synced with posts. Evidence: `scripts/smoke-comments.mjs` (PASS).
- **Save/Bookmark (demo)**: toggle per post, `/saved` lists saved posts, feed sidebar shows the saved count.
- **Search (demo)**: Topbar search enabled — client-side filter of the feed via `?q=` (title/body/tags/author), hidden result chip, search-specific empty state; `scripts/smoke-search.mjs`.
- **Comment → author notification**: commenting on a post notifies the post owner (bell badge + `/notifications`).
- **Mobile bottom nav** (`<lg`): Feed / Create / Notifications / Profile fixed bar (sidebar on ≥lg screens).
- **UI gap-fill (2026-11-14)**: brand boot splash (RequireAuth), shared `EmptyState`/`ErrorState` (Feed/Saved/Notifications/404), admin `সাম্প্রতিক অ্যাক্টিভিটি` widget, skip-to-content link, `prefers-reduced-motion`.
- **Profile + Trust – Draft**: `/settings/delete-account` requires the correct current password (PBKDF2) plus reason/confirmation before a request is created; the admin Trust – Draft vault (`/admin/security/trust-vault`) shows the request, related posts/comments/security events and requires a ≥10-character review note; approval removes the account/session but preserves an admin-only snapshot + decision history.
- **Notifications**: list, mark one/all read; includes applicant-targeted approval/deletion notices and user-targeted security notices.
- **Security audit views**: `/admin/security/audit` (Security Audit) and `/admin/users/:userId/audit` (per-user audit).
- **Pages**: landing, login, register, application-status, feed, create, saved (empty state), profile, notifications, admin, security pages, settings/delete-account, 404.
- **Supabase readiness**: client returns `null` until configured (demo fallback); schema + RLS migration written, parser-verified and PGlite-tested, **not applied/wired**.

### 7.3 Current routes

| Route | Access |
| --- | --- |
| `/` | Public |
| `/login` | Public |
| `/register` | Public (blocked by registration lock when closed) |
| `/application-status` | Public (application ID + phone; no documents shown) |
| `/feed` | Authenticated |
| `/create` | Authenticated |
| `/saved` | Authenticated |
| `/notifications` | Authenticated |
| `/profile` | Authenticated |
| `/settings/delete-account` | Authenticated (requires re-entering password) |
| `/admin` | Admin only |
| `/admin/security` | Admin only (owner session required for lock changes) |
| `/admin/security/registration` | Admin only (alias of `/admin/security`) |
| `/admin/security/verification` | Admin only |
| `/admin/security/verification/:requestId` | Admin only |
| `/admin/security/trust-vault` | Admin only |
| `/admin/security/audit` | Admin only |
| `/admin/users/:userId/audit` | Admin only |
| `*` | 404 |

### 7.4 What is NOT built yet

1. **Applying the Supabase migration to a live project** (`supabase db push` + `supabase db lint`) and wiring Supabase Auth + Storage. The schema/RLS is written, parser-verified and PGlite-tested, but not live; the app still runs in demo mode.
2. Real file upload/storage — only file **metadata** (name/size/type) is saved.
3. Replies (nested comments), rich-text editor, realtime notifications. (Comments + Save/Bookmark + Search built for demo on 2026-11-14.)
4. Student dashboard, courses, lessons, quizzes, assignments.
5. Admin moderation tools beyond approvals/suspension/Trust – Draft (reports, content deletes, blocking).
6. Public audit video playback (RuleOfThisWev "public video-like audit").
7. Server-side video duration verification.
8. Production deployment, monitoring, backups, automated test suite (Puppeteer smoke + PGlite behavioural tests only).

### 7.5 Evidence currently available

- `npm.cmd run build` → TypeScript + Vite success (≈542 kB JS / 48.6 kB CSS; gzip ≈147 kB / 9.05 kB).
- `npm.cmd run lint` → 0 errors (non-blocking warnings only).
- `npm.cmd run verify:sql` → PostgreSQL 18 parser: 188 statements and 23 PL/pgSQL bodies PASS; all 11 tables have RLS + policies; every `SECURITY DEFINER` function has `search_path` pinned.
- `npm.cmd run test:schema` → migration applied on PGlite PostgreSQL 18.6: **16/16 behavioural tests PASS** (registration lock, approval, visibility, likes/comments, profile privacy, notifications, Trust – Draft).
- `scripts/smoke.mjs` → page render + admin login + route visit, **no console errors**.
- `scripts/smoke-flows.mjs` → register → approve → lock/unlock → create post (**PASS**).
- `scripts/smoke-comments.mjs` → comments add/delete + like sync + save/`/saved` roundtrip (**PASS**, fresh 5173 server).
- `scripts/smoke-search.mjs` → topbar search filters feed + `?q=` URL state + comment→author notification flow (**PASS**, fresh 5173 server).
- `scripts/smoke-trustdraft.mjs` → deletion request → Trust – Draft → delete → snapshot retained (**PASS**).

---

## 8. Source file map

| Area | Files |
| --- | --- |
| Entry / routing | `src/main.tsx`, `src/App.tsx`, `src/components/auth/RequireAuth.tsx` |
| Auth | `src/context/AuthContext.tsx`, `src/lib/hash.ts`, `src/lib/storage.ts` |
| Settings / lock | `src/context/SettingsContext.tsx` |
| Demo data | `src/lib/demo-store.ts`, `src/types/index.ts` |
| Supabase client | `src/lib/supabase.ts` |
| Supabase migration (written, not applied) | `supabase/migrations/202611140001_initial_schema.sql`, `supabase/README.md` |
| UI kit | `src/components/ui/*` |
| Layout | `src/components/layout/AppShell.tsx` |
| Pages | `src/pages/*` |
| Theme | `src/styles/globals.css` |
| Tests | `scripts/smoke*.mjs`, `scripts/verify-sql.mjs`, `scripts/test-schema.mjs` |

---

## 9. Key architecture decisions

| Decision | Consequence |
| --- | --- |
| **One Prompt = One Feature** | Never mix unrelated changes; finish and verify before moving on. |
| **Preserve completed features** | Do not redesign/remove existing behavior unless integration requires it. |
| **Demo-first backend** | Current app works without Supabase; production requires schema + RLS + Auth. |
| **UUID + snake_case + soft delete** | No auto-increment IDs; never hard-delete from UI; keep `created_at/updated_at/deleted_at`. |
| **RLS + server-side authorization** | UI hiding is not security; validate roles, ownership and visibility in API/DB. |
| **Sanitize all rich text** | Whitelist HTML; block scripts/iframes/inline events; safe links. |
| **Visibility is a first-class engine** | Every read path must filter by role + audience + ownership. |
| **Evidence-based status** | Implemented ≠ Verified ≠ Released. Claims require tests/build/deploy evidence. |
| **Documentation-first** | Every meaningful plan/feature/decision is saved as Markdown in `docs/`. |

---

## 10. Roadmap and next steps

### 10.1 Recommended next implementation order

1. **Supabase schema + RLS**: the migration is written, parser-verified and PGlite-tested (16/16). Next: apply it to a live project (`supabase db push`), run `supabase db lint`, and test RLS with real JWTs. See `docs/Done/04_Database.md`.
2. **Storage buckets**: passport, intro video, post media — signed URLs, admin-only audit.
3. **Real Auth**: Supabase Auth + email verification + admin approval flow.
4. **Realtime notifications** (`docs/12`).
5. **Rich text editor** (`docs/08`): TipTap/ProseMirror.
6. **Student dashboard** (`docs/15`): courses, progress, assignments.
7. **Testing + deployment** (`docs/18`, `docs/19`): Playwright/Vitest, hosting, monitoring.

### 10.2 Documentation work remaining (outside this overview)

- [x] Add an AI summary for `23_Implementation_Status.md` — completed (`docs/ai-summaries/summary-23-Implementation_Status.md`).
- [x] Decide whether to add a numbered `22_*.md` placeholder or renumber `RuleOfThisWev` consistently — decision: **keep the gap**. `summary-22` covers `RuleOfThisWev.md`; creating a duplicate `22_*.md` would break the "link, don't duplicate" rule. The gap is documented here and in `docs/README.md`.
- [x] Align `Done/00_Master_Project_Specification.md` with the current canon — completed v1.1 (roles, KYC/lock/Trust – Draft, visibility, DB/RLS, security, documentation order, Phase 0–12 build order, acceptance rules); extended to v1.2 (2026-11-14) with the migration-verified reality (table list, KYC one-ID-type + consent, `verify:sql`/`test:schema` acceptance gate).
- [ ] Replace the prompt-part scope checklists in `docs/prompts/` with finished copy-paste prompts, starting with Part 01.
- [ ] Add the two screenshots the owner attempted to share (they were not readable by the AI) if they contain requirements.
- [ ] Keep `21_Changelog.md` updated with real, verified changes only.
- [x] Correct the registration-field mismatch in `23_Implementation_Status.md` (the form has an optional admin note, not an address field).
- [x] Preserve the original Response 01/02 outlines and the combined architecture in `docs/responses/`.
- [x] Create the master documentation index at `docs/README.md`.
- [x] Create the feature register and asset index.
- [x] Write and verify the initial Supabase migration — `202611140001_initial_schema.sql` parser-verified (`verify:sql`) and 16/16 behavioural tests PASS (`test:schema`, PGlite). Applying it to a live project is still pending.
- [ ] Refresh `docs/ai-summaries/summary-23-Implementation_Status.md` — it predates the 2026-11-14 Security Center / `verify:sql` / `test:schema` updates in `23_Implementation_Status.md`.
- [x] Set up the `000_` overview pair (2026-11-14) — raw legacy chat `000 ChatgptWithMePlanProjectOverview.md` got a preservation banner (transcript unchanged); `000_ChatgptWithMePlanProjectOverview.md` refreshed to v1.3 (§6.11 line remap, Security Center routes/flows, `verify:sql`/`test:schema` evidence, not-applied migration status).
- [x] Set up the `00` pair (2026-11-14) — `Done/00_Master_Project_Specification.md` aligned to **v1.2** (KYC one-ID-type + consent, actual migration table list, current-reality note, `verify:sql`/`test:schema` acceptance gate); `summary-00-Master_Project_Specification.md` rewritten to match.
- [x] Set up `docs/Done/01_Project.md` (2026-11-14) — raw planning chat preserved as `docs/Done/001_Project_Raw_Planning_Chat.md` (banner added, transcript unchanged); `docs/Done/01_Project.md` rewritten as the canonical project-identity spec (Document Information header, canon stack, evidence-based success criteria, current implementation reality); `summary-01-Project.md` rewritten; roadmap tracker created in `docs/md/Documentation_Roadmap.md`.
- [x] Set up `docs/Done/02_UI_Design_System.md` (2026-11-14) — raw planning chat preserved as `docs/Done/002_UI_Design_System_Raw_Chat.md` (banner added, transcript unchanged); `docs/Done/02_UI_Design_System.md` rewritten as the canonical design-system spec (actual `@theme` tokens from `globals.css`, kit component APIs — `button` variants/sizes, `badge` tones — layout, accessibility rules, canon doc links); `summary-02-UI_Design_System.md` rewritten; both docs moved to `docs/Done/`.
- [x] Set up `docs/Done/03_Authentication.md` (2026-11-14) — raw planning chat preserved as `docs/Done/003_Authentication_Raw_Chat.md` (banner added, transcript unchanged); `docs/Done/03_Authentication.md` rewritten as the canonical authentication spec (actual demo auth: PBKDF2-SHA256, `localStorage` session, registration lock + KYC flow, route table, acceptance criteria with smoke-test evidence); `summary-03-Authentication.md` rewritten; moved to `docs/Done/`.
- [x] Set up the `04_Database.md` … `23_Implementation_Status.md` batch (2026-11-14) — all remaining full specs audited for stale canon claims (one spot fixed in `07_Post_Creation.md` "Next Modules" numbering), cross-references rewritten and verified (all links resolve), summaries verified (`summary-23-Implementation_Status.md` rewritten to the 2026-11-14 reality incl. Security Center / `verify:sql` / `test:schema`), everything archived in `docs/Done/` (28 files).
- [ ] Check whether `docs/Done/03_Authentication.md` and `docs/008One-Eight.md` need the same raw-chat treatment (they match the early raw-planning-chat pattern).

---

## 11. Open questions to confirm with the owner

1. Does the master lock cover the **whole site** or only **account creation**?
2. How long are rejected/deleted/Trust – Draft records retained?
3. Who besides the owner may view KYC documents?
4. What is the consent text and legal basis for storing NID/passport/video?
5. Are KYC files encrypted at rest, and how is access logged?
6. Accepted formats/size limits for passport image and 30-second video?
7. Approval SLA and the exact message a pending user sees?
8. Can a rejected user re-apply? How many times?
9. Which of the two screenshots sent on 2026-11-13 contain requirements?

---

## 12. Glossary

| Term | Meaning |
| --- | --- |
| **KYC** | Know Your Customer — identity documents collected at registration. |
| **Trust – Draft** | Admin-only preserved account snapshot after a deletion request, kept for audit. |
| **Audience Selector** | Admin-only control choosing who sees a post (Only Admin / Paid Students / Users / Public). |
| **RLS** | Row Level Security — PostgreSQL policies enforcing access at the database. |
| **Soft delete** | Marking a record deleted (`deleted_at`/`status`) instead of removing it. |
| **RBAC** | Role-Based Access Control. |
| **Demo mode** | App runs on browser `localStorage` because Supabase is not configured. |
| **BTLDiT** | Abbreviation used in some later docs for BTL Connect (formerly Best Time Learn). |

---

## 13. How to run

```powershell
npm.cmd install
npm.cmd run dev -- --port 5174 --strictPort
npm.cmd run build
npm.cmd run lint
npm.cmd run verify:sql
npm.cmd run test:schema
node scripts/smoke.mjs
node scripts/smoke-flows.mjs
node scripts/smoke-trustdraft.mjs
node scripts/smoke-comments.mjs
node scripts/smoke-search.mjs
```

Demo logins:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@besttimelearn.com` | `Admin@12345` |
| Paid Student | `student@besttimelearn.com` | `Student@12345` |
| User | `user@besttimelearn.com` | `User@12345` |

Local URL: `http://localhost:5174/`

---

## 14. Rules for the next developer or AI

1. **Read before coding:** this file → `Done/00_Master_Project_Specification.md` → `RuleOfThisWev.md` → `23_Implementation_Status.md` → the relevant module spec.
2. **Do not restart the project** or rebuild completed modules.
3. **Do not remove or silently change** an existing feature. If integration requires a change, preserve backward compatibility and document it.
4. **One prompt = one feature.** Keep changes scoped.
5. **Never trust client roles/permissions.** Enforce auth, ownership and visibility server-side + RLS.
6. **Never hard-delete** user/content data from the UI; use soft delete / Trust – Draft rules.
7. **Sanitize** all rich text and validate all uploads.
8. **Update the docs and changelog** whenever behavior, schema, rules or status changes.
9. **Report status honestly:** Planned ≠ Implemented ≠ Verified ≠ Released.
10. **Save every new plan/spec as a `.md` file** in `docs/` so it can be reviewed later.

---

## 15. Change log for this document

| Date | Version | Change |
| --- | --- | --- |
| 2026-11-13 | 1.0 | Initial consolidated overview created after reviewing `docs/` and `docs/ai-summaries/`. |
| 2026-11-13 | 1.1 | Added the legacy documentation options, response records, prompt pack, original Phase 1–6 roadmap, Master Specification blueprint, documentation style preferences, a full legacy-content coverage map, permanent development rules, the standard prompt preamble, the completeness checklist and the pending-items register. Corrected the KYC form field list to match the code. |
| 2026-11-14 | 1.2 | Closed the two stale documentation items: confirmed `summary-23-Implementation_Status.md` exists and decided to keep the intentional `22` numbering gap. Corrected the Appendix E section references and the AI-summary coverage range. Aligned `Done/00_Master_Project_Specification.md` with the current canon (v1.1). |
| 2026-11-14 | 1.3 | Set up the two `000` files as maintained documentation. Raw legacy chat (`000 ChatgptWithMePlanProjectOverview.md`) got a preservation banner (transcript below it unchanged); §6.11 legacy line coverage map updated to the new line numbers (+15). This overview was refreshed to the 2026-11-14 reality: build/lint/`verify:sql`/`test:schema` evidence, Security Center routes and flows (`/admin/security*`, `/application-status`, `/settings/delete-account`, `/admin/users/:userId/audit`), KYC NID front/back vs passport + consent, application reference flow, Supabase migration written & parser/PGlite-verified (not applied), updated routes, source-file map, next steps and Appendix C/D. |
| 2026-11-14 | 1.4 | Task-tracker hygiene: marked the completed `000_` pair and `00` pair (v1.2) setups as done in §10.2, logged the planned `01`/`02` set-ups and the `03`/`008One-Eight.md` raw-chat check as pending. No other content changed. |
| 2026-11-14 | 1.5 | Set up the `01` pair: raw planning chat moved to `docs/Done/001_Project_Raw_Planning_Chat.md` (banner added); `docs/Done/01_Project.md` rewritten as the canonical project-identity spec (canon tech stack, real doc links, evidence-based success criteria, current reality note); `summary-01-Project.md` rewritten; `docs/md/Documentation_Roadmap.md` tracker created (original 00–22 plan → current canon mapping and progress log). |
| 2026-11-14 | 1.6 | Moved the completed docs to `docs/Done/`: `000 ChatgptWithMePlanProjectOverview.md`, `000_ChatgptWithMePlanProjectOverview.md` (this file), `Done/00_Master_Project_Specification.md`, `Done/01_Project.md`, `001_Project_Raw_Planning_Chat.md`. All relative markdown links across the docs tree rewritten and verified — 323 link targets checked, all resolve. `docs/README.md` updated (Done archive section, tree, reading order). |
| 2026-11-14 | 1.7 | Set up the `02` pair: raw planning chat preserved as `docs/Done/002_UI_Design_System_Raw_Chat.md`; `docs/Done/02_UI_Design_System.md` rewritten as the canonical design-system spec (actual `@theme` tokens/kit APIs); `summary-02-UI_Design_System.md` rewritten; both moved to `docs/Done/`; links re-verified (339 targets, all resolve). |
| 2026-11-14 | 1.8 | Set up the `03` pair: raw planning chat preserved as `docs/Done/003_Authentication_Raw_Chat.md`; `docs/Done/03_Authentication.md` rewritten as the canonical authentication spec (actual demo auth + lock/KYC flow); `summary-03-Authentication.md` rewritten; moved to `docs/Done/`; links re-verified (365 targets, all resolve). |
| 2026-11-14 | 1.9 | Archived all remaining full specs (`04_Database.md` … `21_Changelog.md`, `23_Implementation_Status.md`) into `docs/Done/` (28 files total). One stale canon spot fixed (`07_Post_Creation.md` "Next Modules" numbering). `summary-23-Implementation_Status.md` rewritten to the 2026-11-14 reality. All links across the tree re-verified — every markdown link resolves. |
| 2026-11-14 | 2.0 | **Rebrand: Best Time Learn → BTL Connect** (tagline: Connect • Learn • Share • Grow). App-side: `index.html` (title + meta/OG + tagline), brand UI in `AppShell`/`Landing`/`Login`/`Feed` (CTA button text untouched), `demo-store.ts` actor name, `package.json` + `package-lock.json` name `btl-connect` (+ description). Docs core: `docs/README.md`, `docs/md/Documentation_Roadmap.md`, this overview. Demo emails kept (`admin@besttimelearn.com` etc.). Archived module specs unchanged by design. |
| 2026-11-14 | 2.1 | **Demo-preview pass complete.** Comments built (expandable section, seed comments, owner/admin delete, `commentCount` sync); Save/Bookmark built (`saved-post-ids` localStorage, `/saved` lists, sidebar count); richer demo seeds (v6, incl. per-role visibility variety). `scripts/smoke-comments.mjs` added (all checks PASS). `npm run build` ≈536.5 kB JS / 46.8 kB CSS. Docs synced: features register, §7 status/evidence, `23_Implementation_Status.md`, `21_Changelog.md`. |
| 2026-11-14 | 2.2 | **UI gap-fill pass** (02_UI_Design_System conformance): `ui/skeleton.tsx` + brand boot splash (RequireAuth), shared `EmptyState`/`ErrorState` (Feed/Saved/Notifications/404), admin `সাম্প্রতিক অ্যাক্টিভিটি` widget (recent 5 SecurityEvents), skip-to-content link, `prefers-reduced-motion` support. Build ≈539 kB JS / 48.35 kB CSS. All smoke tests still PASS. |
| 2026-11-14 | 2.3 | **Search + notifications pass.** Topbar search re-enabled → client-side `?q=` feed filter (title/body/tags/author), hidden result chip, search-specific empty state; comment → author notification (bell badge) when someone comments on your post; mobile bottom nav (<lg): Feed/Create/Notifications/Profile. `scripts/smoke-search.mjs` added — all checks PASS (fresh 5173). Build ≈542 kB JS / 48.6 kB CSS. |

---

## Appendix A — Permanent development rules

These rules come from the original planning chat and remain in force.

```text
One Prompt = One Feature

Never start a new feature until the previous feature is fully completed.

Every new prompt must be compatible with all previous prompts.

Never overwrite completed features unless integration absolutely requires it.

If any existing functionality must change, preserve backward compatibility.

Do not redesign completed UI components unless explicitly instructed.

Always keep the project modular.

Follow the project architecture.

Respect role permissions.

Maintain database consistency.

Maintain responsive design.

Generate production-ready structure.

Avoid duplicate code.

Use reusable components.

Think before generating.

Always preserve previous work.
```

---

## Appendix B — Standard prompt preamble

Every implementation prompt must start with this block:

```text
Project Context

You are continuing an existing project.

Read the existing architecture first.

Do NOT restart the project.

Do NOT redesign existing completed modules.

Do NOT remove any feature.

Only implement the requested feature.

Keep compatibility with all previous prompts.
```

---

## Appendix C — Pending items outside this overview

This overview is complete as an onboarding/map document. The following items are separate work tracked elsewhere.

| # | Item | Status | Where it belongs |
| --- | --- | --- | --- |
| 1 | AI summary for `23_Implementation_Status.md` | ✅ Done (`summary-23-Implementation_Status.md`) | `docs/ai-summaries/` |
| 2 | Resolve the missing `22_*.md` numbering | ✅ Decided: keep the gap; `summary-22` covers `RuleOfThisWev.md` | `docs/README.md`, `docs/ai-summaries/` |
| 3 | Full original text of Response 01 and Response 02 | ⏳ Not in repo; outlines preserved | `docs/responses/` |
| 4 | Finished copy-paste prompts for Parts 01–06 | 🟡 Scope only | `docs/prompts/` |
| 5 | Two screenshots from 2026-11-13 | ⏳ Owner must save them | `docs/assets/` |
| 6 | Registration form documentation mismatch | ✅ Fixed; the form changed again on 2026-11-14 (NID front/back or passport number, consent, application reference) and `23` + this overview were updated to match | `docs/Done/23_Implementation_Status.md` |
| 7 | Supabase schema + RLS | 🟡 Migration written, parser-verified, 16/16 PGlite behavioural tests; **not applied** to a live project; Auth not wired | `supabase/`, `docs/Done/04_Database.md` |
| 8 | Real KYC/post file storage | ⏳ Implementation | `docs/04`, `docs/07` |
| 9 | Realtime notifications, rich text editor | ⏳ Implementation | `docs/12`, `docs/08` (Comments/Likes/Search built in demo on 2026-11-14) |
| 10 | Student dashboard, courses/LMS | ⏳ Implementation | `docs/15`, `docs/20` |
| 11 | Production deployment and monitoring | ⏳ Implementation | `docs/19` |
| 12 | `Response-03.md` | Reserved name; never existed | `docs/responses/` |

---

## Appendix D — File naming and legacy handling

| File | Meaning | Rule |
| --- | --- | --- |
| `docs/Done/000_ChatgptWithMePlanProjectOverview.md` | This organized overview | ✅ Edit when architecture/status changes |
| `docs/Done/000 ChatgptWithMePlanProjectOverview.md` | Raw legacy planning chat | 📦 Preserve; do not rewrite (preservation banner added 2026-11-14; transcript below it unchanged) |
| `docs/Done/001_Project_Raw_Planning_Chat.md` | Raw legacy planning chat behind `Done/01_Project.md` | 📦 Preserve; do not rewrite (preservation banner added 2026-11-14; transcript below it unchanged) |
| `docs/Done/002_UI_Design_System_Raw_Chat.md` | Raw legacy planning chat behind `Done/02_UI_Design_System.md` | 📦 Preserve; do not rewrite (preservation banner added 2026-11-14; transcript below it unchanged) |
| `docs/Done/003_Authentication_Raw_Chat.md` | Raw legacy planning chat behind `Done/03_Authentication.md` | 📦 Preserve; do not rewrite (preservation banner added 2026-11-14; transcript below it unchanged) |
| `docs/README.md` | Master documentation index | ✅ Update when files are added/renamed |
| `docs/000…` | Underscore naming | Use for all new files |
| `docs/ai-summaries/` | Compact AI summaries | One summary per canonical doc |

**Legacy rule:** the raw chat is evidence of how the project was planned. Never delete it and never use it as the current specification.

---

## Appendix E — Completeness checklist for this document

| Requirement | Covered | Section |
| --- | --- | --- |
| Project identity and vision | ✅ | §1 |
| Owner's master rule (lock, KYC, approval, Trust – Draft) | ✅ | §3 |
| Roles and permissions | ✅ | §4 |
| Visibility model | ✅ | §5 |
| Documentation map and reading order | ✅ | §6, §14 |
| Legacy documentation options and decisions | ✅ | §6.5 |
| Response 01/02/Final/Notes preservation | ✅ | §6.6 |
| Prompt pack, naming and Part 01–06 | ✅ | §6.7 |
| Original roadmap Phase 1–6 | ✅ | §6.8 |
| Master Specification blueprint | ✅ | §6.9 |
| Documentation UI/style preferences | ✅ | §6.10 |
| Legacy content coverage map | ✅ | §6.11 |
| Current implementation status and evidence | ✅ | §7 |
| Source file map | ✅ | §8 |
| Key architecture decisions | ✅ | §9 |
| Next implementation order | ✅ | §10.1 |
| Remaining documentation work | ✅ | §10.2 |
| Open questions for the owner | ✅ | §11 |
| Glossary | ✅ | §12 |
| Run commands and demo logins | ✅ | §13 |
| Rules for future developers/AIs | ✅ | §14 |
| Permanent development rules | ✅ | Appendix A |
| Standard prompt preamble | ✅ | Appendix B |
| Pending items register | ✅ | Appendix C |
| File naming and legacy handling | ✅ | Appendix D |
| Preservation banner on the raw legacy file | ✅ | §0, §6.11, Appendix D |
| 2026-11-14 implementation-status refresh (Security Center, routes, `verify:sql`/`test:schema` evidence) | ✅ | §1, §7, §8, §10, Appendix C |

**Result:** `000_ChatgptWithMePlanProjectOverview.md` is complete for its purpose. No content from the surviving planning chat is omitted; every topic is either summarized here or linked to the file that preserves it.

---

# End of Document

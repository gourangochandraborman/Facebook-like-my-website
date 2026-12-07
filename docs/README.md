# 📚 BTL Connect — Documentation Library

**Connect • Learn • Share • Grow**

এই ফোল্ডারটি **BTL Connect (formerly Best Time Learn) / Facebook-Style Work Plan Feed System**-এর সব specification, planning record, prompt plan এবং implementation status-এর master index।

> শুরু করার আগে পড়ুন: [`Done/000_ChatgptWithMePlanProjectOverview.md`](Done/000_ChatgptWithMePlanProjectOverview.md)
> বর্তমান বাস্তব অবস্থা: [`23_Implementation_Status.md`](Done/23_Implementation_Status.md)
> Owner-এর master rule: [`RuleOfThisWev.md`](RuleOfThisWev.md)

---

## 1. Status legend

| Symbol | Meaning |
| --- | --- |
| ✅ | Documented / implemented and verified where stated |
| 🟡 | Partially implemented or draft documentation |
| ⏳ | Planned, not started |
| 📦 | Historical record — preserved, not the current spec |
| 🔒 | Owner/Admin-only policy |

**Important:** a document existing does **not** mean the feature is implemented. Implementation claims must point to code, a build, or a test (see `23_Implementation_Status.md`).

---

## 2. Current state at a glance

| Area | State |
| --- | --- |
| Documentation (00–21, 23, RuleOfThisWev) | ✅ Written |
| AI summaries (00–23 + RuleOfThisWev) | ✅ Written |
| Consolidated overview | ✅ `Done/000_ChatgptWithMePlanProjectOverview.md` |
| Done archive | ✅ `docs/Done/` — all 32 files set up & archived (000 overview pair, 00–23 except 008One-Eight, plus the `004`–`007` raw-chat archives) |
| This library index | ✅ `docs/README.md` |
| Phase 1 MVP implementation | ✅ Demo mode (localStorage) |
| Supabase DB schema + RLS | 🟡 Migration written & parser-verified; not applied |
| Supabase Auth / Storage | ⏳ Not wired |
| Comments, bookmarks, search, rich text | ✅ Demo mode (localStorage) — rich text editor (Parts 1–6), threaded comment replies, search & save live |
| Realtime | ⏳ Future |
| Student dashboard / courses / LMS | ⏳ Not implemented |
| Production deployment | ⏳ Not done |

---

## 3. Library structure

```
docs/
├── README.md                                  ← you are here (master index)
├── Done/                                      ← ✅ completed docs (archive) — all module specs
│   ├── 000_ChatgptWithMePlanProjectOverview.md   ← start here / onboarding
│   ├── 000 ChatgptWithMePlanProjectOverview.md   ← 📦 raw legacy planning chat
│   ├── 001_Project_Raw_Planning_Chat.md          ← 📦 raw legacy planning chat (01)
│   ├── 002_UI_Design_System_Raw_Chat.md          ← 📦 raw legacy planning chat (02)
│   ├── 003_Authentication_Raw_Chat.md             ← 📦 raw legacy planning chat (03)
│   ├── 004_Database_Raw_Chat.md                  ← 📦 raw legacy planning chat (04)
│   ├── 005_Roles_Raw_Chat.md                     ← 📦 raw legacy planning chat (05)
│   ├── 006_Facebook_Feed_Raw_Chat.md             ← 📦 raw legacy planning chat (06)
│   ├── 007_Post_Creation_Raw_Chat.md             ← 📦 raw legacy planning chat (07)
│   ├── 00_Master_Project_Specification.md        ← project constitution
│   ├── 01_Project.md                             ← project identity
│   ├── 02_UI_Design_System.md                    ← UI design system
│   ├── 03_Authentication.md                       ← authentication & authorization
│   ├── 04_Database.md … 21_Changelog.md          ← canonical module specs
│   └── 23_Implementation_Status.md                ← what is actually built
├── md/                                        ← documentation roadmap & progress tracker
│
├── RuleOfThisWev.md                           ← 🔒 owner's master rule
├── 008One-Eight.md                            ← 📦 early documentation progress log
│
├── ai-summaries/                              ← compact summaries of specs
│
├── responses/                                 ← 📦 original plan/response records
│   ├── Response-01.md
│   ├── Response-02.md
│   ├── Final-Version.md
│   └── Notes.md
│
├── prompts/                                   ← prompt pack plan
│   ├── README.md
│   ├── Part-01.md … Part-06.md
│
├── features/                                  ← feature → spec → status index
│   └── README.md
│
└── assets/                                    ← asset & screenshot index
    └── README.md
```

> `Database/` and `UI/` are **files** (`04_Database.md`, `02_UI_Design_System.md`) in this project, not separate folders. This avoids duplicate sources of truth.

---

## 4. Start here (reading order)

1. **`Done/000_ChatgptWithMePlanProjectOverview.md`** — project map, rules, current status.
2. **`RuleOfThisWev.md`** — owner's master lock, KYC and Trust – Draft policy (highest priority).
3. **`Done/00_Master_Project_Specification.md`** — vision, roles, modules, development rules.
4. **`23_Implementation_Status.md`** — what actually exists today and what is missing.
5. The module spec for the feature you are about to touch.
6. The matching `ai-summaries/` file if you need fast context.

---

## 5. Canonical documents

| # | Document | Topic | Status |
| --- | --- | --- | --- |
| 00 | [`00_Master_Project_Specification.md`](Done/00_Master_Project_Specification.md) | Vision, scope, roles, modules, build order, rules | ✅ |
| 01 | [`01_Project.md`](Done/01_Project.md) | Project identity, target users, sections, future vision | ✅ |
| 02 | [`02_UI_Design_System.md`](Done/02_UI_Design_System.md) | Colors, typography, layout, components, states | ✅ |
| 03 | [`03_Authentication.md`](Done/03_Authentication.md) | Login, register, session, guards, redirects | ✅ |
| 04 | [`04_Database.md`](Done/04_Database.md) | Tables, UUIDs, soft delete, RLS, indexes, audit | ✅ |
| 05 | [`05_Roles.md`](Done/05_Roles.md) | RBAC, permission matrix, visibility rules | ✅ |
| 06 | [`06_Facebook_Feed.md`](Done/06_Facebook_Feed.md) | Feed layout, post card, filters, moderation | ✅ |
| 07 | [`07_Post_Creation.md`](Done/07_Post_Creation.md) | Create post, media, drafts, publish flow | ✅ |
| 08 | [`08_Rich_Text_Editor.md`](Done/08_Rich_Text_Editor.md) | Toolbar, HTML sanitization, shortcuts | ✅ |
| 09 | [`09_Visibility.md`](Done/09_Visibility.md) | Public/private/audience engine, RLS rules | ✅ |
| 10 | [`10_Comments.md`](Done/10_Comments.md) | Threading, inheritance, moderation, realtime | ✅ |
| 11 | [`11_Likes.md`](Done/11_Likes.md) | Reactions, uniqueness, counters, realtime | ✅ |
| 12 | [`12_Notifications.md`](Done/12_Notifications.md) | Types, UI, preferences, realtime, privacy | 🟡 |
| 13 | [`13_Search.md`](Done/13_Search.md) | Client-side feed search + Topbar global search (grouped, visibility-aware, highlight/badges/tags/categories, mobile full-screen; demo-grade). Spec FTS/caching/audit/ranking **not built** | 🟡 |
| 14 | [`14_Admin_CMS.md`](Done/14_Admin_CMS.md) | Users, content, media, reports, settings | ✅ |
| 15 | [`15_Student_Dashboard.md`](Done/15_Student_Dashboard.md) | Overview, My Posts, Saved, Activity, Settings | ✅ |
| 16 | [`16_User_Profile.md`](Done/16_User_Profile.md) | Profile, avatar, email/password, privacy | ✅ |
| 17 | [`17_Roadmap.md`](Done/17_Roadmap.md) | Phases 0–12, priorities, evidence rules | ✅ |
| 18 | [`18_Testing.md`](Done/18_Testing.md) | Test levels, security/RLS, release gates | ✅ |
| 19 | [`19_Deployment.md`](Done/19_Deployment.md) | Environments, migrations, rollback | ✅ |
| 20 | [`20_Future_Features.md`](Done/20_Future_Features.md) | LMS, productivity, AI assistant, monetization | ✅ |
| 21 | [`21_Changelog.md`](Done/21_Changelog.md) | Verified change/release history | ✅ |
| 23 | [`23_Implementation_Status.md`](Done/23_Implementation_Status.md) | Actual build status, limits, next steps | ✅ |

**Numbering note:** there is no `22_*.md`, and this is intentional. The AI summary `summary-22` covers `RuleOfThisWev.md`. Creating a duplicate numbered file would violate the "link, don't duplicate" rule.

---

## 6. AI summaries

| Summary | Covers |
| --- | --- |
| [`ai-summaries/summary-00-Master_Project_Specification.md`](ai-summaries/summary-00-Master_Project_Specification.md) | Doc 00 |
| [`ai-summaries/summary-01-Project.md`](ai-summaries/summary-01-Project.md) | Doc 01 |
| [`ai-summaries/summary-02-UI_Design_System.md`](ai-summaries/summary-02-UI_Design_System.md) | Doc 02 |
| [`ai-summaries/summary-03-Authentication.md`](ai-summaries/summary-03-Authentication.md) | Doc 03 |
| [`ai-summaries/summary-04-Database.md`](ai-summaries/summary-04-Database.md) | Doc 04 |
| [`ai-summaries/summary-05-Roles.md`](ai-summaries/summary-05-Roles.md) | Doc 05 |
| [`ai-summaries/summary-06-Facebook_Feed.md`](ai-summaries/summary-06-Facebook_Feed.md) | Doc 06 |
| [`ai-summaries/summary-07-Post_Creation.md`](ai-summaries/summary-07-Post_Creation.md) | Doc 07 |
| [`ai-summaries/summary-08-Rich_Text_Editor.md`](ai-summaries/summary-08-Rich_Text_Editor.md) | Doc 08 |
| [`ai-summaries/summary-09-Visibility.md`](ai-summaries/summary-09-Visibility.md) | Doc 09 |
| [`ai-summaries/summary-10-Comments.md`](ai-summaries/summary-10-Comments.md) | Doc 10 |
| [`ai-summaries/summary-11-Likes.md`](ai-summaries/summary-11-Likes.md) | Doc 11 |
| [`ai-summaries/summary-12-Notifications.md`](ai-summaries/summary-12-Notifications.md) | Doc 12 |
| [`ai-summaries/summary-13-Search.md`](ai-summaries/summary-13-Search.md) | Doc 13 |
| [`ai-summaries/summary-14-Admin_CMS.md`](ai-summaries/summary-14-Admin_CMS.md) | Doc 14 |
| [`ai-summaries/summary-15-Student_Dashboard.md`](ai-summaries/summary-15-Student_Dashboard.md) | Doc 15 |
| [`ai-summaries/summary-16-User_Profile.md`](ai-summaries/summary-16-User_Profile.md) | Doc 16 |
| [`ai-summaries/summary-17-Roadmap.md`](ai-summaries/summary-17-Roadmap.md) | Doc 17 |
| [`ai-summaries/summary-18-Testing.md`](ai-summaries/summary-18-Testing.md) | Doc 18 |
| [`ai-summaries/summary-19-Deployment.md`](ai-summaries/summary-19-Deployment.md) | Doc 19 |
| [`ai-summaries/summary-20-Future_Features.md`](ai-summaries/summary-20-Future_Features.md) | Doc 20 |
| [`ai-summaries/summary-21-Changelog.md`](ai-summaries/summary-21-Changelog.md) | Doc 21 |
| [`ai-summaries/summary-22-RuleOfThisWev.md`](ai-summaries/summary-22-RuleOfThisWev.md) | `RuleOfThisWev.md` |
| [`ai-summaries/summary-23-Implementation_Status.md`](ai-summaries/summary-23-Implementation_Status.md) | Doc 23 |

All 24 summaries are present. There is no `summary-22` for a missing doc 22: `summary-22` covers `RuleOfThisWev.md`.

---

## 7. Historical responses

These files preserve the two original plans and the combined architecture. They are **historical records**, not the current specification.

| File | Content | Status |
| --- | --- | --- |
| [`responses/Response-01.md`](responses/Response-01.md) | Facebook-Style Plan Feed System (Version 1 outline) | 📦 |
| [`responses/Response-02.md`](responses/Response-02.md) | Mini Social Platform + Work Plan Feed (Version 2 outline) | 📦 |
| [`responses/Final-Version.md`](responses/Final-Version.md) | Combined architecture → maps to canonical docs | 📦 |
| [`responses/Notes.md`](responses/Notes.md) | Future ideas and documentation decisions | 📦 |

> The full original Response 1/2 text was not stored in the repository. The response files preserve the outlines and decisions from the surviving planning chat. Use the canonical docs above for implementation details.

---

## 8. Prompt pack plan

| File | Scope | Status |
| --- | --- | --- |
| [`prompts/README.md`](prompts/README.md) | Naming convention, rules, standard prompt preamble | ✅ plan |
| [`prompts/Part-01.md`](prompts/Part-01.md) | Foundation: architecture, auth, database, roles, feed, visibility, editor, upload, UI | ⏳ prompt not written |
| [`prompts/Part-02.md`](prompts/Part-02.md) | Comments, likes, reactions, save, share, report, notifications | ⏳ |
| [`prompts/Part-03.md`](prompts/Part-03.md) | Admin panel, CMS, moderation, analytics, logs | ⏳ |
| [`prompts/Part-04.md`](prompts/Part-04.md) | Search, filters, tags, categories, bookmarks | ⏳ |
| [`prompts/Part-05.md`](prompts/Part-05.md) | SEO, performance, security, responsive, production | ⏳ |
| [`prompts/Part-06.md`](prompts/Part-06.md) | Future features, AI, LMS expansion | ⏳ |

---

## 9. Feature index

[`features/README.md`](features/README.md) maps every feature to its spec, current implementation state and next action.

---

## 10. Assets

[`assets/README.md`](assets/README.md) lists screenshots, images and asset conventions.

---

## 11. Documentation rules

1. **Every new plan/decision gets a `.md` file** in `docs/` so a developer or AI can review it later.
2. **Never delete historical records.** Mark them 📦 and link to the current spec.
3. **One feature = one spec section/file.** Keep changes scoped.
4. **Update the status** in `23_Implementation_Status.md` and `21_Changelog.md` when behavior changes.
5. **Evidence required:** Planned ≠ Implemented ≠ Verified ≠ Released.
6. **No secrets** in docs, screenshots or logs (especially KYC data).
7. **English technical terms + Bangla explanations** are acceptable; keep naming consistent.
8. **Link, don't duplicate.** If a topic already has a canonical doc, link to it.

---

## 12. Quick run

```powershell
npm.cmd install
npm.cmd run dev -- --port 5174 --strictPort
npm.cmd run build
npm.cmd run lint
npm.cmd run verify:sql
node scripts/smoke.mjs
node scripts/smoke-flows.mjs
node scripts/smoke-trustdraft.mjs
```

Local URL: `http://localhost:5174/`

---

# End of Document

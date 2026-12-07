# 📘 00_Master_Project_Specification.md

# Project Name

Best Time Learn
Facebook-Style Work Plan Feed System

**Document type:** Project constitution  
**Version:** 1.2  
**Status:** Living document — aligned with the current canon (2026-11-14)  
**Precedence:** `RuleOfThisWev.md` > this file > the individual module specs

> This file began as the original v1.0 planning constitution. Its vision and rules are preserved.
> Where the original outline is now out of date (document numbering, role list, build order), the
> current canon is stated explicitly below. Read `000_ChatgptWithMePlanProjectOverview.md` first,
> then `RuleOfThisWev.md`, then this file, then `23_Implementation_Status.md`.
>
> **v1.2 (2026-11-14):** refreshed the KYC account-rule summary (one ID type: NID front/back **or**
> passport image + number, plus consent), the database target table list (the 11 tables in the
> written migration, incl. `profile_kyc`, `platform_settings`, `admin_logs`), the "current reality"
> note (migration written, parser-verified and PGlite-tested 16/16 — **not applied**; app still in
> demo mode) and the acceptance rules (`verify:sql` / `test:schema` required for database changes).

---

## 0. Current canon and precedence

| Priority | Document | Purpose |
| --- | --- | --- |
| 1 | [`RuleOfThisWev.md`](../RuleOfThisWev.md) | Owner's master rule: registration lock, KYC, manual approval, Trust – Draft |
| 2 | `00_Master_Project_Specification.md` (this file) | Vision, roles, modules, rules, build order |
| 3 | [`000_ChatgptWithMePlanProjectOverview.md`](000_ChatgptWithMePlanProjectOverview.md) | Map, status board, reading order |
| 4 | [`23_Implementation_Status.md`](23_Implementation_Status.md) | What is actually built today |
| 5 | Module specs `01`–`21` | Detailed feature specifications |

If any document conflicts with the owner's master rule, the master rule wins and the other document must be updated.

---

# Project Vision

এই Project-এর উদ্দেশ্য হলো Best Time Learn ওয়েবসাইটের ভিতরে Facebook-এর মতো একটি Professional Work Plan Feed System তৈরি করা।

এটি সাধারণ Social Media হবে না।

এটি হবে Learning + Productivity + Planning + Collaboration Platform।

প্রতিটি User নিজের কাজের পরিকল্পনা (Plan), Update, Progress, ছবি এবং অন্যান্য তথ্য পোস্ট করতে পারবে।

---

# Project Goal

এই সিস্টেম ব্যবহার করে—

- Admin
- Paid Student
- User

নিজেদের Work Plan লিখতে পারবে।

Feed আকারে দেখতে পারবে।

Privacy Control থাকবে।

Rich Text Editor থাকবে।

Facebook-এর মতো Experience থাকবে।

---

# Core Philosophy

এটি Facebook Clone নয়।

এটি Facebook Style Work Planning Platform।

Focus:

✔ Planning

✔ Learning

✔ Productivity

✔ Community

✔ Privacy

✔ Collaboration

---

# User Roles

Project-এ মোট ৪ ধরনের Role থাকবে (Guest ভবিষ্যতের জন্য)।

1. Admin 👑 — full platform control, approvals, moderation, CMS, audience selection, audit
2. Paid Student 🎓 — own posts, public/private posts, comments, likes, student dashboard
3. User 👤 — own posts, public/private posts, comments, likes, user dashboard
4. Guest (future) — public content only, read-only

Hierarchy: **Admin > Paid Student > User > Guest (future)**।

প্রতিটি Role-এর আলাদা Permission থাকবে এবং প্রতিটি Permission server/database-এ যাচাই হবে; শুধু UI লুকানো নিরাপত্তা নয়।

### Account rules (owner's master rule)

- শুধু Owner/Admin registration lock খুললে পাবলিক অ্যাকাউন্টের আবেদন করতে পারবে।
- প্রতিটি আবেদনে phone, password, **একটি** গ্রহণযোগ্য পরিচয়পত্র (NID front + back **অথবা** একটি passport ছবি + number — একসাথে দুটো ID type নিতে হয় না), ~30-second identity video এবং explicit privacy/verification consent বাধ্যতামূলক।
- Admin manually approve না করলে কেউ লগইন, post, comment বা like করতে পারবে না।
- Account state: `pending → approved / rejected`, plus `suspended`, `deletion_requested`, `trust_draft`।
- Account hard-delete নয়; deletion request (re-auth) → Trust – Draft → Admin audit (review note) → approve/reject।

Canonical detail: [`RuleOfThisWev.md`](../RuleOfThisWev.md), [`05_Roles.md`](05_Roles.md), [`03_Authentication.md`](03_Authentication.md)।

---

# Main Modules

এই Project নিম্নোক্ত Module-এ ভাগ করা হবে।

01 Authentication

02 User Roles

03 User Profile

04 Facebook Feed

05 Rich Text Editor

06 Image Upload

07 File Upload

08 Visibility System

09 Comments

10 Likes / Reactions

11 Notifications

12 Search

13 Filters

14 Saved Posts

15 My Posts

16 Admin Moderation

17 Dashboard

18 Settings

19 Security

20 Future Modules

### Current module map (canonical docs)

| Module | Spec |
| --- | --- |
| Authentication, registration, KYC | [`03_Authentication.md`](03_Authentication.md) |
| Roles, permissions, visibility matrix | [`05_Roles.md`](05_Roles.md), [`09_Visibility.md`](09_Visibility.md) |
| Database, UUID, soft delete, RLS | [`04_Database.md`](04_Database.md) |
| Facebook-style feed | [`06_Facebook_Feed.md`](06_Facebook_Feed.md) |
| Post creation, media, drafts | [`07_Post_Creation.md`](07_Post_Creation.md) |
| Rich text editor and sanitization | [`08_Rich_Text_Editor.md`](08_Rich_Text_Editor.md) |
| Comments, likes, notifications | [`10_Comments.md`](10_Comments.md), [`11_Likes.md`](11_Likes.md), [`12_Notifications.md`](12_Notifications.md) |
| Search and filters | [`13_Search.md`](13_Search.md) |
| Admin CMS, moderation, audit | [`14_Admin_CMS.md`](14_Admin_CMS.md) |
| Student dashboard, courses, LMS | [`15_Student_Dashboard.md`](15_Student_Dashboard.md), [`20_Future_Features.md`](20_Future_Features.md) |
| User profile and account settings | [`16_User_Profile.md`](16_User_Profile.md) |
| Testing, deployment, release | [`18_Testing.md`](18_Testing.md), [`19_Deployment.md`](19_Deployment.md) |

---

# Feed System

Facebook-এর মতো Feed থাকবে।

প্রতিটি Post Card-এ থাকবে—

• User

• Avatar

• Role Badge

• Time

• Visibility

• Title

• Rich Description

• Images

• Attachments

• Like

• Comment

• Share (Future)

---

# Rich Text Editor

Editor Blog Style হবে।

Supported:

H1

H2

H3

H4

H5

H6

Paragraph

Bold

Italic

Underline

Strike

Text Color

Background Color

Bullet List

Number List

Quote

Code Block

Inline Code

Link

Image

Horizontal Line

Undo

Redo

Alignment

---

# Visibility System

Project-এর সবচেয়ে গুরুত্বপূর্ণ অংশ।

Supported:

🌐 Public

🔒 Private

Rules

Public

সবাই দেখতে পারবে।

Admin

Paid Student

User

Visitor (Future)

Private

Role অনুযায়ী Visibility নির্ধারণ হবে।

### Current visibility model (authoritative)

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

- Only Admin sees the audience selector.
- Comments inherit the parent post's visibility; comments never have separate privacy.
- Visibility must be checked before rendering any post, comment, like count, search result or notification.
- Private content must never leak through feed, search, profile, dashboard, notifications or realtime.
- Enforce at UI + API + database (RLS) levels.

Canonical detail: [`09_Visibility.md`](09_Visibility.md)।

---

# Privacy Logic

Paid Student

Private Post

Visible To

Paid Student

Admin

--------------------------------

User

Private Post

Visible To

User

Admin

--------------------------------

Admin

Private Post

Admin নিজে Audience নির্বাচন করবে।

Only Admin

Paid Students

Users

Public

---

# Admin Audience Selector

শুধুমাত্র Admin পোস্ট করার সময় দেখা যাবে।

Options

🌐 Public

🔒 Only Admin

🎓 Paid Students

👤 Users

Paid Student এবং User এই Option দেখতে পাবে না।

---

# UI Philosophy

Design Style

Facebook Inspired

Modern

Minimal

Professional

Dark Theme

Light Theme (Future)

Rounded Cards

Soft Shadow

Responsive

Accessible

---

# Database

Backend

Supabase

Authentication

Supabase Auth

Storage

Supabase Storage

Realtime

Supabase Realtime

Database

PostgreSQL

### Current database rules

- Tables (as written in the migration): `profiles`, `profile_kyc`, `registration_requests`, `posts`, `comments`, `likes`, `notifications`, `deletion_requests`, `audit_snapshots`, `platform_settings`, `admin_logs` — plus a `profile_cards` view for safe member listings.
- KYC lives in a separate `profile_kyc` table, readable only by the owner + admin; `profiles` select grants exclude email/phone.
- Primary keys are **UUIDs**; columns use **snake_case**.
- **Soft delete** via `deleted_at` / status; never hard-delete user/content data from the UI.
- Keep `created_at`, `updated_at`, `deleted_at` audit fields.
- **RLS is mandatory** on every user/content table.
- Current build is **demo mode** (`localStorage`). The initial migration (`supabase/migrations/202611140001_initial_schema.sql`) is written, parser-verified (`npm run verify:sql`) and behaviour-tested on PGlite (`npm run test:schema`, 16/16 PASS), but **not applied** to a live Supabase project and not wired into the app.

Canonical detail: [`04_Database.md`](04_Database.md)।

---

# Security Philosophy

Role Based Access

Row Level Security

Permission Based Queries

Secure Upload

Secure Storage

No Unauthorized Access

### Current security rules

- Every permission (role, ownership, visibility) is enforced **server-side and in RLS**, not only in the UI.
- KYC data (NID/passport images, identity video) is isolated in a `profile_kyc` table and stored privately with signed URLs, access logs, encryption and a retention policy; the public `profiles` surface never exposes it.
- Admin review actions are **audit-logged**.
- Rich text is sanitized with a strict allow-list; scripts, iframes and inline event handlers are blocked.
- Uploads are validated by type, size and (where possible) server-side duration.
- Deletion is a request → Trust – Draft → audit flow; it is not an escape from accountability.
- No secrets, KYC documents or private user data in the repository, docs or logs.

Canonical detail: [`18_Testing.md`](18_Testing.md), [`19_Deployment.md`](19_Deployment.md)।

---

# Development Strategy

Project ধাপে ধাপে তৈরি হবে।

কখনোই এক Prompt-এ পুরো Project তৈরি করা হবে না।

একটি Feature সম্পূর্ণ শেষ হওয়ার পরে পরবর্তী Feature শুরু হবে।

---

# Development Rules

Rule 01

One Prompt = One Feature

Rule 02

আগের Feature সম্পূর্ণ না হওয়া পর্যন্ত নতুন Feature শুরু করা যাবে না।

Rule 03

প্রতিটি Prompt আগের Prompt-এর সাথে Compatible হতে হবে।

Rule 04

কোনো Prompt আগের Feature নষ্ট করতে পারবে না।

Rule 05

Do not modify existing completed features unless required to integrate this feature.

Rule 06

সবসময় Modular Architecture অনুসরণ করতে হবে।

Rule 07

Reusable Components ব্যবহার করতে হবে।

Rule 08

Production Ready Structure অনুসরণ করতে হবে।

Rule 09

Responsive Design বাধ্যতামূলক।

Rule 10

Security আগে।

Feature পরে।

### Current permanent rules (2026-11-14)

11. **Documentation-first:** every meaningful plan, feature or decision is saved as a `.md` file in `docs/`.
12. **Evidence-based status:** Planned ≠ Implemented ≠ Verified ≠ Released. Claims need code, build or test evidence.
13. **Never hard-delete** user/content data from the UI; use soft delete and Trust – Draft.
14. **Never trust client roles/permissions.** Enforce auth, ownership and visibility in API/database + RLS.
15. **Sanitize** all rich text and validate all uploads.
16. **Preserve completed work.** Do not redesign or remove an existing feature unless integration absolutely requires it.
17. **Update the docs and changelog** whenever behavior, schema, rules or status changes.
18. **One prompt = one feature.** Finish and verify before starting the next.

---

# Prompt Rules

প্রতিটি Prompt শুরু হবে নিম্নোক্ত Context দিয়ে—

You are continuing an existing project.

Do NOT restart the project.

Read previous architecture first.

Do NOT redesign completed features.

Do NOT remove completed functionality.

Only implement the requested feature.

Maintain compatibility with all previous prompts.

---

# Documentation Order

The original v1.0 outline used a 00–16 numbering that no longer matches the files on disk. The current canonical order is:

| # | File | Topic |
| --- | --- | --- |
| — | `000_ChatgptWithMePlanProjectOverview.md` | Onboarding map and status board (read first) |
| 00 | `00_Master_Project_Specification.md` | Constitution (this file) |
| 01 | `01_Project.md` | Project identity |
| 02 | `02_UI_Design_System.md` | Design system |
| 03 | `03_Authentication.md` | Authentication |
| 04 | `04_Database.md` | Database |
| 05 | `05_Roles.md` | Roles and permissions |
| 06 | `06_Facebook_Feed.md` | Feed |
| 07 | `07_Post_Creation.md` | Post creation |
| 08 | `08_Rich_Text_Editor.md` | Rich text editor |
| 09 | `09_Visibility.md` | Visibility engine |
| 10 | `10_Comments.md` | Comments |
| 11 | `11_Likes.md` | Likes and reactions |
| 12 | `12_Notifications.md` | Notifications |
| 13 | `13_Search.md` | Search |
| 14 | `14_Admin_CMS.md` | Admin CMS |
| 15 | `15_Student_Dashboard.md` | Student dashboard |
| 16 | `16_User_Profile.md` | User profile |
| 17 | `17_Roadmap.md` | Roadmap |
| 18 | `18_Testing.md` | Testing |
| 19 | `19_Deployment.md` | Deployment |
| 20 | `20_Future_Features.md` | Future features |
| 21 | `21_Changelog.md` | Changelog |
| 23 | `23_Implementation_Status.md` | Implementation status |
| — | `RuleOfThisWev.md` | Owner's master rule (highest priority) |

> **Historical note:** the old v1.0 list (`02_Authentication`, `03_Database`, …, `16_Changelog`) is superseded. There is no `22_*.md`; `summary-22` covers `RuleOfThisWev.md`.

---

# Build Order

The original v1.0 build order (Phase 01–11) is superseded by the evidence-based Phase 0–12 roadmap in [`17_Roadmap.md`](17_Roadmap.md).

| Phase | Name |
| --- | --- |
| 0 | Project Audit and Planning |
| 1 | Foundation and Architecture |
| 2 | Authentication and Authorization |
| 3 | User Profile and Account Management |
| 4 | Student Dashboard Core |
| 5 | Work Plan Feed |
| 6 | Courses and Learning Resources |
| 7 | Admin CMS and Management Tools |
| 8 | Notifications and Activity |
| 9 | Testing and Quality Assurance |
| 10 | Deployment and Release |
| 11 | Monitoring and Maintenance |
| 12 | Approved Future Enhancements |

Current reality (2026-11-14): Phase 0–3 and most of Phase 5/7/8 are implemented in demo mode (registration lock, KYC with consent + application reference, Verification Center applicant review, Security Center, Trust – Draft vault). The Supabase schema + RLS migration is written, parser-verified and PGlite-tested (16/16), but not applied; Supabase Auth/Storage, comments, search, rich text, realtime, courses and production deployment remain. See [`23_Implementation_Status.md`](23_Implementation_Status.md).

---

# Acceptance Rules

A feature is accepted only when:

1. Its spec exists and is linked from `docs/README.md` and the feature register.
2. The code is implemented without breaking completed flows.
3. `npm run build` and `npm run lint` pass — and, for database changes, `npm run verify:sql` and `npm run test:schema` pass.
4. The relevant smoke/automated test passes (or the missing test is documented as a gap).
5. Role, ownership and visibility checks are enforced server-side/RLS.
6. `23_Implementation_Status.md` and `21_Changelog.md` reflect the verified state.
7. No secret, KYC document or private user data is committed.

---

# File Structure and Naming

```
src/
├── components/   # layout, ui, auth, feature components
├── context/      # AuthContext, SettingsContext
├── lib/          # hash, storage, demo-store, supabase
├── pages/        # route pages
├── styles/       # globals.css / Tailwind theme
└── types/        # shared TypeScript types

docs/             # specifications, summaries, prompts, responses
scripts/          # smoke tests + SQL/PGlite verification (verify-sql.mjs, test-schema.mjs)
public/           # static assets
```

Rules:

- New documentation files use underscore naming (`NN_Topic.md`) unless they are intentionally historical.
- React components use PascalCase; hooks/utilities use camelCase; database columns use `snake_case`.
- One feature = one spec = one implementation prompt. Link to existing specs instead of duplicating them.
- `_backup/` is reference-only and must not be treated as the current app.

---

# Final Goal

এই Project-এর উদ্দেশ্য Facebook Copy করা নয়।

লক্ষ্য হলো—

Best Time Learn-এর জন্য একটি Professional Internal Work Planning Platform তৈরি করা যেখানে—

✔ Admin

✔ Paid Student

✔ User

নিজেদের কাজের পরিকল্পনা, Progress, Learning এবং Collaboration একটি সুন্দর Facebook-Style Feed-এর মাধ্যমে পরিচালনা করতে পারবে।
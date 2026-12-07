# Summary: 00_Master_Project_Specification.md

> **Source:** `docs/Done/00_Master_Project_Specification.md` (v1.2, 2026-11-14)
> **Type:** Fast context for AI/developers — always read the full spec before implementing.

## Overview
**Best Time Learn — Facebook-Style Work Plan Feed System** একটি Facebook Clone নয়। এটি **Learning + Productivity + Planning + Collaboration** ভিত্তিক একটি private, verified community platform। Facebook-এর familiar UI pattern ব্যবহার করা হয়েছে, কিন্তু উদ্দেশ্য হলো কাজের পরিকল্পনা (work plan), progress tracking এবং learning — সাধারণ social media নয়।

## Precedence (কে কার উপর ভাঙবে)
`RuleOfThisWev.md` (owner's master rule) > `00_Master_Project_Specification.md` (constitution) > `000_ChatgptWithMePlanProjectOverview.md` (map/status) > `23_Implementation_Status.md` (বাস্তব status) > module specs `01`–`21`।

Conflict হলে owner's master rule জিতবে এবং অন্য document update করতে হবে।

## User Roles
- **Admin 👑** — full platform control, approvals, moderation, CMS, audience selection, audit
- **Paid Student 🎓** — own posts, public/private posts, comments, likes, student dashboard
- **User 👤** — own posts, public/private posts, comments, likes, user dashboard
- **Guest (future)** — public content only, read-only

Hierarchy: **Admin > Paid Student > User > Guest (future)**। প্রতিটি permission server/database (RLS)-এ যাচাই হবে — শুধু UI লুকানো নিরাপত্তা নয়।

## Account Rules (owner's master rule — mandatory)
- শুধু Owner/Admin registration lock খুললে public আবেদন করতে পারবে; lock closed হলে কেউই register করতে পারবে না।
- প্রতিটি আবেদনে: phone + password + **একটি** পরিচয়পত্র (NID front + back **অথবা** passport image + number) + ~30-second identity video + explicit privacy/verification consent।
- Admin manually approve না করলে কেউ login, post, comment বা like করতে পারবে না।
- Account state: `pending → approved / rejected`, plus `suspended`, `deletion_requested`, `trust_draft`।
- Hard-delete নয়: deletion request (re-auth) → Trust – Draft → Admin audit (review note) → approve/reject।

## Core Philosophy
- Facebook-style UI, কিন্তু purpose = **work planning / learning / productivity**।
- Privacy ও Security আগে, Feature পরে।
- Evidence-based status: Planned ≠ Implemented ≠ Verified ≠ Released।
- Documentation-first; docs/ হলো source of truth।

## Visibility System (সবচেয়ে গুরুত্বপূর্ণ)
- **Public** — Admin, Paid Student, User (+ future Guest) দেখতে পারবে।
- **Private (Paid Student-এর)** — Admin + Paid Student।
- **Private (User-এর)** — Admin + User।
- **Admin audience**: Only Admin / Paid Students / Users / Public — শুধু Admin পোস্ট করার সময় selector দেখবে; Paid Student ও User দেখবে না।
- Comments সর্বদা parent post-এর visibility inherit করে; আলাদা privacy নেই।
- Visibility check করতে হবে **UI + API + database (RLS)** — তিন লেভেলে। Render-এর আগে check।

## Main Modules
Authentication, Roles, User Profile, Facebook Feed, Rich Text Editor, Image/File Upload, Visibility, Comments, Likes/Reactions, Notifications, Search, Filters, Saved/My Posts, Admin Moderation, Dashboard, Settings, Security — বিস্তারিত canonical docs `docs/01`–`docs/21`-এ (module গুলোর mapping 00 spec-এর "Current module map" টেবিলে)।

## Tech Stack (current canon)
- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS v4
- **Backend:** Supabase (PostgreSQL, Auth, Storage, Realtime) — production target
- **বর্তমান:** demo mode (`localStorage`)। Initial migration (`supabase/migrations/202611140001_initial_schema.sql`, 11 tables + `profile_cards` view + 34 RLS policies + 7 RPCs) লেখা হয়েছে, parser-verified (`npm run verify:sql`) এবং PGlite-এ behaviour-tested (`npm run test:schema`, 16/16) — কিন্তু live project-এ **apply করা হয়নি**, app এখনো demo mode-এ চলে।

## Documentation Order (current canon)
000 overview (পড়ুন প্রথমে) → RuleOfThisWev → 00 constitution → `01`–`21` module specs → `23_Implementation_Status.md`। কোনো `22_*.md` নেই (`summary-22` = RuleOfThisWev)।

## Build Order (current canon)
Original Phase 01–11 list এখন superseded। Canonical order = evidence-based **Phase 0–12** (`docs/Done/17_Roadmap.md`): Audit → Foundation → Authentication → Profile → Dashboard → Work Plan Feed → Courses/LMS → Admin CMS → Notifications → Testing → Deployment → Monitoring → Future enhancements।

**Current reality (2026-11-14):** Phase 0–3 + Phase 5/7/8-এর অধিকাংশ demo mode-এ done; Supabase apply/Auth/Storage, comments, search, rich text, realtime, courses, production deploy — pending (`docs/Done/23_Implementation_Status.md`)।

## Development Rules (permanent)
One Prompt = One Feature; আগের feature সম্পূর্ণ না হওয়া পর্যন্ত নতুন feature শুরু করা যাবে না; আগের কাজ compatible থাকতে হবে; integration ছাড়া complete feature modify করা যাবে না; modular architecture; reusable components; responsive design বাধ্যতামূলক; security আগে feature পরে। যোগ হয়েছে (v1.1+): documentation-first, evidence-based status, **কখনো hard-delete নয়** (soft delete + Trust – Draft), client role কখনো trust নয় (API/RLS enforce), সব rich text sanitize, completed work preserve, বদল হলে docs + changelog update।

## Acceptance Rules
1. Spec আছে ও `docs/README.md` + feature register-এ linked।
2. Completed flows না ভেঙে implement হয়েছে।
3. `npm run build` + `npm run lint` pass — database পরিবর্তনে `npm run verify:sql` + `npm run test:schema` ও pass।
4. Server-side/RLS permission checks।
5. `23_Implementation_Status.md` + `21_Changelog.md` verified state দেখায়।
6. কোনো secret/KYC data commit হয়নি।

## Must Follow For Coding
- প্রতিটি feature আলাদা prompt-এ; আগের prompt ভাঙবে না (integration ছাড়া)।
- Docs-এর উপর ভিত্তি করে কাজ করতে হবে; visibility logic কখনো বাদ দেওয়া যাবে না।
- RBAC মানতে হবে; demo mode ভাঙা যাবে না যতক্ষণ না Supabase fully wired।
- Status claims শুধুমাত্র evidence (code/build/test) সহ।
- Prompt-এর শুরুতে standard preamble: *"You are continuing an existing project. Do NOT restart the project... Only implement the requested feature."* (Appendix B, `000_ChatgptWithMePlanProjectOverview.md`)

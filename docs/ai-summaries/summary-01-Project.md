# Summary: 01_Project.md

> **Source:** `docs/Done/01_Project.md` (v1.0.0, 2026-11-14)
> **Type:** Fast context for AI/developers — always read the full doc before implementing.

## Overview
**Best Time Learn — Facebook-Style Work Plan Feed System** একটি Learning + Productivity + Planning + Community platform; Facebook Clone নয়। Admin, Paid Student, User নিজের Work Plan, Learning Progress, Study Notes, Freelancing Goals Facebook-style Feed-এর মাধ্যমে শেয়ার করবে। Private, verified community; Privacy ও Security প্রথমে।

## Precedence
`RuleOfThisWev.md` > `00_Master_Project_Specification.md` > `01_Project.md` > module specs। Map/status: `000_ChatgptWithMePlanProjectOverview.md`।

## Core Philosophy
Facebook-এর familiar UI pattern; কিন্তু purpose = Work Planning। পুরো Business Logic: Learning · Planning · Productivity · Knowledge Sharing · Community · Progress Tracking · Privacy। Structured, verified community — সবাই real person (KYC)।

## Target Users
- **Admin 👑** — platform management, approvals, moderation, CMS, audience selection, audit
- **Paid Student 🎓** — work plan, private/public post, progress track, student dashboard
- **User 👤** — work plan, public discussion, private note, community
- **Guest (future)** — public read-only; বাকি future roles (Teacher, Mentor, Moderator…) `20_Future_Features.md`-এ

Hierarchy: Admin > Paid Student > User > Guest। Permissions server-side + RLS validate — UI hiding নয়।

## Website Sections (current state)
Home, Login/Register/Application-Status, Feed, Create Post, Student Dashboard (partial), Admin Dashboard/Security Center, Notifications, Profile/Settings — built in demo mode। Courses, Blog, Help Center, Support, Terms, Privacy, Contact — ⏳ not built।

## Platform Features (status)
Auth ✅ demo · Roles ✅ · Registration lock + KYC ✅ · Feed (posts/likes/filters) ✅ · Comments/Search/Rich Text ⏳ · Image upload 🟡 metadata-only · Saved 🟡 empty state · Notifications 🟡 in-app only · CMS/Admin 🟡 approvals + Security Center done, content moderation pending · Analytics ⏳।

## Tech Stack (current canon)
React 19 + TypeScript + Vite + Tailwind CSS v4 (Shadcn UI **নয়** — `src/components/ui/*` kit)। Backend: Supabase (PostgreSQL, Auth, Storage, Realtime) — production target; **বর্তমানে demo mode (`localStorage`)**। Initial migration written & parser/PGlite-verified (16/16) — **not applied**। Hosting: Lovable/GitHub (original plan), Vercel/Netlify future (`19_Deployment.md`)।

## Documentation Rule
এই document শুধু identity/overview — feature detail নেই (module specs `docs/02`–`docs/21`-এ; status `23_Implementation_Status.md`-এ)।

## Scalability Goals (future)
Course Management, Quiz, Assignments, Certificates, Live Classes, Video Player, Marketplace, AI Assistant, Messaging, Groups, Kanban, Payment/Subscription, Affiliate, Organization — `20_Future_Features.md`।

## Must Follow For Coding
- UI পরিচিত হবে কিন্তু purpose আলাদা; evidence-based status (Planned ≠ Implemented ≠ Verified ≠ Released)।
- Modular, reusable components; lazy loading; responsive; accessibility।
- Feature ধাপে ধাপে (One Prompt = One Feature); আগের feature ভাঙবে না।
- Visibility logic কখনো বাদ দেওয়া যাবে না — UI + API + RLS তিন লেভেলে।
- Current reality: demo mode; live deployment, realtime, rich text, comments, search — pending।

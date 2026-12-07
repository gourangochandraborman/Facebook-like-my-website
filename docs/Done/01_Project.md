# 📘 01_Project.md

# Document Information

| Field | Value |
| --- | --- |
| **Document name** | `01_Project.md` |
| **Document type** | Project identity & business overview (not a feature spec) |
| **Project** | Best Time Learn — Facebook-Style Work Plan Feed System |
| **Version** | 1.0.0 |
| **Status** | Canonical — aligned with the current canon (2026-11-14) |
| **Last updated** | 2026-11-14 |
| **Owner** | Project owner |
| **Purpose** | পড়লেই নতুন Developer, AI (Lovable.dev, Claude, ChatGPT) বা Team Member বুঝতে পারবে এই Project আসলে কী, কেন বানানো হচ্ছে, লক্ষ্য কী, Scope কী এবং ভবিষ্যতে কোথায় যাবে। |
| **Precedence** | `RuleOfThisWev.md` > `00_Master_Project_Specification.md` > this file |
| **Related documents** | `000_ChatgptWithMePlanProjectOverview.md`, `00_Master_Project_Specification.md`, `02_UI_Design_System.md` … `21_Changelog.md`, `23_Implementation_Status.md`, [`RuleOfThisWev.md`](../RuleOfThisWev.md) |

---

# Project Name

**Best Time Learn**
**Facebook-Style Work Plan Feed System**

**Project Type:** Learning Platform + Productivity Platform + Community Platform

---

# Project Summary

Best Time Learn একটি Professional Learning Platform যেখানে Admin, Paid Student এবং User নিজেদের Work Plan, Learning Progress, Study Notes, Freelancing Goals এবং অন্যান্য গুরুত্বপূর্ণ তথ্য Facebook-এর মতো একটি Feed System-এর মাধ্যমে শেয়ার করতে পারবে।

এটি সাধারণ Social Media নয়।

এটি একটি Private, verified Productivity Community Platform।

Facebook-এর পরিচিত User Experience ব্যবহার করা হবে, কিন্তু পুরো Platform-এর লক্ষ্য হবে Learning, Planning, Collaboration এবং Progress Tracking।

---

# Why This Project Exists

বর্তমানে অধিকাংশ Student ও Freelancer নিজেদের কাজের পরিকল্পনা, Daily Goal, Learning Progress বা Project Update আলাদা Notebook, Facebook বা Messenger-এ সংরক্ষণ করে।

ফলে—

- সব তথ্য এক জায়গায় থাকে না।
- Progress Track করা কঠিন হয়।
- Mentor সহজে Feedback দিতে পারে না।
- Team Collaboration হয় না।
- Personal Planning হারিয়ে যায়।

এই সমস্যাগুলো সমাধান করার জন্য Best Time Learn Work Plan Feed System তৈরি করা হচ্ছে।

---

# Business Goal

একটি Professional Learning Ecosystem তৈরি করা যেখানে—

- ✔ Student
- ✔ Freelancer
- ✔ Mentor
- ✔ Admin

একই Platform-এ নিজেদের Planning, Discussion এবং Learning পরিচালনা করতে পারবে।

---

# Main Objectives

- Planning সহজ করা
- Learning Community তৈরি করা
- Collaboration বৃদ্ধি করা
- Productivity বৃদ্ধি করা
- Student Progress Track করা
- Private Knowledge Sharing করা
- Organized Documentation রাখা
- Future LMS System-এর Foundation তৈরি করা

---

# Target Users

| Role | Capability |
| --- | --- |
| **Admin** 👑 | Platform পরিচালনা, approvals, moderation, CMS, audience selection, audit |
| **Paid Student** 🎓 | Work Plan, private post, progress tracking, student dashboard |
| **User** 👤 | Work Plan, public discussion, private note, community participation |

Hierarchy: **Admin > Paid Student > User > Guest (future)**।

প্রতিটি role-এর permission **server-side এবং database (RLS)**-এ যাচাই হবে — শুধু UI লুকানো নিরাপত্তা নয় (`RuleOfThisWev.md`, [`05_Roles.md`](05_Roles.md), [`09_Visibility.md`](09_Visibility.md))।

## Future Users

পরবর্তীতে যুক্ত হতে পারে— **Guest**, **Teacher**, **Moderator**, **Mentor**, **Team Leader**, **Course Instructor**, **Organization**। এদের মধ্যে শুধু **Guest**-এর প্রাথমিক scope (public content, read-only) নির্ধারিত হয়েছে; বাকিরা ভবিষ্যতের (`20_Future_Features.md`)।

---

# Core Philosophy

এটি কখনো Facebook Clone হবে না।

এটি Facebook-এর UI Pattern ব্যবহার করবে।

কিন্তু পুরো Business Logic হবে—

**Learning · Planning · Productivity · Knowledge Sharing · Community · Progress Tracking · Privacy**

---

# Website Sections

| Section | Status |
| --- | --- |
| Home (landing) | ✅ Built (demo) |
| Login / Register / Application Status | ✅ Built (demo) |
| Facebook Feed | ✅ Built (demo, partial) |
| Create Post | ✅ Built (demo) |
| Student Dashboard | 🟡 Partial (via feed) |
| Admin Dashboard / Security Center | 🟡 Built (demo; moderation tooling still limited) |
| Notifications | ✅ Built (demo; realtime missing) |
| Profile / Settings (delete account) | ✅ Built (demo) |
| Courses / Course Details | ⏳ Not started |
| Blog / Help Center / Support / Terms / Privacy Policy / Contact | ⏳ Not built |
| Messages / Teacher Dashboard (Future) | ⏳ Future |

Status claims এখানে `23_Implementation_Status.md` অনুযায়ী (2026-11-14) — বাস্তব Implementation যাচাই সেখানেই।

---

# Platform Features

| Feature | Status |
| --- | --- |
| Authentication (email + password, PBKDF2) | ✅ Demo backend; Supabase Auth pending |
| Role system (Admin / Paid Student / User) | ✅ Demo |
| Master registration lock + manual approval + KYC | ✅ Demo (owner-only Security Center) |
| Facebook Feed (posts, likes, filters) | ✅ Demo |
| Rich Text Editor | ⏳ Not built (TipTap/ProseMirror planned — [`08_Rich_Text_Editor.md`](08_Rich_Text_Editor.md)) |
| Image/File Upload | 🟡 Metadata only — no real storage yet |
| Comments / Replies | ⏳ Not built ([`10_Comments.md`](10_Comments.md)) |
| Notifications | 🟡 In-app list; realtime pending |
| Search & Filters | ⏳ Not built |
| Saved / Draft / Scheduled posts | 🟡 `/saved` empty state; Draft & Scheduled: future |
| CMS / Admin Panel | 🟡 Approvals + Security Center done; content moderation tools pending |
| Analytics | ⏳ Future |

---

# User Experience Goals

- Platform ব্যবহার করা সহজ হতে হবে।
- Responsive হতে হবে।
- Fast হতে হবে।
- Facebook-এর মতো পরিচিত হতে হবে।
- Clean Interface হতে হবে।
- Accessibility Support থাকতে হবে।

---

# UI Design Philosophy

Modern · Minimal · Professional · Clean · Responsive · **Dark Theme (primary)** · Light Theme (Future) · Rounded Components · Glass effect (যেখানে প্রয়োজন) · Smooth Animation · Consistent Spacing · Professional Typography

Canonical detail: [`02_UI_Design_System.md`](02_UI_Design_System.md)।

---

# Technology Stack

**Current canon (as built):**

| Layer | Technology |
| --- | --- |
| Frontend | React 19 + TypeScript + Vite |
| Styling | Tailwind CSS v4 |
| Backend target | Supabase (PostgreSQL, Auth, Storage, Realtime) |
| Current backend | **Demo mode** — browser `localStorage` (Supabase client prepared) |
| Database | PostgreSQL (migration written & parser/PGlite-verified; **not applied**) |
| Hosting | Lovable.dev / GitHub (original plan); Vercel/Netlify future ([`19_Deployment.md`](19_Deployment.md)) |

**Historical notes:** v1.0 draft-এ "Shadcn UI" উল্লেখ ছিল — সেটি এই stack-এর অংশ নয়; canonical stack হলো Tailwind CSS v4-ভিত্তিক UI kit (`src/components/ui/*`)।

---

# Security Goals

- Role Based Access Control (RBAC) — [`05_Roles.md`](05_Roles.md)
- Row Level Security (RLS) — [`04_Database.md`](04_Database.md)
- Secure Authentication + PBKDF2 hashing — [`03_Authentication.md`](03_Authentication.md)
- Secure Upload + private KYC storage (`profile_kyc`) — [`RuleOfThisWev.md`](../RuleOfThisWev.md)
- Permission Based Queries + Protected Dashboard
- Protected API + Server-side visibility checks — [`09_Visibility.md`](09_Visibility.md)
- Admin audit logging (`SecurityEvent`, Trust – Draft) — [`14_Admin_CMS.md`](14_Admin_CMS.md), [`RuleOfThisWev.md`](../RuleOfThisWev.md)

**Master rule:** owner-controlled registration lock; mandatory KYC; no self-service activation; deletion via Trust – Draft audit — [`RuleOfThisWev.md`](../RuleOfThisWev.md)।

---

# Performance Goals

Fast Loading · Optimized Images · Lazy Loading · Reusable Components · Modular Architecture · SEO Friendly · Production Ready

---

# Scalability Goals

Future-এ যুক্ত হতে পারে: Course Management · Quiz System · Assignments · Certificates · Live Classes · Video Player · Marketplace · AI Assistant · Messaging · Groups · Team Workspace · Calendar · Tasks · Kanban Board · Payment System · Subscription · Affiliate System · Organization Management — [`20_Future_Features.md`](20_Future_Features.md)।

---

# Future Vision

Best Time Learn শুধুমাত্র একটি Learning Website হবে না। এটি ভবিষ্যতে একটি সম্পূর্ণ Professional Learning Ecosystem হবে, যেখানে Learning · Planning · Project Management · Community · Communication · Collaboration · AI Assistance — সবকিছু একটি Platform-এর ভিতর পরিচালনা করা যাবে।

---

# Project Success Criteria

Project সফল হয়েছে ধরা হবে যখন—

- ✔ তিন ধরনের user (Admin / Paid Student / User) সঠিকভাবে কাজ করতে পারবে।
- ✔ Feed System স্থিতিশীল হবে।
- ✔ Privacy/visibility rules **UI + API + RLS** তিন লেভেলে কাজ করবে।
- ✔ Rich Text Editor production-ready হবে।
- ✔ Dashboard responsive হবে।
- ✔ Database secure হবে (RLS verified)।
- ✔ Platform বড় আকারে expand করা যাবে।

Evidence-based status gate: Planned ≠ Implemented ≠ Verified ≠ Released — [`18_Testing.md`](18_Testing.md), [`23_Implementation_Status.md`](23_Implementation_Status.md)।

---

# Current Implementation Reality (2026-11-14)

Phase 0–3 built (demo mode); Phase 5/7/8 partial; Supabase migration written, parser-verified and PGlite-tested (16/16 PASS) but **not applied** — app still runs on `localStorage`।  বিস্তারিত, evidence ও next steps: [`23_Implementation_Status.md`](23_Implementation_Status.md) এবং [`17_Roadmap.md`](17_Roadmap.md)।

---

# Documentation Rule

এই document শুধুমাত্র Project Overview ও Identity। Feature-এর বিস্তারিত Specification এখানে লেখা হবে না — সেগুলো module specs (`docs/02`–`docs/21`)-এ থাকবে; `docs/Done/000_ChatgptWithMePlanProjectOverview.md` হলো সম্পূর্ণ doc-set-এর map ও status board।

---

# Related Documents

| Document | Role |
| --- | --- |
| [`RuleOfThisWev.md`](../RuleOfThisWev.md) | Owner's master rule (highest priority) |
| [`000_ChatgptWithMePlanProjectOverview.md`](000_ChatgptWithMePlanProjectOverview.md) | Map & status board — read first |
| [`00_Master_Project_Specification.md`](00_Master_Project_Specification.md) | Project constitution |
| [`02_UI_Design_System.md`](02_UI_Design_System.md) | Design system |
| [`03_Authentication.md`](03_Authentication.md) – [`12_Notifications.md`](12_Notifications.md) | Feature specs |
| [`13_Search.md`](13_Search.md), [`14_Admin_CMS.md`](14_Admin_CMS.md), [`15_Student_Dashboard.md`](15_Student_Dashboard.md), [`16_User_Profile.md`](16_User_Profile.md) | Feature specs |
| [`17_Roadmap.md`](17_Roadmap.md) – [`21_Changelog.md`](21_Changelog.md) | Process specs |
| [`23_Implementation_Status.md`](23_Implementation_Status.md) | What is actually built |
| [`001_Project_Raw_Planning_Chat.md`](001_Project_Raw_Planning_Chat.md) | 📦 Historical planning transcript (source of this document) |

---

# End of Document

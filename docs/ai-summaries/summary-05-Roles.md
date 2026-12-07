# Summary: 05_Roles.md

## Overview
Role Based Access Control (RBAC) এর Permission Constitution — Part A (RBAC Constitution: Philosophy/Storage/Enforcement/Security) + Part B (Role Specifications + canonical Permission Matrix)। প্রতিটি Feature/Page/Action এই Document অনুযায়ী enforce হবে। v1.0.0 (2026-11-14) — raw planning chat থেকে distill করে canon (migration + `src/`)-এর সাথে align করা হয়েছে। Historical raw chat: `docs/Done/005_Roles_Raw_Chat.md` (📦 preserved, source of truth নয়)।

## Current Implementation (2026-11-14)
- **Demo mode**: roles localStorage demo store-এ; `RequireAuth adminOnly` → `/admin/*` non-admin-এর জন্য deny; `AuthContext.isAdmin`; audience selector (`admin_only`/`paid_students`/`users`) admin-only render
- **DB (target)**: `profiles.role` `user_role` enum (`admin`|`paid_student`|`user`), `is_admin()`/`is_approved()`/`current_role()`/`current_status()` SECURITY DEFINER helpers, `can_view_post()` visibility matrix, RLS on all tables — migration written, 16/16 PGlite PASS, **not applied live**
- **Roles/permissions tables নেই** (v1.0.0) — enum + RPCs হচ্ছে source of truth; full permission matrix v2 migration-এ আসবে
- Admin entries = SECURITY DEFINER RPCs (`admin_set_registration_open`, `admin_decide_registration`, `admin_decide_deletion`) — প্রতিটি admin-checked + `admin_logs`

## Role Hierarchy
Admin > Paid Student > User > Guest (Future) — **কিন্তু permission inheritance নেই**; প্রতিটি role-এর আলাদা permission set। Admin কখনো RLS bypass করে না (raw chat-এর "Database Rules Override" দাবি ভুল — canon: admin = `is_admin()` branch within policies)।

## Default Roles
- **Admin** (Platform Owner, 👑) — full control, Security Center, CMS, audit, admin-only audience posts
- **Paid Student** (Premium Member, 🎓) — premium badge + admin-audience posts read; course perks ⏳ future
- **User** (Free Member, 👤) — feed + own content
- Exactly one role per account; new accounts always start `user`

## Key Rules
- Own posts: create/edit/soft-delete — সব logged-in approved roles (admin/PS/user)
- **Delete ANY post / Pin / Feature / Audience Selector / CMS / User Management / Security Center / Registration Lock / Settings (admin app)** — শুধু Admin
- Private post = same role as author + admin (PS private → PS+admin; user private → user+admin) — `can_view_post()`
- Audience (`paid_students`/`users`/`admin_only`) set করতে পারে শুধু admin — UI-তে option নেই + RLS reject
- Pending/rejected/suspended/trust_draft account কোনো content action নিতে পারে না (`is_approved()`)
- Delete = soft delete সবসময়; hard delete নেই

## Permission Matrix Highlights
Create/Edit/Delete own post + comment/like/reply: ✅ সব approved roles · Dashboard: role-routed (admin → `/admin`, members → `/feed` + dashboards) · CMS/User/Settings-admin/Security/Audit: ❌ non-admin · `/settings` own account: ✅ সবাই (admin app settings আলাদা)

## Security Rules (Critical)
- সব Permission backend/database থেকে validate; frontend শুধু UI show/hide
- Role কখনো client থেকে trust নয় — `profiles` থেকে DB-level পড়া; guard triggers role/status self-change block করে
- Admin permission server re-verify (RPC internally `is_admin()` check)
- RLS + application check — দুটোই; defense in depth (route guard → context → component → DB → triggers)
- Admin action extra verification + `admin_logs` audit বাধ্যতামূলক; audit identity JWT-stamped, admin spoof করতে পারে না

## Must Follow For Coding
- Route Guard (`RequireAuth adminOnly`) + server check দুটোই — কখনো শুধু UI hide নয়
- নতুন feature: Permission check API call-এ আগে + DB query-তে (`can_view_post()` reuse) — নতুন visibility logic লেখা যাবে না
- Admin-only action = RPC pattern (`admin_*`), সরাসরি table mutation নয়
- Delete/Edit button শুধু owner বা admin-এ show; unauthorized = reject, not silent hide
- Notifications শুধু SECURITY DEFINER functions থেকে; client INSERT নেই
- Role assign/change = admin action + `admin_logs` entry

## Planned / Future
Guest role (enum value + public read) 📦 · roles/permissions tables (v2 migration) ⏳ · course/certificate perks (LMS) 📦 · automated payment → `paid_student` assignment 📦 · admin broadcast notifications 📦

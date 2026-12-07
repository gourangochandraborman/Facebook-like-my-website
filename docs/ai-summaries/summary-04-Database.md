# Summary: 04_Database.md

## Overview
PostgreSQL (Supabase) ভিত্তিক Database Constitution — Part A (Constitution: Philosophy/Rules/Naming/Security/RLS) + Part B (Table Specs). পুরো Project এর Database Structure এখানে define করা আছে। v1.0.0 (2026-11-14) এ raw planning chat থেকে distill করা হয়েছে এবং `supabase/migrations/202611140001_initial_schema.sql` এর সাথে aligned। Historical raw chat: `docs/Done/004_Database_Raw_Chat.md` (📦 preserved, source of truth নয়)।

## Current Implementation (2026-11-14)
- **App runtime**: Demo mode (localStorage via `src/lib/demo-store.ts`) — Supabase wired হয়নি
- **Migration**: `202611140001_initial_schema.sql` written + `npm run verify:sql` PASS + `npm run test:schema` **16/16 PASS** (PGlite, PostgreSQL 18) — **not applied** to live project
- **Storage buckets**: ⏳ Step 2 · **Supabase Auth wiring**: ⏳ Step 3 · **Realtime**: ⏳ later
- Planned ≠ implemented. Doc-অনুসারে কাজ করার আগে "✅ implemented" অংশগুলোই বর্তমানে সত্যি।

## Database Philosophy
Production Ready, Scalable, Secure, Modular, Normalized, Performance Optimized, Maintainable, Future Proof

## Core Principles
- **Primary Key**: UUID (`gen_random_uuid()`); identity born in `auth.users`, `profiles.id` references it (no default)
- **Naming**: snake_case; FK columns `<entity>_id`; PK always `id`; views/functions/policies `snake_case`
- **Timestamps**: `created_at`, `updated_at`, `deleted_at` (timestamptz); `updated_at` trigger-stamped (`set_audit_fields()`), client never writes it
- **Soft Delete**: `deleted_at` only (no `is_deleted`); client-এ DELETE grant **নেই**; real removal = service-role job (future)
- **Audit**: `created_by`/`updated_by`/`deleted_by` JWT-stamped via trigger; `admin_logs` append-only; `audit_snapshots` immutable
- **RLS**: 11/11 public table-এ enabled; `npm run verify:sql` check করে
- **Foreign Keys**: enforced; no orphans; `audit_snapshots.user_id` + `admin_logs.admin_id` **no FK by design** (audit survives purge)
- **Indexes**: FK columns + feed/inbox/queue paths-এ partial indexes; unique invariants unique indexes-এ (email lower, username lower, one-active-like, one-pending-deletion)

## Implemented Tables (migration v1.0.0) — 11 + 1 view
`profiles` (1:1 auth.users, role enum, status account_status) · `profile_kyc` (owner+admin only) · `registration_requests` (admin queue) · `posts` (`author_id`, `post_visibility` 5-value enum, `post_status`, like_count/comment_count trigger-maintained) · `comments` (threaded via `parent_id`, **no comment_replies table**) · `likes` (unique partial `(post_id, user_id) WHERE deleted_at IS NULL`) · `notifications` (`body`+`tone`+`read_at`; client INSERT নেই) · `deletion_requests` (Trust – Draft queue) · `audit_snapshots` (immutable snapshot before soft-delete) · `platform_settings` (single-row master registration lock) · `admin_logs` (append-only) · `profile_cards` (view, `security_invoker=true`, email/phone/moderation fields exposed নয়)

Enums: `user_role (admin|paid_student|user)` · `account_status (pending|approved|rejected|suspended|deletion_requested|trust_draft)` · `post_visibility (public|private|admin_only|paid_students|users)` — audience merged here, আলাদা `audience` column নেই · `post_status (draft|published|archived)` · `comment_status (visible|hidden|removed)` · `notification_tone (info|success|warning|danger)` · `deletion_status`

Key functions: `can_view_post()` (visibility matrix) · `is_admin()`/`is_approved()`/`current_role()`/`current_status()` · `handle_new_user()` (profile bootstrap + admin notify) · `enforce_registration_lock()` (BEFORE INSERT on `auth.users` — UI hiding নয়, DB-level lock) · `admin_decide_registration()`/`admin_decide_deletion()`/`request_account_deletion()` · `set_audit_fields()` · guards: `guard_profile_update()` (no self role/status change), `guard_comment_update()`, `guard_like_update()`

## Planned (spec only, no table yet — আলাদা migration দিয়ে আসবে)
`post_images` · `attachments` · `reactions` · `bookmarks` (saved_posts নামটি বাতিল) · `tags` · `categories` · `post_tags` · `post_categories` · `reports` · `activity_logs` · `user_sessions` · `devices` · `media_library` (central file registry) · `settings` (KV; `platform_settings` remains the lock) — v1.1/v1.3 per roadmap

## LMS Future Tables
courses, lessons, lesson_progress, video_player, video_progress, quizzes, quiz_results, assignments, assignment_submissions, certificates, payments, subscriptions, wallet, affiliate, coupons, organizations, teams, calendar, tasks, kanban, chat_rooms, chat_members, messages, live_classes, ai_assistant_logs

## Schema Deviations (raw chat → canon) — must know
- `users` table নেই → `auth.users` + `profiles` 1:1
- `roles`/`permissions` tables নেই (v1.0) → `user_role` enum + `is_admin()`; full permission matrix আসবে `05_Roles.md` v2
- `posts.user_id` → `posts.author_id`; `audience` column merged into `post_visibility` enum
- `comment_replies` table → `comments.parent_id` self-FK
- `notifications.message` → `notifications.body` (+ `tone`, `read_at`)
- `settings` → variant of `platform_settings` (single-row lock); KV `settings` planned
- `is_deleted` dropped → `deleted_at IS NULL` is the only flag
- Likes/comment counters trigger-maintained; client লিখতে পারে না
- Visibility matrix: drafts/archived = author+admin only; published public/private/admin_only/paid_students/users per `can_view_post()`

## Security (Critical)
- RLS everywhere; column-level grants (member never sees other users' email/phone — `my_profile()` / `admin_*` RPCs বা `profile_cards` view দিয়ে)
- Owner validation: owner column = `auth.uid()` + guard triggers block ownership/status/role changes
- Admin override: `is_admin()` — but audit identity সবসময় JWT-stamped (admin history rewrite করতে পারে না)
- `profile_kyc` = owner + admin only
- Registration lock = DB-level (`BEFORE INSERT` trigger), UI-level নয়
- Never trust client role — `profiles` থেকে পড়া হয়, JWT claim নয়

## Must Follow For Coding
- Auto Increment ID **কখনো** নয় — শুধু UUID
- Delete = soft delete (`deleted_at`); client-এ hard delete নেই
- সব Query RLS-compatible হতে হবে; অন্য user এর data শুধু RPC/view দিয়ে
- Migration ছাড়া schema change করা যাবে না; `verify:sql` + `test:schema` gate pass করতে হবে
- Visibility logic posts fetch-এ apply করতে হবে (`can_view_post()` semantics)
- Like/Comment/Reply বানাতে User+Entity relation + unique/partial-index rules মেনে চলতে হবে
- Notification শুধু SECURITY DEFINER functions থেকে insert হবে
- Media upload আসবে v1.1-এ `media_library`/Storage structure অনুসারে
- Index: frequent filter/sort field গুলোতেই, `deleted_at IS NULL` বাদ দিয়ে partial

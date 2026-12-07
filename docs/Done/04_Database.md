# 📘 04_Database.md

# Document Information

| Field | Value |
| --- | --- |
| **Document name** | `04_Database.md` |
| **Document type** | Database architecture & constitution specification |
| **Project** | BTL Connect — Connect • Learn • Share • Grow — Facebook-Style Work Plan Feed System |
| **Version** | 1.0.0 |
| **Status** | Canonical — aligned with the current canon (2026-11-14) |
| **Last updated** | 2026-11-14 (v1.0.0: distilled from the raw planning chat; aligned with `supabase/migrations/202611140001_initial_schema.sql` — including all implementation deviations in §B19) |
| **Owner** | Project owner |
| **Purpose** | পুরো Project-এর **Database Constitution** নির্ধারণ করা — সকল Feature (Feed, Comments, Likes, Notifications, CMS, Dashboard, LMS) এই Database Architecture অনুসরণ করবে। কোনো Feature এই rules পরিবর্তন করতে পারবে না যদি না migration করা হয়। |
| **Precedence** | `RuleOfThisWev.md` > `Done/00_Master_Project_Specification.md` > `Done/01_Project.md` > this file |
| **Related documents** | [`RuleOfThisWev.md`](../RuleOfThisWev.md), [`Done/00_Master_Project_Specification.md`](00_Master_Project_Specification.md), [`Done/01_Project.md`](01_Project.md), [`Done/000_ChatgptWithMePlanProjectOverview.md`](000_ChatgptWithMePlanProjectOverview.md), [`Done/02_UI_Design_System.md`](02_UI_Design_System.md), [`Done/03_Authentication.md`](03_Authentication.md), [`Done/05_Roles.md`](05_Roles.md), [`Done/09_Visibility.md`](09_Visibility.md), [`Done/12_Notifications.md`](12_Notifications.md), [`Done/14_Admin_CMS.md`](14_Admin_CMS.md), [`Done/23_Implementation_Status.md`](23_Implementation_Status.md) |
| **Code source of truth** | `supabase/migrations/202611140001_initial_schema.sql` · `scripts/verify-sql.mjs` (`npm run verify:sql`) · `scripts/test-schema.mjs` (`npm run test:schema`) · `src/types/index.ts` (TypeScript mirror of the enums) |
| **Historical record** | [`Done/004_Database_Raw_Chat.md`](004_Database_Raw_Chat.md) — the raw planning chat this document was distilled from. Preserved, not a source of truth. |

---

# Purpose

এই Document পুরো Project-এর Database Constitution।

- এই Project-এর **সকল Feature** এই Database Architecture অনুসরণ করবে।
- কোনো Feature Database Rule পরিবর্তন করতে পারবে না যদি না migration করা হয়।
- এতে Lovable.dev, developer, বা ভবিষ্যতে অন্য কোনো AI ব্যবহার করলেও সবাই একই Database Architecture অনুসরণ করবে।

Document টি দুই ভাগে বিভক্ত:

- **Part A — Database Constitution** — Philosophy, Rules, Naming, Security, RLS, Relationships, Index Strategy, Soft Delete, Audit — এগুলো খুব কম পরিবর্তন হবে।
- **Part B — Table Specifications** — প্রতিটি Table আলাদা section — ভবিষ্যতে Feature বাড়লে সহজে update করা যাবে, মূল Constitution পরিবর্তন করতে হবে না।

---

# Document Map

## Part A — Database Constitution

| § | Section |
| --- | --- |
| A01 | [Database Philosophy](#a01-database-philosophy) |
| A02 | [Database Goals](#a02-database-goals) |
| A03 | [Database Engine](#a03-database-engine) |
| A04 | [Database Architecture](#a04-database-architecture) |
| A05 | [Naming Convention](#a05-naming-convention) |
| A06 | [UUID Strategy](#a06-uuid-strategy) |
| A07 | [Timestamp Strategy](#a07-timestamp-strategy) |
| A08 | [Soft Delete Strategy](#a08-soft-delete-strategy) |
| A09 | [Audit Strategy](#a09-audit-strategy) |
| A10 | [Status Fields](#a10-status-fields) |
| A11 | [Relationship Strategy](#a11-relationship-strategy) |
| A12 | [Foreign Keys](#a12-foreign-keys) |
| A13 | [Indexing Strategy](#a13-indexing-strategy) |
| A14 | [Security Strategy](#a14-security-strategy) |
| A15 | [Row Level Security](#a15-row-level-security) |
| A16 | [Storage Strategy](#a16-storage-strategy) |
| A17 | [Data Integrity Rules](#a17-data-integrity-rules) |
| A18 | [Performance Strategy](#a18-performance-strategy) |
| A19 | [Backup Strategy](#a19-backup-strategy) |
| A20 | [Migration Rules](#a20-migration-rules) |
| A21 | [Database Versioning](#a21-database-versioning) |
| A22 | [Database Rules (the Constitution's teeth)](#a22-database-rules-the-constitutions-teeth) |

## Part B — Table Specifications

| § | Section |
| --- | --- |
| B01 | [Tables Overview](#b01-tables-overview) |
| B02 | [Enums](#b02-enums) |
| B03–B14 | [Implemented tables (migration v1.0.0)](#b03-profiles) |
| B15–B18 | [Planned tables (not in migration yet)](#b15-post-images--attachments-planned) |
| B19 | [Schema deviations from the raw chat](#b19-schema-deviations-from-the-raw-chat) |
| B20 | [Foreign key master list](#b20-foreign-key-master-list) |
| B21 | [Index master list](#b21-index-master-list-implemented) |
| B22 | [RLS policy summary](#b22-rls-policy-summary) |
| B23 | [RPC & function inventory](#b23-rpc--function-inventory) |
| B24 | [Relationship diagrams](#b24-relationship-diagrams) |
| B25 | [Data flow: registration → approval → post → comment → like → notification](#b25-data-flow) |
| B26 | [Post lifecycle](#b26-post-lifecycle) |
| B27 | [Future expansion tables](#b27-future-expansion-tables) |

---

# Current Implementation (2026-11-14)

| Area | Implementation |
| --- | --- |
| App runtime | **Demo mode** — browser `localStorage` via `src/lib/demo-store.ts`; the Supabase client (`src/lib/supabase.ts`) returns `null` until configured |
| Schema | `supabase/migrations/202611140001_initial_schema.sql` — written and review-gated |
| Verification | `npm run verify:sql` — real PostgreSQL-parser + structural checks (RLS on every public table, `SECURITY DEFINER` pins `search_path`) — **PASS** |
| Behavioural tests | `npm run test:schema` — in-process PostgreSQL 18 (PGlite), **16/16 PASS** (lock, approval, visibility matrix, like/comment integrity, Trust – Draft) |
| Applied to a live project? | **No.** Migration is **not applied** to any Supabase project yet. Apply with `supabase db push` / `psql` after a project exists (see [`supabase/README.md`](../../supabase/README.md)) |
| Storage buckets | ⏳ Not created — Step 2 (see A16) |
| Realtime | ⏳ Not wired — see `12_Notifications.md` |
| Auth wiring to Supabase | ⏳ Step 3 — demo auth (PBKDF2 + `btl.session`) still live |

> Planned ≠ implemented. Everything marked ⏳ in this document does not exist yet; claiming otherwise is a documentation bug. Runtime behaviour is unchanged until the migration is applied and Auth is wired.

---

# Part A — Database Constitution

---

## A01 Database Philosophy

Database হবে —

- **Production Ready**
- **Scalable**
- **Secure**
- **Modular**
- **Normalized**
- **Performance Optimized**
- **Maintainable**
- **Future Proof**

এক বাক্যে: **Security আগে, Feature পরে. Never trust the client.**

---

## A02 Database Goals

একটি Database তৈরি করা যা ভবিষ্যতে সহজে Expand করা যাবে। Support করবে —

- Facebook-style Work Plan Feed (posts, visibility, comments, likes)
- Rich Text Posts
- Images & Files (post_images, attachments — planned, B15)
- Notifications (inbox + realtime)
- Dashboard & Admin CMS
- Future LMS (courses, lessons, quizzes, certificates)
- Future AI Features (assistant logs)

---

## A03 Database Engine

| Component | Choice |
| --- | --- |
| Provider | Supabase |
| Database | PostgreSQL (Supabase-managed; PGlite/PostgreSQL 18 for local behavioural tests) |
| Authentication | Supabase Auth (`auth.users`) — target; current demo overrides (see Current Implementation) |
| Storage | Supabase Storage |
| Realtime | Supabase Realtime |
| Migrations | SQL files in `supabase/migrations/` — monotonically timestamped (`YYYYMMDDHHMM_name.sql`) |

---

## A04 Database Architecture

| Property | Decision |
| --- | --- |
| Architecture | Relational Database |
| Primary Keys | **UUID** (`gen_random_uuid()`) — never auto-increment |
| Foreign Keys | Enabled & enforced — no orphan records |
| Indexes | Optimized (partial + composite, see B21) |
| Soft Delete | Enabled (`deleted_at timestamptz`) |
| Audit Trail | Enabled (`created_at`/`updated_at`/`deleted_at` + `*_by` columns, trigger-stamped) |
| Row Level Security | Enabled on **all** user tables |
| Column grants | Least-privilege — clients never see `email`/`phone` of other users |

Baseline:

```text
auth.users (Supabase Auth — identity, credentials)
   │  1:1  (enforced by trigger on signup)
   ▼
public.profiles ──────────► posts ──► comments ──► likes
   │                         │           │
   │                         └───────────┴──► notifications (per-user inbox)
   ▼
profile_kyc (private)     registration_requests (admin queue)
deletion_requests ──► audit_snapshots   (Trust – Draft)
platform_settings (master lock, single row)   admin_logs (append-only)
```

---

## A05 Naming Convention

| Object | Convention | Example |
| --- | --- | --- |
| Tables | `snake_case`, plural | `posts`, `profile_kyc` |
| Columns | `snake_case` | `full_name`, `published_at` |
| Primary key | always `id` (UUID) | `id uuid primary key default gen_random_uuid()` |
| Foreign keys | `<entity>_id` | `post_id`, `author_id`, `profile_id` |
| Audit columns | `created_by` / `updated_by` / `deleted_by` | `deleted_by uuid default auth.uid()` |
| Timestamps | `created_at` / `updated_at` / `deleted_at` | `timestamptz not null default now()` |
| Booleans | `is_*` / `has_*` | `is_pinned`, `is_read`, `is_edited` |
| Enums | `snake_case` type name, lowercase values | `public.post_visibility ('public','private',…)` |
| Indexes | `<table>_<columns>_idx` / `<table>_<purpose>_key` (unique) | `posts_feed_idx`, `likes_post_user_key` |
| Views | `snake_case`, suffix not required | `profile_cards` |
| Helper functions | `snake_case`, `public.` schema, `search_path = ''` | `can_view_post()`, `is_admin()` |

Rules:

- No camelCase, no quoted identifiers, no reserved words as column names.
- Enum type name = domain name singular (`post_status`, not `post_statuses`).
- Never encode a UI label into a column name (`avatar_url`, not `profilePictureLink`).

---

## A06 UUID Strategy

- প্রতিটি Table **UUID Primary Key** ব্যবহার করবে। **Auto Increment ID ব্যবহার করা যাবে না।**
- `gen_random_uuid()` default — client-side generated IDs কখনো trust করা যাবে না।
- **Exception — identity:** `profiles.id` has **no** `default`; it `references auth.users (id) on delete cascade`. Identity is born in `auth.users`; the profile row is created by the `handle_new_user()` trigger, never by the browser.
- UUIDs are stable across exports, environments and Storage paths (`post_images/<post_id>/<uuid>.webp`).

---

## A07 Timestamp Strategy

প্রতিটি mutable table-এ থাকবে:

```sql
created_at timestamptz not null default now(),
updated_at timestamptz not null default now(),
deleted_at timestamptz          -- null = alive; set = soft-deleted
```

- `timestamptz` always (never bare `timestamp`).
- `updated_at` is maintained by the `set_audit_fields()` trigger — never by the client. A client that writes `updated_at` directly is a bug.
- Append-only tables (`admin_logs`, `audit_snapshots`, `notifications` for inserts) may omit `updated_at`/`deleted_at` by design — see B13/B11/B09.

---

## A08 Soft Delete Strategy

**কোনো Data Permanently Delete হবে না।** Client-side `DELETE` grant নেই কোনো table-এ — client কখনো row delete করতে পারে না।

```text
Delete (soft)  →  UPDATE … SET deleted_at = now()   -- stamped by trigger
Feed / list    →  WHERE deleted_at IS NULL
Audit tables   →  append-only, no update/delete at all
```

- `is_deleted` boolean **নেই** — `deleted_at IS NULL` / `IS NOT NULL` is the single source of truth. (The raw chat proposed a separate `is_deleted`; one flag is enough — two can drift.)
- Authenticated clients can only ever `UPDATE` `deleted_at` on rows they own (posts/comments/likes) — the guards in A09/B07/B08 keep ownership immutable.
- Real removal happens only via a **service-role** job (e.g. final purge after a Trust – Draft decision) — audited, manual, later. Not in v1.0.0 scope.

---

## A09 Audit Strategy

প্রতিটি auditable table-এ থাকবে:

```sql
created_at  timestamptz not null default now(),
updated_at  timestamptz not null default now(),
deleted_at  timestamptz,
created_by  uuid default auth.uid(),
updated_by  uuid default auth.uid(),
deleted_by  uuid
```

Enforcement (implemented, not aspirational):

- `set_audit_fields()` — `BEFORE UPDATE` trigger on every audited table. Stamps `updated_at = now()`, and `updated_by` / `deleted_by` from the **JWT** (`auth.uid()`), so a client can never claim another identity in the audit columns.
- Counter tables opt out via `set_config('btl.system_update', 'on', …)` so trigger-maintained counters never fake user activity.
- System tables (`notifications`, `admin_logs`) are written **only** by `SECURITY DEFINER` functions (`handle_new_user`, `admin_decide_*`, `request_account_deletion`, …) — clients cannot forge them.
- `admin_logs` is **append-only** — no UPDATE/DELETE policies, no grants.
- `audit_snapshots` is immutable by construction — written once by `admin_decide_deletion()`, readable by admin only.
- Clients cannot self-activate: role/status/email changes on `profiles` go through `guard_profile_update()` — admin role or explicit `btl.allow_profile_status_change` flag required.

---

## A10 Status Fields

Status কখনো free-text হবে না — enum ব্যবহার হবে।

| Enum | Values | Used on |
| --- | --- | --- |
| `account_status` | `pending`, `approved`, `rejected`, `suspended`, `deletion_requested`, `trust_draft` | `profiles`, `registration_requests` |
| `post_status` | `draft`, `published`, `archived` | `posts` |
| `comment_status` | `visible`, `hidden`, `removed` | `comments` |
| `deletion_status` | `pending`, `approved`, `rejected` | `deletion_requests` |
| `notification_tone` | `info`, `success`, `warning`, `danger` | `notifications` |

Raw-chat planned vocabulary `active / inactive / published / archived / deleted / reported` maps onto these enums — `deleted` = `deleted_at IS NOT NULL` (A08), `reported` = `reports` table (planned, B16), never an overloaded status column.

---

## A11 Relationship Strategy

```text
auth.users 1 ──── 1 profiles  ──── N posts ──── N comments (parent_id → comments)
   │                  │               │
   │                  │               └── N likes
   │                  │
   │                  ├── 1 profile_kyc (N:1 from profile_kyc side)
   │                  ├── N notifications
   │                  └── N deletion_requests ── 1 audit_snapshots
   │
   ├── N registration_requests (user_id, nullable until linked)
   └── N likes / N comments / N posts
```

- One User → Many Posts / Comments / Likes / Notifications
- One Post → Many Images (planned) / Many Attachments (planned) / Many Comments / Many Likes
- One Comment → Many Replies (via `comments.parent_id`, self-referencing)
- One User → One Profile (1:1)
- One `registration_requests` row → decided once (status leaves `pending` exactly once)

No orphan records — see A12 and A17.

---

## A12 Foreign Keys

All relationships are enforced with FK constraints. **No orphan records allowed.**

| FK | References | On delete | Why |
| --- | --- | --- | --- |
| `profiles.id` | `auth.users (id)` | `cascade` | Profile is meaningless without identity |
| `profile_kyc.profile_id` | `profiles (id)` | `cascade` | KYC dies with the profile row |
| `registration_requests.user_id` | `auth.users (id)` | `set null` | Keep the application visible to admin even if the auth user is purged |
| `posts.author_id` | `profiles (id)` | `cascade` | Post dies with its author's profile |
| `comments.post_id` | `posts (id)` | `cascade` | Comments die with the post |
| `comments.author_id` | `profiles (id)` | `cascade` | As above |
| `comments.parent_id` | `comments (id)` | `cascade` | Thread dies with the parent comment |
| `likes.post_id` | `posts (id)` | `cascade` | Like dies with the post |
| `likes.user_id` | `profiles (id)` | `cascade` | Like dies with the profile |
| `notifications.user_id` | `profiles (id)` | `cascade` | Inbox dies with the account |
| `deletion_requests.user_id` | `profiles (id)` | `cascade` | Request history survives while profile exists |
| `audit_snapshots.deletion_request_id` | `deletion_requests (id)` | `set null` | Snapshot survives admin-queue cleanup |

**Deliberately NOT foreign keys:**

- `audit_snapshots.user_id` — **no FK**, by design. The snapshot must survive any account purge. Copying identity (name, email, phone, NID) into the snapshot is the point of Trust – Draft.
- `admin_logs.admin_id` — **no FK**. Audit trail must survive the admin account being soft-deleted.

---

## A13 Indexing Strategy

Primary index = PK (UUID btree). Secondary indexes exist **only** where queries actually filter/sort (see B21 for the exact implemented set):

- Feed: `posts_feed_idx (created_at DESC) WHERE deleted_at IS NULL AND status = 'published'`
- Author list: `posts_author_idx (author_id, created_at DESC) WHERE deleted_at IS NULL`
- Visibility filter: `posts_visibility_idx (visibility) WHERE deleted_at IS NULL`
- Thread: `comments_post_idx (post_id, created_at) WHERE deleted_at IS NULL`, `comments_parent_idx (parent_id) WHERE parent_id IS NOT NULL`
- Likes uniqueness + lookup: `likes_post_user_key (post_id, user_id) UNIQUE WHERE deleted_at IS NULL`, `likes_post_idx (post_id) WHERE deleted_at IS NULL`
- Notifications inbox: `notifications_user_idx (user_id, created_at DESC)`, `notifications_unread_idx (user_id) WHERE is_read = false`
- Identity: `profiles_email_lower_key UNIQUE (lower(email))`, `profiles_username_lower_key UNIQUE (lower(username)) WHERE username IS NOT NULL`, `profiles_role_status_idx (role, status) WHERE deleted_at IS NULL`
- Admin queues: `registration_requests_status_idx`, `deletion_requests_status_idx`, `deletion_requests_one_pending_idx UNIQUE (user_id) WHERE status = 'pending'`

Rules:

- Every FK column that appears in a `WHERE`/`ORDER BY` gets an index — no unindexed FKs.
- Partial indexes everywhere the query implies `deleted_at IS NULL` — keeps indexes small.
- Unique invariants go in **unique** indexes (likes, email, username, one-pending-deletion) — not in triggers or app code.
- Never add an index "just in case" — each index must map to a named query path (feed, inbox, queue, lookup).

---

## A14 Security Strategy

- **JWT Authentication** — Supabase Auth issues the JWT; `auth.uid()` is the only identity the database trusts.
- **Row Level Security** — enabled on every user table; see A15. RLS is the enforcement layer, column grants are the second lock.
- **Owner Validation** — mutations allowed only when the row's owner column equals `auth.uid()`; immutable ownership enforced by guard triggers (`guard_comment_update`, `guard_like_update`, `guard_profile_update`).
- **Admin Override** — `is_admin()` (SECURITY DEFINER, `search_path = ''`) is the single admin check used by policies and RPCs. Admin can read all rows; admin cannot forge audit identity (triggers still stamp `auth.uid()`).
- **Permission-Based Queries** — clients request only what RLS allows; profile rows are exposed through least-privilege column grants; other members' `email`/`phone` come exclusively through `my_profile()` / `admin_*` RPCs or the `profile_cards` view (no email/phone/moderation fields).
- **Private Records** — KYC lives in `profile_kyc`: readable only by its owner and admins; never in `profiles`, never in the feed, never in any list query.
- **Secure Upload** — ⏳ target: Supabase Storage with signed URLs; bucket-level rules mirror RLS (owner uploads, admin reads). Not implemented yet — Step 2 (A16).
- **Registration Lock** — master lock enforced **server-side** by `enforce_registration_lock()` (`BEFORE INSERT` on `auth.users`), not by hiding UI — see `RuleOfThisWev.md` and `03_Authentication.md`.
- **Never trust the client role** — `role`/`status` never come from the JWT claim or request body; they are read from `profiles` through `current_role()` / `current_status()` with `SET search_path = ''`.
- **No client counters** — `like_count` / `comment_count` are maintained exclusively by triggers; not grantable, not writable by clients.
- **No client-side inserts into system tables** — `notifications` has no INSERT grant; `admin_logs` has no write path except RPCs/triggers.

---

## A15 Row Level Security

**Enabled on every `public` table in migration v1.0.0** (verified by `npm run verify:sql`):

| Table | RLS | Summary |
| --- | --- | --- |
| `profiles` | ✅ | Own row or admin reads; approved members can read other approved members (via column-grant subset); update own via restricted grant; role/status/email changes admin-only (trigger-enforced) |
| `profile_kyc` | ✅ | Owner + admin only |
| `registration_requests` | ✅ | Admin reads queue; owner reads own row; anyone may insert **while the lock is open** (`anon` too) |
| `posts` | ✅ | `can_view_post()` matrix; admin sees all; owner manages own; approved-only insert |
| `comments` | ✅ | Readable only where the parent post is readable; insert only on `allow_comments` posts the caller may view; edit own; moderation flags admin-only |
| `likes` | ✅ | One active like per user/post; insert only on `allow_reactions` posts the caller may view |
| `notifications` | ✅ | Owner reads/updates own (`is_read`, `read_at` only); no client INSERT ever |
| `deletion_requests` | ✅ | Owner inserts (approved accounts, 10+ char reason); owner or admin reads |
| `audit_snapshots` | ✅ | Admin read only; written only by `admin_decide_deletion()` |
| `platform_settings` | ✅ | Everyone (incl. `anon`) may read the lock flag; written only via `admin_set_registration_open()` |
| `admin_logs` | ✅ | Admin read only; append-only via RPCs |

Visibility matrix in one place — `can_view_post(author, visibility, status)`:

| Caller \ Visibility | `public` | `private` | `admin_only` | `paid_students` | `users` |
| --- | --- | --- | --- | --- | --- |
| Author (own post) | ✅ | ✅ | ✅ | ✅ | ✅ |
| Admin | ✅ | ✅ | ✅ | ✅ | ✅ |
| Approved member — same role as author | ✅ | ✅ | ❌ | — | — |
| Approved member — `paid_student` | ✅ | ❌ | ❌ | ✅ | ❌ |
| Approved member — `user` | ✅ | ❌ | ❌ | ❌ | ✅ |
| Not approved (pending/rejected/suspended) | ❌ | ❌ | ❌ | ❌ | ❌ |

Draft/archived posts: only author + admin. Full spec: `09_Visibility.md`.

`profile_cards` view exists (`security_invoker = true`) so the feed can render member cards **without** touching base-table grants — no email, no phone, no moderation data.

---

## A16 Storage Strategy

**Target layout (Supabase Storage) — not created yet (Step 2).** Bucket rules must mirror RLS: owner-write, admin-read-all, no public listing.

| Bucket | Visibility | Contents | Status |
| --- | --- | --- | --- |
| `avatars` | public-read | Profile avatars | ⏳ |
| `covers` | public-read | Cover photos | ⏳ |
| `post-images` | public-read | Post gallery images | ⏳ |
| `post-attachments` | owner + admin (signed URLs) | PDF/DOCX/ZIP/PPTX/TXT/Audio | ⏳ |
| `kyc-private` | **private** — owner + admin, signed URLs only | NID/passport images, intro videos | ⏳ |
| `certificates` | private — owner + admin | Future LMS certificates | 📦 Future |
| `course-files` | private — enrolled + instructor + admin | Future LMS course material | 📦 Future |
| `videos` | private — enrolled + admin | Future LMS video lessons | 📦 Future |
| `temp-uploads` | private — uploader only, auto-expire 24h | In-flight uploads | ⏳ |

Rules:

- Every stored object's path embeds the owner UUID (`kyc-private/<user_id>/<uuid>.jpg`) — Storage policies key off the path segment.
- `media_library` table (central file registry) is **planned** — see B18. Until it exists, Storage paths are the source of truth for files and DB rows are the source of truth for content.
- File types: Image (webp preferred), PDF, ZIP, DOCX, PPTX, TXT, Audio, Video (future).

---

## A17 Data Integrity Rules

1. Every Post must belong to exactly one author (`posts.author_id → profiles.id`).
2. Every Comment must belong to exactly one Post — and a reply's parent comment must belong to the **same** Post (`validate_comment_parent()`).
3. Every Like must belong to one User and one Post — at most one **active** like per pair (unique partial index) — and a removed like can never be restored (`guard_like_update()`).
4. Every Notification must belong to one User — and is written only by trusted functions.
5. `posts.like_count` / `posts.comment_count` are trigger-maintained denormalisations; direct writes are impossible via grants.
6. A pinned or featured post must be `published` (`posts_pinned_only_when_published`, `posts_featured_only_when_published`).
7. A comment cannot reply to itself; a parent comment cannot be moved to another post (`guard_comment_update()`).
8. Role/status/email changes happen only through `guard_profile_update()` — admin path or explicit system flag.
9. Registration lock precedes account creation (`enforce_registration_lock()`); no account ever starts `approved`.
10. No orphan records allowed — FK-checked, test-verified.
11. One pending `deletion_request` per user at a time (unique partial index).
12. Audit snapshot is written **before** the account is hidden (Trust – Draft order of operations in `admin_decide_deletion()`).

---

## A18 Performance Strategy

- UUID PKs (no sequential hotspots; index-only-friendly).
- Indexed FKs (B21); partial indexes exclude soft-deleted rows.
- **Pagination** — feed and inbox queries must use keyset (`created_at, id`) pagination, never `OFFSET` on large sets.
- **Lazy loading** — comments/replies load on expand; images via `loading="lazy"` + responsive `srcset`.
- **Counters, not `COUNT(*)`** — `like_count`/`comment_count` are maintained by triggers; the feed never aggregates at read time.
- **Image optimization** — webp + resized variants on upload (target Step 2); CDN via Supabase Storage.
- **Realtime only when needed** — subscribe to notifications and visible comment threads; never to whole tables.
- N+1 avoidance — feed renders author via a single `profile_cards` join, not per-row profile fetches.

---

## A19 Backup Strategy

- Supabase managed **daily backups**; **Point-in-Time Recovery** when on a paid tier.
- Owner keeps a monthly `pg_dump` of production outside Supabase (encrypted).
- Before every applied migration in production: backup + tested rehearsal on a staging branch.
- Migration history is the changelog (`supabase/migrations/`), plus `21_Changelog.md` entries for schema releases.
- Restore test: at least once per quarter, restore into a fresh project and run `npm run verify:sql` + `npm run test:schema` against it.

---

## A20 Migration Rules

- **Never edit production tables directly.** Not the SQL editor, not "quick fixes".
- Always use migration files: `supabase/migrations/YYYYMMDDHHMM_name.sql`, idempotent where possible (`begin; … commit;`).
- Every migration must pass `npm run verify:sql` and `npm run test:schema` **before** it is applied.
- Rollback support required: each migration documents its inverse (down-script or re-apply of prior snapshot).
- Keep migration history forever; never squash applied migrations.
- Schema changes for new features land here first — the Constitution changes by migration, never by editing this file to excuse code.

---

## A21 Database Versioning

| Version | Migration | Scope |
| --- | --- | --- |
| **1.0.0** | `202611140001_initial_schema.sql` | Auth-adjacent core: profiles, KYC, registration lock, posts, comments, likes, notifications, deletion/Trust – Draft, settings lock, audit log. (2026-11-14, written + tested, **not applied**) |
| 1.1.0 | future — `post_images`, `attachments`, `media_library` + Storage buckets | Post media (B15, B18) |
| 1.2.0 | future — Supabase Auth wiring Step 3 | Auth switch; remove demo-only paths |
| 1.3.0 | future — `reactions`, `bookmarks`, `reports`, `tags`, `categories` | Community extensions (B16) |
| 2.0.0 | future — LMS: courses, lessons, quizzes, certificates, payments | 20_Future_Features.md |

Version lives in the migration header comment and here — both are updated in the same change.

---

## A22 Database Rules (the Constitution's teeth)

যেকোনো Pull Request / AI-generated code এই rules ভাঙলে **reject** হবে:

1. **UUID only** — never auto-increment IDs; identity comes from `auth.users`.
2. **Soft delete only** — `deleted_at` is the flag; no client `DELETE` grants exist; never hard-delete application data.
3. **Timestamps are mandatory** — `created_at`, `updated_at` on every mutable table; `updated_at` is trigger-stamped.
4. **Foreign keys are mandatory** — every relationship has an enforced FK (audit tables excepted by explicit design).
5. **Indexes are mandatory** — every FK used in filters has an index; unique invariants live in unique indexes.
6. **RLS is mandatory** — every `public` table has RLS + at least one policy; verified by `verify:sql` in CI.
7. **Audit is mandatory** — `created_by`/`updated_by`/`deleted_by` trigger-stamped; audit tables append-only.
8. **No spec drift** — column names, types and enums in this document (Part B) match the migration; if reality and this document disagree, the migration wins and this document is fixed in the same change.
9. **No direct production edits** — migrations only; verify + test before apply.
10. **Private by default** — KYC, email, phone, moderation state never leave the server except through the explicitly granted RPCs/views.
11. **Admin is not a backdoor around audit** — even admin writes stamp `auth.uid()`; admin cannot rewrite history.
12. **Counters are server-side** — `like_count`/`comment_count` never come from the client.

---

# Part B — Table Specifications

Legend: ✅ = implemented in migration v1.0.0 (`202611140001_initial_schema.sql`) · ⏳ = planned (spec only, no table yet) · 📦 = future/LMS

---

## B01 Tables Overview

### ✅ Implemented in migration v1.0.0

| # | Table / View | Purpose | RLS |
| --- | --- | --- | --- |
| 1 | `profiles` | Community profile (1:1 with `auth.users`) | ✅ |
| 2 | `profile_kyc` | Private identity documents (owner + admin) | ✅ |
| 3 | `registration_requests` | Admin approval queue | ✅ |
| 4 | `posts` | Work-plan feed posts | ✅ |
| 5 | `comments` | Threaded comments (`parent_id`) | ✅ |
| 6 | `likes` | One active like per user/post | ✅ |
| 7 | `notifications` | Per-user inbox | ✅ |
| 8 | `deletion_requests` | Trust – Draft request queue | ✅ |
| 9 | `audit_snapshots` | Immutable Trust – Draft audit record | ✅ |
| 10 | `platform_settings` | Single-row master registration lock | ✅ |
| 11 | `admin_logs` | Append-only admin audit trail | ✅ |
| — | `profile_cards` (view) | Safe member-card projection (no email/phone) | security_invoker |

### ⏳ Planned — not in any migration yet

`post_images` · `attachments` · `reactions` · `bookmarks` (a.k.a. `saved_posts`) · `tags` · `categories` · `post_tags` · `post_categories` · `reports` · `activity_logs` · `user_sessions` · `devices` · `media_library` · `settings` (KV — supersedes/extends `platform_settings`)

### 📦 Future / LMS

`courses` · `course_categories` · `lessons` · `lesson_progress` · `video_player` · `video_progress` · `quizzes` · `quiz_questions` · `quiz_answers` · `quiz_results` · `assignments` · `assignment_submissions` · `certificates` · `payments` · `subscriptions` · `wallet` · `affiliate` · `coupons` · `organizations` · `teams` · `calendar` · `tasks` · `kanban` · `events` · `chat_rooms` · `chat_members` · `messages` · `group_posts` · `group_comments` · `live_classes` · `ai_assistant_logs`

---

## B02 Enums

Implemented in migration v1.0.0 (verbatim from SQL; mirrored in `src/types/index.ts`):

```sql
create type public.user_role        as enum ('admin', 'paid_student', 'user');
create type public.account_status   as enum ('pending', 'approved', 'rejected',
                                             'suspended', 'deletion_requested', 'trust_draft');
create type public.post_visibility  as enum ('public', 'private',
                                             'admin_only', 'paid_students', 'users');
create type public.post_status      as enum ('draft', 'published', 'archived');
create type public.comment_status   as enum ('visible', 'hidden', 'removed');
create type public.notification_tone as enum ('info', 'success', 'warning', 'danger');
create type public.deletion_status  as enum ('pending', 'approved', 'rejected');
```

- `post_visibility` carries the audience dimension (`paid_students` / `users` / `admin_only`) — there is **no** separate `audience` column (see B19).
- New enum values require a migration (`ALTER TYPE … ADD VALUE`) — they cannot be added by app code.
- `Guest` / `Teacher` / `Moderator` roles (raw chat) are future enum values + future work in `05_Roles.md` — not yet in `user_role`.

---

## B03 profiles

**Purpose** — community-facing account data, 1:1 with `auth.users`. **No KYC material here.**

**Source** — row created by `handle_new_user()` trigger on `auth.users` insert (`role = 'user'`, `status = 'pending'`). Never created by the browser.

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `uuid PK → auth.users(id) ON DELETE CASCADE` | identity, no default |
| `email` | `text NOT NULL` | `CHECK email = lower(email)`; unique via `profiles_email_lower_key` |
| `full_name` | `text NOT NULL` | `CHECK length(btrim(full_name)) > 0` |
| `username` | `text` | unique via `profiles_username_lower_key` (nullable) |
| `avatar_url`, `cover_photo_url` | `text` | Storage paths |
| `bio` | `text` | |
| `phone` | `text NOT NULL DEFAULT ''` | private — RPC-only exposure |
| `country`, `website` | `text` | website = single social link (future socials list in UI is additive) |
| `role` | `user_role NOT NULL DEFAULT 'user'` | enum; never from JWT |
| `status` | `account_status NOT NULL DEFAULT 'pending'` | every account starts pending |
| `review_note` | `text` | set by admin decisions |
| `approved_at`, `approved_by` | `timestamptz`, `uuid` | set by `admin_decide_registration()` |
| `last_login_at` | `timestamptz` | maintained on login (Step 3) |
| `created_at`, `updated_at`, `deleted_at` | timestamps | `updated_at` trigger-stamped |
| `created_by`, `updated_by`, `deleted_by` | `uuid` | `set_audit_fields()` stamps updates |

**RLS** — own row or admin select; approved members can select approved rows (column-grant subset only); update own (column grant) with role/status/email changes blocked by `guard_profile_update()`; inserts admin-only.

**Grants** — `authenticated`: `SELECT (id, full_name, username, avatar_url, cover_photo_url, bio, country, website, role, status, created_at, updated_at, deleted_at)` + `UPDATE (full_name, username, avatar_url, cover_photo_url, bio, phone, country, website)`. `email`/`phone` never in the broad grant — use `my_profile()` (own) or `admin_profile_detail()` (admin).

**Used by** — feed cards via `profile_cards` view; admin Verification Center; `RequireAuth` role routing.

---

## B04 profile_kyc

**Purpose** — private identity material captured during registration. **Owner + admin only. Never exposed to other members.**

| Field | Type | Notes |
| --- | --- | --- |
| `profile_id` | `uuid PK → profiles(id) ON DELETE CASCADE` | 1:1 |
| `nid_number` | `text NOT NULL` | NID or passport number (name kept for backward-compat) |
| `passport_file_name`, `video_file_name` | `text NOT NULL` | Storage object names in `kyc-private` (Step 2) |
| `created_at`, `updated_at` | timestamps | |
| `created_by`, `updated_by` | `uuid` | |

**RLS** — owner read/insert/update **only while `current_status() = 'pending'`**; admin full read; nobody else.
**Grants** — column subset for owner paths; admin path via `admin_profile_kyc()` RPC.
**Trust – Draft** — row copied into `audit_snapshots.snapshot` at deletion-approval time; then row soft-deleted with the profile.

---

## B05 registration_requests

**Purpose** — the admin approval queue. Kept separate from `profiles` so a rejected application never becomes a usable account.

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `uuid PK default gen_random_uuid()` | |
| `user_id` | `uuid → auth.users(id) ON DELETE SET NULL` | passes `auth.uid()` at apply time; nullable |
| `full_name`, `email`, `phone` | `text NOT NULL` | `CHECK email = lower(email)`; length checks |
| `nid_number` | `text NOT NULL` | |
| `passport_file_name`, `video_file_name` | `text NOT NULL` | |
| `message` | `text` | `CHECK length ≤ 2000` |
| `status` | `account_status NOT NULL DEFAULT 'pending'` | decided via RPCs only |
| `review_note`, `reviewed_by`, `reviewed_at` | `text`, `uuid`, `timestamptz` | |
| `created_at`, `updated_at`, `deleted_at` | timestamps | |

**RLS** — anyone (incl. `anon`) may `INSERT` only while `registration_open()`; select = admin, or own row (`user_id = auth.uid()`).
**Decision RPC** — `admin_decide_registration(request_id, approve, note)`: validates pending state, updates request + profile, notifies the applicant, writes `admin_logs`. Reject note ≥ 10 chars enforced at the app layer (`/admin/security/verification/:requestId`).

---

## B06 posts

**Purpose** — Facebook-style Work Plan Feed posts.

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `uuid PK` | |
| `author_id` | `uuid NOT NULL → profiles(id) ON DELETE CASCADE` | **not** `user_id` — see B19 |
| `title` | `text NOT NULL` | `CHECK length(btrim(title)) > 0` |
| `slug` | `text` | nullable; unique index is a v1.1 TODO |
| `content` | `text NOT NULL` | `CHECK length(btrim(content)) > 0` — sanitized HTML from the editor |
| `excerpt` | `text` | optional summary |
| `visibility` | `post_visibility NOT NULL DEFAULT 'public'` | audience merged here — see B19 |
| `status` | `post_status NOT NULL DEFAULT 'published'` | `draft`/`published`/`archived` — `deleted` = `deleted_at IS NOT NULL` |
| `is_pinned`, `is_featured` | `boolean NOT NULL DEFAULT false` | CHECK: only when `published`; admin-only via grant/policy |
| `allow_comments`, `allow_reactions` | `boolean NOT NULL DEFAULT true` | |
| `like_count`, `comment_count` | `integer NOT NULL DEFAULT 0` | `CHECK >= 0`; trigger-maintained; not granted |
| `published_at` | `timestamptz DEFAULT now()` | |
| `created_at`, `updated_at`, `deleted_at` | timestamps | |
| `created_by`, `updated_by`, `deleted_by` | `uuid` | |

**RLS** — `can_view_post()`: drafts/archived = author + admin only; published = matrix in A15; admin sees all; insert requires `is_approved()` + ownership + audience rules; pin/feature only via admin.
**Indexes** — `posts_feed_idx`, `posts_author_idx`, `posts_visibility_idx` (all partial, `deleted_at IS NULL`).

---

## B07 comments

**Purpose** — threaded comments on posts. **There is no `comment_replies` table** — replies are rows in `comments` with `parent_id` (see B19).

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `uuid PK` | |
| `post_id` | `uuid NOT NULL → posts(id) ON DELETE CASCADE` | |
| `author_id` | `uuid NOT NULL → profiles(id) ON DELETE CASCADE` | |
| `parent_id` | `uuid → comments(id) ON DELETE CASCADE` | null = top-level; `validate_comment_parent()` enforces same-post parent |
| `content` | `text NOT NULL` | `CHECK length ≤ 5000`, non-blank |
| `status` | `comment_status NOT NULL DEFAULT 'visible'` | `visible` / `hidden` / `removed` — moderation, admin-set (`guard_comment_update()`) |
| `is_edited` | `boolean NOT NULL DEFAULT false` | |
| `created_at`, `updated_at`, `deleted_at` | timestamps | |
| `created_by`, `updated_by`, `deleted_by` | `uuid` | |

**RLS** — visible only where the parent post is readable and the comment is `visible`; insert requires `posts.allow_comments` + viewer can see the post; update = own content only; `post_id`/`author_id`/`parent_id`/`status` immutable for non-admins.
**Effect** — `sync_post_comment_count()` maintains `posts.comment_count` (visible, non-deleted only).

---

## B08 likes

**Purpose** — one active like per user per post.

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `uuid PK` | |
| `post_id` | `uuid NOT NULL → posts(id) ON DELETE CASCADE` | |
| `user_id` | `uuid NOT NULL → profiles(id) ON DELETE CASCADE` | "user_id" here is the raw spec's own naming, kept (see B19) |
| `created_at`, `updated_at`, `deleted_at` | timestamps | unlike = set `deleted_at` |
| `created_by`, `deleted_by` | `uuid` | no `updated_by` (guard makes the row otherwise immutable) |

**Invariants** — `likes_post_user_key` unique partial `(post_id, user_id) WHERE deleted_at IS NULL`; `guard_like_update()` forbids moving `post_id`/`user_id` and restoring a removed like; `sync_post_like_count()` maintains `posts.like_count`.
**RLS** — insert only on `allow_reactions` posts the caller can view; select mirrors post visibility; update own only.

---

## B09 notifications

**Purpose** — per-user inbox, fed by trusted functions.

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `uuid PK` | |
| `user_id` | `uuid NOT NULL → profiles(id) ON DELETE CASCADE` | inbox owner |
| `type` | `text NOT NULL DEFAULT 'system'` | `registration`, `account`, `deletion`, `comment`, `like`, `system`, `admin_notice`, `course_update` — open-typed by design; UI switches on it |
| `tone` | `notification_tone NOT NULL DEFAULT 'info'` | `info` / `success` / `warning` / `danger` |
| `title` | `text NOT NULL` | |
| `body` | `text NOT NULL` | **not** `message` — see B19 |
| `link` | `text` | app-route deep link (e.g. `/admin/security/verification/<id>`) |
| `is_read`, `read_at` | `boolean NOT NULL DEFAULT false`, `timestamptz` | client may only toggle these two |
| `created_at`, `updated_at` | timestamps | feeds sort; inbox never deleted |

**Writers** — `handle_new_user()`, `admin_decide_registration()`, `request_account_deletion()`, `admin_decide_deletion()`. **No client INSERT grant, ever.** Comment/like notification generators land with their features (`10_Comments.md`, `11_Likes.md`).

---

## B10 deletion_requests

**Purpose** — Trust – Draft request queue. **RuleOfThisWev.md** flow: re-auth → reason ≥ 10 chars → admin reviews with the related content → approve/reject.

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `uuid PK` | |
| `user_id` | `uuid NOT NULL → profiles(id) ON DELETE CASCADE` | |
| `reason` | `text NOT NULL` | `CHECK length(btrim(reason)) BETWEEN 10 AND 2000` |
| `status` | `deletion_status NOT NULL DEFAULT 'pending'` | decided exactly once |
| `reviewed_by`, `decided_at` | `uuid`, `timestamptz` | |
| `created_at`, `updated_at` | timestamps | |

**Uniqueness** — `deletion_requests_one_pending_idx`: at most one `pending` request per user.
**RLS** — owner insert (approved accounts only); owner/admin select; decisions only via `admin_decide_deletion()`.

---

## B11 audit_snapshots

**Purpose** — immutable denormalised copy of the account at deletion-approval time. **Trust – Draft.**

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `uuid PK` | |
| `deletion_request_id` | `uuid UNIQUE → deletion_requests(id) ON DELETE SET NULL` | one snapshot per request |
| `user_id` | `uuid NOT NULL` | **no FK — by design**; survives the account purge |
| `full_name`, `email`, `phone`, `nid_number`, `role` | copied identity | exact values at decision time |
| `reason` | `text NOT NULL` | |
| `snapshot` | `jsonb NOT NULL` | `{ profile, kyc, deletion_request }` full `to_jsonb()` copies |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | append-only |

**RLS** — admin read only. No update/delete path exists.
**Write order** (in `admin_decide_deletion()`) — snapshot first → hide owned posts/comments (`deleted_at`) → profile → `trust_draft` → then decide the request. If any step fails, the whole transaction aborts and nothing is hidden.

---

## B12 platform_settings

**Purpose** — single-row platform configuration. Currently carries the **master registration lock**; KV expansion (`settings` table, B18) is planned.

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `boolean PK DEFAULT true` | `CHECK (id)` — exactly one row, forever |
| `registration_open` | `boolean NOT NULL DEFAULT true` | the lock itself |
| `require_identity_verification` | `boolean NOT NULL DEFAULT true` | |
| `require_admin_approval` | `boolean NOT NULL DEFAULT true` | |
| `updated_at`, `updated_by` | `timestamptz`, `uuid` | |

**Read** — everyone incl. `anon` (the lock flag must be readable pre-auth).
**Write** — only `admin_set_registration_open()` (admin-checked, writes `admin_logs`). No client UPDATE/INSERT/DELETE.
**Seed** — migration inserts `(true, true, true, true)` — lock exists from day one.

---

## B13 admin_logs

**Purpose** — append-only audit trail for every admin decision.

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `uuid PK` | |
| `admin_id` | `uuid` | **no FK — by design**; audit survives account removal |
| `action` | `text NOT NULL` | e.g. `set_registration_open`, `approve_registration`, `reject_registration`, `approve_deletion`, `reject_deletion`, `pin_post`, `change_setting` |
| `target_table`, `target_id` | `text`, `uuid` | polymorphic reference |
| `description` | `text` | |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | append-only, sorted |

**No update, no delete** — no policies, no grants for mutation. Every privileged RPC writes its line inside the same transaction as the decision.

---

## B14 profile_cards (view)

**Purpose** — the only shape ordinary members should read for other people's profiles. **No email, no phone, no moderation data.**

```sql
create view public.profile_cards with (security_invoker = true) as
select id, full_name, username, avatar_url, cover_photo_url, bio,
       country, website, role, created_at
  from public.profiles
 where deleted_at is null and status = 'approved';
```

`security_invoker = true` — the underlying RLS and column grants apply to the caller; the view adds no privilege escalation. Feed member cards join here, never against base `profiles`.

---

## B15 Post images & attachments (planned)

Not in migration v1.0.0. Spec preserved from the raw chat, aligned with the Constitution (UUID PK, FK, soft delete, RLS, audit):

**`post_images`** — `id uuid PK` · `post_id uuid → posts(id) ON DELETE CASCADE` · `storage_path text NOT NULL` · `image_url text NOT NULL` (render URL) · `image_alt text` · `display_order integer NOT NULL DEFAULT 0` · audit columns. RLS: read where post is readable; write own posts only; position updates own post only.

**`attachments`** — `id uuid PK` · `post_id uuid → posts(id) ON DELETE CASCADE` · `file_name text` · `file_url text` (signed URL source) · `file_size bigint` · `mime_type text` · `storage_path text` · audit columns. Supported: PDF, DOCX, ZIP, PPTX, TXT, Audio; Video in v2. RLS mirrors the parent post; downloads through signed URLs with 15-minute TTL.

Migration v1.1.0 delivers both plus Storage buckets (`post-images`, `post-attachments`) and backfills nothing (new feature).

---

## B16 Community extensions (planned)

**`reactions`** — `id` · `post_id → posts` · `user_id → profiles` · `reaction_type text CHECK IN ('like','love','care','haha','wow','sad','angry')` · `created_at`. One reaction per user per post per type (replaces `likes` when it lands — `likes` becomes a view or is merged; decide in that migration, not ad hoc).

**`bookmarks`** (spec name `saved_posts`) — `id` · `user_id → profiles` · `post_id → posts` · `created_at` · unique `(user_id, post_id)` partial. The raw chat listed both names; **`bookmarks` wins** — one table, one name, noted in B19.

**Tags & categories** — `tags(id, name, slug UNIQUE, created_at)` · `categories(id, name, slug UNIQUE, description, created_at)` · `post_tags(id, post_id → posts, tag_id → tags, UNIQUE(post_id, tag_id))` · `post_categories(id, post_id → posts, category_id → categories, UNIQUE(post_id, category_id))`. Many-to-many joins, FKs, no orphans.

**`reports`** — `id` · `post_id → posts` · `reported_by → profiles` · `reason text` · `status text CHECK IN ('pending','approved','rejected','resolved')` · `reviewed_by uuid` · `created_at`/`updated_at` · one *active* report per reporter per post. Admin review writes `admin_logs`.

All four ship in one migration (v1.3.0), verified by `verify:sql` + `test:schema` before apply.

---

## B17 System tables (planned)

**`activity_logs`** — `id` · `user_id → profiles ON DELETE SET NULL` · `action text` · `entity text` · `entity_id uuid` · `ip_address inet` · `device text` · `browser text` · `created_at`. Append-only. Written by triggers/RPCs — never by clients. Retention: 180 days online, then export + purge.

**`user_sessions`** — `id` · `user_id → profiles` · `device_name` · `browser` · `ip_address inet` · `login_time timestamptz` · `logout_time timestamptz` · `status text` (`active`/`ended`/`revoked`). Written on Supabase Auth events (Step 3+).

**`devices`** — `id` · `user_id → profiles` · `device_name` · `device_type` · `os` · `browser` · `last_used timestamptz` · unique `(user_id, fingerprint)` — trusted-device registry (remember-me / step-up auth groundwork).

---

## B18 settings & media_library (planned)

**`settings`** — KV for app config: `id uuid PK` · `setting_key text UNIQUE NOT NULL` · `setting_value jsonb NOT NULL` · `description text` · `updated_at` · `updated_by`. Initial keys: `site_name`, `maintenance_mode`, `default_theme`, `registration_enabled` (mirrors lock — single owner: `platform_settings` remains the lock), `comments_enabled`, `uploads_enabled`. Admin-write, public-read of non-secret keys only. Ships after Step 3 (Settings UI).

**`media_library`** — central file registry: `id uuid PK` · `uploaded_by → profiles` · `file_name text` · `file_type text` · `file_url text` · `storage_path text UNIQUE NOT NULL` · `size bigint` · `mime_type text` · `created_at`. Every Storage object gets a row; every row gets an owner; orphans (rows without Storage objects and vice versa) are detectable and reportable. Admin CMS (`14_Admin_CMS.md`) reads/lists from here.

---

## B19 Schema deviations from the raw chat

The raw chat (`004_Database_Raw_Chat.md`) proposed a greenfield schema. The implemented migration intentionally differs — this table is the honest diff. Where they disagree, **the migration wins**; this document is updated in the same change when that happens.

| # | Raw chat | Canon (migration v1.0.0) | Why |
| --- | --- | --- | --- |
| 1 | `users` table | `auth.users` (Supabase) + `profiles` 1:1 | Auth owns identity & credentials; duplicating passwords/email verification in `public` would create two sources of truth and a bypass of Supabase's rate-limiting/lockout |
| 2 | `roles` + `permissions` tables | `user_role` enum + `is_admin()` / `current_role()` RPCs | Single source of truth for the JWT era; role assignment is an admin act on `profiles.role`. Permissions matrix arrives with `05_Roles.md` v2 — if it needs tables, they come by migration, not by editing this doc |
| 3 | `posts.user_id` | `posts.author_id` | `*_id` suffix convention (`author_id`, `reported_by`, `reviewed_by`) where the role matters; `user_id` kept on `likes`/`notifications` where the user *is* the subject |
| 4 | `comment_replies` table | `comments.parent_id` self-FK | One table, one RLS policy set, one thread query; depth enforced by app (level 1 replies), not by schema bloat |
| 5 | `notifications.message` | `notifications.body` + `tone` + `read_at` | `body` mirrors web-push semantics; `tone` drives UI color semantics |
| 6 | `settings` KV table | `platform_settings` (single-row) | The lock must exist from day 1 with zero KV infrastructure; KV `settings` arrives later (B18) without touching the lock path |
| 7 | `saved_posts` + `bookmarks` (both) | `bookmarks` (when implemented) | One concept, one name — no dual tables |
| 8 | `audience` column separate from `visibility` | merged into `post_visibility` enum | Two columns encoding one rule invited drift (e.g. `visibility='private'` + `audience='all'`); one enum, one `can_view_post()` decision |
| 9 | `status` free text | `post_status` / `comment_status` / `account_status` / `deletion_status` enums | Invalid states unrepresentable |
| 10 | `is_deleted` boolean + `deleted_at` | `deleted_at` only | One flag; boolean duplicable/staleable |
| 11 | `like_count` not mentioned | `posts.like_count` / `comment_count` trigger-maintained | Feed must not `COUNT(*)` per render |
| 12 | `created_by` free-form text | `uuid default auth.uid()` | Server-stamped; unspoofable |
| 13 | `attachments`/`post_images`/`reactions`/emails etc. "Version 1" | Not in migration v1.0.0 | v1.0.0 = auth-adjacent core + feed. Media (v1.1), community extensions (v1.3) are separate gated migrations — smaller apply surface, smaller blast radius |
| 14 | `roles.priority`, `is_system`, seed rows | n/a (no roles table yet) | Re-add in the `05_Roles.md` v2 migration if needed |
| 15 | `profile_kyc.passport_file_name` naming | kept, though it may hold an NID scan | Backward-compatible column name; UI labels handle NID vs passport distinction |
| 16 | `last_login`, `email_verified` on `users` | `profiles.last_login_at`; verification via Supabase Auth | Auth owns verification state; raw chat duplicated it |

Anything not listed here is still aspirational spec, not implementation — see the ⏳ markers throughout Part B.

---

## B20 Foreign key master list

**Implemented (v1.0.0):** `profiles.id → auth.users` · `profile_kyc.profile_id → profiles` · `registration_requests.user_id → auth.users (SET NULL)` · `posts.author_id → profiles` · `comments.post_id → posts` · `comments.author_id → profiles` · `comments.parent_id → comments` · `likes.post_id → posts` · `likes.user_id → profiles` · `notifications.user_id → profiles` · `deletion_requests.user_id → profiles` · `audit_snapshots.deletion_request_id → deletion_requests (SET NULL)` · `audit_snapshots.user_id → — none (by design)` · `admin_logs.admin_id → — none (by design)`

**Planned:** `post_images.post_id → posts` · `attachments.post_id → posts` · `reactions.post_id → posts` · `reactions.user_id → profiles` · `bookmarks.user_id → profiles` · `bookmarks.post_id → posts` · `post_tags.post_id → posts` · `post_tags.tag_id → tags` · `post_categories.post_id → posts` · `post_categories.category_id → categories` · `reports.post_id → posts` · `reports.reported_by → profiles` · `activity_logs.user_id → profiles (SET NULL)` · `user_sessions.user_id → profiles` · `devices.user_id → profiles` · `media_library.uploaded_by → profiles`

---

## B21 Index master list (implemented)

| Index | Definition | Purpose |
| --- | --- | --- |
| `profiles_pkey` | `profiles (id)` | PK |
| `profiles_email_lower_key` | `UNIQUE (lower(email))` | identity lookup, case-insensitive |
| `profiles_username_lower_key` | `UNIQUE (lower(username)) WHERE username IS NOT NULL` | handle lookup |
| `profiles_role_status_idx` | `(role, status) WHERE deleted_at IS NULL` | admin queues |
| `registration_requests_email_lower_key` | `UNIQUE (lower(email))` | dedup applications |
| `registration_requests_status_idx` | `(status, created_at)` | review queue |
| `registration_requests_user_idx` | `(user_id)` | own-application lookup |
| `posts_feed_idx` | `(created_at DESC) WHERE deleted_at IS NULL AND status = 'published'` | feed pagination |
| `posts_author_idx` | `(author_id, created_at DESC) WHERE deleted_at IS NULL` | profile timeline |
| `posts_visibility_idx` | `(visibility) WHERE deleted_at IS NULL` | visibility filters |
| `comments_post_idx` | `(post_id, created_at) WHERE deleted_at IS NULL` | thread render |
| `comments_parent_idx` | `(parent_id) WHERE parent_id IS NOT NULL` | reply lookup |
| `likes_post_user_key` | `UNIQUE (post_id, user_id) WHERE deleted_at IS NULL` | one active like |
| `likes_post_idx` | `(post_id) WHERE deleted_at IS NULL` | like counts/lookups |
| `notifications_user_idx` | `(user_id, created_at DESC)` | inbox |
| `notifications_unread_idx` | `(user_id) WHERE is_read = false` | unread badge |
| `deletion_requests_one_pending_idx` | `UNIQUE (user_id) WHERE status = 'pending'` | one open request |
| `deletion_requests_status_idx` | `(status, created_at)` | admin queue |
| `audit_snapshots_user_idx` | `(user_id)` | history lookup |
| `admin_logs_admin_idx` | `(admin_id, created_at DESC)` | audit queries |

Planned additions: `posts_slug_key UNIQUE (slug)` (v1.1) · `media_library_storage_path_key UNIQUE (storage_path)` (v1.1) · `bookmarks_user_post_key` (v1.3).

---

## B22 RLS policy summary

Full SQL lives in the migration; this is the human map. `A` = admin, `O` = owner/self, `M` = any approved member, `X` = anonymous.

| Table | Policy (command) | Who | Rule |
| --- | --- | --- | --- |
| profiles | `profiles_select_own_or_admin` (SELECT) | O, A | own row or admin |
| profiles | `profiles_select_community` (SELECT) | M | status = 'approved' and not soft-deleted |
| profiles | `profiles_update_own` (UPDATE) | O | id = auth.uid(); role/status/email changes blocked by guard |
| profiles | `profiles_update_admin` / `profiles_insert_admin` (UPDATE/INSERT) | A | full control |
| profile_kyc | `profile_kyc_select_own_or_admin` (SELECT) | O, A | owner or admin |
| profile_kyc | `profile_kyc_insert_own_pending` (INSERT) | O | only while own status is 'pending' |
| profile_kyc | `profile_kyc_insert_admin` / `profile_kyc_update_admin` (INSERT/UPDATE) | A | admin-only writes |
| profile_kyc | `profile_kyc_update_own_pending` (UPDATE) | O | only while own status is 'pending' |
| registration_requests | `registration_requests_insert_open` (INSERT) | X, O | only while `registration_open()`; status='pending' |
| registration_requests | `registration_requests_select_admin` / `_select_own` (SELECT) | A, O | queue vs own application |
| posts | `posts_select_visible` (SELECT) | M | `deleted_at IS NULL AND can_view_post(…)` |
| posts | `posts_select_admin` (SELECT) | A | everything |
| posts | `posts_insert_own` (INSERT) | M | approved + owner + audience/pin/feature rules |
| posts | `posts_update_own` / `posts_update_admin` (UPDATE) | O, A | owner (audience-limited) or admin; no deletes |
| comments | `comments_select_visible` (SELECT) | M | parent post readable + status visible |
| comments | `comments_select_admin` (SELECT) | A | everything |
| comments | `comments_insert_own` (INSERT) | M | `allow_comments` on a viewable post + owner |
| comments | `comments_update_own` / `_update_admin` (UPDATE) | O, A | own content / admin moderation |
| likes | `likes_select_visible` (SELECT) | M | parent post readable |
| likes | `likes_select_admin` (SELECT) | A | |
| likes | `likes_insert_own` (INSERT) | M | `allow_reactions` on a viewable post + owner |
| likes | `likes_update_own` (UPDATE) | O | unlike only (`deleted_at`) |
| notifications | `notifications_select_own_or_admin` (SELECT) | O, A | |
| notifications | `notifications_update_own` (UPDATE) | O | only `is_read`/`read_at` |
| deletion_requests | `deletion_requests_insert_own` (INSERT) | O | approved accounts, pending only |
| deletion_requests | `deletion_requests_select_own_or_admin` (SELECT) | O, A | |
| audit_snapshots | `audit_snapshots_select_admin` (SELECT) | A | append-only |
| platform_settings | `platform_settings_select_all` (SELECT) | X, M | read lock flag |
| admin_logs | `admin_logs_select_admin` (SELECT) | A | read-only |

Behavioural proof (16/16 PGlite): lock opens/closes + blocks `auth.users` insert when closed · approval is admin-only and notifies · visibility matrix cross-role · cross-user update denial · column-grant denial · like uniqueness/undo · comment-parent validation + counters · `profile_cards` hides pending members · Trust – Draft snapshot + one-pending request.

---

## B23 RPC & function inventory

**Client-callable RPCs** (granted to `authenticated` unless noted):

| RPC | Who | Effect |
| --- | --- | --- |
| `my_profile()` | O | Full own profile row (incl. email/phone) |
| `admin_profile_detail(uuid)` | A | Full profile row for audit |
| `admin_profile_kyc(uuid)` | A | KYC row for audit |
| `admin_set_registration_open(boolean)` | A | Toggle master lock; writes `admin_logs` |
| `admin_decide_registration(uuid, boolean, text)` | A | Approve/reject application; updates request + profile; notifies; logs |
| `request_account_deletion(text)` | O (approved) | Create deletion request; set `deletion_requested`; notify admins |
| `admin_decide_deletion(uuid, boolean)` | A | Reject, or write Trust – Draft snapshot → soft-delete content → profile → `trust_draft`; logs |
| `registration_open()` | X, O | Lock flag (used by policies) |
| `can_view_post(uuid, post_visibility, post_status)` | M | Visibility matrix (used by policies) |
| `is_admin()` · `is_approved()` · `current_role()` · `current_status()` | M | RLS helper predicates |

**Internal (trigger-only, no EXECUTE grant):** `set_audit_fields()` (audit stamping) · `enforce_registration_lock()` (BEFORE INSERT on `auth.users`) · `handle_new_user()` (profile bootstrap + admin notification) · `validate_comment_parent()` · `guard_profile_update()` · `guard_comment_update()` · `guard_like_update()` · `sync_post_like_count()` · `sync_post_comment_count()` · `jwt_role()` (legacy + JSON claims tolerant role reader).

All `SECURITY DEFINER` functions pin `search_path = ''` — verified by `verify:sql`.

---

## B24 Relationship diagrams

```text
User (auth.users)
   ↓ 1:1
Profile (public.profiles)
   ↓ 1:N                         ↘
Posts (posts.author_id)           Notifications (notifications.user_id)
   ↓ 1:N        ↘ 1:N                (registration / account / deletion lifecycle)
Images (⏳)      Comments (comments.post_id)
   ↓                 ↓ self-FK parent_id
Attachments (⏳)     Replies (comments.parent_id)
                     ↓ 1:N via post
Likes (likes.post_id, likes.user_id)   →   notifications (like fan-out, future)
```

```text
Post
   ↓
Images (⏳ B15)  →  Attachments (⏳ B15)  →  Comments  →  Likes  →  Reports (⏳ B16)
```

```text
Registration (open lock)
   ↓ apply (KYC form + consent)
pending account + registration_requests
   ↓ admin review (checklist → approve/reject, ≥10-char note)
   ├── approve → profiles.status='approved' → login possible → notifications(applicant)
   └── reject  → profiles.status='rejected' → distinct login-gate message

Account deletion (Trust – Draft)
   ↓ re-auth + ≥10-char reason   → deletion_requests(pending) + status='deletion_requested'
   ↓ admin review (posts/comments/KYC + reason)
   ├── reject  → status='approved' restored + notification
   └── approve → audit_snapshots (immutable) → posts/comments soft-deleted →
                 profile status='trust_draft', deleted_at set → admin_logs
```

---

## B25 Data flow

**Registration → approval → first post:**

```text
Owner: registration lock OPEN (admin UI → platform_settings.registration_open = true, logged)
   ↓
Applicant: /register KYC form (name, email, phone, password, NID/passport + ~30s video, consent)
   ↓ client → Supabase Auth signup (step 3) / demo store (today)
   ↓ BEFORE INSERT trigger: lock open? else reject
   ↓ AFTER INSERT trigger: profile(pending, role='user') + notify all admins
   ↓
Admin: /admin/security/verification → Applicant Review (checklist) → approve
   ↓ admin_decide_registration(): request → approved, profile → approved (+approved_at/by), applicant notified, admin_logs
   ↓
User logs in → PBKDF2 (demo) / Supabase JWT (step 3) → role fetch → /feed
   ↓
User creates post (approved + own author_id) → posts INSERT passes RLS → appears in feed
```

**Engagement loop:**

```text
User A publishes post → feed query (can_view_post) renders for audience
   ↓
User B comments (allow_comments + visibility ok) → comments_post_idx lookup → INSERT
   ↓ trigger: posts.comment_count +1
   ↓ (future, 10_Comments.md) owner notified: notifications INSERT 'comment'
User B likes (allow_reactions + visibility ok) → unique partial index enforces one-active-like
   ↓ trigger: posts.like_count +1
   ↓ (future, 11_Likes.md) owner notified: notifications INSERT 'like'
```

**Account deletion:** see B11 / B24 — snapshot *before* hiding; nothing is erased.

---

## B26 Post lifecycle

```text
Create (inline composer / full editor — 07_Post_Creation.md)
   ↓
Draft  (status='draft' — visible to author + admin only; not in feed)
   ↓ publish action
Published (status='published', published_at set)
   ├── Edit → updated_at/updated_by stamped by trigger
   ├── Pin / Feature (admin only; published-only CHECK)
   ├── Archive (status='archived' — hidden from feed; author can restore)
   └── Soft delete (deleted_at) — owner can set on own post; gone from all queries
```

Status transitions (`draft → published → archived`) are app-level semantics enforced by `post_status` enum + RLS; `deleted` is orthogonal (`deleted_at`), never an enum value.

---

## B27 Future expansion tables

Not built, not migrated, reserved:

**LMS:** `courses` · `course_categories` · `lessons` · `lesson_progress` · `video_player` · `video_progress` · `quizzes` · `quiz_questions` · `quiz_answers` · `quiz_results` · `assignments` · `assignment_submissions` · `certificates`
**Commerce:** `payments` · `subscriptions` · `wallet` · `affiliate` · `coupons`
**Organisation:** `organizations` · `teams` · `kanban` · `calendar` · `tasks` · `events`
**Messaging & groups:** `chat_rooms` · `chat_members` · `messages` · `group_posts` · `group_comments` · `live_classes`
**AI:** `ai_assistant_logs`

Rules for all: UUID PK · snake_case · soft delete where user-owned · FK-enforced · RLS + at least one policy from day one · ship through a reviewed migration · update this document's Part B in the same change.

---

# Acceptance Criteria

| Criterion | Status (2026-11-14) |
| --- | --- |
| UUID architecture | ✅ Implemented + tested |
| Foreign keys enabled (no orphans) | ✅ Implemented + PGlite-verified |
| RLS on every public table | ✅ 11/11 — `verify:sql` |
| Soft delete enabled | ✅ `deleted_at` on mutable tables; no client DELETE grants |
| Audit trail enabled | ✅ `set_audit_fields()` + `admin_logs` + `audit_snapshots` |
| Indexes optimized | ✅ Partial/composite/unique sets (B21) |
| Counter integrity | ✅ Trigger-maintained, grant-locked |
| Role-based access (admin/paid/user) | ✅ enum + `is_admin()` + RLS |
| Registration lock (server-side) | ✅ `enforce_registration_lock()` |
| Migration written, parser-verified | ✅ `verify:sql` |
| Behavioural tests 16/16 | ✅ `test:schema` (PGlite) |
| Production applies ≥ v1.0.0 cleanly | 🟡 Pending — project not yet created; `supabase db push` after link |
| Post images & attachments | ⏳ v1.1.0 |
| Storage buckets (+ `kyc-private`) | ⏳ Step 2 |
| Supabase Auth wired | ⏳ Step 3 |
| Realtime inbox events | ⏳ after Step 3 |
| Roles/permissions tables (full matrix) | ⏳ with `05_Roles.md` v2 migration |
| LMS expansion | 📦 Future |

**Definition of done for any future table:** migration + `verify:sql` + `test:schema` + this doc updated + `23_Implementation_Status.md` status flipped.

---

# Related Documents

- [`RuleOfThisWev.md`](../RuleOfThisWev.md) — 🔒 owner's master rule (KYC, Trust – Draft, registration lock) — highest precedence
- [`Done/000_ChatgptWithMePlanProjectOverview.md`](000_ChatgptWithMePlanProjectOverview.md) — project map & status
- [`Done/00_Master_Project_Specification.md`](00_Master_Project_Specification.md) — vision, roles, modules
- [`Done/01_Project.md`](01_Project.md) — project identity
- [`Done/03_Authentication.md`](03_Authentication.md) — auth flows, KYC review, account states
- [`Done/05_Roles.md`](05_Roles.md) — RBAC & permission matrix (v2 will extend this document)
- [`Done/06_Facebook_Feed.md`](06_Facebook_Feed.md) · [`Done/07_Post_Creation.md`](07_Post_Creation.md) · [`Done/08_Rich_Text_Editor.md`](08_Rich_Text_Editor.md)
- [`Done/09_Visibility.md`](09_Visibility.md) — visibility matrix implemented by `can_view_post()`
- [`Done/10_Comments.md`](10_Comments.md) · [`Done/11_Likes.md`](11_Likes.md) · [`Done/12_Notifications.md`](12_Notifications.md)
- [`Done/14_Admin_CMS.md`](14_Admin_CMS.md) · [`Done/15_Student_Dashboard.md`](15_Student_Dashboard.md) · [`Done/16_User_Profile.md`](16_User_Profile.md) · [`Done/20_Future_Features.md`](20_Future_Features.md)
- [`supabase/README.md`](../../supabase/README.md) — apply/verify instructions
- [`Done/004_Database_Raw_Chat.md`](004_Database_Raw_Chat.md) — 📦 raw planning chat (historical, not a source of truth)

---

# End of Document

v1.0.0 — 2026-11-14. Doc 04 of the BTL Connect documentation series.
Next canon step: `05_Roles.md` (permission matrix), then `06_Facebook_Feed.md`.

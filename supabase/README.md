# Supabase Backend — Schema & RLS

> **Status:** 🟡 Migration written, parser-verified and behaviour-tested in PGlite; **not yet applied** to a live Supabase project.
> **Scope:** Step 1 of [`docs/Done/23_Implementation_Status.md`](../docs/Done/23_Implementation_Status.md) §6.
> **Specs:** [`docs/Done/04_Database.md`](../docs/Done/04_Database.md), [`docs/Done/05_Roles.md`](../docs/Done/05_Roles.md), [`docs/Done/09_Visibility.md`](../docs/Done/09_Visibility.md), [`docs/RuleOfThisWev.md`](../docs/RuleOfThisWev.md).

---

## 1. Files

| File | Purpose |
| --- | --- |
| `migrations/202611140001_initial_schema.sql` | Enums, tables, indexes, triggers, RPCs, RLS policies, column grants |
| `migrations/202611150001_rich_html_tripwire.sql` | Rich-HTML tripwire (XSS defence-in-depth) |
| `migrations/202611160001_registration_applicant_kind.sql` | "Who are you?" registration fields + batch registry |
| `migrations/202611160002_comments_moderation.sql` | Comment reports + admin moderation RPCs |
| `migrations/202611170001_reactions.sql` | §25–32 reaction kinds, events log, rate-limited RPCs |
| `migrations/202611180001_search.sql` | §25–32 search: FTS vectors + GIN/partial indexes, search RPCs (global/posts/comments/users/notifications/admin), `search_logs` audit |
| `../scripts/verify-sql.mjs` | Real PostgreSQL-parser + structural checks (`npm run verify:sql`) |
| `../scripts/test-schema.mjs` | Behavioural tests against in-process PostgreSQL/PGlite (`npm run test:schema`) |

There is no `config.toml` yet; run `npx supabase init` before using the CLI for the first time.

---

## 2. Apply

### Option A — Supabase CLI (recommended once a project exists)

```powershell
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push
```

### Option B — direct connection

```powershell
$env:DATABASE_URL = "postgresql://postgres:<password>@db.<project-ref>.supabase.co:5432/postgres"
psql $env:DATABASE_URL -f supabase/migrations/202611140001_initial_schema.sql
```

The migration runs inside `begin; … commit;`, so a failure leaves no partial schema.

### Verify before applying

```powershell
npm.cmd run verify:sql
npm.cmd run test:schema
```

`verify:sql` parses every statement with PostgreSQL 18's real grammar, validates each PL/pgSQL body, and checks that every `public` table has RLS enabled plus at least one policy and that every `SECURITY DEFINER` function pins `search_path`.

`test:schema` boots an in-process PostgreSQL 18 (PGlite), creates a minimal Supabase-shaped `auth` schema/roles, applies all migrations (initial → search), and then runs 49 behavioural checks as `anon`, `authenticated` and `supabase_auth_admin`:

- registration lock closes/opens, blocks `auth.users` insert and anonymous applications, and is audited;
- approval is admin-only, updates the profile and notifies the applicant;
- the docs/Done/09_Visibility.md visibility matrix, cross-user update denial, and column-grant denial;
- likes/comments enforce visibility, uniqueness, parent-thread validation and counters;
- search RPCs enforce query validation and auth, post visibility / comment status / notification owner scope, admin-only `search_logs` reads and the logged `admin_search` denial path;
- `profile_cards` hides pending members and private columns;
- deletion moves the account to Trust – Draft, writes the admin-only snapshot, and keeps one pending request per user.

PGlite is **not** a Supabase project: it does not test PostgREST, real JWTs, Storage, or project-level grants. Those still require a linked project.

`npx supabase db lint` is a good additional check once the CLI is linked.

---

## 3. What gets created

### Tables (11)

| Table | Purpose |
| --- | --- |
| `profiles` | Community profile, 1:1 with `auth.users` |
| `profile_kyc` | NID / passport / video metadata — owner + admin only |
| `registration_requests` | Admin approval queue |
| `posts` | Work-plan feed posts |
| `comments` | Threaded comments (`parent_id`) |
| `likes` | One active like per user/post |
| `notifications` | Per-user inbox |
| `deletion_requests` | Trust – Draft request queue |
| `audit_snapshots` | Immutable Trust – Draft audit record |
| `platform_settings` | Single-row master registration lock |
| `admin_logs` | Append-only admin audit trail |

Plus the `profile_cards` view — the only shape ordinary members should read for other people's profiles (no email, phone, or moderation fields).

### Search backend (migration 202611180001_search.sql)

No shadow search store — everything builds on the existing v1.1 tables (spec 13_Search §25):

**Generated columns** `search_vector tsvector` (STORED, `simple` config) on `posts` (title A / content B / excerpt C), `comments` (A), `profiles` (full_name + username A, bio B), `notifications` (title A / body B) — plus GIN indexes (partial on live rows only) and BTREE `profiles_username_idx` + partial `posts_published_recent_idx`.

| RPC | Who | Effect |
| --- | --- | --- |
| `search_posts(text, int)` | Approved member | FTS + `can_view_post()` per row; ranked `ts_rank` |
| `search_comments(text, int)` | Approved member | Visible comments only, incl. replies; hidden excluded |
| `search_users(text, int)` | Approved member | Approved members; email matched/returned only for admins |
| `search_notifications(text, int, text)` | Owner | Own inbox only; `all` / `unread` / `read` filter |
| `search_global(text, int)` | Approved member | All four sections + `took_ms`; ≤60 calls/min, admins exempt; logs one row |
| `admin_search(text, int)` | Admin | Everything incl. deleted/hidden + member email match; denial is logged, not raised (audit survives) |
| `admin_search_analytics(int)` | Admin | Totals, no-result/denied/blocked counts, top keywords, per-type map |
| `purge_search_logs(int)` | Admin | Retention purge; writes `admin_logs` |
| `validate_search_query(text)` | internal | Trim/2–100 chars/no control bytes; not PostgREST-callable |
| `record_search(...)` | internal | Append-only audit appender; not PostgREST-callable |

**`public.search_logs`** — append-only §32 audit: `search_type` (`global|posts|comments|users|notifications|admin`) × `outcome` (`ok|no_results|denied|blocked|error`) × `result_count` + `user_id` (no FK — survives the account, mirroring `admin_logs`). Clients get **no insert/update/delete grant**; only admins can SELECT (their own recent history stays in the demo client store). Rate limiting (§30) is enforced inside `search_global` against this table; blocked calls return an error payload **and** persist the log row (the same reason `set_reaction` returns `'rate_limited'` instead of raising).

**Caching (§29)** lives in the app/CDN layer — the RPCs are stateless and never share a server-side user cache.

**Known gaps (honest):** the v1.1 schema has no tags/categories tables, no `pg_trgm` (name search is `ilike` fallback on tiny tables), no `comment_replies` table (replies are `comments.parent_id`), and no notification priority/category columns (the demo client has them; the DB catches up with docs/12 v1.1).

### Enums

`user_role`, `account_status`, `post_visibility`, `post_status`, `comment_status`, `notification_tone`, `deletion_status` — all mirroring `src/types/index.ts` plus the `deletion_requested` / `trust_draft` states required by `docs/Done/000_ChatgptWithMePlanProjectOverview.md` §3.

### RPCs (call with `supabase.rpc(...)`)

| RPC | Who | Effect |
| --- | --- | --- |
| `my_profile()` | Any signed-in user | Full own profile row (email/phone included) |
| `admin_profile_detail(uuid)` | Admin | Full profile row for audit |
| `admin_profile_kyc(uuid)` | Admin | KYC row for audit |
| `admin_set_registration_open(boolean)` | Admin | Toggles the master lock; writes `admin_logs` |
| `admin_decide_registration(uuid, boolean, text)` | Admin | Approve/reject, updates profile, notifies applicant, logs |
| `request_account_deletion(text)` | Approved user | Creates request, sets `deletion_requested`, notifies admins |
| `admin_decide_deletion(uuid, boolean)` | Admin | Reject or write Trust – Draft snapshot + soft-delete |

---

## 4. Security model in brief

- **Master lock is server-side.** A `BEFORE INSERT` trigger on `auth.users` rejects signups when `platform_settings.registration_open = false`. Hiding the `/register` UI is not the enforcement.
- **No self-activation.** Every new profile starts `pending`. Only `admin_decide_registration()` can set `approved`.
- **Visibility matrix is in the database.** `can_view_post()` implements `docs/Done/09_Visibility.md`: public → everyone; private → author's own role + admin; `admin_only` → admin; `paid_students` / `users` → that role + admin. Drafts are author/admin only.
- **KYC isolation.** `profile_kyc` is readable only by its owner and admins. `profiles` select grants exclude `email`, `phone` and moderation columns; those come back only through `my_profile()` / `admin_*` RPCs.
- **No client-written counters or ranking.** `like_count` / `comment_count` are maintained by triggers; `is_pinned` / `is_featured` are not granted to clients.
- **Audit identity is server-side.** `set_audit_fields()` stamps `updated_by` / `deleted_by` from the JWT; clients cannot spoof them.
- **Never hard-delete.** Clients get no `DELETE` privileges. Account deletion writes `audit_snapshots` first, then soft-deletes the profile and its content.
- **RLS on every table.** `anon` may only read the lock flag and submit a registration application while the lock is open.

### Bootstrap the first admin

Create the user (Dashboard → Authentication, or the normal signup flow while the lock is open), apply the migration, then in the SQL editor:

```sql
update public.profiles
   set role = 'admin', status = 'approved', approved_at = now()
 where email = 'admin@besttimelearn.com';
```

Direct `postgres` sessions are trusted maintenance and bypass the profile guard, so this works without disabling RLS.

---

## 5. Deliberately deferred

| Item | Step |
| --- | --- |
| Storage buckets (passport, intro video, post media) + signed URLs | Step 2 |
| Client wiring of the search RPCs (demo `?q=` scan → `supabase.rpc`) | This module's v1.1 rollout |
| Real Supabase Auth wiring in `AuthContext` (signup → KYC → pending) | Step 3 |
| Admin moderation RPCs for pin/feature/archive | Step 7 (Admin CMS) |
| Hard purge of `auth.users` after a Trust – Draft decision | Service-role Edge Function, after step 3 |
| `activity_logs`, `media_library`, reports, tags/categories | Later modules (`docs/04`, `docs/14`) |
| Realtime publication for notifications/messages | `docs/12` |

Until step 3, the app still runs on the `localStorage` demo backend (`src/lib/demo-store.ts`); nothing here changes runtime behaviour.

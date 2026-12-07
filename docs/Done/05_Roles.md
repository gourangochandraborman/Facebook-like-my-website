# 📘 05_Roles.md

# Document Information

| Field | Value |
| --- | --- |
| **Document name** | `05_Roles.md` |
| **Document type** | RBAC & permission constitution specification |
| **Project** | BTL Connect — Connect • Learn • Share • Grow — Facebook-Style Work Plan Feed System |
| **Version** | 1.0.0 |
| **Status** | Canonical — aligned with the current canon (2026-11-14) |
| **Last updated** | 2026-11-14 (v1.0.0: distilled from the raw planning chat; aligned with `supabase/migrations/202611140001_initial_schema.sql`, `src/types/index.ts`, and the demo-mode role enforcement in `src/`) |
| **Owner** | Project owner |
| **Purpose** | পুরো Project-এর **Permission Constitution** নির্ধারণ করা — কে কোন Feature, Page, Action ব্যবহার করতে পারবে, সেটা এই Document অনুযায়ী সবখানে enforce হবে। |
| **Precedence** | `RuleOfThisWev.md` > `Done/00_Master_Project_Specification.md` > `Done/01_Project.md` > this file (≥ `04_Database.md` for storage/RLS details) |
| **Related documents** | [`RuleOfThisWev.md`](../RuleOfThisWev.md), [`Done/00_Master_Project_Specification.md`](00_Master_Project_Specification.md), [`Done/01_Project.md`](01_Project.md), [`Done/03_Authentication.md`](03_Authentication.md), [`Done/04_Database.md`](04_Database.md), [`Done/06_Facebook_Feed.md`](06_Facebook_Feed.md), [`Done/09_Visibility.md`](09_Visibility.md), [`Done/10_Comments.md`](10_Comments.md), [`Done/11_Likes.md`](11_Likes.md), [`Done/14_Admin_CMS.md`](14_Admin_CMS.md), [`Done/16_User_Profile.md`](16_User_Profile.md) |
| **Code source of truth** | `src/types/index.ts` (`Role`, `ROLE_LABEL`, `VISIBILITY_LABEL`) · `src/context/AuthContext.tsx` (`isAdmin`) · `src/components/auth/RequireAuth.tsx` (`adminOnly`) · `src/pages/CreatePost.tsx` (admin-only audience options) · `supabase/migrations/202611140001_initial_schema.sql` (`profiles.role` `user_role` enum, `can_view_post()`, `is_admin()`, `current_role()`, `is_approved()`, RLS) |
| **Historical record** | [`Done/005_Roles_Raw_Chat.md`](005_Roles_Raw_Chat.md) — the raw planning chat this document was distilled from. Preserved, not a source of truth. |

---

# Purpose

এই Document পুরো Project-এর Role Based Access Control (RBAC) নির্ধারণ করবে।

- কে কোন **Feature** ব্যবহার করতে পারবে — সবকিছু এই Document অনুযায়ী।
- কে কোন **Page** দেখতে পারবে — route guard + RLS দুটোই।
- কে কোন **Action** করতে পারবে — server-side check বাধ্যতামূলক।

**Permission ≠ UI.** Frontend শুধু UI দেখা/লুকানোর জন্য; সিদ্ধান্ত সবসময় backend/database নেয়। Frontend-এ কোনো button hidden মানে সেটা allowed — এমন নয়; সেটা শুধুই UX।

Document টি দুই ভাগে বিভক্ত:

- **Part A — RBAC Constitution** — Philosophy, Role storage, Hierarchy, Enforcement layers, Security rules — খুব কম পরিবর্তন হবে।
- **Part B — Role Specifications & Permission Matrix** — প্রতিটি Role, Visibility rules, Feature-wise matrix, Admin-exclusive areas — ভবিষ্যতে Feature বাড়লে সহজে update করা যাবে।

---

# Document Map

## Part A — RBAC Constitution

| § | Section |
| --- | --- |
| A01 | [Role Philosophy](#a01-role-philosophy) |
| A02 | [Default Roles](#a02-default-roles) |
| A03 | [Role Hierarchy](#a03-role-hierarchy) |
| A04 | [Future Roles](#a04-future-roles) |
| A05 | [Role Storage & Assignment](#a05-role-storage--assignment) |
| A06 | [Enforcement Layers (defense in depth)](#a06-enforcement-layers-defense-in-depth) |
| A07 | [Security Rules (non-negotiable)](#a07-security-rules-non-negotiable) |
| A08 | [Account States & Permissions](#a08-account-states--permissions) |
| A09 | [Permission Check Checklist](#a09-permission-check-checklist) |
| A10 | [Role at a Glance](#a10-role-at-a-glance) |

## Part B — Role Specifications & Permission Matrix

| § | Section |
| --- | --- |
| B01 | [Permission Glossary](#b01-permission-glossary) |
| B02 | [Admin](#b02-admin) |
| B03 | [Paid Student](#b03-paid-student) |
| B04 | [User](#b04-user) |
| B05 | [Guest (Future)](#b05-guest-future) |
| B06 | [Permission Matrix (canonical table)](#b06-permission-matrix-canonical-table) |
| B07 | [Visibility Rules (enforced by `can_view_post()`)](#b07-visibility-rules) |
| B08 | [Post Permissions](#b08-post-permissions) |
| B09 | [Comment Permissions](#b09-comment-permissions) |
| B10 | [Like & Reaction Permissions](#b10-like--reaction-permissions) |
| B11 | [Notification Permissions](#b11-notification-permissions) |
| B12 | [File Upload Permissions](#b12-file-upload-permissions) |
| B13 | [Dashboard Access](#b13-dashboard-access) |
| B14 | [Admin Exclusive — Routes & Actions](#b14-admin-exclusive--routes--actions) |
| B15 | [Schema deviations from the raw chat](#b15-schema-deviations-from-the-raw-chat) |
| B16 | [Security Center — Admin-only Canon](#b16-security-center--admin-only-canon) |
| B17 | [Acceptance Criteria](#b17-acceptance-criteria) |

---

# Current Implementation (2026-11-14)

| Area | Implementation |
| --- | --- |
| Runtime | **Demo mode** — roles live in the localStorage demo store; `RequireAuth` + `adminOnly` guards `/admin/*` routes in `src/App.tsx`; non-admin sees nothing (denied state, not a redirect loop) |
| Client role hook | `AuthContext` → `isAdmin = user.role === 'admin'`; used for nav items, badges, audience-selector filtering, admin route guards |
| Audience Selector | `src/pages/CreatePost.tsx` — options `admin_only` / `paid_students` / `users` carry `adminOnly: true` and are filtered out for non-admins; defense is also in RLS (post allocation in `posts_insert_own`) |
| DB (target, migration `202611140001`) | `profiles.role public.user_role NOT NULL DEFAULT 'user'`; `is_admin()` / `is_approved()` / `current_role()` / `current_status()` SECURITY DEFINER helpers; `can_view_post()` implements the visibility matrix; RLS on every table; column grants; audit triggers |
| Roles/permissions tables | ⏳ **Not implemented** — `user_role` enum is the source of truth in v1.0.0; a full `roles`/`permissions` table pair is possible in a later migration (04 §B19/§B27) but is **not required** |
| Admin actions | SECURITY DEFINER RPCs only (`admin_set_registration_open`, `admin_decide_registration`, `admin_decide_deletion`) — each admin-checked and `admin_logs`-audited |
| Migration applied live? | **No** — migration written, `verify:sql` PASS, `test:schema` 16/16 PASS (PGlite), not yet applied |

> Planned ≠ implemented. Everything marked ⏳ does not exist yet. Canon follows the migration + `src/types/index.ts` — if this document and the canon disagree, the canon wins and this document is fixed in the same change.

---

# Part A — RBAC Constitution

---

## A01 Role Philosophy

Role Based Access Control (RBAC)।

- সব User-এর permission **Role অনুযায়ী** নির্ধারিত হয় — ব্যক্তিগত flair, vip status, paid flag — কোনোটাই গণ্য নয়।
- Role ছাড়া কোনো User কোনো Protected Feature ব্যবহার করতে পারবে না।
- **Default deny.** যেটি explicitly allowed নয়, সেটি denied. "লুকানো আছে মানেই allowed" — না।
- **Least privilege.** Admin-ও সব জানতে পারে, কিন্তু audit trail থাকবেই — admin নেই কোনো "ভুলে যাওয়া" action.

---

## A02 Default Roles

তিনটি Default Role। প্রতিটি account-এ **exactly one** role — কখনো দুইটা নয়।

| Role | Label | Badge | Audience |
| --- | --- | --- | --- |
| `admin` | Admin | 👑 | Platform Owner |
| `paid_student` | Paid Student | 🎓 | Premium Member |
| `user` | User | 👤 | Free Member |

UI labels এখান থেকেই — `ROLE_LABEL` in `src/types/index.ts`. Badge rendering: Admin → brand tone, non-admin → success tone (`Feed.tsx`, `CreatePost.tsx`, `Profile.tsx`).

---

## A03 Role Hierarchy

```text
Admin          (Platform control — everything)
   ↓
Paid Student   (Premium member — same content rights as User, premium badge + future perks)
   ↓
User           (Free member — full feed, own content)
   ↓
Guest (Future) (Read-only public — not implemented)
```

Hierarchy-এ **দুটি সতর্কতা**:

1. **No permission inheritance.** Paid Student "User থেকে বেড়েছে" নয়; Admin "Paid Student থেকে বেড়েছে" নয় — প্রতিটির permission আলাদা set, B06-এ listed. Hierarchy শুধু precedence/display.
2. **Admin is not above RLS.** Admin-ও database-এ RLS-এর মধ্য দিয়ে যায় — admin = RLS policy-scoped full access (`is_admin()` branch), কখনোই RLS bypass নয়। "Database Rules Override" (raw chat) → **ভুল**; দেখুন §B15.

---

## A04 Future Roles

এখন implement নেই — যোগ করতে হলে তিনটাই লাগে: (1) enum migration (`ALTER TYPE … ADD VALUE`), (2) migration for new policies/seed, (3) এই doc-এর Part B update।

- **Guest** — anonymous read-only public access (public feed + public pages)
- **Teacher** — course authoring (with `courses` LMS)
- **Moderator** — comment/post moderation without full admin
- **Organization** — B2B workspace
- **Team Leader** — team workspace management (`teams` feature)
- **Instructor** — paid course delivery
- **Affiliate Manager**, **Support Agent** — commerce/support back-office

---

## A05 Role Storage & Assignment

- Role **একমাত্র** `profiles.role` (`public.user_role` enum) এ থাকে — `auth.users`-এ নয়, JWT claim-এ নয়, localStorage demo store-এ inherit-able value হলেও production-এ DB-ই truth.
- **Initial value:** `user` — কেউ কখনো সরাসরি `admin` বা `paid_student` নিয়ে জন্মায় না।
- **Paid Student assignment:** পেমেন্ট/অনুমোদন flow-এর মাধ্যমে admin বা system payment webhook (future) — কখনো client থেকে `paid_student` সেট করা যায় না (`guard_profile_update()` blocked করে)।
- **Admin assignment:** bootstrap — প্রথম admin-কে সরাসরি SQL/dashboard দিয়ে বানানো হয় (`supabase/README.md` §4); পরবর্তী admin promotion = admin-only RPC (future `admin_set_role()` — এখন manual SQL)।
- **Role change = audit** — প্রতিটি admin-initiated role change `admin_logs`-এ যায় (action `change_role`)।
- Demo mode (`AuthContext`): role demo account JSON-এ থাকে; `role: input.role ?? 'user'` — registration-এ কখনো `admin` হিসেবে enlist হয় না; resubmission draft-এও শুধু `user`/`paid_student` রাখা হয়।

---

## A06 Enforcement Layers (defense in depth)

একটি request তার পথে **ছয়টি gate** পার করে; যেকোনো একটি fail হলে deny:

```text
1. Route guard        RequireAuth (adminOnly) — client-side redirect/deny screen
2. Context            AuthContext.isAdmin — UI show/hide, badge, nav
3. Component filter   e.g. adminOnly options in CreatePost audience selector
4. Application check  server action/RPC called with session identity
5. Database RLS       can_view_post() matrix, owner/admin predicates, column grants
6. Trigger guards     guard_profile_update / guard_comment_update / guard_like_update
                      (ownership, role, status immutability for non-admins)
```

Rules:

- **UI hide ≠ security.** Layer 1–3 UX মাত্র।
- **RLS is the enforcement.** Layer 5 ছাড়া Layer 1–3 যাই হোক — সুবিধা নেই।
- **Guard triggers close the gaps.** Even if a grant is broadened later, a non-admin cannot self-promote to `admin`/`paid_student`, change `status`, or move ownership of a comment/like.
- Admin extra-verification = admin RPCs re-check `is_admin()` internally — কখনো "এই route আগেই guarded" ধরে নেওয়া হয় না।

---

## A07 Security Rules (non-negotiable)

1. সব Permission **backend/database থেকে validate** হবে — frontend condition কখনো সিদ্ধান্ত নেয় না।
2. Role **কখনো client-side থেকে trust করা যাবে না** — role `profiles` থেকে DB-level পড়ে (`current_role()`); JWT `role` claim-এ কখনো ভরসা নেই।
3. Frontend-এ শুধু UI Show/Hide; unauthorized request → **reject** (403-সমতুল্য)।
4. Admin permission **server দ্বারা verify** হবে — `is_admin()`, JWT নয়, user body নয়, `localStorage` নয়।
5. **Admin action extra verification** — delete/approve/lock/decide: RPC + checklist UI (Verification Center) + audit log mandatory।
6. **RLS + application দুটোই** — কখনো শুধু একটি নয়।
7. **Permission check দুইবার** — API call-এর আগে (fast fail UX) এবং database query-এর সময় (truth) — defense in depth.
8. **Account state gate** — `pending`/`rejected`/`suspended`/`deletion_requested`/`trust_draft` account কোনো content action নিতে পারবে না — `is_approved()` gate on every mutating policy (posts/comments/likes insert)।
9. **Admin cannot rewrite audit** — audit triggers stamp `auth.uid()`; admin নিজের identity spoof করতে পারে না, অন্য কারোটাও না।
10. **Least privilege grants** — column-level grants: email/phone শুধু `my_profile()`/`admin_*` RPCs দিয়ে; কখনো broad `SELECT *` দিয়ে নয়।

---

## A08 Account States & Permissions

Full state machine — see `03_Authentication.md` for the flows; this is the permission view:

| `account_status` | Can see feed? | Post? | Comment? | Like? | Admin areas? |
| --- | --- | --- | --- | --- | --- |
| `pending` | ❌ (login blocked) | ❌ | ❌ | ❌ | ❌ |
| `approved` | ✅ | ✅ (own) | ✅ | ✅ | ❌* |
| `rejected` | ❌ (login blocked) | ❌ | ❌ | ❌ | ❌ |
| `suspended` | ❌ (login blocked) | ❌ | ❌ | ❌ | ❌ |
| `deletion_requested` | ✅ (own, read-only intent) | ❌ | ❌ | ❌ | ❌ |
| `trust_draft` | ❌ (account soft-deleted) | ❌ | ❌ | ❌ | ❌ |

\* Admin area = শুধু role `admin` দিয়ে — status নয়।

Demo gate messages distinct per state (login denied with reason) — see `03_Authentication.md`.

---

## A09 Permission Check Checklist

যেকোনো নতুন feature বানানোর আগে এই checklist পার করতে হবে:

- [ ] Route আছে? → `RequireAuth` (+ `adminOnly` যদি admin-only)
- [ ] এই feature **কোন roles**? → Part B-তে row থাকাটা এখনো জরুরি কিনা verify
- [ ] Mutation? → `is_approved()` + ownership/admin predicate RLS policy; guard trigger ownership immutability
- [ ] Admin-only? → RPC-first (`admin_*`) প্রচলিত pattern; অন্য "hidden admin route" নয়
- [ ] Audience/visibility? → `can_view_post()` matrix reuse — নতুন visibility logic লেখা যাবে না, reuse করতে হবে
- [ ] Notification fan-out? → SECURITY DEFINER writer; client insert নেই
- [ ] Audit? → কে, কখন, কী — `admin_logs` (admin action) বা trigger-based audit columns
- [ ] UI affordance? → hide নয় — disable + reason tooltip (accessibility), বা permission-aware CTA
- [ ] `23_Implementation_Status.md` + এই doc (Part B) update — দুটোই, একই change-এ

---

## A10 Role at a Glance

| Capability | Admin 👑 | Paid Student 🎓 | User 👤 |
| --- | --- | --- | --- |
| Login (approved only) | ✅ | ✅ | ✅ |
| Feed (published, per audience) | ✅ সব | ✅ own-audience | ✅ own-audience |
| Post create/edit/delete own | ✅ | ✅ | ✅ |
| Post visibility choice | Public/Private + **admin_only / paid_students / users** | Public/Private | Public/Private |
| Audience Selector UI | ✅ | ❌ | ❌ |
| Pin / Feature / Archive any | ✅ | ❌ | ❌ |
| Delete **any** post | ✅ | ❌ | ❌ |
| Moderate comments (hide/remove/pin) | ✅ | ❌ | ❌ |
| Delete any comment | ✅ | ❌ | ❌ |
| Like / Unlike | ✅ | ✅ | ✅ |
| Dashboard | Admin Dashboard + CMS + Security | Student Dashboard | User Dashboard |
| User Management / Roles / Lock | ✅ | ❌ | ❌ |
| Upload (image/PDF/DOCX/ZIP) | ✅ (project rules) | ✅ | ✅ |
| Notifications | own + **admin broadcast types** | own | own |

---

# Part B — Role Specifications & Permission Matrix

Legend: ✅ = allowed · ❌ = denied · 🅰 = admin-only · 🅞 = owner-only

---

## B01 Permission Glossary

| Term | Meaning |
| --- | --- |
| Own | নিজের তৈরি resource (post/comment/like/notification) — ownership DB-verified (`author_id`/`user_id` = `auth.uid()`) |
| Any | অন্যের resource সহ সব resource |
| Own-audience | `can_view_post()` — নিজের role অনুযায়ী visible posts |
| Admin-only action | `is_admin()` verified server-side (RPC or RLS) |
| Soft delete | `deleted_at` set — hard delete কারো জন্যই নেই (04 §A08) |

---

## B02 Admin

**Identity** — Platform Owner. Default: bootstrap-created; শুধু existing admin নতুন admin promote করে (manual SQL আপাতত)।

**Badge** — 👑; feed/author badge brand tone।

**Capabilities (full list):**

- **Posts** — create, edit own, edit **any** (admin moderation path), archive own/any, restore, **pin any**, **feature any**, **delete any** (soft), set exclusive audiences (`admin_only` / `paid_students` / `users`), full visibility control
- **Audience Selector** — the only role that sees it (composer UI + RLS)
- **Comments** — create, edit own, delete own, **hide/remove any** (moderation: `status → hidden | removed`), **pin**, moderate queue
- **Likes** — like/unlike; view like analytics (future)
- **Users** — approve/reject applications (Verification Center), suspend/restore, role assignment (manual SQL for now), deletion decisions (Trust – Draft vault)
- **Registration Lock** — open/close via `/admin/security` (audit-logged)
- **CMS / Settings** — site content, platform settings, maintenance mode (future KV `settings`)
- **Security Center** — Verification Center, Applicant Review, User Audit, Trust – Draft vault, registration lock — all `/admin/security/*`
- **Audit** — `admin_logs` (append-only), `SecurityEvent` feed, `audit_snapshots` read
- **Admin notifications** — registration applications, deletion requests, security alerts

**Admin does NOT:**

- ❌ Bypass RLS or grants — admin is RLS-scoped full access, not superuser
- ❌ Spoof audit identity — triggers stamp `auth.uid()` regardless
- ❌ Hard-delete application data
- ❌ See members' KYC outside the Verification/Applicant/Trust-Vault flows (RPC-gated)
- ❌ Login without being `approved`

**Routes** — `/admin/*` — CMS, Users, Reports, Logs, Settings, Security Center (all `RequireAuth adminOnly`).

---

## B03 Paid Student

**Identity** — Premium Member। "Paid" = plan/অনুমোদিত payment — v1.0-এ manual admin assignment; automated billing → `payments`/`subscriptions` future migration।

**Capabilities:**

- **Posts** — create, edit own, delete own (soft), **Public** and **Private** (private = visible to paid_student role + admin — `can_view_post()`), archive own, restore own
- **Audience Selector** — ❌ **কখনোই নয়** — admin-only UI + RLS (post `admin_only`/`paid_students`/`users` set করতে পারবে না)
- **Comments** — create, edit/delete own, reply
- **Likes** — like/unlike
- **Uploads** — images, PDF, DOCX, ZIP (project file rules)
- **Dashboard** — Student Dashboard — My Feed, My Posts, Saved Posts, Notifications, Settings
- **Profile** — own profile edit (name/avatar/bio/etc.), role badge 🎓
- **Notifications** — own inbox

**Exclusive benefits (spec intent; ⏳ future):** premium badge ✅ (shown now), private feed lane (audience `paid_students` content from admins — ✅ enforced by `can_view_post()`), course access & certificates (📦 LMS), premium features (📦 future).

**Cannot:**

- ❌ See `/admin/*` — any admin route → denied screen
- ❌ Delete/pin/feature **any** post — including own pin/feature (published-only CHECK + admin grant)
- ❌ See admin-only or user-only audience posts
- ❌ Access KYC/audit/security tooling

---

## B04 User

**Identity** — Free Member। Application-approved, plan-less। Paid Student-এর সমতুল্য content rights — পার্থক্য শুধু **audience access** (User-audience posts + Private-own-role) এবং premium benefits।

**Capabilities:**

- **Posts** — create, edit own, delete own, **Public** and **Private** (private = visible to `user` role + admin), archive own, restore own
- **Audience Selector** — ❌ কখনোই নয়
- **Comments** — create, edit/delete own, reply
- **Likes** — like/unlike
- **Uploads** — images, PDF, DOCX, ZIP
- **Dashboard** — User Dashboard — My Feed, My Posts, Saved Posts, Notifications, Settings
- **Profile** — own profile edit; role badge 👤

**Cannot:**

- ❌ See `paid_students`/`admin_only` audience posts (admin-only, or paid-students-only)
- ❌ Anything Paid Student/Admin exclusive — same denied matrix as B03

---

## B05 Guest (Future)

**Not implemented.** Anonymous visitors today:

- ❌ See **nothing** except: the landing page, the public `/application-status` lookup (ID + phone, docs-free), and the open/closed registration state
- ❌ Cannot login, feed, post, comment, like — `is_approved()` false for anonymous

**Future Guest spec** — read-only: public pages, public feed (optional owner-gated toggle), no post/comment/like/notification; separate `guest` value in `user_role` (enum migration) + public-read policy for published+public posts; no profile write paths.

---

## B06 Permission Matrix (canonical table)

| Feature / Action | Admin 👑 | Paid Student 🎓 | User 👤 | Enforcement |
| --- | :--: | :--: | :--: | --- |
| Login (approved only) | ✅ | ✅ | ✅ | `03_Authentication` + `is_approved()` |
| Create post | ✅ | ✅ | ✅ | RLS `posts_insert_own` + `is_approved()` |
| Edit **own** post | ✅ | ✅ | ✅ | `posts_update_own` + ownership |
| Delete **own** post (soft) | ✅ | ✅ | ✅ | `posts_update_own` → `deleted_at` |
| Delete **any** post | ✅ | ❌ | ❌ | `posts_update_admin` |
| Pin / Feature post | ✅ (any) | ❌ | ❌ | admin grant + published-only CHECK + `guard` |
| Archive / Restore own | ✅ | ✅ | ✅ | own update (status column) |
| Archive / Restore **any** | ✅ | ❌ | ❌ | `posts_update_admin` |
| Public post | ✅ | ✅ | ✅ | `posts_insert_own` |
| Private post | ✅ | ✅ | ✅ | `posts_insert_own` — semantics: own-role audience |
| `admin_only` / `paid_students` / `users` visibility | ✅ | ❌ | ❌ | policy + grant excludes those visibility values for non-admins |
| Audience Selector (UI) | ✅ | ❌ | ❌ | `CreatePost.tsx` `adminOnly` filter + RLS |
| Upload images | ✅ | ✅ | ✅ | Storage buckets (Step 2) — policy mirrors post ownership |
| Upload files (PDF/DOCX/ZIP) | ✅ | ✅ | ✅ | Step 2 |
| Comment | ✅ | ✅ | ✅ | `comments_insert_own` + `allow_comments` + viewable post |
| Reply | ✅ | ✅ | ✅ | same, `parent_id` same-post enforced by trigger |
| Edit/Delete own comment | ✅ | ✅ | ✅ | `comments_update_own` + guard |
| Delete/Hide/Pin comment (moderate) | ✅ | ❌ | ❌ | `comments_update_admin` + `guard_comment_update` |
| Like / Unlike | ✅ | ✅ | ✅ | `likes_insert_own` + `likes_update_own` (unlike) + partial-unique index |
| Notifications — own inbox | ✅ | ✅ | ✅ | `notifications_select_own_or_admin` |
| Notifications — admin broadcasts/types (registration, deletion, security) | ✅ | ❌ | ❌ | writers are SECURITY DEFINER admin flows |
| Admin Dashboard (CMS, Users, Reports, Logs, Settings) | ✅ | ❌ | ❌ | `RequireAuth adminOnly` + service gates |
| Student Dashboard | ✅ (any) | ✅ | ❌ | role routing + guard |
| User Dashboard | ✅ (any) | ✅ | ✅ | role routing + guard |
| Saved/Bookmarked posts | ✅ | ✅ | ✅ | `bookmarks` table — ⏳ planned (04 §B16) |
| Security Center (`/admin/security/*`) | ✅ | ❌ | ❌ | `RequireAuth adminOnly` + RPCs |
| Trust – Draft vault + User Audit | ✅ | ❌ | ❌ | same |
| Registration Lock toggle | ✅ | ❌ | ❌ | `admin_set_registration_open()` RPC |
| Approve/reject applications | ✅ | ❌ | ❌ | `admin_decide_registration()` RPC |
| Account deletion decisions | ✅ | ❌ | ❌ | `admin_decide_deletion()` RPC |
| `/settings` — own profile & security settings | ✅ | ✅ | ✅ | `RequireAuth` (no adminOnly) |
| Admin app settings (site/maintenance/upload flags) | ✅ | ❌ | ❌ | admin-only (future KV, `platform_settings` today) |
| View `admin_logs` | ✅ | ❌ | ❌ | RLS admin-only read |

Rules:

- Paid Student এবং User content-wise same — পার্থক্য শুধু **audience read access** + premium benefits (B03)।
- Every ✅ implies approval + live session; every admin-only action additionally implies `is_admin()` at the DB/RPC layer.

---

## B07 Visibility Rules

Canon lives in `can_view_post()` — `09_Visibility.md` owns the full spec; reproduced here for roles:

| Caller ↓ / Post visibility → | `public` | `private` | `admin_only` | `paid_students` | `users` |
| --- | :--: | :--: | :--: | :--: | :--: |
| Author (own post) | ✅ | ✅ | ✅ | ✅ | ✅ |
| Admin | ✅ | ✅ | ✅ | ✅ | ✅ |
| Approved Paid Student | ✅ | ✅ (paid_student author's private) | ❌ | ✅ | ❌ |
| Approved User | ✅ | ✅ (user author's private) | ❌ | ❌ | ✅ |
| Pending/Rejected/Suspended/Trust-Draft | ❌ | ❌ | ❌ | ❌ | ❌ |
| Anonymous / Guest (future) | 📦 future | ❌ | ❌ | ❌ | ❌ |

- Private semantics: **same role as the author** (+ admin). A paid_student's private post is visible to paid_students; a user's private post to users. Private কখনোই "সবাই" নয়। (Admin own private post = visible to admins only — যেহেতু author role = admin.)
- Drafts/archived = author + admin only, always.
- Audience Selector = admin only. Paid Student/User **কখনো** `paid_students`/`users`/`admin_only` audience বসাতে পারবে না — UI-তে option নেই, RLS-এ reject।

---

## B08 Post Permissions

| Action | Admin | Paid Student | User | Implementation |
| --- | :--: | :--: | :--: | --- |
| Create | ✅ | ✅ | ✅ | client → RLS `posts_insert_own` (`is_approved()` + own author_id) |
| Read (per visibility) | ✅ all | ✅ own audience | ✅ own audience | `posts_select_visible` + `can_view_post()` |
| Update content own | ✅ | ✅ | ✅ | `posts_update_own` (grant: title/slug/content/excerpt/visibility/status/allow_*) |
| Update content any | ✅ | ❌ | ❌ | `posts_update_admin` |
| Soft-delete own | ✅ | ✅ | ✅ | grant `deleted_at` (owner) |
| Soft-delete any | ✅ | ❌ | ❌ | `posts_update_admin` |
| Pin / Feature | ✅ any | ❌ | ❌ | no grant for these columns — admin RPCs/migration only; published-only CHECK |
| Archive / Restore | ✅ any | ✅ own | ✅ own | status column (published/archived); CHECK enforces pin/feature only when published |
| Audience escalation attempt | n/a | ❌ rejected | ❌ rejected | policy `with check` denies audience values for non-admins |

---

## B09 Comment Permissions

| Action | Admin | Paid Student | User | Implementation |
| --- | :--: | :--: | :--: | --- |
| Create comment/reply | ✅ | ✅ | ✅ | `comments_insert_own` — post `allow_comments` + viewer can see post |
| Edit own | ✅ | ✅ | ✅ | `comments_update_own` |
| Delete own | ✅ | ✅ | ✅ | grant `deleted_at` (owner path) |
| Delete/hide/pin **any** (moderation) | ✅ | ❌ | ❌ | `comments_update_admin`; `guard_comment_update()` keeps `status` change admin-only |
| Edit **any** (moderation edits) | ✅ | ❌ | ❌ | `comments_update_admin` |
| See hidden/removed comments | ✅ | ❌ | ❌ | `comments_select_admin`; members see `status='visible'` only |
| Reply threading | ✅ | ✅ | ✅ | `parent_id` same-post enforced by `validate_comment_parent()` |

Comment counter (`posts.comment_count`) counts only visible, non-deleted rows — maintained by trigger.

---

## B10 Like & Reaction Permissions

| Action | Admin | Paid Student | User | Implementation |
| --- | :--: | :--: | :--: | --- |
| Like | ✅ | ✅ | ✅ | `likes_insert_own` — post `allow_reactions` + viewable post; one active like per user/post (unique partial index) |
| Unlike (soft) | ✅ | ✅ | ✅ | `likes_update_own` → `deleted_at`; re-like after unlike allowed (delete flag cycle) — but removed like can never be "restored" (`guard_like_update()`) |
| View who liked | ✅ (query) | ✅ (query) | ✅ (query) | `likes_select_visible` — same visibility as the post |
| Like analytics | ✅ (future) | ❌ | ❌ | future RPC |
| Reactions (Love/Haha/…) | 📦 future | 📦 future | 📦 future | `reactions` table planned (04 §B16) — same one-active-per-type rule |

Unlike ≠ restore: a soft-deleted like is dead; a fresh like inserts a **new row**.

---

## B11 Notification Permissions

| Type | Admin | Paid Student | User |
| --- | :--: | :--: | :--: |
| Own inbox (read, mark read) | ✅ | ✅ | ✅ |
| `registration` — new application alert | ✅ | ❌ | ❌ |
| `account` — approval/rejection result | ✅ (own decision notices) | ✅ (applicant) | ✅ (applicant) |
| `deletion` — deletion request alert | ✅ | ❌ | ❌ |
| `system` / `admin_notice` / `course_update` | ✅ (send + receive) | ✅ receive | ✅ receive |

- Inbox rows শুধু SECURITY DEFINER functions থেকে লেখে — client INSERT **কখনোই নয়**।
- Client only toggles `is_read`/`read_at` on own rows — column grant enforces.
- Admin ❤️ reading others' inbox: নীতি — admin role `notifications_select_own_or_admin` দিয়ে যেকোনো inbox read করতে পারে; **ব্যবহার silently নয়** — এই access audit-ট্রেসের অংশ (visible in `admin_logs`/UI per future work)। Customer privacy: KYC নয়, notifications।

---

## B12 File Upload Permissions

**Current:** demo mode — uploads are simulated (file name only); nothing leaves the browser. **Target:** Supabase Storage (Step 2) with signed URLs; Storage policies mirror post ownership/RLS.

| Type | Admin | Paid Student | User | Where |
| --- | :--: | :--: | :--: | --- |
| Images (webp) | ✅ | ✅ | ✅ | post/avatar/cover — owner paths |
| PDF | ✅ | ✅ | ✅ | attachments (B16-planned) |
| DOCX / ZIP / PPTX / TXT | ✅ | ✅ | ✅ | attachments (planned) |
| Audio / Video | ✅ | ✅ | ✅ | attachments/LMS (future) |
| KYC documents | admin read only | owner upload (pending-only) | owner upload (pending-only) | `profile_kyc` + `kyc-private` bucket |
| Executables / scripts | ❌ | ❌ | ❌ | rejected by content-type + AV scan (future) |

Limits (size, count) — **TBD in v1.1** (Storage step): enforced bucket-side + client pre-check. Admin "unlimited" stays bounded by project quota, never truly unbounded.

---

## B13 Dashboard Access

| Dashboard | Admin | Paid Student | User | Route area |
| --- | :--: | :--: | :--: | --- |
| Admin Dashboard (stats) | ✅ | ❌ | ❌ | `/admin` |
| User Management | ✅ | ❌ | ❌ | `/admin/users` |
| Verification Center / Applicant Review | ✅ | ❌ | ❌ | `/admin/security/verification`, `/admin/security/verification/:requestId` |
| Trust – Draft vault (`/admin/security/trust-vault`) | ✅ | ❌ | ❌ | |
| User Audit (`/admin/security/user-audit`) | ✅ | ❌ | ❌ | |
| Registration Lock (`/admin/security`) | ✅ | ❌ | ❌ | |
| CMS (content/modules/media) | ✅ | ❌ | ❌ | `/admin/cms/*` |
| Reports / Logs | ✅ | ❌ | ❌ | `/admin/reports`, `/admin/logs` (or in-CMS) |
| Settings (platform) | ✅ | ❌ | ❌ | `/admin/settings` |
| Student Dashboard | ✅ (any) | ✅ | ❌ | student area |
| User Dashboard | ✅ (any) | ✅ | ✅ | user area |
| Own settings (`/settings`, profile, password, delete-account) | ✅ | ✅ | ✅ | member routes — `RequireAuth`, not adminOnly |

Role-routed after login: admin → `/admin`, members → `/feed` (current implementation) — exact member dashboard path per `15_Student_Dashboard.md` / `16_User_Profile.md`. UI sidebar/nav renders role-filtered items via `isAdmin` (see `AppShell.tsx`).

---

## B14 Admin Exclusive — Routes & Actions

Every row below = `RequireAuth adminOnly` route **and** server-side `is_admin()`/RPC re-verification **and** `admin_logs`/SecurityEvent where noted:

| Exclusive area | Route | Action → audit |
| --- | --- | --- |
| Registration Lock | `/admin/security` | `registration_open` toggle → `admin_logs.set_registration_open` + `SecurityEvent` |
| Verification Center | `/admin/security/verification` | list/filter applications; masked phone |
| Applicant Review | `/admin/security/verification/:requestId` | checklist → approve/reject (≥10-char reason) → `admin_decide_registration()` → applicant notification + `admin_logs` + `SecurityEvent` |
| Trust – Draft Vault | `/admin/security/trust-vault` | ≥10-char note; approve/reject deletion → `admin_decide_deletion()` → snapshot + soft-delete + `admin_logs` |
| User Audit | `/admin/security/user-audit` | read snapshot/audit views (`admin_profile_detail`, `admin_profile_kyc`) |
| Users list | `/admin/security/…` / Users | role badges, status filter, suspend (future action) |
| CMS | `/admin/cms/*` | modules/pages/media/comments moderation |
| Reports / Logs | `/admin/reports`, logs | content & security reports; audit trail |
| Settings | `/admin/settings` | site settings (maintenance/registration/uploads toggles) |
| Notifications center | admin send | `admin_notice` broadcast (future composer) |

Non-admin hitting any `/admin/*` route → `RequireAuth` denied screen (current implementation) — **no information leakage** (no data fetched).

---

## B15 Schema deviations from the raw chat

Raw chat (`005_Roles_Raw_Chat.md`) proposed greenfield RBAC; the canon differs. **Canon wins** (migration v1.0.0); full honest diff mirrors `04_Database.md` §B19:

| # | Raw chat | Canon | Why |
| --- | --- | --- | --- |
| 1 | `roles` table (`priority`, `is_system`, seeds) + `permissions` table | `user_role` enum on `profiles.role` + `is_admin()` / `current_role()` / `is_approved()` | Single source of truth, no joins in RLS hot paths, no privilege-escalation via permissions table in v1.0.0; v2 permission matrix can introduce tables later **by migration** |
| 2 | "Database Rules Override করতে পারবে" (Admin) | **No RLS bypass for anyone, ever** | Supabase canon: policies are the boundary; admin = `is_admin()` branch inside policies; service_role only in trusted server jobs (never client) |
| 3 | Role table with `Guest` seeded | Guest unimplemented; anonymous sees nothing (except public landing + application-status) | Login gate + `is_approved()` false = no access; guest = future enum value + policies |
| 4 | Permissions as rows (`create_post`, `manage_users`…) | Permission matrix enforced in **code paths + RLS + RPCs**, not rows | No `permissions` table in v1.0.0 — avoids half-wired matrix drift; if adopted later, single migration + Part B update here |
| 5 | "Manage Database (Backend)" | No such permission exists at client level at all | Database admin = Supabase dashboard/SQL, outside app roles entirely |
| 6 | Paid Student "Course Access, Certificates" as current capability | ⏳ future (LMS) | Not built; premium badge + audience perks shown now |
| 7 | Settings ✅ for Paid Student & User | `/settings` own-account only; **admin app settings = admin-only** | Raw matrix conflated two settings surfaces — split explicitly (B13) |
| 8 | Audience selector options "Only Admin / Paid Students / Users / Public" | same names, stored as `post_visibility` enum values `admin_only`/`paid_students`/`users`/`public` (+ `private` own-role) | One implementation, two labels (UI `VISIBILITY_LABEL`) |
| 9 | Freeze on `delete own post` "any rules" | soft delete only, forever | 04 §A08 constitution |
| 10 | "Role কখনো client side থেকে trust করা যাবে না" | **kept** — and strengthened: `guard_*` triggers + `btl.allow_profile_status_change` flag | see A07 |

---

## B16 Security Center — Admin-only Canon

Security Center routes আর features — সব Admin-only, সব audit-logged (`RuleOfThisWev.md` অনুসারে):

- **Registration lock** — `/admin/security` — UI toggle backed by `platform_settings.registration_open`; **server-side enforcement** via `enforce_registration_lock()` (`BEFORE INSERT` on `auth.users`) — UI hide is never enforcement.
- **Verification Center** — masked phone + doc-type filter; counts (pending/approved/rejected/suspended).
- **Applicant Review** — full KYC + consent timestamp; checklist (document, face, details, consent); approve/reject with ≥10-char reason; decisions = `admin_decide_registration()` → `admin_logs` + `SecurityEvent` + applicant notification.
- **Trust – Draft Vault** — deletion-requested accounts: view snapshot, posts/comments counts, ≥10-char review note; approve → snapshot (`audit_snapshots`) + soft-delete content → `trust_draft`; reject → account restored.
- **User Audit** — read-only detail of any account (`admin_profile_detail` / `admin_profile_kyc`); every read is inherently admin-scoped; no mutations from this screen.

Client-side `isAdmin` gates are UX; **every screen re-verifies via RPC** — no client-only "admin mode" exists.

---

## B17 Acceptance Criteria

| Criterion | Status (2026-11-14) |
| --- | --- |
| Three default roles present (`admin`, `paid_student`, `user`) | ✅ enum + demo store + `ROLE_LABEL` |
| Exactly one role per account | ✅ `profiles.role NOT NULL`, no multi-role construct |
| New accounts start `user` | ✅ `handle_new_user()` + demo register default |
| Role never trusted from client | ✅ DB-level reads (`current_role()`/policies); demo `AuthContext` is demo-only |
| Route guard + admin-only areas | ✅ `RequireAuth adminOnly` on `/admin/*` (`App.tsx`) |
| Audience Selector admin-only | ✅ `CreatePost.tsx` `adminOnly` option filter + RLS (demo filter + migration policy) |
| Private post semantics (same role + admin) | ✅ `can_view_post()` (PGlite cross-role checks) |
| Unapproved accounts cannot post/comment/like | ✅ RLS `is_approved()` predicates + login gate |
| Admin cannot rewrite audit identity | ✅ triggers stamp `auth.uid()`; no client grant for `*_by`/counters |
| Admin decisions audited | ✅ `admin_decide_*`/`admin_set_registration_open` write `admin_logs` + `SecurityEvent` |
| Dashboard routing by role | ✅ admin → `/admin`, members → `/feed` (demo); member dashboards per `15_Student_Dashboard.md` |
| Defence in depth (UI + RLS + triggers) | ✅ all three layers present in current code + migration |
| Admin has **no** RLS bypass | ✅ documented — B15 #2 |
| Full permission matrix tables (roles/permissions) | ⏳ future migration (04 §B19) — enum stays source of truth until then |
| Guest role | 📦 future |
| Paid-student course/certificate perks | 📦 future (LMS) |
| Automated paid_student assignment (billing) | 📦 future (payments) |

---

# Related Documents

- [`RuleOfThisWev.md`](../RuleOfThisWev.md) — 🔒 owner's master rule (KYC, Trust – Draft, registration lock)
- [`Done/03_Authentication.md`](03_Authentication.md) — login gate, verification flows, account states
- [`Done/04_Database.md`](04_Database.md) — schema canon (enums, RLS, `can_view_post()`, guard triggers)
- [`Done/09_Visibility.md`](09_Visibility.md) — visibility matrix spec (implemented by `can_view_post()`)
- [`Done/06_Facebook_Feed.md`](06_Facebook_Feed.md) · [`Done/07_Post_Creation.md`](07_Post_Creation.md) · [`Done/08_Rich_Text_Editor.md`](08_Rich_Text_Editor.md)
- [`Done/10_Comments.md`](10_Comments.md) · [`Done/11_Likes.md`](11_Likes.md) · [`Done/12_Notifications.md`](12_Notifications.md)
- [`Done/14_Admin_CMS.md`](14_Admin_CMS.md) — admin areas this role unlocks
- [`Done/15_Student_Dashboard.md`](15_Student_Dashboard.md) · [`Done/16_User_Profile.md`](16_User_Profile.md)
- [`Done/005_Roles_Raw_Chat.md`](005_Roles_Raw_Chat.md) — 📦 raw planning chat (historical, not a source of truth)

---

# End of Document

v1.0.0 — 2026-11-14. Doc 05 of the BTL Connect documentation series.
Next canon step: `06_Facebook_Feed.md` (feed layout & post card), then apply the migration (`supabase db push`) to make this enforcement real in production.

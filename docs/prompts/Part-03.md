# Part 03 — Admin Panel and CMS

> **Status:** 🟢 Implemented in the **demo build** (2026-11-15) — localStorage demo mode; **production claim pending** (Supabase migration v1.1 not applied)
> **Prompt name:** Prompt 12
> **Depends on:** Part 01, Part 02

---

## 1. Scope

- ✅ Admin panel
- ✅ CMS
- ✅ Moderation
- ✅ Analytics
- ✅ Logs

---

## 2. Read first

- [`../14_Admin_CMS.md`](../Done/14_Admin_CMS.md)
- [`../05_Roles.md`](../Done/05_Roles.md)
- [`../RuleOfThisWev.md`](../RuleOfThisWev.md)
- [`../09_Visibility.md`](../Done/09_Visibility.md)
- [`../18_Testing.md`](../Done/18_Testing.md)

---

## 3. Deliverables

1. ✅ Admin dashboard with statistics cards. — `/admin` (4 stat cards: total accounts / approved / pending / total posts, real records)
2. ✅ User management: view, approve, reject, suspend, reactivate. — `/admin` + Verification Center (approve/reject with mandatory checklist) + **suspend confirmation modal** (new, 2026-11-15); suspend/reactivate both audit-logged
3. 🟡 KYC review screens with private file access. — `/admin/security/verification/:requestId` (admin-only, masked NID elsewhere; files are metadata-only in demo, no public URLs). Real private bucket + signed URLs ⏳ (migration v1.1)
4. ✅ Content moderation: posts, comments, reports. — pin/feature/archive/soft-delete+restore on posts (feed ⋮ menu, audit-logged), comment delete anywhere (admin), **`/admin/reports` — report queue with resolve/dismiss + required ≥10-char audit note** (new, 2026-11-15)
5. ✅ Media library and storage tracking. — **`/admin/media`** (new, 2026-11-15): all uploaded images/attachments with sizes, storage-quota gauge (~4.2 MB demo), per-item remove with confirmation + audit log (hard delete, intentional)
6. ✅ Categories, tags and settings management. — **`/admin/cms`** (new, 2026-11-15): bulk tag rename/delete, category rename/delete (built-in spec §12 read-only), custom category registry, platform toggles (admin announce broadcast · comment notifications) — all audit-logged
7. ✅ Activity logs and audit trail. — `/admin/security/audit` (+ per-user audit at `/admin/users/:userId/audit`); all new admin actions write `SecurityEvent` (`report_resolved`/`report_dismissed`, `tag_renamed`/`tag_removed`, `category_*`, `media_removed`, `setting_changed`)
8. ✅ Analytics with real data. — **`/admin/analytics`** (new, 2026-11-15): stat cards (users/posts/likes/comments/open reports/storage), 14-day posts bar chart, role & visibility distribution, top tags/categories, engagement averages — computed live from stores, zero placeholders
9. ✅ Trust – Draft queue and deletion request review. — `/admin/security/trust-vault` (exists)
10. 🟡 Server-side admin authorization on every action. — **Not possible in demo mode**: `RequireAuth adminOnly` + client role guard + RLS/policies written & PGlite-tested, but **migration not applied**; no live APIs yet. Demo enforcement is client-side only — documented, not hidden.

---

## 4. Out of scope

- Custom enterprise roles.
- AI moderation.
- Billing administration.

---

## 5. Acceptance criteria

- [x] Only Admin can access admin routes and APIs. — `RequireAuth adminOnly` on every `/admin*` route; non-admin redirect verified (`scripts/smoke-admin.mjs` step 6). APIs: none live yet (demo); RLS written + PGlite-tested, migration unapplied
- [x] Every moderation/security action is audit-logged. — `SecurityEvent`: report resolve/dismiss · tag/category rename/remove · media remove · setting change · pin/feature/archive/delete/restore · suspend/reactivate · registration gate — no unlogged admin action remains
- [x] KYC files are never publicly accessible. — Demo: metadata-only, admin-only review screens, masked NID everywhere else; real private bucket + signed URLs ⏳ (v1.1)
- [x] Destructive actions require confirmation. — Modals for: account suspension (new), registration close, application reject, Trust-Draft deletion, post soft-delete, media removal (new), bulk tag/category deletion (new)
- [x] Soft delete and restore work where applicable. — Posts: soft delete + admin restore (🗑 Deleted filter). Media removal is intentionally hard delete with explicit warning (no restore — documented)
- [x] Statistics use real records, not placeholders. — `/admin/analytics` computed live from post/comment/account/report stores; `/admin` stat cards likewise; zero hardcoded numbers
- [x] Non-admin direct API calls are rejected. — No live APIs exist in demo; client-side role guard in place; non-admin redirect tested (`smoke-admin.mjs` 13/13). Server-side rejection arrives with the applied migration + real-JWT RLS tests

### Evidence (2026-11-15)

- `scripts/smoke-admin.mjs` — **13/13 PASS** (reports resolve flow · analytics renders · media library + quota gauge · CMS tag rename bulk-updates store · settings toggle round-trip in `btl.settings` · non-admin redirect · 0 console errors)
- Full suite regression — `smoke.mjs` · `smoke-flows.mjs` · `smoke-comments.mjs` · `smoke-search.mjs` · `smoke-manage.mjs` · `smoke-announce.mjs` · `smoke-trustdraft.mjs` · `smoke-media.mjs` (12/12) · `test:schema` 16/16 · build ✅ · lint ✅ (0 errors)
- Demo-only mode persists; data is browser-local

---

# End of Document

# Feature Index — Spec, Status and Next Action

> **Document type:** Feature register
> **Last updated:** 2026-11-14
> **Status source:** [`../23_Implementation_Status.md`](../Done/23_Implementation_Status.md)

---

## 1. How to read this table

| Symbol | Meaning |
| --- | --- |
| ✅ | Implemented in the current demo build |
| 🟡 | Partially implemented |
| ⏳ | Documented but not implemented |
| 📦 | Historical plan only |

**Rule:** documented ≠ implemented. Verify in code/tests before claiming a feature works.

---

## 2. Feature register

| Feature | Spec | Build | Notes |
| --- | --- | --- | --- |
| Master registration lock | [`../RuleOfThisWev.md`](../RuleOfThisWev.md) | ✅ | Admin toggle + modal + blocked registration |
| Registration + KYC form | [`../03_Authentication.md`](../Done/03_Authentication.md) | ✅ | File metadata only; no real upload |
| Manual admin approval | [`../RuleOfThisWev.md`](../RuleOfThisWev.md) | ✅ | Approve/reject with note |
| Suspend/reactivate users | [`../14_Admin_CMS.md`](../Done/14_Admin_CMS.md) | ✅ | Admin panel |
| Login/session | [`../03_Authentication.md`](../Done/03_Authentication.md) | ✅ | Local PBKDF2 + localStorage session |
| Role guards | [`../05_Roles.md`](../Done/05_Roles.md) | ✅ | Admin route + auth guard |
| Facebook-style feed | [`../06_Facebook_Feed.md`](../Done/06_Facebook_Feed.md) | ✅ | Demo posts, filters, sorting, infinite scroll, skeletons, report/edit/delete/hide/pin/feature, save, responsive 4-viewport verified, admin announce broadcast |
| Create post | [`../07_Post_Creation.md`](../Done/07_Post_Creation.md) | 🟡 | `/create` works: title/body validation (+ counters + autoFocus), visibility + admin audience, **Category combobox**, **tags chips**, **templates**, **draft autosave+recovery**, **preview modal**, **emoji picker**; **media upload** (drag-drop/paste · sniff · compress · 10 images/5 attachments · preview grid · reorder/remove); **`?edit=` edit mode**; admin announce broadcast; rich text ⏳ |
| Visibility engine | [`../09_Visibility.md`](../Done/09_Visibility.md) | 🟡 | Basic filters; no RLS |
| Likes | [`../11_Likes.md`](../Done/11_Likes.md) | ✅ | §09–38 demo: 6 reactions + picker + who-reacted modal (posts & comments), comment save, unique-view counter, seeded-everything-attributed or gone (owner call), §34 idempotent notifications, cross-tab sync, admin moderation; live rollout = v1.1 |
| Comments | [`../10_Comments.md`](../Done/10_Comments.md) | ✅ | Demo: seed comments, add/delete (owner/admin), count sync; see `scripts/smoke-comments.mjs` |
| Notifications | [`../12_Notifications.md`](../Done/12_Notifications.md) | 🟡 | Demo: in-app list + comment→author notification (comment হলে পোস্ট owner-কে notify); mark-read; no Supabase Realtime yet |
| Saved posts | [`../15_Student_Dashboard.md`](../Done/15_Student_Dashboard.md) | ✅ | Demo: save/unsave anywhere, `/saved` lists them, count in feed sidebar; see `scripts/smoke-comments.mjs` |
| Search | [`../13_Search.md`](../Done/13_Search.md) | 🟡 | Demo: client-side feed filter via `?q=` + comment match badge; Topbar **global search** — grouped Posts/Comments/Tags/Categories/Members/Notifications, visibility-aware, `<mark>` highlight, visibility+category badges, **filter chips (count + disabled zero) + «ফিল্টার মুছো»**, min-2-char hint + maxLength 100, exact-phrase/overlap+recency ranking (title-weighted), per-user private history (cap 12, **× delete**, clear-all), **«সাম্প্রতিক পোস্ট» suggestions**, debounced loading/error+retry, aria-live count, `/` shortcut, keyboard nav; **mobile full-screen overlay**; single-instance `matchMedia` gate (desktop/mobile never both mounted). **No FTS/caching/audit/server ranking — not production-ready.** `scripts/smoke-search.mjs` ✔, `scripts/smoke-search-global.mjs` 22/22 |
| Rich text editor | [`../08_Rich_Text_Editor.md`](../Done/08_Rich_Text_Editor.md) | ⏳ | Not built |
| Profile | [`../16_User_Profile.md`](../Done/16_User_Profile.md) | ✅ | View + verification info |
| Trust – Draft deletion | [`../RuleOfThisWev.md`](../RuleOfThisWev.md) | ✅ | Request → audit → snapshot |
| Admin CMS | [`../14_Admin_CMS.md`](../Done/14_Admin_CMS.md) | 🟡 | Approvals/suspension/Trust – Draft only |
| Student dashboard | [`../15_Student_Dashboard.md`](../Done/15_Student_Dashboard.md) | ⏳ | Feed acts as partial dashboard |
| Courses/LMS | [`../20_Future_Features.md`](../Done/20_Future_Features.md) | ⏳ | Not built |
| Supabase backend | [`../04_Database.md`](../Done/04_Database.md) | 🟡 | Client ready; schema + RLS migration written, parser-verified and PGlite behaviour-tested, not applied |
| Real file storage | [`../07_Post_Creation.md`](../Done/07_Post_Creation.md) | ⏳ | Metadata only |
| Realtime | [`../12_Notifications.md`](../Done/12_Notifications.md) | ⏳ | Not built |
| Testing/QA | [`../18_Testing.md`](../Done/18_Testing.md) | 🟡 | Puppeteer smoke tests (+ `smoke-comments.mjs` for comments/save) |
| Deployment | [`../19_Deployment.md`](../Done/19_Deployment.md) | ⏳ | Not deployed |

---

## 3. Next actions

1. Supabase schema + RLS — migration written and behaviour-tested in PGlite; apply to a project and run `supabase db lint`.
2. Storage buckets for KYC and post media.
3. Real Supabase Auth + approval flow.
4. Realtime notifications.
5. Rich text editor.
6. Search.
7. Student dashboard.
8. Testing and deployment.

---

# End of Document

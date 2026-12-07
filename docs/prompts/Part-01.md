# Part 01 — Foundation, Auth, Database, Feed and Editor

> **Status:** 🟡 Scope defined — prompt not written yet
> **Type:** Largest part; build before all social features
> **Prompt name:** Prompt 01–07

---

## 1. Scope

- ✅ Project architecture
- ✅ Authentication
- ✅ Database
- ✅ Roles and permissions
- ✅ Facebook feed
- ✅ Public/private visibility logic
- ✅ Rich text editor
- ✅ Image upload
- ✅ UI layout

---

## 2. Read first

- [`../00_Master_Project_Specification.md`](../Done/00_Master_Project_Specification.md)
- [`../01_Project.md`](../Done/01_Project.md)
- [`../02_UI_Design_System.md`](../Done/02_UI_Design_System.md)
- [`../03_Authentication.md`](../Done/03_Authentication.md)
- [`../04_Database.md`](../Done/04_Database.md)
- [`../05_Roles.md`](../Done/05_Roles.md)
- [`../06_Facebook_Feed.md`](../Done/06_Facebook_Feed.md)
- [`../07_Post_Creation.md`](../Done/07_Post_Creation.md)
- [`../08_Rich_Text_Editor.md`](../Done/08_Rich_Text_Editor.md)
- [`../09_Visibility.md`](../Done/09_Visibility.md)
- [`../RuleOfThisWev.md`](../RuleOfThisWev.md)

---

## 3. Deliverables

1. Project scaffold: React + TypeScript + Vite + Tailwind + routing.
2. Environment configuration with Supabase placeholders.
3. Design-system tokens and reusable UI primitives.
4. Authentication: register, login, logout, session, protected routes.
5. KYC registration + master registration lock + manual approval.
6. Database schema and RLS for users, profiles, roles, posts, media, settings.
7. Role and permission guards.
8. Facebook-style feed shell and post card.
9. Create-post flow with title, rich text, visibility, tags.
10. Rich text editor with sanitized HTML output.
11. Image/file upload validation and storage integration.

---

## 4. Out of scope

- Comments, likes, notifications, search, admin CMS.
- Courses/LMS.
- Advanced analytics.
- Future AI features.

---

## 5. Acceptance criteria

- [ ] Public visitor can view landing/login/register.
- [ ] Registration lock blocks signup server-side and shows a clear modal.
- [ ] New accounts are pending until admin approval.
- [ ] Pending/rejected/suspended users cannot access protected routes.
- [ ] Admin can approve/reject accounts.
- [ ] Role guards work for Admin, Paid Student and User.
- [ ] Admin can choose audience; non-admin cannot see the selector.
- [ ] Public/private posts follow the visibility matrix.
- [ ] Rich text is sanitized before save and render.
- [ ] No console errors on core routes.
- [ ] Build, typecheck and lint pass.

---

## 6. Related AI summaries

[`../ai-summaries/summary-00`](../ai-summaries/summary-00-Master_Project_Specification.md) through [`summary-09`](../ai-summaries/summary-09-Visibility.md).

---

# End of Document

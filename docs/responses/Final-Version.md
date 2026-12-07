# Final Version — Combined Architecture

> **Document type:** Historical synthesis (📦)
> **Version:** 3.0
> **Status:** Preserved synthesis of Response 01 + Response 02
> **Project:** Best Time Learn
> **Canonical specification:** [`../000_ChatgptWithMePlanProjectOverview.md`](../Done/000_ChatgptWithMePlanProjectOverview.md)

---

## 1. What this document is

This file combines the useful parts of **Response 01** (the Facebook-style plan feed) and **Response 02** (the mini social platform) into one architecture summary.

It records the transition from:

- **Version 1:** a focused work-plan feed.
- **Version 2:** a broader community platform with social, admin and future LMS modules.
- **Version 3 (this file):** one unified architecture that points to the canonical specifications.

It is a **map**, not a replacement for the detailed specs.

---

## 2. Combined product definition

> **Best Time Learn** is a verified learning and productivity community where Admin, Paid Students and Users publish work plans, learning progress and updates in a Facebook-style feed, with strict role-based visibility, owner-controlled registration and admin moderation.

### Core pillars

| Pillar | Meaning |
| --- | --- |
| Learning | Plans, notes, courses, resources, progress |
| Productivity | Daily plans, goals, milestones, updates |
| Planning | Roadmaps, schedules, work plans |
| Collaboration | Comments, discussions, shared knowledge |
| Administration | Approval, moderation, CMS, audit |
| Privacy | Role-based visibility and verified identity |

---

## 3. Unified roles

| Role | Core ability |
| --- | --- |
| **Admin** | Full control, approvals, moderation, audience selection, CMS, audit |
| **Paid Student** | Own plans/posts, private posts, comments/likes, student dashboard |
| **User** | Own plans/posts, private posts, comments/likes, community access |
| **Guest** (future) | Public content only, read-only |

---

## 4. Unified visibility model

```
Public
  └── Admin + Paid Student + User (+ Guest future)

Private (Paid Student)
  └── Admin + Paid Student

Private (User)
  └── Admin + User

Admin audience
  ├── Only Admin
  ├── Paid Students
  ├── Users
  └── Public
```

**Rules:**

- Only Admin sees the audience selector.
- Visibility is checked before rendering anything.
- Comments inherit the parent post's visibility.
- Enforce at UI + API + database (RLS).
- Never leak private content through feed, search, profile, dashboard, notifications or realtime.

---

## 5. Unified module map

| Module | Version 1 | Version 2 | Canonical doc |
| --- | --- | --- | --- |
| Authentication | ✅ | ✅ | [`03_Authentication.md`](../Done/03_Authentication.md) |
| Roles & permissions | ✅ | ✅ | [`05_Roles.md`](../Done/05_Roles.md) |
| User profile | — | ✅ | [`16_User_Profile.md`](../Done/16_User_Profile.md) |
| Feed | ✅ | ✅ | [`06_Facebook_Feed.md`](../Done/06_Facebook_Feed.md) |
| Post creation | ✅ | ✅ | [`07_Post_Creation.md`](../Done/07_Post_Creation.md) |
| Rich text editor | ✅ | ✅ | [`08_Rich_Text_Editor.md`](../Done/08_Rich_Text_Editor.md) |
| Visibility | ✅ | ✅ | [`09_Visibility.md`](../Done/09_Visibility.md) |
| Comments | — | ✅ | [`10_Comments.md`](../Done/10_Comments.md) |
| Likes/reactions | — | ✅ | [`11_Likes.md`](../Done/11_Likes.md) |
| Notifications | — | ✅ | [`12_Notifications.md`](../Done/12_Notifications.md) |
| Search | — | ✅ | [`13_Search.md`](../Done/13_Search.md) |
| Admin CMS | — | ✅ | [`14_Admin_CMS.md`](../Done/14_Admin_CMS.md) |
| Student dashboard | — | ✅ | [`15_Student_Dashboard.md`](../Done/15_Student_Dashboard.md) |
| Database | ✅ | ✅ | [`04_Database.md`](../Done/04_Database.md) |
| UI system | ✅ | ✅ | [`02_UI_Design_System.md`](../Done/02_UI_Design_System.md) |
| Roadmap | — | ✅ | [`17_Roadmap.md`](../Done/17_Roadmap.md) |
| Testing | — | ✅ | [`18_Testing.md`](../Done/18_Testing.md) |
| Deployment | — | ✅ | [`19_Deployment.md`](../Done/19_Deployment.md) |
| Future features | — | ✅ | [`20_Future_Features.md`](../Done/20_Future_Features.md) |
| Changelog | — | ✅ | [`21_Changelog.md`](../Done/21_Changelog.md) |

---

## 6. Unified build order

1. Foundation and architecture
2. Authentication and authorization
3. Database schema and RLS
4. Roles and permissions
5. Layout and navigation
6. Feed and post creation
7. Rich text editor
8. Visibility engine
9. Comments and likes
10. Notifications
11. Search and filters
12. Admin CMS
13. Student dashboard
14. Testing and QA
15. Deployment and production

---

## 7. Non-negotiable rules

1. **One prompt = one feature.**
2. Never start a new feature before the previous one is complete and verified.
3. Never break or overwrite a completed feature.
4. Preserve backward compatibility when integration requires a change.
5. Keep the project modular and reuse components.
6. Enforce roles, ownership and visibility on the server/database.
7. Sanitize rich text and validate uploads.
8. Soft-delete content; never hard-delete from the UI.
9. Log sensitive/admin actions.
10. Update documentation and changelog with verified facts only.

---

## 8. Relationship to the current project

| Layer | Meaning |
| --- | --- |
| Version 1 | Historical feed-focused plan → [`Response-01.md`](Response-01.md) |
| Version 2 | Historical platform-focused plan → [`Response-02.md`](Response-02.md) |
| Version 3 | This combined architecture map |
| Current specs | `docs/00`–`docs/23` |
| Current build | `docs/Done/23_Implementation_Status.md` |
| Current overview | `docs/Done/000_ChatgptWithMePlanProjectOverview.md` |

---

# End of Document

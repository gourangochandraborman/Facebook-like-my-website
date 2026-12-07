# Response 02 — Mini Social Platform + Work Plan Feed System

> **Document type:** Historical response record (📦)
> **Version:** 2.0
> **Status:** Outline preserved — full original response text is not stored in the repository
> **Project:** Best Time Learn
> **Current specification:** [`../000_ChatgptWithMePlanProjectOverview.md`](../Done/000_ChatgptWithMePlanProjectOverview.md)

---

## 1. Why this file exists

This is the preserved record of the **second plan**: a broader mini social platform layered on top of the work-plan feed.

Version 2 expanded the product from "a feed" toward a complete community platform with posts, comments, reactions, notifications, admin controls and future LMS features.

**Do not treat this file as the current specification.** Use the canonical docs in `docs/00`–`docs/23`.

---

## 2. Original outline

```
🚀 Mini Social Platform

├── Overview
├── Post System
├── Rich Text Editor
├── Visibility Rules
├── Admin Audience Selector
├── Database
├── Facebook Feed
├── Future Features
├── Roadmap
└── Final Conclusion
```

---

## 3. What Version 2 covered

### 3.1 Overview

- Best Time Learn-কে একটি **Mini Social Platform** হিসেবে গড়ে তোলা।
- Work Plan Feed-ই মূল কেন্দ্র, কিন্তু তার সঙ্গে comments, likes, notifications, search, moderation এবং admin CMS যোগ হবে।
- Purpose হলো learning, planning, productivity and community — Facebook clone নয়।

### 3.2 Post system

- Title + rich description.
- Images and attachments.
- Public/private visibility.
- Draft, publish, edit, delete and report.
- Admin pin/feature.
- Soft delete and audit trail.

### 3.3 Rich text editor

একই reusable editor সব জায়গায়:

- Post creation
- Comments and replies
- Admin CMS content
- Announcements
- Course/lesson content
- Profile bio

Security: sanitized HTML, whitelist tags, no scripts/iframes/inline events, safe links.

### 3.4 Visibility rules

- Public — everyone authorized.
- Paid Student private — Admin + Paid Student.
- User private — Admin + User.
- Admin audience — Only Admin / Paid Students / Users / Public.
- Visibility must be enforced at UI, API and database (RLS) level.
- Comments inherit the parent post's visibility.

### 3.5 Admin audience selector

শুধুমাত্র Admin পোস্ট করার সময় দেখবে:

- 🌐 Public
- 🔒 Only Admin
- 🎓 Paid Students
- 👤 Users

Paid Student এবং User এই selector কখনো দেখবে না।

### 3.6 Database

Same Supabase/PostgreSQL direction, expanded with:

- comments and replies
- likes/reactions
- notifications
- bookmarks/saved posts
- tags and categories
- reports
- activity logs
- media library
- settings
- audit tables

Rules: UUID primary keys, snake_case, timestamps, soft delete, foreign keys, indexes and RLS.

### 3.7 Facebook feed

- Left sidebar + main feed + right rail on desktop.
- Collapsible sidebar on tablet.
- Single column + bottom navigation on mobile.
- Post card with header, content, media, stats, actions and more menu.
- Filters, sorting, search and infinite scroll.
- Skeleton loading, empty states and error states.

### 3.8 Future features

- LMS: courses, lessons, quizzes, assignments, certificates.
- Productivity: tasks, goals, calendar, reminders.
- Collaboration: groups, team workspace, messaging.
- AI assistant and learning support.
- Payments, subscriptions and monetization.
- Advanced analytics.

### 3.9 Roadmap

| Phase | Focus |
| --- | --- |
| 1 | Foundation — auth, database, roles, layout, navigation |
| 2 | Facebook-style feed — create post, upload, editor, visibility |
| 3 | Community — like, comment, reply, share, save, pin |
| 4 | Smart features — search, filters, tags, categories, view counter, notifications |
| 5 | Admin CMS — moderation, delete, block, reports, analytics, logs |
| 6 | Production — responsive, SEO, performance, security, deployment |

### 3.10 Final conclusion

Version 2 defined the full community architecture. Version 1's feed became one module inside a larger platform, and the canonical `docs/00`–`docs/23` set became the implementation reference.

---

## 4. What survived into the current project

| Response 2 idea | Where it lives today |
| --- | --- |
| Comments and replies | [`../10_Comments.md`](../Done/10_Comments.md) |
| Likes and reactions | [`../11_Likes.md`](../Done/11_Likes.md) |
| Notifications | [`../12_Notifications.md`](../Done/12_Notifications.md) |
| Search | [`../13_Search.md`](../Done/13_Search.md) |
| Admin CMS | [`../14_Admin_CMS.md`](../Done/14_Admin_CMS.md) |
| Student dashboard | [`../15_Student_Dashboard.md`](../Done/15_Student_Dashboard.md) |
| Profile | [`../16_User_Profile.md`](../Done/16_User_Profile.md) |
| Roadmap | [`../17_Roadmap.md`](../Done/17_Roadmap.md) |
| Testing | [`../18_Testing.md`](../Done/18_Testing.md) |
| Deployment | [`../19_Deployment.md`](../Done/19_Deployment.md) |
| Future features | [`../20_Future_Features.md`](../Done/20_Future_Features.md) |
| Changelog | [`../21_Changelog.md`](../Done/21_Changelog.md) |

---

## 5. Status note

- Version 2 is the architectural ancestor of the current documentation.
- Current implementation is **Phase 1 MVP only**; most Version 2 features are still pending.
- See `23_Implementation_Status.md` for the verified build state.

---

# End of Document

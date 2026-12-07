# Response 01 — Facebook-Style Plan Feed System

> **Document type:** Historical response record (📦)
> **Version:** 1.0
> **Status:** Outline preserved — full original response text is not stored in the repository
> **Project:** Best Time Learn
> **Current specification:** [`../000_ChatgptWithMePlanProjectOverview.md`](../Done/000_ChatgptWithMePlanProjectOverview.md)

---

## 1. Why this file exists

This is the preserved record of the **first plan** for the project: a Facebook-style work-plan feed system for Best Time Learn.

The original conversation was long and the full response text was not kept as a separate file. This document preserves the agreed outline, scope and decisions so they are never lost.

**Do not treat this file as the current specification.** The canonical specs are in `docs/00`–`docs/23`.

---

## 2. Original outline

```
🚀 Facebook Style Plan Feed System

├── Overview
├── User Roles
├── Rich Text Editor
├── Visibility System
├── Feed Layout
├── Database Structure
├── Features
├── Build Order
└── Summary
```

---

## 3. What Version 1 covered

### 3.1 Overview

- Best Time Learn-এর ভিতরে একটি Facebook-style **Work Plan Feed System**।
- এটি Facebook clone নয়; purpose হলো **planning, learning, productivity and collaboration**।
- Admin, Paid Student এবং User — এই তিন role দিয়ে শুরু।

### 3.2 User roles

| Role | Scope |
| --- | --- |
| Admin | Full control, moderation, audience selection, CMS |
| Paid Student | Own plans, public/private posts, progress tracking |
| User | Own plans, public discussion, private notes, community |

### 3.3 Rich text editor

Blog-style editor with headings (H1–H6), bold/italic/underline/strike, colors, lists, quote, code block, inline code, links, images, horizontal line, undo/redo and alignment.

### 3.4 Visibility system

- 🌐 **Public** — সবাই দেখতে পারবে।
- 🔒 **Private** — role অনুযায়ী visibility।
- Admin পোস্ট করার সময় **Audience Selector**: Only Admin / Paid Students / Users / Public।
- Paid Student এবং User এই selector দেখতে পাবে না।

### 3.5 Feed layout

Facebook-inspired feed card with avatar, user name, role badge, time, visibility badge, title, rich description, images, attachments, like, comment and share (future).

### 3.6 Database structure

- Backend: **Supabase**
- Database: **PostgreSQL**
- Auth: **Supabase Auth**
- Storage: **Supabase Storage**
- Realtime: **Supabase Realtime**

Core entities: users, profiles, roles, permissions, posts, post images, attachments, comments, likes, notifications, bookmarks, tags, categories, reports, activity logs.

### 3.7 Features

Authentication, role system, feed, rich text editor, image/file upload, comments, likes, notifications, search, filters, saved posts, drafts, profile, dashboard, settings, CMS, admin panel, future analytics.

### 3.8 Build order

1. Authentication
2. Database
3. Roles & permissions
4. Facebook feed
5. Rich text editor
6. Visibility logic
7. Comments
8. Likes
9. Notifications
10. Search
11. Production optimization

### 3.9 Summary

Version 1 established the core: a private, role-based, Facebook-style planning feed with strong visibility rules and a professional editor.

---

## 4. What survived into the current project

| Response 1 idea | Where it lives today |
| --- | --- |
| Roles and permissions | [`../05_Roles.md`](../Done/05_Roles.md) |
| Visibility rules | [`../09_Visibility.md`](../Done/09_Visibility.md) |
| Feed layout | [`../06_Facebook_Feed.md`](../Done/06_Facebook_Feed.md) |
| Post creation | [`../07_Post_Creation.md`](../Done/07_Post_Creation.md) |
| Rich text editor | [`../08_Rich_Text_Editor.md`](../Done/08_Rich_Text_Editor.md) |
| Database design | [`../04_Database.md`](../Done/04_Database.md) |
| Auth | [`../03_Authentication.md`](../Done/03_Authentication.md) |
| UI system | [`../02_UI_Design_System.md`](../Done/02_UI_Design_System.md) |
| Current build status | [`../23_Implementation_Status.md`](../Done/23_Implementation_Status.md) |

---

## 5. Status note

- The planned features above are **documented**, not all implemented.
- Comments, rich text, search, real uploads and Supabase are still pending.
- See `23_Implementation_Status.md` for the actual state.

---

# End of Document

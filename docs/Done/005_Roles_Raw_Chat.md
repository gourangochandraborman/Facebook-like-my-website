> 📦 **LEGACY — Raw planning chat for `05_Roles.md` (historical record)**
>
> **Document type:** Raw ChatGPT planning conversation (Bangla + English)
> **Status:** 📦 Preserved for history — superseded on 2026-11-14 by the rewritten, canonical `05_Roles.md`
> **Banner added:** 2026-11-14. The content below this banner is the original, unedited transcript.
>
> This is the unedited planning chat the canonical Permission Constitution was distilled from. It preserves decisions later refined or corrected (e.g. the raw claim that admin can "override database rules" — the canon has **no RLS bypass** for anyone; admin works through admin-scoped policies and SECURITY DEFINER RPCs).
>
> - **Do not edit, rewrite or delete** anything below this banner.
> - **Do not use it as the source of truth.** For current architecture, rules and status, read [`000_ChatgptWithMePlanProjectOverview.md`](000_ChatgptWithMePlanProjectOverview.md) first, then [`../RuleOfThisWev.md`](../RuleOfThisWev.md), then the canonical [`05_Roles.md`](05_Roles.md).
> - Emoji, ASCII separators, typos and Bangla spellings are intentionally preserved as-is.
>
> ---
দারুণ। এখন আমরা **`05_Roles.md`** তৈরি করছি। এটি শুধু "Admin, User" লেখার জন্য নয়, বরং পুরো Project-এর **Permission Constitution** হবে।

---

# 📚 Documentation Progress

| Status | Document |
|---------|----------|
| ✅ Done | `00_Master_Project_Specification.md` |
| ✅ Done | `01_Project.md` |
| ✅ Done | `02_UI_Design_System.md` |
| ✅ Done | `03_Authentication.md` |
| ✅ Done | `04_Database.md` |
| ✅ Done | `05_Roles.md` |
| ⏳ Next | `06_Facebook_Feed.md` |

---

````md
# 📘 05_Roles.md

# Document Information

Document Name:
Roles & Permissions

Version:
1.0

Status:
Planning

Priority:
Critical

Related Documents

00_Master_Project_Specification.md

03_Authentication.md

04_Database.md

06_Facebook_Feed.md

09_Visibility.md

---

# Purpose

এই Document পুরো Project-এর Role Based Access Control (RBAC) নির্ধারণ করবে।

কে কোন Feature ব্যবহার করতে পারবে, কোন Page দেখতে পারবে, কোন Action করতে পারবে—সবকিছু এই Document অনুযায়ী নির্ধারণ হবে।

---

# Role Philosophy

Role Based Access Control (RBAC)

সব User-এর Permission Role অনুযায়ী নির্ধারণ হবে।

Role ছাড়া কোনো User কোনো Protected Feature ব্যবহার করতে পারবে না।

---

# Default Roles

Admin

Paid Student

User

---

# Future Roles

Teacher

Moderator

Guest

Organization

Team Leader

Instructor

---

# Role Hierarchy

Highest Permission

↓

Admin

↓

Paid Student

↓

User

↓

Guest (Future)

---

# Role Overview

## Admin

Platform Owner

সব Feature ব্যবহার করতে পারবে।

সব Post দেখতে পারবে।

সব User Manage করতে পারবে।

সব Dashboard ব্যবহার করতে পারবে।

Database Rules Override করতে পারবে (Backend Permission অনুযায়ী)।

---

## Paid Student

Premium Member

নিজের Post লিখতে পারবে।

Public Post করতে পারবে।

Private Post করতে পারবে।

নিজের Post Edit/Delete করতে পারবে।

Feed দেখতে পারবে।

Comment করতে পারবে।

Like দিতে পারবে।

Notification পাবে।

---

## User

Free Member

নিজের Post লিখতে পারবে।

Public Post করতে পারবে।

Private Post করতে পারবে।

নিজের Post Edit/Delete করতে পারবে।

Comment করতে পারবে।

Like দিতে পারবে।

Notification পাবে।

---

# Guest (Future)

Login ছাড়া Website দেখতে পারবে।

Public Page দেখতে পারবে।

Public Feed (Future Option) দেখতে পারবে।

কোনো Post করতে পারবে না।

Comment করতে পারবে না।

Like দিতে পারবে না।

---

# Dashboard Access

Admin

Admin Dashboard

CMS Dashboard

Analytics

Users Management

Reports

Settings

---

Paid Student

Student Dashboard

My Feed

Saved Posts

Notifications

Settings

---

User

User Dashboard

My Feed

Saved Posts

Notifications

Settings

---

# Post Permissions

Admin

Create

Edit

Delete

Pin

Feature

Archive

Restore

Audience Select

Visibility Control

---

Paid Student

Create

Edit Own

Delete Own

Public

Private

Upload Images

Upload Files

---

User

Create

Edit Own

Delete Own

Public

Private

Upload Images

Upload Files

---

# Visibility Rules

## Public

Visible To

Admin

Paid Student

User

Guest (Future)

---

## Private (Paid Student)

Visible To

Paid Student

Admin

---

## Private (User)

Visible To

User

Admin

---

## Admin Private

Audience Options

Only Admin

Paid Students

Users

Public

---

# Comment Permissions

Admin

Create

Edit

Delete

Hide

Pin

Moderate

---

Paid Student

Create

Edit Own

Delete Own

Reply

---

User

Create

Edit Own

Delete Own

Reply

---

# Like Permissions

Admin

Like

Remove Like

View Analytics

---

Paid Student

Like

Unlike

---

User

Like

Unlike

---

# Notification Permissions

Admin

System Notifications

User Notifications

Reports

Alerts

---

Paid Student

Own Notifications

---

User

Own Notifications

---

# File Upload Permissions

Admin

Unlimited (Project Rules অনুযায়ী)

---

Paid Student

Allowed

Images

PDF

DOCX

ZIP

---

User

Allowed

Images

PDF

DOCX

ZIP

---

# Admin Exclusive Permissions

Manage Users

Manage Roles

Manage Permissions

Manage Posts

Delete Any Post

Pin Any Post

Feature Any Post

Moderate Comments

View Reports

View Logs

Manage Settings

Manage CMS

Manage Database (Backend)

---

# Paid Student Exclusive Benefits

Premium Badge

Private Feed

Premium Features (Future)

Course Access

Certificates (Future)

---

# User Permissions

Basic Feed

Basic Profile

Basic Notifications

Public & Private Posts

Comments

Likes

---

# Permission Matrix

| Feature | Admin | Paid Student | User |
|----------|:-----:|:------------:|:----:|
| Login | ✅ | ✅ | ✅ |
| Create Post | ✅ | ✅ | ✅ |
| Edit Own Post | ✅ | ✅ | ✅ |
| Delete Own Post | ✅ | ✅ | ✅ |
| Delete Any Post | ✅ | ❌ | ❌ |
| Public Post | ✅ | ✅ | ✅ |
| Private Post | ✅ | ✅ | ✅ |
| Audience Selector | ✅ | ❌ | ❌ |
| Upload Images | ✅ | ✅ | ✅ |
| Upload Files | ✅ | ✅ | ✅ |
| Comment | ✅ | ✅ | ✅ |
| Reply | ✅ | ✅ | ✅ |
| Like | ✅ | ✅ | ✅ |
| Notifications | ✅ | ✅ | ✅ |
| Dashboard | ✅ | ✅ | ✅ |
| CMS | ✅ | ❌ | ❌ |
| User Management | ✅ | ❌ | ❌ |
| Settings | ✅ | ✅ | ✅ |

---

# Security Rules

সব Permission Backend থেকে Validate হবে।

Frontend Permission কখনো Trusted হবে না।

Role Database থেকে Load হবে।

Unauthorized Request Reject হবে।

Admin Permission Server দ্বারা Verify হবে।

---

# Future Expansion

Teacher Role

Moderator Role

Organization Role

Team Workspace

Course Instructor

Affiliate Manager

Support Agent

---

# Acceptance Criteria

✔ তিনটি Default Role সঠিকভাবে কাজ করবে।

✔ Permission Matrix অনুসরণ করবে।

✔ Visibility Rules ঠিকভাবে প্রয়োগ হবে।

✔ Admin-এর Audience Selector শুধুমাত্র Admin দেখবে।

✔ User কখনো Admin Permission পাবে না।

✔ Backend Role Validation বাধ্যতামূলক হবে।

---

# End of Document
````

---

## ✅ বর্তমান Progress

- ✅ `00_Master_Project_Specification.md`
- ✅ `01_Project.md`
- ✅ `02_UI_Design_System.md`
- ✅ `03_Authentication.md`
- ✅ `04_Database.md`
- ✅ `05_Roles.md`

---

## ⏭️ Next (সবচেয়ে গুরুত্বপূর্ণ UI ডকুমেন্ট)

এখন আমরা তৈরি করব:

**`06_Facebook_Feed.md`**

এটি হবে পুরো Facebook-স্টাইল Feed System-এর Complete Specification। এখানে থাকবে:

- Feed Layout
- Post Card Design
- Create Post Box
- Infinite Scroll
- Feed Filter
- Feed Sorting
- Media Gallery
- Share (Future)
- Save Post
- Pin Post
- Featured Post
- Responsive Feed
- Empty State
- Loading State
- Feed Performance Rules

এটি হবে Project-এর সবচেয়ে বড় UI Specification Document।
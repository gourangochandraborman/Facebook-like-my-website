> 📦 **LEGACY — Raw planning chat for `02_UI_Design_System.md` (historical record)**
>
> **Document type:** Raw ChatGPT planning conversation (Bangla + English)
> **Status:** 📦 Preserved for history — superseded on 2026-11-14 by the rewritten, canonical `docs/Done/02_UI_Design_System.md`
> **Banner added:** 2026-11-14. The content below this banner is the original, unedited transcript.
>
> This is the unedited planning chat the canonical UI design system document was distilled from. It preserves the embedded draft (` ```md ` block), including its now-superseded specs (Poppins font, old 00–22 numbering, standalone roadmap table).
>
> - **Do not edit, rewrite or delete** anything below this banner.
> - **Do not use it as the source of truth.** For current architecture, rules and status, read [`000_ChatgptWithMePlanProjectOverview.md`](000_ChatgptWithMePlanProjectOverview.md) first, then the canonical [`02_UI_Design_System.md`](02_UI_Design_System.md).
> - Emoji, ASCII separators, typos and Bangla spellings are intentionally preserved as-is.
>
> ---

হ্যাঁ, ঠিক বলেছো। আমরা এখন থেকে **Project Documentation Checklist** ব্যবহার করবো, যাতে কোনটা শেষ হয়েছে (✅ Done), কোনটা বাকি আছে (⏳ Pending) এক নজরে বোঝা যায়।

---

# 📚 Best Time Learn Documentation Roadmap

| Status | File | Description |
|--------|------|-------------|
| ✅ Done | `00_Master_Project_Specification.md` | Project Constitution |
| ✅ Done | `01_Project.md` | Project Overview + Business Goal + Future Vision |
| 🟡 Current | `02_UI_Design_System.md` | UI/UX Design System |
| ⏳ Pending | `03_Authentication.md` | Authentication |
| ⏳ Pending | `04_Database.md` | Database Design |
| ⏳ Pending | `05_Roles.md` | Roles & Permissions |
| ⏳ Pending | `06_Facebook_Feed.md` | Feed System |
| ⏳ Pending | `07_Post_Creation.md` | Create Post |
| ⏳ Pending | `08_Rich_Text_Editor.md` | Rich Text Editor |
| ⏳ Pending | `09_Visibility.md` | Visibility Logic |
| ⏳ Pending | `10_Comments.md` | Comments |
| ⏳ Pending | `11_Likes.md` | Likes & Reactions |
| ⏳ Pending | `12_Notifications.md` | Notifications |
| ⏳ Pending | `13_Search_Filter.md` | Search & Filter |
| ⏳ Pending | `14_User_Profile.md` | User Profile |
| ⏳ Pending | `15_Admin_CMS.md` | Admin CMS |
| ⏳ Pending | `16_Settings.md` | Settings |
| ⏳ Pending | `17_API_Architecture.md` | API Architecture |
| ⏳ Pending | `18_Security.md` | Security |
| ⏳ Pending | `19_Deployment.md` | Deployment |
| ⏳ Pending | `20_Testing.md` | Testing |
| ⏳ Pending | `21_Future_Features.md` | Future Features |
| ⏳ Pending | `22_Changelog.md` | Changelog |

---

# 📘 02_UI_Design_System.md

````md
# 📘 02_UI_Design_System.md

# Document Information

Document Name:
UI Design System

Version:
1.0

Status:
Planning

Related Documents:
00_Master_Project_Specification.md
01_Project.md

---

# Purpose

এই Document-এর উদ্দেশ্য হলো পুরো Best Time Learn Project-এর UI/UX Design-এর জন্য একটি Standard Rule তৈরি করা।

পুরো Project-এর প্রতিটি Page, Card, Button, Form, Dashboard, Feed, Editor এবং Component এই Design System অনুসরণ করবে।

---

# Design Philosophy

Facebook Inspired

Modern

Minimal

Professional

Productive

Clean

Responsive

Accessible

---

# Theme

Primary Theme

Dark Theme

Future

Light Theme

---

# Color Philosophy

Primary Color

Blue

Success

Green

Warning

Orange

Danger

Red

Information

Cyan

Background

Dark Gray

Card

Slightly Lighter Dark

Border

Soft Gray

Text

White

Muted Text

Gray

---

# Border Radius

Cards

Large Rounded

Buttons

Medium Rounded

Input

Medium Rounded

Modal

Large Rounded

Dropdown

Medium Rounded

Avatar

Circle

---

# Shadow Style

Soft Shadow

Hover Shadow

Popup Shadow

Glass Shadow

---

# Typography

Primary Font

Poppins

Fallback

Inter

Sans-serif

---

# Heading Sizes

H1

Page Title

H2

Section

H3

Card Title

H4

Widget

H5

Small Heading

H6

Mini Heading

Paragraph

Body Text

Small Text

Caption

---

# Icon System

Lucide Icons

Material Symbols (Future)

Emoji Support

---

# Layout

Desktop

Sidebar

Top Navbar

Content Area

Right Panel (Future)

Mobile

Bottom Navigation

Drawer

Responsive Sidebar

---

# Grid System

12 Column Layout

Responsive Grid

Card Based Layout

Equal Spacing

---

# Card Design

Rounded Corners

Soft Shadow

Hover Effect

Border

Padding

Professional Look

---

# Buttons

Primary

Secondary

Outline

Ghost

Danger

Success

Loading

Disabled

Icon Button

Floating Button

---

# Forms

Floating Label

Validation

Helper Text

Error Message

Success State

Loading State

---

# Feed Design

Facebook Style

User Avatar

Role Badge

Timestamp

Visibility Badge

Title

Description

Media

Actions

Like

Comment

Save

Share (Future)

---

# Rich Text Editor

Toolbar

Headings

Bold

Italic

Underline

Strike

Lists

Alignment

Color

Links

Images

Horizontal Line

Undo

Redo

Fullscreen (Future)

---

# Tables

Responsive

Sticky Header

Sorting

Filtering

Pagination

---

# Dashboard

Widget Cards

Charts (Future)

Statistics

Recent Activity

Quick Actions

---

# Animation

Fade

Slide

Scale

Hover

Loading Skeleton

Smooth Transition

---

# Responsive Rules

Mobile First

Tablet

Laptop

Desktop

Ultra Wide

---

# Accessibility

Keyboard Navigation

Focus Ring

Screen Reader Friendly

Color Contrast

---

# Loading States

Skeleton Loader

Spinner

Progress Bar

Empty State

---

# Empty States

No Posts

No Notifications

No Results

No Comments

No Data

---

# Error States

404

403

500

Network Error

Permission Denied

---

# Future UI

Light Theme

Custom Themes

RTL Support

Dark Mode Toggle

Compact Mode

---

# UI Rules

সব Page একই Design Language অনুসরণ করবে।

Random Design ব্যবহার করা যাবে না।

সব Button একই Style অনুসরণ করবে।

সব Card একই Design অনুসরণ করবে।

Spacing Consistent হবে।

Responsive বাধ্যতামূলক।

Accessibility বজায় রাখতে হবে।

---

# Success Criteria

পুরো Website-এর UI যেন একটিই Design System অনুসরণ করে।

কোনো Page আলাদা বা বিচ্ছিন্ন মনে না হয়।

---

# End of Document
````

---

## ✅ বর্তমান অগ্রগতি

- ✅ `00_Master_Project_Specification.md`
- ✅ `01_Project.md`
- ✅ `02_UI_Design_System.md`

**পরবর্তী ডকুমেন্ট হবে:** `03_Authentication.md`

আমার পরামর্শ হলো, আমরা এই ক্রমেই এগোবো। এতে প্রতিটি ডকুমেন্ট আগেরটার উপর ভিত্তি করে তৈরি হবে এবং শেষে তোমার কাছে একটি সম্পূর্ণ Professional Project Documentation Library থাকবে।
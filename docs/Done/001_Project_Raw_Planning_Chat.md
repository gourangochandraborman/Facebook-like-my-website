> 📦 **LEGACY — Raw planning chat for `01_Project.md` (historical record)**
>
> **Document type:** Raw ChatGPT planning conversation (Bangla + English)
> **Status:** 📦 Preserved for history — superseded on 2026-11-14 by the rewritten, canonical `docs/Done/01_Project.md`
> **Banner added:** 2026-11-14. The content below this banner is the original, unedited transcript.
>
> This is the unedited planning chat the canonical project-identity document was distilled from. It preserves the embedded draft, the outdated `00`–`22` numbering suggestion and the CLAUDE.md / VS Code discussion.
>
> - **Do not edit, rewrite or delete** anything below this banner.
> - **Do not use it as the source of truth.** For current architecture, rules and status, read [`000_ChatgptWithMePlanProjectOverview.md`](000_ChatgptWithMePlanProjectOverview.md) first, then `RuleOfThisWev.md`, then the canonical [`01_Project.md`](01_Project.md).
> - Emoji, ASCII separators, typos and Bangla spellings are intentionally preserved as-is.
>
> ---

তুমি খুব ভালো একটা বিষয় ধরেছো। আসলে Claude-এর **`CLAUDE.md`** ফাইলের উদ্দেশ্যই হলো AI যেন প্রতিবার Project-এর Context বুঝতে পারে। এটা এক ধরনের **Project Memory / Constitution** হিসেবে কাজ করে।

## Lovable.dev-এ কি `CLAUDE.md` এর মতো কিছু আছে?

**অফিশিয়ালি `CLAUDE.md`-এর মতো কোনো বিশেষ ফাইল নেই।**

তবে একই ধারণা ব্যবহার করা যায়:

- `00_Master_Project_Specification.md` (Project Constitution)
- `docs/` ফোল্ডারের Documentation
- প্রতিটি Prompt-এর শুরুতে Project Context

অর্থাৎ Lovable.dev নিজে এই ফাইল স্বয়ংক্রিয়ভাবে পড়বে—এমন নিশ্চয়তা নেই। তবে Project-এর মধ্যে এই ডকুমেন্টগুলো রাখলে এবং প্রয়োজনে Prompt-এ রেফারেন্স দিলে AI-এর জন্য Context অনেক পরিষ্কার হবে।

---

# VS Code-এ `00_Master_Project_Specification.md` কীভাবে খুলবে?

যদি Project Folder ইতিমধ্যে VS Code-এ খোলা থাকে:

```
Project/
│
├── docs/
│   ├── 00_Master_Project_Specification.md
│   ├── 01_Project.md
│   ├── 02_Authentication.md
│   └── ...
```

তারপর:

1. VS Code খুলবে।
2. বাম পাশে **Explorer** খুলবে।
3. `docs` ফোল্ডার তৈরি করবে (যদি না থাকে)।
4. **New File** → `00_Master_Project_Specification.md`
5. আমি যে Content দিয়েছি সেটা Paste করবে।
6. `Ctrl + S` চাপবে।

---

# আমাদের সব প্ল্যান কি এই ফাইলে আছে?

**এখনও না।**

এই ফাইলটি **Master Constitution**।

এখানে পুরো Project-এর Vision, Rule, Architecture, Development Order আছে।

কিন্তু এখনো অনেক বিস্তারিত Specification আলাদা ফাইলে যাবে।

---

## এগুলো এখনও বাকি আছে

### 01_Project.md

পুরো Project Overview

Business Goal

Future Vision

Website Sections

---

### 02_Authentication.md

Login

Register

Forgot Password

Google Login

Facebook Login

Role Detection

Session

Permission

---

### 03_Database.md

পুরো Database

users

posts

comments

likes

notifications

attachments

profiles

roles

permissions

indexes

RLS

Relationships

---

### 04_Roles.md

Admin

Paid Student

User

Guest

Permission Matrix

Role Hierarchy

---

### 05_Facebook_Feed.md

Feed

Post Card

Create Post

Edit

Delete

Save

Pin

Schedule

Media

Infinite Scroll

Filter

Search

---

### 06_Rich_Text_Editor.md

Editor-এর প্রতিটি Button

Toolbar

Keyboard Shortcut

Paste Behaviour

Upload Behaviour

Supported HTML

Markdown Support (যদি ভবিষ্যতে চাই)

---

### 07_Visibility.md

Public

Private

Audience

Permission Logic

Database Rule

UI Rule

Filtering

---

### 08_Comments.md

Nested Comment

Reply

Edit

Delete

Reaction

Mention

Notification

---

### 09_Likes.md

Like

Love

Reaction

Undo

Count

Analytics

---

### 10_Notifications.md

Real-time Notification

Read

Unread

Mark All

Sound

Browser Notification

---

## আমি আরও কিছু Documentation যোগ করার পরামর্শ দেব

তোমার Project-এর আকার অনুযায়ী আমি এগুলোও রাখতাম:

```
docs/

00_Master_Project_Specification.md

01_Project.md

02_UI_Design_System.md

03_Authentication.md

04_Database.md

05_Roles.md

06_Facebook_Feed.md

07_Post_Creation.md

08_Rich_Text_Editor.md

09_Visibility.md

10_Comments.md

11_Likes.md

12_Notifications.md

13_Search_Filter.md

14_User_Profile.md

15_Admin_CMS.md

16_Settings.md

17_API_Architecture.md

18_Security.md

19_Deployment.md

20_Testing.md

21_Future_Features.md

22_Changelog.md
```

---

# আমার সবচেয়ে গুরুত্বপূর্ণ পরামর্শ

আমি `00_Master_Project_Specification.md`-কে আরও বড় করব না।

কারণ এই ফাইলের কাজ হলো **Project Constitution** হওয়া।

যদি সব Feature-এর প্রতিটি Detail এখানেই লিখতে থাকো, তাহলে এটা হাজার হাজার লাইনের হয়ে যাবে এবং Maintain করা কঠিন হবে।

তার বদলে ভালো Architecture হবে:

- **00_Master_Project_Specification.md** → Vision + Rules + Architecture + Build Order (সংক্ষিপ্ত কিন্তু স্থায়ী)
- **01–22 `.md` ফাইল** → প্রতিটি Feature-এর পূর্ণ Specification

এভাবে করলে Documentation অনেক বেশি Professional, সহজে আপডেটযোগ্য এবং বড় Project-এর জন্য উপযুক্ত হবে।

আমার মতে এটাই তোমার Project-এর জন্য সবচেয়ে ভালো Structure।





## 
##
---------------

*
*
*
*



--------------
##
## 













আমি এটা আরও Professional করবো।

**`01_Project.md`** হবে এমন একটি Document যেটা পড়েই নতুন কোনো Developer, AI (Lovable.dev), Claude, ChatGPT বা Team Member বুঝতে পারবে এই Project আসলে কী, কেন বানানো হচ্ছে, এর লক্ষ্য কী, Scope কী এবং ভবিষ্যতে কোথায় যাবে।

এটা **Feature Document নয়**, এটা পুরো Project-এর Identity Document।

---

````md
# 📘 01_Project.md

# Project Overview

Project Name:

Best Time Learn
Facebook-Style Work Plan Feed System

Version:

1.0

Status:

Planning Phase

Project Type:

Learning Platform + Productivity Platform + Community Platform

---

# Project Summary

Best Time Learn একটি Professional Learning Platform যেখানে Admin, Paid Student এবং User নিজেদের Work Plan, Learning Progress, Study Notes, Freelancing Goals এবং অন্যান্য গুরুত্বপূর্ণ তথ্য Facebook-এর মতো একটি Feed System-এর মাধ্যমে শেয়ার করতে পারবে।

এটি সাধারণ Social Media নয়।

এটি একটি Private Productivity Community Platform।

Facebook-এর পরিচিত User Experience ব্যবহার করা হবে, কিন্তু পুরো Platform-এর লক্ষ্য হবে Learning, Planning, Collaboration এবং Progress Tracking।

---

# Why This Project Exists

বর্তমানে অধিকাংশ Student ও Freelancer নিজেদের কাজের পরিকল্পনা, Daily Goal, Learning Progress বা Project Update আলাদা Notebook, Facebook বা Messenger-এ সংরক্ষণ করে।

ফলে—

• সব তথ্য এক জায়গায় থাকে না।

• Progress Track করা কঠিন হয়।

• Mentor সহজে Feedback দিতে পারে না।

• Team Collaboration হয় না।

• Personal Planning হারিয়ে যায়।

এই সমস্যাগুলো সমাধান করার জন্য Best Time Learn Work Plan Feed System তৈরি করা হচ্ছে।

---

# Business Goal

এই Project-এর Business Goal হলো—

একটি Professional Learning Ecosystem তৈরি করা যেখানে—

✔ Student

✔ Freelancer

✔ Mentor

✔ Admin

একই Platform-এ নিজেদের Planning, Discussion এবং Learning পরিচালনা করতে পারবে।

---

# Main Objectives

এই Project-এর প্রধান উদ্দেশ্য—

• Planning সহজ করা

• Learning Community তৈরি করা

• Collaboration বৃদ্ধি করা

• Productivity বৃদ্ধি করা

• Student Progress Track করা

• Private Knowledge Sharing করা

• Organized Documentation রাখা

• Future LMS System-এর Foundation তৈরি করা

---

# Target Users

এই Platform মূলত নিচের User-দের জন্য তৈরি করা হচ্ছে।

## Admin

Platform পরিচালনা করবে

সবকিছু নিয়ন্ত্রণ করবে

Audience নির্বাচন করবে

Moderation করবে

CMS ব্যবহার করবে

---

## Paid Student

নিজের Learning Plan লিখবে

Private Plan লিখতে পারবে

Public Post করতে পারবে

নিজের Progress Track করবে

---

## User

নিজের Work Plan লিখবে

Public Discussion করবে

Private Note লিখবে

Learning Community-তে অংশগ্রহণ করবে

---

# Future Users

পরবর্তীতে যুক্ত হতে পারে—

Guest

Teacher

Moderator

Mentor

Team Leader

Course Instructor

Organization

---

# Core Philosophy

এই Platform কখনো Facebook Clone হবে না।

এটি Facebook-এর UI Pattern ব্যবহার করবে।

কিন্তু পুরো Business Logic হবে—

Learning

Planning

Productivity

Knowledge Sharing

Community

Progress Tracking

Privacy

---

# Website Sections

Website-এ নিম্নোক্ত Section থাকবে।

Home

About

Courses

Course Details

Blog

Facebook Feed

Student Dashboard

Teacher Dashboard (Future)

Admin Dashboard

Notifications

Messages (Future)

Profile

Settings

Help Center

Support

Terms

Privacy Policy

Contact

---

# Platform Features

Project-এর প্রধান Feature গুলো—

Authentication

Role System

Facebook Feed

Rich Text Editor

Image Upload

Video Upload (Future)

File Upload

Comments

Likes

Notifications

Search

Filters

Saved Posts

Draft Posts

Scheduled Posts

Profile

Dashboard

Settings

CMS

Admin Panel

Analytics (Future)

---

# User Experience Goals

Platform ব্যবহার করা সহজ হতে হবে।

Responsive হতে হবে।

Fast হতে হবে।

Facebook-এর মতো পরিচিত হতে হবে।

Clean Interface হতে হবে।

Accessibility Support থাকতে হবে।

---

# UI Design Philosophy

Modern

Minimal

Professional

Clean

Responsive

Dark Theme

Light Theme (Future)

Rounded Components

Glass Effect (যেখানে প্রয়োজন)

Smooth Animation

Consistent Spacing

Professional Typography

---

# Technology Stack

Frontend

React

TypeScript

Tailwind CSS

Shadcn UI

Backend

Supabase

Database

PostgreSQL

Authentication

Supabase Auth

Storage

Supabase Storage

Realtime

Supabase Realtime

Hosting

Lovable Deployment

GitHub

Vercel (Future)

Custom Domain

---

# Security Goals

Role Based Access Control

Row Level Security

Secure Authentication

Secure Upload

Permission Based Queries

Protected Dashboard

Protected API

Secure Database Rules

---

# Performance Goals

Fast Loading

Optimized Images

Lazy Loading

Reusable Components

Modular Architecture

SEO Friendly

Production Ready

---

# Scalability Goals

Project এমনভাবে তৈরি করা হবে যাতে ভবিষ্যতে সহজেই যুক্ত করা যায়—

Course Management

Quiz System

Assignments

Certificates

Live Classes

Video Player

Marketplace

AI Assistant

Messaging

Groups

Team Workspace

Calendar

Tasks

Kanban Board

Payment System

Subscription

Affiliate System

Organization Management

---

# Future Vision

Best Time Learn শুধুমাত্র একটি Learning Website হবে না।

এটি ভবিষ্যতে একটি সম্পূর্ণ Professional Learning Ecosystem হবে।

যেখানে—

Learning

Planning

Project Management

Community

Communication

Collaboration

AI Assistance

সবকিছু একটি Platform-এর ভিতর পরিচালনা করা যাবে।

---

# Project Success Criteria

Project সফল হয়েছে ধরা হবে যখন—

✔ তিন ধরনের User সঠিকভাবে কাজ করতে পারবে।

✔ Feed System স্থিতিশীল হবে।

✔ Privacy Rule ঠিকভাবে কাজ করবে।

✔ Rich Text Editor Production Ready হবে।

✔ Dashboard Responsive হবে।

✔ Database Secure হবে।

✔ Platform বড় আকারে Expand করা যাবে।

---

# Documentation Rule

এই Document শুধুমাত্র Project Overview।

Feature-এর বিস্তারিত Specification এখানে লেখা হবে না।

সেগুলো আলাদা Documentation File-এ থাকবে।

---

# Related Documents

00_Master_Project_Specification.md

02_UI_Design_System.md

03_Authentication.md

04_Database.md

05_Roles.md

06_Facebook_Feed.md

07_Post_Creation.md

08_Rich_Text_Editor.md

09_Visibility.md

10_Comments.md

11_Likes.md

12_Notifications.md

13_Search_Filter.md

14_User_Profile.md

15_Admin_CMS.md

16_Settings.md

17_API_Architecture.md

18_Security.md

19_Deployment.md

20_Testing.md

21_Future_Features.md

22_Changelog.md

---

# End of Document
````

### আমার একটি পরামর্শ

তোমার Project অনেক বড় হবে। তাই আমি Documentation-কে **Software Engineering Standard** অনুযায়ী সাজাতে চাই।

অর্থাৎ প্রতিটি `.md` ফাইলের শুরুতে এই Header থাকবে:

```md
# 📘 Document Information

Document Name:
Version:
Status:
Last Updated:
Related Documents:
Owner:
Purpose:
```

এবং শেষে থাকবে:

```md
# End of Document
```

এতে ২০–৩০টি Documentation থাকলেও সবগুলো একই Professional Format-এ থাকবে এবং ভবিষ্যতে আপডেট করা অনেক সহজ হবে।



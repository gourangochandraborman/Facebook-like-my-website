> 📦 **LEGACY — Raw planning chat for `03_Authentication.md` (historical record)**
>
> **Document type:** Raw ChatGPT planning conversation (Bangla + English)
> **Status:** 📦 Preserved for history — superseded on 2026-11-14 by the rewritten, canonical `docs/Done/03_Authentication.md`
> **Banner added:** 2026-11-14. The content below this banner is the original, unedited transcript.
>
> This is the unedited planning chat the canonical authentication document was distilled from. It preserves the embedded draft (` ```md ` block), including its now-superseded specs (e.g. Verified/approval states, old 00–22 numbering, Supabase-as-default without the current lock/KYC model).
>
> - **Do not edit, rewrite or delete** anything below this banner.
> - **Do not use it as the source of truth.** For current architecture, rules and status, read [`Done/000_ChatgptWithMePlanProjectOverview.md`](000_ChatgptWithMePlanProjectOverview.md) first, then [`RuleOfThisWev.md`](../RuleOfThisWev.md), then the canonical [`03_Authentication.md`](03_Authentication.md).
> - Emoji, ASCII separators, typos and Bangla spellings are intentionally preserved as-is.
>
> ---

দারুণ। আমরা এখন **Feature Documentation** শুরু করছি।

এটা শুধু Login/Register-এর ডকুমেন্ট হবে না। এটা পুরো **Authentication & Authorization System**-এর Blueprint হবে, যাতে Lovable.dev বুঝতে পারে ভবিষ্যতে Authentication কীভাবে কাজ করবে।

---

# 📚 Documentation Progress

| Status | Document |
|---------|----------|
| ✅ Done | `00_Master_Project_Specification.md` |
| ✅ Done | `01_Project.md` |
| ✅ Done | `02_UI_Design_System.md` |
| ✅ Done | `03_Authentication.md` |
| ⏳ Pending | `04_Database.md` |

---

````md
# 📘 03_Authentication.md

# Document Information

Document Name:
Authentication System

Version:
1.0

Status:
Planning

Priority:
Critical

Related Documents:

00_Master_Project_Specification.md

01_Project.md

02_UI_Design_System.md

04_Database.md

---

# Purpose

এই Document-এর উদ্দেশ্য হলো পুরো Project-এর Authentication এবং Authorization System-এর সম্পূর্ণ Architecture নির্ধারণ করা।

Authentication System হবে Secure, Scalable এবং Production Ready।

Authentication শুধুমাত্র Login করার জন্য নয়, বরং পুরো Project-এর Permission System-এর Foundation।

---

# Authentication Philosophy

Authentication হবে—

Secure

Simple

Fast

Modern

Scalable

Role Based

Production Ready

---

# Authentication Provider

Backend

Supabase Auth

---

# Login Methods

বর্তমান Version

✅ Email + Password

Future Version

Google Login

GitHub Login

Facebook Login

Apple Login

Phone OTP

Magic Link

---

# Registration

User নতুন Account তৈরি করতে পারবে।

Required Fields

Full Name

Username (Future)

Email

Password

Confirm Password

Accept Terms

Optional

Profile Image

Phone Number

Country

Bio

---

# Email Verification

Future Support

Email Verification

Verification Link

Resend Verification Email

---

# Login

User Email ও Password ব্যবহার করে Login করবে।

Remember Me

Future

Session Persistence

Enabled

---

# Forgot Password

User Password ভুলে গেলে—

Forgot Password

Email Verification

Reset Password Link

Create New Password

Success Confirmation

---

# Change Password

Logged In User

Current Password

New Password

Confirm Password

---

# Session Management

User Login করলে—

Secure Session তৈরি হবে।

Refresh Token ব্যবহার হবে।

Session Automatically Renew হবে।

Logout করলে Session Destroy হবে।

---

# User Roles

Authentication-এর পরে Role Detect হবে।

Supported Roles

Admin

Paid Student

User

Future

Teacher

Moderator

Guest

---

# Authentication Flow

User Open Website

↓

Login অথবা Register

↓

Supabase Authentication

↓

User Verified

↓

Role Fetch

↓

Permission Check

↓

Redirect Dashboard

---

# Redirect Rules

Admin

→ Admin Dashboard

Paid Student

→ Student Dashboard

User

→ User Dashboard

Guest

→ Public Home

---

# Route Protection

Public Routes

Home

About

Courses

Blog

Contact

Privacy

Terms

Private Routes

Dashboard

Profile

Settings

Feed Create

Saved Posts

Admin Routes

Admin Dashboard

CMS

Role Management

Analytics

Moderation

---

# Permission Rules

Guest

Read Only

User

Own Content

Paid Student

Student Features

Admin

Full Access

---

# Account Status

Active

Inactive

Pending Verification

Suspended

Banned

Deleted

---

# Profile Information

Each User Profile Contains

ID

Full Name

Avatar

Email

Role

Bio

Country

Created Date

Last Login

Status

---

# Authentication Components

Login Page

Register Page

Forgot Password

Reset Password

Email Verification

Profile

Logout Button

Protected Route

Role Guard

Permission Guard

Session Provider

---

# Security Rules

Password Never Stored Plain Text

Secure Cookies

HTTPS Only

JWT Authentication

Refresh Token

Role Validation

Permission Validation

Protected Dashboard

Protected API

Row Level Security

---

# Validation Rules

Email Required

Password Required

Minimum Password Length

Strong Password Recommended

Unique Email

Future

Username Unique

Phone Unique

---

# Error Messages

Invalid Email

Wrong Password

Account Not Found

Email Already Exists

Verification Required

Account Suspended

Permission Denied

Network Error

---

# Success Messages

Registration Successful

Login Successful

Password Updated

Verification Email Sent

Logout Successful

---

# Future Authentication Features

Two Factor Authentication (2FA)

Login History

Active Sessions

Device Management

Trusted Devices

Magic Login

OTP Login

Biometric Login (Future Mobile)

---

# Authentication Rules

Authentication Required Before Accessing Protected Pages.

Every Logged-In User Must Have Exactly One Role.

Every Request Must Validate User Session.

Permission Must Be Checked Before Data Access.

Never Trust Client-Side Role Alone.

Always Validate Permissions From Backend.

---

# Acceptance Criteria

✔ User Can Register

✔ User Can Login

✔ User Can Logout

✔ Session Persists Correctly

✔ Protected Routes Work

✔ Roles Work Correctly

✔ Admin Has Full Access

✔ Paid Student Has Student Access

✔ User Has User Access

✔ Unauthorized Access Is Blocked

---

# Notes

Authentication System must remain independent from Feed, Comments, Likes and other modules.

Future features should integrate with Authentication without modifying its core architecture.

---

# End of Document
````

---

# ✅ Progress Update

| Status | Document |
|---------|----------|
| ✅ Done | `00_Master_Project_Specification.md` |
| ✅ Done | `01_Project.md` |
| ✅ Done | `02_UI_Design_System.md` |
| ✅ Done | `03_Authentication.md` |
| ⏳ Next | `04_Database.md` |

## 💡 আমার একটি প্রস্তাব

`04_Database.md` হবে আমাদের **সবচেয়ে গুরুত্বপূর্ণ ডকুমেন্টগুলোর একটি**। সেখানে শুধু `posts` টেবিল নয়, পুরো Database Architecture থাকবে:

- `users`
- `profiles`
- `roles`
- `posts`
- `post_images`
- `comments`
- `comment_replies`
- `likes`
- `notifications`
- `saved_posts`
- `attachments`
- `activity_logs`
- `settings`
- Foreign Keys
- Relationships
- Row Level Security (RLS)
- Indexing Strategy
- Naming Convention
- Soft Delete Strategy

আমার মতে, `04_Database.md`-কে Project-এর **Database Constitution** হিসেবে তৈরি করা উচিত, কারণ পরের সব Feature (Feed, Comments, Likes, Notifications) এই Database Design-এর উপর ভিত্তি করেই তৈরি হবে।
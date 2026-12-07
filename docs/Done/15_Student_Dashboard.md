এখন থেকে আমরা `15_Student_Dashboard.md` শুরু করব। আগের মতো একটি Part-এ একটি নির্দিষ্ট কাজের গ্রুপ থাকবে, যাতে Lovable-এ পরে ফিচার তৈরি করতে সুবিধা হয় এবং আগের কাজ নষ্ট না হয়।

## কী কী করতে হবে

- Part 1: Dashboard Foundation, Paid Student ও সাধারণ User-এর পার্থক্য, Layout এবং Navigation
- Part 2: Dashboard Overview, Stats Cards, Quick Actions ও Recent Activity
- Part 3: My Posts — নিজের পোস্ট দেখা, ফিল্টার, Edit, Delete এবং Status
- Part 4: Saved Posts — সংরক্ষিত পোস্ট, Remove, Search ও Filter
- Part 5: Notifications — Unread/Read, Notification Center ও Quick Actions
- Part 6: Activity Timeline, Comments, Likes ও নিজের কার্যকলাপ
- Part 7: Account Settings, Profile, Password ও Privacy
- Part 8: Paid Student-এর বিশেষ সুবিধা ও সাধারণ User-এর সীমাবদ্ধতা
- Part 9: Database, API, Role Permissions, RLS ও Security Integration
- Part 10: Responsive Design, Accessibility, Performance ও Acceptance Criteria
- Part 11: Related Documents, Future Features ও Document Status

গুরুত্বপূর্ণ: এগুলো এখন Specification/Documentation-এর কাজ। ডকুমেন্ট লেখা শেষ হওয়া মানেই ওয়েবসাইটে ফিচারগুলো বাস্তবে তৈরি হয়ে গেছে—এমন নয়। Implementation ও Testing আলাদাভাবে যাচাই করতে হবে।

এবার `15_Student_Dashboard.md`-এর Part 1 শুরু করি।

# 📘 15_Student_Dashboard.md

## Part 1 — Dashboard Foundation & Navigation

### 1. Document Information

- **Document Name:** `15_Student_Dashboard.md`
- **Module:** Student & User Dashboard
- **Project:** Best Time Learn – Digital IT (BTLDiT)
- **Version:** 1.0
- **Status:** Part 1 — Implemented 2026-11-19; Part 2 — Implemented 2026-12-06; Part 3 — Implemented 2026-12-06; Part 4 — Implemented 2026-12-06; Part 5 — Implemented 2026-12-06; Part 6 — Implemented 2026-12-07; Part 7 — Implemented 2026-12-07 (Parts 8–11 remain Specification Draft)
- **Priority:** High
- **Architecture:** Role-Based Dashboard
- **Backend:** Supabase / PostgreSQL
- **Frontend:** Existing project stack
- **Related Modules:** Authentication, Roles, Facebook Feed, Post Creation, Visibility, Saved Posts, Notifications, Admin CMS

---

### 2. Purpose

The Student Dashboard provides a personalized workspace where authenticated users can manage their posts, saved content, notifications, account settings, and activity.

The dashboard must provide different experiences based on the user's assigned role.

**Supported Roles:**

1. **Admin:** Uses the Admin CMS for administrative operations.
2. **Paid Student:** Accesses student-specific features and any benefits explicitly granted to their account.
3. **User:** Accesses standard dashboard features according to their permissions.

The dashboard is part of the BTLDiT Learning, Productivity, Planning, and Collaboration platform. It is not intended to become a separate social networking system.

### 3. Main Objectives

The dashboard must:

- Give each user a personalized overview.
- Provide quick access to important features.
- Allow users to manage their own posts.
- Display saved posts and notifications.
- Show relevant account activity.
- Provide profile, privacy, and account settings.
- Apply role-based access control consistently.
- Prevent unauthorized access to private posts and restricted information.
- Enforce authorization server-side for every protected route and action; never trust client-provided user IDs, roles, paid flags, or account status.
- Scope every list, query, and detail view to the current user's own data plus explicitly authorized content (ownership scope).
- Respect Row-Level Security and visibility rules everywhere; private posts, saved items, activity, and notifications must never leak across users or through search.
- Use real records for all counts and statistics — never placeholder or fabricated numbers; loading, empty, and error states are mandatory.
- Follow One Prompt = One Feature; do not redesign or rewrite completed modules while working on the dashboard.
- Work correctly on desktop, tablet, and mobile devices.
- Reuse existing modules instead of creating duplicate systems.

### 4. Dashboard Role Structure

#### 4.1 Paid Student Dashboard

Paid Students receive the standard dashboard features available to their account, plus additional student-specific features where those features are defined and enabled.

Potential student-specific features include:

- Learning dashboard shortcuts.
- Course or batch information, if integrated.
- Student resources and learning materials, if authorized.
- Learning-related announcements, if configured.
- Student support links, if available.
- Paid Student role badge.

**Important:** Paid Student status alone must not automatically grant access to every course, private post, paid resource, or administrative function. Each resource must have its own access rules.

#### 4.2 General User Dashboard

General Users receive the standard features permitted by their role.

Expected features include:

- Dashboard overview.
- My Posts.
- Saved Posts.
- Notifications.
- Activity.
- Profile settings.
- Account settings.
- Available feed and collaboration features.

General Users must not access Paid Student-only resources unless they independently satisfy the required permissions.

#### 4.3 Admin Access

Admins use the separate Admin CMS for administrative operations.

The regular dashboard may provide an authorized shortcut to the Admin CMS, but it must not replace the CMS or expose administrative controls to ordinary users.

Admin permissions must be validated by the backend.

### 5. Dashboard Access Rules

| User State                              | Expected Behavior                                                               |
| --------------------------------------- | ------------------------------------------------------------------------------- |
| Logged out                              | Redirect to the existing sign-in flow when accessing protected dashboard routes |
| Authenticated User                      | Open the standard dashboard                                                     |
| Authenticated Paid Student              | Open the dashboard with authorized student features                             |
| Authenticated Admin                     | Open the configured Admin CMS or authorized admin entry point                   |
| Suspended account                       | Block restricted actions and apply the configured account policy                |
| Inactive or expired student entitlement | Re-evaluate access to paid resources                                            |
| Unauthorized route access               | Deny access and display an appropriate message                                  |
| Deleted or unavailable account          | Prevent normal dashboard access according to the account policy                 |

Authentication identifies the user; authorization determines what the user may access.

**Authentication is not authorization.** Every protected dashboard route and every action must be authorized server-side, based on the current session and the account's stored role, entitlement, and status — never on client-provided IDs, roles, or paid flags. Direct URL access must follow exactly the same rules as sidebar navigation (see Section 8).

**Ownership Scope:** A user may see and edit only their own posts, saved items, profile, and activity unless explicitly authorized for additional content. Administrative privileges never belong to an ordinary dashboard session; administrative operations belong to the Admin CMS.

**Visibility & RLS:** The dashboard must respect the existing visibility and Row-Level Security rules (`09_Visibility.md`, `04_Database.md`). No dashboard surface — overview, lists, search, activity, notifications, or saved items — may expose another user's private content or paid-only content without explicit authorization.

### 6. Dashboard Layout

The dashboard should use a consistent application layout.

#### 6.1 Desktop Layout

Recommended structure:

- **Sidebar:** Main dashboard navigation.
- **Topbar:** Page title, search shortcut if available, notification indicator, and profile menu.
- **Main Content:** Overview, selected page, or module content.
- **Optional Right Panel:** Contextual information or useful shortcuts where appropriate.

The layout must reuse the existing BTLDiT design system, navigation patterns, colors, typography, spacing, and components wherever possible.

Do not redesign the entire application just to introduce the dashboard.

#### 6.2 Tablet Layout

- Sidebar may collapse into a compact navigation panel.
- Main content must resize without horizontal overflow.
- Important actions must remain accessible.
- Navigation must remain usable with touch input.

#### 6.3 Mobile Layout

- Use a compact header and mobile-friendly navigation.
- The sidebar may become a drawer or another established mobile navigation pattern.
- Cards and lists must fit the viewport.
- Buttons and interactive controls must be touch-friendly.
- Important information must not be hidden behind hover-only interactions.
- Avoid unnecessary animations and decorative effects.

### 7. Dashboard Navigation

The navigation must be permission-aware.

Recommended items:

1. **Overview** — Dashboard home.
2. **My Posts** — Posts created by the current user.
3. **Saved Posts** — Posts saved by the current user.
4. **Notifications** — Notifications available to the current user.
5. **Activity** — The user's permitted activity history.
6. **My Profile** — Public-facing profile information.
7. **Account Settings** — Account and privacy preferences.
8. **Learning** — Optional student-specific entry point when the learning module exists and the user has access.
9. **Admin CMS** — Admin-only entry point when authorized.
10. **Help / Support** — Optional link to the configured support system.
11. **Sign Out** — Securely end the current session.

Navigation items must not appear as active features when their underlying modules do not exist or are not enabled. Optional modules must be clearly marked as unavailable or omitted until implemented.

### 8. Navigation Behavior

- Selecting a navigation item opens the corresponding authorized route.
- The active item reflects the current route.
- Direct URL access must follow the same permission rules as sidebar navigation.
- The selected page should remain identifiable after refresh.
- Browser Back and Forward navigation must work normally.
- Navigation must not expose hidden or private resources.
- A failed request must show a useful error state.
- Loading states must prevent confusing duplicate actions.
- Deep links to dashboard sections must resolve to the authorized route, or to a safe fallback when the target is missing or not accessible.
- Optimistic UI updates must include error recovery (visible failure, rollback, or retry) and must never present an unconfirmed write as completed.
- Dashboard navigation must never expose or imply access to other users' private resources.
- Signing out must use the existing authentication flow and clear the applicable session state.
- Navigation must follow the project's established route naming conventions.

**Implementation Rule:** Reuse existing authentication, role checks, UI components, and route structure. Do not create duplicate authentication logic or a second role system.

---

## Part 1 Acceptance Criteria

Part 1 is ready for implementation review when:

- Paid Student and General User dashboard requirements are defined.
- Admin access is separated from ordinary dashboard permissions.
- Desktop, tablet, and mobile layouts are specified.
- Navigation items and their purposes are documented.
- Route access is protected by authorization checks.
- Every protected route and action is authorized server-side; hiding UI elements alone is not considered protection.
- Ownership scoping is enforced for posts, saved items, profile, and activity — a user cannot access another user's data without explicit authorization.
- Dashboard surfaces respect visibility/RLS rules and never leak private or paid content across users.
- Deep links and direct URL access behave the same as sidebar navigation, including denied access states.
- Loading, empty, and error states are defined for dashboard data sections.
- Optional modules are not presented as completed features.
- Existing project design and architecture are preserved.
- The dashboard does not bypass existing post visibility or role permissions.

## Related Documents

- `01_Project.md`
- `02_UI_Design_System.md`
- `03_Authentication.md`
- `04_Database.md`
- `05_Roles.md`
- `06_Facebook_Feed.md`
- `07_Post_Creation.md`
- `08_Rich_Text_Editor.md`
- `09_Visibility.md` (critical — post access rules)
- `10_Comments.md`
- `11_Likes.md`
- `12_Notifications.md`
- `13_Search.md`
- `14_Admin_CMS.md`
- `16_User_Profile.md`
- `17_Roadmap.md`
- `18_Testing.md`

*Note: If your project already uses different filenames or numbering, retain the existing filenames rather than renaming files solely to match this reference list.*

## Document Status

- **Part 1:** Dashboard Foundation & Navigation — Implemented 2026-11-19
- **Part 1 Implementation:** Implemented 2026-11-19 — `src/pages/Dashboard.tsx` (role-aware `/dashboard` route, behind `RequireAuth`), sidebar "Dashboard" entry in `AppShell.tsx`. Verified: `tsc -b` ✓, `oxlint` (no new findings) ✓, production `vite build` ✓, runtime smoke test as Admin / Paid Student / User (zero console errors; role-correct tiles) ✓. Full QA — RLS / cross-user negative tests, a11y audit, automated suite — pending (`18_Testing.md`); do not read this as "fully verified".
- **Part 2:** Dashboard Overview, Stats Cards, Quick Actions & Recent Activity — Implemented 2026-12-06
- **Part 2 Implementation:** Implemented 2026-12-06 in `src/pages/Dashboard.tsx` — real-store, per-user Stats Cards (My Posts / Saved Posts / Unread / 30-day activity), role-aware Quick Actions, Recent Activity with visibility-checked links + safe fallbacks, Recent Posts with status labels + edit links, notification preview, and independent loading/empty/error/partial-failure states. Verified: `tsc -b` ✓, `oxlint` (no findings in `Dashboard.tsx`) ✓, production `vite build` ✓, runtime smoke `scripts/smoke-dashboard-part2.mjs` 40/40 PASS across Admin / Paid Student / General User (zero console errors). Full QA — RLS / cross-user negative tests, a11y audit, automated suite — pending (`18_Testing.md`); do not read this as "fully verified".
- **Part 3:** My Posts — Listing, Filters, Search, Edit, Delete & Post Status Management — Implemented 2026-12-06
- **Part 3 Implementation:** Implemented in `src/pages/MyPosts.tsx` on `/my-posts` (RequireAuth) with a sidebar entry and dashboard/profile deep links. Reuses `PostCard`, `postStore`, `canSeePost`, `/create?edit=` / `/create?duplicate=`, the draft registry and the existing soft-delete policy. Adds owner-scoped search (title/body/category/tags), status/visibility/category/date/media filters, sort, active-filter chips, Clear Filters, pagination/Load More, status statistics, loading/empty/no-result/error/permission states, confirmed soft delete with count refresh, archive/unarchive, copy-link and View actions. Shared derived labels live in `src/lib/post-status.ts`; no second post system or visibility matrix was added. Verified: `tsc -b` ✓, `oxlint` (no findings in `MyPosts.tsx`) ✓, production `vite build` ✓, `scripts/smoke-dashboard-part3.mjs` 41/41 PASS + Part 2 smoke 40/40 PASS across all roles (zero console errors). Full QA — live Supabase RLS/API, a11y audit, automated suite — pending (`18_Testing.md`); do not read this as "fully verified".
- **Part 4:** Saved Posts — Listing, Search, Filters, Remove Saved Posts & Access Control — Implemented 2026-12-06
- **Part 4 Implementation:** Implemented in `src/pages/Saved.tsx` on the existing `/saved` route (behind `RequireAuth`). Reuses `PostCard`, `savedPostStore` / `toggleSavedPost`, `postStore`, `canSeePost`, the saved-comment registry and the existing feed deep links. The page shows a count of authorised saved records only, searches title/body/author/category/tags, offers Category / Author / Visibility / Media filters with active chips + Clear Filters, sorts by Recently Saved / Oldest Saved / Newest Published / Oldest Published, and supports Load More. Remove clears only the bookmark and leaves the original post untouched; Feed and Dashboard read the same store afterwards. Loading, empty, no-result, error, retry, auth-guard and responsive states are covered. The existing Saved Comments section is preserved below the saved-post list. A separate Saved timestamp is not recorded, so no fake Date Saved filter is offered. The demo store still keeps bookmark ids per browser rather than via backend user/RLS enforcement; live Supabase ownership/RLS remains pending. Verified: `npm.cmd run typecheck` ✓, `npm.cmd run lint` (no new findings in `Saved.tsx`) ✓, `npm.cmd run build` ✓, `scripts/smoke-dashboard-part4.mjs` 30/30 PASS; regressions `smoke-dashboard-part2.mjs` 40/40, `smoke-dashboard-part3.mjs` 41/41, `smoke-comments.mjs` all PASS, `smoke-visibility.mjs` 28/28.
- **Part 5:** Notifications — Notification Center, Read/Unread State, Filters, Preferences & Quick Actions — Implemented 2026-12-06
- **Part 5 Implementation:** Extended the existing `src/pages/Notifications.tsx` and notification store on the existing `/notifications` route (behind `RequireAuth`); no second notification system was introduced. Adds a real authorized count, search (message/actor/type/authorized target title), All/Unread/Read/Social/System/Deleted plus category, priority and date filters, active filter reset, Newest/Oldest/Unread-first sorting and Load More pagination. Individual read/unread and Mark All as Read are owner-checked in the store, return truthful results and refresh the list/count immediately. Same-tab synchronization now updates the topbar/sidebar badges and Dashboard preview via a shared notification-change event, while cross-tab `storage` refreshes still work. Post-backed notifications re-check `canSeePost`; missing/private/restricted targets render a safe unavailable state with no title, preview or link. Preferences expose only the six supported in-app categories; system/critical stays enabled and unimplemented email/push channels are not shown as functional. Loading, empty, no-result, error/retry, auth-guard and 240–1280px responsive states are covered. The demo store is still localStorage-backed; live Supabase ownership, RLS and API enforcement remain pending. Verified: `npm.cmd run typecheck` ✓, `npm.cmd run lint` (no findings in `Notifications.tsx` / `demo-store.ts` / `AppShell.tsx` / `Dashboard.tsx`) ✓, `npm.cmd run build` ✓, `scripts/smoke-dashboard-part5.mjs` 36/36 PASS; regressions `smoke-notifications.mjs` 18/18, `smoke-dashboard-part2.mjs` 40/40, `smoke-dashboard-part3.mjs` 41/41, `smoke-dashboard-part4.mjs` 30/30, `smoke-comments.mjs` all PASS, `smoke-visibility.mjs` 28/28.
- **Part 6:** Activity Timeline — User Activity History, Comments, Likes, Post Updates & Activity Filters — Implemented 2026-12-07
- **Part 6 Implementation:** Implemented in `src/pages/ActivityTimeline.tsx` on the new `/activity` route (behind `RequireAuth`), with a sidebar "Activity" entry and a Dashboard "Activity Timeline" quick action. It extends the existing audit trail instead of adding a second activity system: `src/lib/activity-defs.ts` defines the user-facing action allowlist and a same-tab change signal, and `src/lib/user-activity.ts` returns only events whose `actorId` is the signed-in user, maps supported actions to Posts / Comments & replies / Likes & reactions / Saved posts / Account, and resolves each related post through the live `canSeePost` check. The page adds keyword search (activity label, category and authorized post title only), type/date filters with custom-range validation, Newest/Oldest sorting, Clear Filters, Load More pagination, loading/empty/no-result/error states, a details dialog, and 240–1280px responsive/accessibility support. Restricted, missing and deleted targets never show a stored title or a dead link; only the live post title is rendered while authorization passes. Genuine recording was extended so `addPost` logs `post_created`, approval logs a separate `post_published` event attributed to the author, and `toggleSavedPost` logs `post_saved` / `post_unsaved` when an actor is supplied. Drafts remain excluded because their event details embed draft titles and drafts are outside Part 6. The demo store is still localStorage-backed: live Supabase ownership, RLS, API enforcement, server-side event immutability/retention and cross-device activity are **not** implemented or verified. Comment activity links to its parent post because the feed does not support deep-linking to an individual comment. Verified: `npm.cmd run typecheck` ✓, `npm.cmd run lint` (no findings in the new Part 6 files; only pre-existing `CoursePlayer.tsx` warnings) ✓, `npm.cmd run build` ✓, `scripts/smoke-dashboard-part6.mjs` 50/50 PASS; regressions `scripts/smoke-dashboard-part2.mjs` 40/40, `part3` 41/41, `part4` 30/30, `part5` 36/36, `smoke-notifications.mjs` 18/18, `smoke-comments.mjs` all PASS and `smoke-visibility.mjs` 28/28.
- **Part 7:** Account Settings, Profile, Password & Privacy — Implemented 2026-12-07
- **Part 7 Implementation:** Implemented in `src/pages/AccountSettings.tsx` on `/settings` (behind `RequireAuth`) with sidebar/account-menu/mobile-navigation links, a Dashboard quick action, and a Profile link. Reuses the existing account/auth store and PBKDF2 password flow for profile, username, bio, safe website URL and avatar updates, current-password verification, policy and last-five reuse checks, fresh salt/hash, `passwordChangedAt`, and security-event logging. Privacy adds one enforced `discoverable` preference (Members directory + global member search); admins and the owner retain access, and the moderator hide lock cannot be overridden. Notification preferences reuse the existing `/notifications?prefs=1` editor; account deletion reuses the existing `/settings/delete-account` flow. Email/phone/role/status remain read-only; email verification, MFA, active-session review/revoke, sign-out-all and deactivation are explicitly shown as unavailable rather than fabricated. Verified: `npm.cmd run typecheck` ✓, `npm.cmd run lint` (no new findings attributable to Part 7) ✓, `npm.cmd run build` ✓, `scripts/smoke-dashboard-part7.mjs` 52/52 PASS. Regressions: Part 2 40/40, Part 3 41/41, Part 4 30/30, Part 5 36/36, Part 6 50/50, notifications 18/18, comments PASS, visibility 28/28, profile 15/15, global-search 22/22, search PASS, responsive PASS, accessibility 14/14. The demo store is localStorage-backed; live Supabase RLS/API, cross-device settings, server-side privacy enforcement, SMTP verification, MFA and a session registry remain unimplemented and unverified.
- **Parts 8–11:** Specification Draft (already present later in this same file — see each Part's own Document Status section)
- **Overall Document:** In Progress (Parts 1–11 drafted; not yet approved)
- **Implementation Status:** Partially Implemented (Parts 1–7 implemented; backend RLS/API and Parts 8–11 not verified)

### Next Part

**Part 8 — Student Dashboard Integration, Global Search, Quick Navigation & Cross-Module Consistency** — Part 7 is implemented; this same file contains the Part 8 specification below.

### Part 1 Review Note (2026-11-19)

এই Part 1 রিভিউ করে আপডেট করা হয়েছে:

- Related Documents-এর ফাইলের নাম প্রজেক্টের আসল ফাইলের সাথে মিলিয়ে ঠিক করা হয়েছে (`09_Visibility.md`, `10_Comments.md`, `11_Likes.md`, `12_Notifications.md`, `13_Search.md`) এবং `08_Rich_Text_Editor.md`, `16_User_Profile.md`, `17_Roadmap.md`, `18_Testing.md` যোগ করা হয়েছে।
- মূল Core Rules অনুযায়ী server-side authorization, ownership scope, visibility/RLS, real-data (loading/empty/error states) এবং One Prompt = One Feature নিয়ম যোগ করা হয়েছে — `05_Roles.md` ও `09_Visibility.md`-এর সাথে সামঞ্জস্যপূর্ণ।
- Navigation Behavior-এ deep link এবং optimistic UI / error recovery নিয়ম যোগ করা হয়েছে।
- Related Documents ছাড়াও Parts 2–11 এই ফাইলেই আছে — Document Status ব্লকটি সেই বাস্তবতা অনুযায়ী আপডেট করা হয়েছে।

মনে রাখবে: স্পেসিফিকেশন লেখা থাকা মানে ফিচার তৈরি হওয়া নয়। Part 1-এর Implementation 2026-11-19-এ, Part 2-এর Implementation 2026-12-06-এ (`/dashboard`), Part 3-এর Implementation 2026-12-06-এ (`/my-posts`), Part 4-এর Implementation 2026-12-06-এ (`/saved`), Part 5-এর Implementation 2026-12-06-এ (`/notifications`), Part 6-এর Implementation 2026-12-07-এ (`/activity`) এবং Part 7-এর Implementation 2026-12-07-এ (`/settings`) করা হয়েছে; build + runtime smoke test দিয়ে যাচাই করা হয়েছে। বাকি Part 8–11 এখনো specification-মাত্র — তাদের Implementation ও Testing আলাদাভাবে যাচাই করতে হবে; live Supabase RLS/API enforcement এখনো যাচাই হয়নি।






#
#
#
*---
*---
#
#
#

এবার `15_Student_Dashboard.md`-এর Part 2 — Dashboard Overview, Stats Cards, Quick Actions & Recent Activity সম্পূর্ণ কপি-পেস্ট করার মতো করে দেওয়া হলো।

# 📘 15_Student_Dashboard.md

## Part 2 — Dashboard Overview, Stats Cards, Quick Actions & Recent Activity

### 9. Dashboard Overview

#### 9.1 Purpose

The Dashboard Overview is the main landing page for authenticated Paid Students and General Users.

It provides a quick summary of the user's content, saved posts, notifications, and recent activity.

The overview must display only information that the currently authenticated user is authorized to access.

#### 9.2 Overview Structure

The main overview should contain the following sections:

1. Welcome Header
2. Account and Role Information
3. Stats Cards
4. Quick Actions
5. Recent Activity
6. Recent Posts
7. Recent Notifications
8. Optional Student Information

Only implemented and supported modules should appear as functional dashboard sections.

#### 9.3 Welcome Header

The welcome header should display:

- A greeting such as `Welcome back!`
- The user's display name, when available.
- A short dashboard description.
- The user's role badge, when appropriate.
- The current date, if useful to the interface.
- Optional shortcuts to frequently used features.

Example:

**Welcome back, Santun!**

Manage your posts, saved content, notifications, and recent activity from one place.

The greeting must use the authenticated user's profile information rather than a hardcoded name.

If the display name is unavailable, use a neutral fallback such as `Welcome back!`.

#### 9.4 Role Information

The overview may display the user's current role:

- Admin
- Paid Student
- User

Role labels must come from the trusted authorization system.

A role badge is informational only. Hiding or displaying a badge must never determine actual permissions.

Student-specific labels must not be displayed when the user's student entitlement is inactive or unavailable.

---

### 10. Stats Cards

#### 10.1 Purpose

Stats Cards summarize the current user's important dashboard information.

The dashboard should use a simple, readable card layout that follows the existing BTLDiT UI Design System.

#### 10.2 Recommended Stats Cards

**Card 1 — My Posts**

Displays the number of posts created by the current user that meet the project's counting rules.

- Label: `My Posts`
- Value: Total count of eligible posts.
- Action: Open My Posts.
- Icon: Use an appropriate existing interface icon.

**Card 2 — Saved Posts**

Displays the number of posts saved by the current user.

- Label: `Saved Posts`
- Value: Total saved posts that remain available to the user.
- Action: Open Saved Posts.

**Card 3 — Unread Notifications**

Displays the number of unread notifications belonging to the current user.

- Label: `Unread Notifications`
- Value: Current unread notification count.
- Action: Open Notifications.

**Card 4 — Recent Activity**

Displays a supported summary of recent activity.

Possible values include the number of activity records during a configured period.

- Label: `Recent Activity`
- Value: A defined activity count or summary.
- Action: Open Activity.

The activity period and counting rules must be consistent across the dashboard.

#### 10.3 Optional Stats Cards

Additional cards may be introduced when the required modules exist:

- Published Posts
- Draft Posts
- Pending Posts
- Learning Progress
- Enrolled Courses
- Upcoming Classes
- Assignment Progress

Learning-related cards must appear only when the relevant learning module and data are integrated.

Do not display fake progress, invented statistics, or hardcoded counts.

#### 10.4 Stats Card Rules

- Counts must be calculated from authorized backend data.
- Each user's data must remain isolated.
- Stats must reflect the latest available data.
- Counts must follow documented status and visibility rules.
- Deleted or excluded records must be handled consistently.
- A missing count must not silently appear as a misleading value.
- Use loading placeholders while data is being retrieved.
- Display a useful error state if data cannot be loaded.
- A value of zero must display as `0`, not as missing data.
- Clicking a card must open the corresponding authorized page.
- Cards must be keyboard-accessible and usable on touch devices.

#### 10.5 Counting Rules

| Statistic            | Counting Rule                                                                       |
| -------------------- | ----------------------------------------------------------------------------------- |
| My Posts             | Count posts owned by the authenticated user that satisfy the agreed inclusion rules |
| Saved Posts          | Count valid saved-post records belonging to the authenticated user                  |
| Unread Notifications | Count unread notifications belonging to the authenticated user                      |
| Recent Activity      | Count eligible activity records within the configured period                        |
| Published Posts      | Count the user's published posts when this status exists                            |
| Draft Posts          | Count the user's saved drafts when draft support exists                             |

**Important:** The dashboard must use the actual post status model defined in the Database and Post Creation specifications. Do not introduce conflicting status names or duplicate counting logic.

---

### 11. Quick Actions

#### 11.1 Purpose

Quick Actions allow users to access common tasks without navigating through multiple pages.

Quick Actions must respect the current user's role and permissions.

#### 11.2 Recommended Quick Actions

**Action 1 — Create Post**

- Opens the existing post creation interface.
- Uses the current Post Creation module.
- Applies existing validation, visibility, and publishing rules.
- Must not create a second post creation workflow.

**Action 2 — View My Posts**

- Opens the user's own post list.
- Displays only posts the current user is authorized to manage.
- Allows available post actions according to ownership and permissions.

**Action 3 — View Saved Posts**

- Opens the existing Saved Posts interface.
- Displays the user's saved posts that remain accessible.
- Allows the user to remove saved items.

**Action 4 — View Notifications**

- Opens the notification center.
- Displays notifications available to the current user.
- Preserves the existing read/unread behavior.

**Action 5 — Edit Profile**

- Opens the existing profile editing interface.
- Allows only permitted profile fields to be changed.
- Applies the existing profile validation rules.

**Action 6 — Account Settings**

- Opens the account settings page.
- Displays the settings available to the current user.

#### 11.3 Role-Specific Quick Actions

Paid Students may see additional actions when the relevant features are available and authorized:

- View My Courses
- Open Learning Materials
- View Class Schedule
- Open Student Support

General Users must not receive unauthorized access to Paid Student-only resources.

Admin-only actions must remain within the authorized Admin CMS.

#### 11.4 Quick Action Behavior

- Each action must perform the function indicated by its label.
- Disabled features must not appear as working actions.
- Prevent duplicate submissions during loading.
- Show a clear response when an action fails.
- Keep labels descriptive and accessible.
- Use consistent icons from the existing design system.
- Support keyboard navigation and touch interaction.
- Do not introduce unnecessary animations or decorative effects.

---

### 12. Recent Activity

#### 12.1 Purpose

The Recent Activity section summarizes relevant actions performed by the current user.

It helps users understand what they have recently done without opening each individual module.

#### 12.2 Supported Activity Types

Depending on implemented features, activity records may include:

- Created a post.
- Edited a post.
- Published a post.
- Saved a post.
- Removed a saved post.
- Added a comment.
- Replied to a comment.
- Liked a post or comment.
- Changed a reaction.
- Updated profile information.
- Updated account settings.

Only activities supported by the system's activity tracking model should appear.

#### 12.3 Activity Item Structure

Each activity item may contain:

- Activity icon.
- Short action description.
- Related content title or safe preview.
- Relative timestamp.
- Optional link to the relevant item.
- Optional activity category.

Example:

**Created a post**

Getting Started with Web Development

*2 hours ago*

Another example:

**Saved a post**

Introduction to JavaScript

*Yesterday*

Examples are illustrative only. Actual activity text and timestamps must come from real activity records.

#### 12.4 Activity Ordering

- Display the newest eligible activity first.
- Use a consistent timestamp and ordering rule.
- Handle records with identical timestamps deterministically.
- Use pagination or a Load More control when appropriate.
- Avoid loading the entire activity history on the overview page.
- Show only the configured number of recent items.
- Provide a link to the full Activity page when available.

#### 12.5 Activity Privacy

Activity records must not reveal private or unauthorized information.

- A user may view only activity they are authorized to access.
- Private post titles and previews must not leak through activity descriptions.
- If related content is deleted or becomes inaccessible, hide sensitive details or display a safe fallback.
- Activity links must recheck authorization when opened.
- Admin activity records must remain restricted to authorized administrative interfaces.
- Do not expose internal security events or private system logs in the regular dashboard.

#### 12.6 Empty State

When no activity exists, display a friendly message.

Example:

**No recent activity yet.**

Your recent actions will appear here as you start using the platform.

Do not populate the section with fabricated activity.

#### 12.7 Activity Loading and Errors

- Display a loading state while activity is retrieved.
- Display an empty state when the query succeeds but no records exist.
- Display an error state when retrieval fails.
- Provide a Retry action when appropriate.
- Avoid showing stale activity as current without indicating the limitation.

---

### 13. Recent Posts

#### 13.1 Purpose

The Recent Posts section provides quick access to the user's most recently created or updated posts.

#### 13.2 Display Rules

Each item may show:

- Post title or safe content preview.
- Publication or update timestamp.
- Current post status, when applicable.
- Visibility label, when appropriate.
- Thumbnail, if the post has an authorized image.
- An action to open the post.
- An action to manage the post, when permitted.

#### 13.3 Access Rules

- Retrieve posts owned by the authenticated user.
- Apply the existing visibility and post status rules.
- Never expose another user's private posts.
- Do not show deleted posts as active content.
- Use the existing post ownership and authorization checks.
- Reuse the existing feed and post components where practical.

#### 13.4 Empty State

Example:

**No posts yet.**

Create your first post to begin sharing your learning and productivity updates.

The Create Post action may be shown when posting is enabled for that user.

---

### 14. Recent Notifications Preview

#### 14.1 Purpose

The overview may display a small preview of the user's latest notifications.

The complete notification experience remains part of the Notifications module.

#### 14.2 Display Rules

- Show only notifications belonging to the authenticated user.
- Display read/unread status.
- Show a short notification message and timestamp.
- Link to the relevant content only when the user is authorized to access it.
- Provide a link to view all notifications.
- Use the existing notification logic rather than creating duplicate notification records.

#### 14.3 Unread Count Synchronization

The notification count shown in the overview, topbar, and Notifications page should use a consistent source of truth.

When a notification is marked as read:

- Update the displayed unread count.
- Update the relevant notification state.
- Reflect the change across dashboard components.
- Prevent duplicate count updates caused by repeated requests.

Use the existing notification module's supported synchronization strategy. Real-time updates may be used if they are implemented and configured.

---

### 15. Data Loading and State Management

The dashboard must handle the following states for each independently loaded section:

#### Loading State

- Show a suitable skeleton or loading indicator.
- Avoid misleading placeholder values.
- Prevent repeated requests caused by unnecessary re-renders.

#### Success State

- Display the retrieved data.
- Use consistent formatting for counts and timestamps.
- Keep cards and sections synchronized with their data sources.

#### Empty State

- Explain that no records are currently available.
- Provide a relevant next action when appropriate.
- Do not treat an empty result as a system error.

#### Error State

- Display a user-friendly error message.
- Provide a Retry action where useful.
- Avoid exposing stack traces, database errors, or internal implementation details.
- Record diagnostic information through the existing logging strategy.

#### Partial Failure

If one dashboard section fails, other successfully loaded sections should remain usable whenever possible.

For example, a notification retrieval error should not prevent the My Posts card from displaying valid data.

---

### 16. Database and Backend Integration

The dashboard must reuse the existing database schema and backend services.

Potential data sources include:

- User profile and role information.
- Posts and post statuses.
- Saved-post relationships.
- Notifications and read states.
- Activity logs or activity records.
- Student enrollment or entitlement records, if integrated.

#### Backend Requirements

- Derive the authenticated user identity from the trusted session.
- Do not trust a client-supplied user ID as proof of ownership.
- Apply row-level security (RLS) where supported.
- Validate access to each data source.
- Return only the fields needed by the dashboard.
- Use efficient count queries where appropriate.
- Avoid unnecessary duplicate requests.
- Follow existing database naming and relationship conventions.
- Keep authorization logic consistent with the Roles and Visibility documents.

#### Performance Requirements

- Fetch only the records needed for the overview.
- Limit the number of recent posts, notifications, and activity items.
- Use indexes and optimized queries where appropriate.
- Avoid loading full post histories merely to calculate summary counts.
- Use caching only when it does not expose stale or unauthorized information.
- Revalidate relevant dashboard data after successful actions.

---

### 17. Accessibility and Responsive Behavior

- Use semantic headings and meaningful labels.
- Ensure sufficient text contrast.
- Support keyboard navigation.
- Provide visible focus indicators.
- Do not communicate status through color alone.
- Give interactive icons accessible names.
- Respect reduced-motion preferences.
- Ensure cards and quick actions work on mobile.
- Avoid horizontal overflow.
- Support zoom and readable text sizing.
- Announce important asynchronous status changes appropriately.

---

### 18. Security and Permission Rules

- Dashboard data must be scoped to the authenticated user.
- Role checks must be enforced by trusted backend policies.
- Hiding a card or navigation item is not a security control.
- Private posts must not appear in unauthorized previews.
- Student resources require explicit entitlement checks.
- Admin data must remain inaccessible to ordinary users.
- User-generated content must be safely rendered.
- Sensitive account information must not appear in activity previews.
- Rate limits and existing abuse-prevention rules must remain in effect.
- Failed authorization checks must not reveal private record details.

---

### 19. Part 2 Acceptance Criteria

- The dashboard overview displays real user-specific information.
- Role information reflects the trusted authorization system.
- Stats Cards use defined and consistent counting rules.
- A valid zero count displays as `0`.
- Quick Actions open the correct existing modules.
- Paid Student actions appear only when authorized and implemented.
- General Users cannot access restricted student resources.
- Recent Activity is ordered correctly and uses real records.
- Private content is not exposed through previews.
- Recent Posts follow existing ownership and visibility rules.
- Notification previews use the existing Notifications module.
- Loading, empty, error, and partial-failure states are supported.
- Dashboard data retrieval is efficient.
- Mobile, tablet, desktop, and accessibility requirements are addressed.
- Existing project features and database conventions are preserved.

---

### 20. Related Documents

- `01_Project.md`
- `02_UI_Design_System.md`
- `03_Authentication.md`
- `04_Database.md`
- `05_Roles.md`
- `06_Facebook_Feed.md`
- `07_Post_Creation.md`
- `08_Visibility.md`
- `09_Comments.md`
- `10_Likes.md`
- `11_Notifications.md`
- `12_Search.md`
- `14_Admin_CMS.md`

Use the filenames already established in the project if numbering differs.

---

### 21. Document Status

- **Part 1:** Dashboard Foundation & Navigation — Implemented 2026-11-19
- **Part 2:** Dashboard Overview, Stats Cards, Quick Actions & Recent Activity — Implemented 2026-12-06
- **Part 3:** My Posts — Listing, Filters, Search, Edit, Delete & Post Status Management — Implemented 2026-12-06
- **Part 4:** Saved Posts — Listing, Search, Filters, Remove Saved Posts & Access Control — Implemented 2026-12-06
- **Part 5:** Notifications — Notification Center, Read/Unread State, Filters, Preferences & Quick Actions — Implemented 2026-12-06
- **Part 6:** Activity Timeline — User Activity History, Comments, Likes, Post Updates & Activity Filters — Implemented 2026-12-07
- **Part 7:** Account Settings, Profile, Password & Privacy — Implemented 2026-12-07
- **Overall Document:** In Progress
- **Implementation Status:** Partially Implemented (Parts 1–7 implemented and smoke-tested through 2026-12-07; backend RLS/API and Parts 8–11 not verified)

**Part 2 Implementation Note (2026-12-06):** Overview, Stats Cards, Quick Actions, Recent Activity, Recent Posts and the Notification preview are implemented in `src/pages/Dashboard.tsx`, all reading the existing demo store and scoped to the signed-in user. `scripts/smoke-dashboard-part2.mjs` passes 40/40 across Admin / Paid Student / General User with zero console errors. Parts 8–11 remain unimplemented and are rendered only as honest Coming Soon entries; Part 7 Account Settings now links to the live `/settings` surface.

### Next Part

**Part 3 — My Posts: Listing, Filters, Search, Edit, Delete & Post Status Management**

## কী কী কাজ হলো?

- Dashboard Overview-এর কাঠামো নির্ধারণ করা হয়েছে।
- Stats Cards-এর তথ্য ও গণনার নিয়ম নির্ধারণ করা হয়েছে।
- Quick Actions-এর আচরণ ও Role-Based সীমাবদ্ধতা নির্ধারণ করা হয়েছে।
- Recent Activity, Recent Posts ও Notifications Preview-এর নিয়ম যোগ করা হয়েছে।
- Database, Security, Loading/Error State এবং Acceptance Criteria যুক্ত করা হয়েছে।

এখন বাকি: `15_Student_Dashboard.md`-এর Part 3 থেকে Part 11। Part 1-এর Dashboard Foundation এবং Part 2-এর Overview সম্পন্ন; পরের অংশে My Posts নিয়ে কাজ হবে।


এবার `15_Student_Dashboard.md`-এর Part 3 — My Posts সম্পূর্ণ কপি-পেস্ট করার মতো করে দেওয়া হলো। এতে পোস্ট লিস্ট, Search, Filter, Edit, Delete, Status Management, Security এবং Acceptance Criteria অন্তর্ভুক্ত আছে।

# 📘 15_Student_Dashboard.md

## Part 3 — My Posts: Listing, Filters, Search, Edit, Delete & Post Status Management

### 22. My Posts — Purpose

The My Posts module allows authenticated users to view and manage posts they have created.

It must integrate with the existing Facebook Feed, Post Creation, Rich Text Editor, Visibility, Comments, Likes, and Database modules.

**Core Rule:** Users may manage only posts they own and are authorized to modify. Administrative moderation must follow the separate Admin CMS permissions.

The module must not create a duplicate post system or bypass existing post visibility rules.

### 23. My Posts Page Structure

The My Posts page should contain:

1. Page Header
2. Create Post Action
3. Post Statistics
4. Search Input
5. Filter Controls
6. Sorting Controls
7. Post List or Card Grid
8. Pagination or Load More
9. Empty State
10. Loading and Error States

#### 23.1 Page Header

Display:

- **Page Title:** My Posts
- **Description:** View and manage the posts you have created.
- **Create Post Button:** Opens the existing Post Creation interface.

The Create Post button must follow the current user's permissions and the existing post creation rules.

#### 23.2 Post Display Layout

Reuse the existing feed card or post component wherever possible.

Each post item may display:

- Post title or content preview.
- Cover image or media thumbnail, if available.
- Creation date.
- Last updated date, when relevant.
- Post status.
- Visibility label.
- Category or tags, if supported.
- Comment and reaction counts, if available.
- Available management actions.

Post previews must be safely rendered and must not expose private information to unauthorized users.

### 24. Post Ownership and Data Scope

The My Posts query must be scoped to the authenticated user.

#### Required Rules

- Retrieve posts owned by the current user.
- Derive the user's identity from the trusted authenticated session.
- Do not trust a client-provided user ID to establish ownership.
- Do not display another user's private or unpublished posts.
- Exclude permanently deleted records.
- Handle soft-deleted records according to the established database policy.
- Apply existing role and post visibility rules.
- Ensure direct URL access follows the same authorization rules.

**Security Rule:** Filtering posts in the frontend is not sufficient. Ownership and permissions must also be enforced by backend authorization and database policies, including RLS where applicable.

### 25. Post Listing

#### 25.1 Default Listing

When the user opens My Posts:

- Display the user's eligible posts.
- Use the established default sort order, normally newest first.
- Show the most relevant post information.
- Apply the default status and visibility rules.
- Provide pagination or Load More for large collections.

#### 25.2 Post Ordering

Supported sorting options may include:

- Newest First
- Oldest First
- Recently Updated
- Most Commented, if reliable comment counts are available
- Most Reacted, if reliable reaction counts are available

Sorting options must use actual stored data or reliable aggregated values. Do not invent engagement statistics.

#### 25.3 Post Card Actions

Available actions may include:

- View Post
- Edit Post
- Delete Post
- Manage Visibility
- Save or Unsave, if supported and relevant
- Copy Link, if the post has a valid shareable URL

Only actions supported by the existing modules should be enabled.

A post's public-facing URL must not grant access to private content without authorization.

### 26. Search

#### 26.1 Search Purpose

Search helps users locate their own posts quickly.

#### 26.2 Searchable Fields

Depending on the existing schema, search may include:

- Post title.
- Post body or description.
- Category.
- Tags.
- Other explicitly supported searchable metadata.

Search must not expose content from posts outside the authenticated user's authorized scope.

#### 26.3 Search Behavior

- Provide a clear search input.
- Update results according to the established search interaction pattern.
- Support clearing the search query.
- Display a loading state when a request is running.
- Display an empty state when no matching posts are found.
- Preserve the active filters and sorting when practical.
- Avoid duplicate requests and unnecessary full-table scans.

Use the existing Search module and its indexing strategy wherever practical.

#### 26.4 Search Validation

- Trim unnecessary leading and trailing spaces.
- Handle empty queries consistently.
- Treat user input as data, not executable SQL or HTML.
- Use safe query construction or parameterized queries.
- Apply server-side authorization before returning results.

### 27. Filters

#### 27.1 Recommended Filters

**Status Filter**

Show posts matching the selected supported status.

Possible statuses, only if implemented:

- All Eligible Posts
- Published
- Draft
- Pending Review
- Scheduled
- Archived

**Visibility Filter**

Possible values:

- Public
- Private
- Other supported audience settings defined in `08_Visibility.md`

**Category Filter**

Allow filtering by an existing post category when categories are implemented.

**Date Filter**

Optional date ranges may include:

- All Time
- Last 7 Days
- Last 30 Days
- Custom Date Range

**Media Filter**

Optional values:

- All Posts
- Posts with Images
- Posts with Attachments

Only provide filters supported by the existing data model.

#### 27.2 Filter Combination

- Multiple compatible filters may be applied together.
- Search, filters, and sorting must produce consistent results.
- A Clear Filters action should reset optional filters.
- The user should be able to identify which filters are active.
- Empty results must show a helpful message.
- Filters must not override ownership or authorization rules.

### 28. Post Status Management

#### 28.1 Purpose

Post status communicates the current lifecycle state of a post.

The My Posts module must use the status model already defined in the Database and Post Creation specifications.

#### 28.2 Status Definitions

| Status         | Meaning                                                                           |
| -------------- | --------------------------------------------------------------------------------- |
| Published      | The post has been published and is available according to its visibility settings |
| Draft          | The post is saved but has not been published                                      |
| Pending Review | The post is awaiting an applicable review or moderation decision                  |
| Scheduled      | The post is scheduled for future publication, if scheduling is implemented        |
| Archived       | The post has been archived, if archive support exists                             |
| Deleted        | The post has been deleted according to the configured deletion policy             |

These statuses are conditional examples. Do not add new status values to the database merely because they appear in this document.

#### 28.3 Status Display

- Show a clear status label where applicable.
- Use text and accessible visual indicators rather than color alone.
- Do not display a status that conflicts with the actual database record.
- Do not treat visibility and status as the same property.

For example, a Published post may still be Private. Publication status alone does not make a post publicly accessible.

#### 28.4 Status Transitions

Possible transitions depend on the existing Post Creation and moderation rules.

Examples:

- Draft → Published, when the user is permitted to publish.
- Published → Updated Published, when editing is allowed.
- Published → Archived, if archive support exists.
- Scheduled → Published, when the scheduling system successfully publishes the post.
- Pending Review → Published or Rejected, when an authorized moderation workflow decides the outcome.

The system must reject unsupported transitions.

Users must not be able to bypass review requirements or publish content restricted by their role.

### 29. Edit Post

#### 29.1 Edit Action

When an authorized user selects Edit Post:

- Open the existing post editing interface.
- Load the selected post's saved data.
- Reuse the existing Rich Text Editor.
- Preserve supported media and attachments.
- Load the current visibility and category settings.
- Allow only permitted fields to be changed.

#### 29.2 Edit Permissions

- Users may edit only their own posts unless an explicitly authorized administrative workflow applies.
- The backend must verify ownership and permissions.
- Users must not gain editing permission by changing a post ID in a request.
- Restricted posts may require additional checks before editing.
- Posts under moderation may follow special edit rules defined by the moderation system.

#### 29.3 Saving Changes

- Validate required fields.
- Sanitize rich-text content using the existing content security rules.
- Validate uploaded media and attachments.
- Preserve the existing post identity.
- Record the updated timestamp.
- Update the post list after a successful save.
- Show a clear success or failure message.
- Prevent duplicate submissions while saving.

Editing a post must not silently change its visibility or status unless that behavior is explicitly defined by the existing rules.

### 30. Delete Post

#### 30.1 Delete Action

When a user selects Delete Post:

1. Open a confirmation dialog.
2. Identify the post being deleted.
3. Explain that the action may remove the post from the user's active list.
4. Allow the user to cancel.
5. Proceed only after confirmation.

Example confirmation:

**Delete this post?**

This post will be removed according to the platform's deletion policy. This action may not be reversible.

Buttons:

- Cancel
- Delete Post

The exact warning must reflect whether the system supports recovery or permanent deletion.

#### 30.2 Delete Permissions

- A user may delete only their own eligible posts.
- The backend must verify ownership and authorization.
- Unauthorized deletion requests must be rejected.
- Admin moderation or deletion must follow separate Admin CMS permissions.
- The frontend must not be treated as the security boundary.

#### 30.3 Deletion Policy

Follow the existing Database deletion strategy.

If soft deletion is implemented:

- Mark the record as deleted using the established field.
- Remove the post from ordinary active lists.
- Prevent unauthorized access to deleted content.
- Preserve related records only as permitted by the retention policy.

If permanent deletion is required:

- Follow established foreign-key and dependent-record handling.
- Apply the configured media cleanup policy.
- Preserve required audit information where legally and operationally appropriate.

Do not introduce a second deletion mechanism that conflicts with the existing database design.

#### 30.4 After Deletion

After a successful deletion:

- Remove the post from the current list.
- Refresh relevant counts.
- Update the overview where applicable.
- Display a confirmation message.
- Handle failures without falsely reporting success.

If deletion fails, keep the UI state consistent with the actual backend record.

### 31. Visibility Management

If the user is allowed to change a post's visibility, the action must reuse the existing Visibility module.

Possible visibility values must match the configured visibility system.

Rules:

- Verify ownership and permissions.
- Validate the requested visibility on the backend.
- Apply the same access rules to the feed, search, profile, and dashboard.
- Ensure cached data does not expose content after a visibility change.
- Do not assume that a Published post is Public.
- Recheck access when a user opens a post from My Posts.

The My Posts module must not create its own independent visibility rules.

### 32. Pagination and Performance

- Load an appropriate initial number of posts.
- Use the existing pagination strategy where available.
- Fetch additional posts only when requested or needed.
- Avoid loading every post at once.
- Maintain consistent sorting when paginating.
- Prevent duplicate items across pages.
- Use appropriate database indexes for owner, status, creation date, and supported filters.
- Optimize image and attachment previews.
- Avoid unnecessary repeated count queries.
- Keep the interface responsive during loading.

### 33. Loading, Empty, and Error States

#### Loading

Display a skeleton or loading indicator while posts are retrieved.

#### No Posts

Example:

**You haven't created any posts yet.**

Create your first post to start sharing your learning and productivity updates.

Show Create Post only when the feature is available to the current user.

#### No Search Results

Example:

**No posts match your search.**

Try another keyword or clear the active filters.

#### Error

Example:

**We couldn't load your posts. Please try again.**

Provide a Retry action where appropriate.

#### Permission Error

If the requested action is not permitted, display a clear message without exposing private record details.

---

### 34. Database and API Integration

The module must reuse the existing post schema, API patterns, and database relationships.

Expected operations may include:

- Retrieve the authenticated user's posts.
- Search the user's posts.
- Apply supported filters and sorting.
- Retrieve post details for authorized editing.
- Update an authorized post.
- Delete an authorized post.
- Update permitted visibility settings.
- Refresh related dashboard counts.

#### Backend Requirements

- Derive the current user from the authenticated session.
- Verify ownership for edit, delete, and visibility changes.
- Validate post status transitions.
- Sanitize user-generated content.
- Validate media and attachment operations.
- Apply RLS and backend authorization.
- Use safe database queries.
- Return only authorized records.
- Keep the frontend synchronized with successful backend changes.

Use existing endpoints and database structures when available. Do not invent new tables or APIs without confirming that the current architecture requires them.

### 35. Security and Abuse Prevention

- Enforce ownership on the backend.
- Reject unauthorized post modifications.
- Prevent insecure direct object reference vulnerabilities.
- Prevent SQL injection through safe query construction.
- Sanitize rich-text content to prevent XSS.
- Validate uploaded file types and sizes.
- Apply existing rate limits.
- Protect private posts from search and preview leaks.
- Record important management actions through the existing activity logging system.
- Do not expose internal error details to ordinary users.

### 36. Integration with Other Modules

**Facebook Feed**

Successful post changes must be reflected in the feed according to the existing visibility and status rules.

**Post Creation**

Use the existing creation and editing workflows.

**Rich Text Editor**

Reuse the existing editor and sanitization rules.

**Visibility**

Apply the existing visibility permissions consistently.

**Comments and Likes**

Preserve related interactions according to the established deletion and retention policies.

**Saved Posts**

Handle deleted or inaccessible posts according to the Saved Posts policy.

**Notifications**

Do not generate duplicate notifications when a post is edited or deleted. Create notifications only for explicitly supported events.

**Search**

Ensure updated, hidden, or deleted posts are handled correctly in search results.

**Admin CMS**

Administrative moderation remains governed by the Admin CMS and its permission model.

---

### 37. Part 3 Acceptance Criteria

- Users can view their own eligible posts.
- Users cannot access other users' private or unpublished posts.
- Post cards reuse existing components where practical.
- Search works within the user's authorized post scope.
- Supported filters and sorting work together correctly.
- Empty, loading, and error states are implemented.
- Post status labels match the existing status model.
- Visibility and publication status remain separate.
- Authorized users can edit their own posts.
- Unauthorized users cannot edit posts by changing request parameters.
- Deletion requires confirmation.
- The existing soft-delete or permanent-delete policy is followed.
- Dashboard counts refresh after successful changes.
- Feed, search, notifications, saved posts, comments, and likes remain consistent.
- Backend authorization and database security are enforced.
- Pagination and queries remain efficient.
- The interface works on mobile, tablet, and desktop.
- No duplicate post-management system is introduced.

---

### 38. Related Documents

- `04_Database.md`
- `05_Roles.md`
- `06_Facebook_Feed.md`
- `07_Post_Creation.md`
- `08_Visibility.md`
- `09_Comments.md`
- `10_Likes.md`
- `11_Notifications.md`
- `12_Search.md`
- `14_Admin_CMS.md`
- `15_Student_Dashboard.md`

Use the existing filenames in the project if numbering differs.

---

### 39. Document Status

- **Part 1:** Dashboard Foundation & Navigation — Implemented 2026-11-19
- **Part 2:** Dashboard Overview, Stats Cards, Quick Actions & Recent Activity — Implemented 2026-12-06
- **Part 3:** My Posts — Listing, Filters, Search, Edit, Delete & Post Status Management — Implemented 2026-12-06
- **Part 4:** Saved Posts — Listing, Search, Filters, Remove Saved Posts & Access Control — Implemented 2026-12-06
- **Part 5:** Notifications — Notification Center, Read/Unread State, Filters, Preferences & Quick Actions — Implemented 2026-12-06
- **Part 6:** Activity Timeline — User Activity History, Comments, Likes, Post Updates & Activity Filters — Implemented 2026-12-07
- **Part 7:** Account Settings, Profile, Password & Privacy — Implemented 2026-12-07
- **Overall Document:** In Progress
- **Implementation Status:** Partially Implemented (Parts 1–7 implemented and smoke-tested through 2026-12-07; backend RLS/API and Parts 8–11 not verified)

**Part 3 Implementation Note (2026-12-06):** `/my-posts` is implemented in `src/pages/MyPosts.tsx` behind `RequireAuth`, with a sidebar entry in `AppShell.tsx` and updated Dashboard/Profile links. It reads the existing demo store through `canSeePost` and includes the signed-in user's non-deleted eligible posts only. Reused surfaces: `PostCard`, `/create?edit=<id>` (and duplicate), the draft registry, `setReaction`, saved/hidden stores and the established soft-delete policy. Search covers title/body/category/tags; status, visibility, category, date and media filters combine with sorting; active chips + Clear Filters identify/reset filters; stats are derived from real records and separate Published from Private. Delete opens a confirmation modal, re-checks ownership, writes `deletedAt`, verifies the write, updates counts and logs the action. Archive/unarchive, View, Edit, copy-link (public/unlisted), save and hide actions are wired to existing behavior; unsupported transitions/statuses are not invented. Shared derived lifecycle labels were extracted to `src/lib/post-status.ts`. Verified: `npm.cmd run typecheck` ✓, `npm.cmd run lint` (no findings in `MyPosts.tsx` / `post-status.ts`) ✓, `npm.cmd run build` ✓, `scripts/smoke-dashboard-part3.mjs` 41/41 PASS and `scripts/smoke-dashboard-part2.mjs` 40/40 PASS across Admin / Paid Student / General User (zero console errors). Live Supabase RLS/API enforcement, a full a11y audit and the broader automated suite remain pending (`18_Testing.md`); the demo localStorage store is not a security boundary.

### Next Part

**Part 4 — Saved Posts: Listing, Search, Filters, Remove Saved Posts & Access Control**

## কী কী কাজ হলো?

- My Posts পেজের কাঠামো নির্ধারণ করা হয়েছে।
- Search, Filters এবং Sorting-এর নিয়ম যোগ করা হয়েছে।
- Edit ও Delete-এর জন্য ownership এবং security rules নির্ধারণ করা হয়েছে।
- Post Status ও Visibility-এর পার্থক্য পরিষ্কার করা হয়েছে।
- Database, Feed, Search, Saved Posts এবং Admin CMS-এর সঙ্গে integration rules যুক্ত করা হয়েছে।
- 2026-12-06: `/my-posts` পেজ, existing PostCard/store/editor reuse, owner-scoped search/filter/sort, confirmation delete, archive/unarchive, pagination এবং runtime smoke test বাস্তবে যোগ করা হয়েছে।

পরবর্তী কাজ: Part 4 — Saved Posts। Part 3-এর My Posts (তালিকা, সার্চ/ফিল্টার, Edit, Delete এবং Status Management) সম্পন্ন হয়েছে।


#
#
#
#
এবার `15_Student_Dashboard.md`-এর Part 4 — Saved Posts সম্পূর্ণ কপি-পেস্ট করার মতো করে দেওয়া হলো। এতে Saved Posts Listing, Search, Filters, Remove Saved Posts, Access Control, Database Integration ও Security Rules থাকবে।

# 📘 15_Student_Dashboard.md

## Part 4 — Saved Posts: Listing, Search, Filters, Remove Saved Posts & Access Control

### 40. Saved Posts — Purpose

The Saved Posts module allows authenticated users to bookmark posts and access them later from their personal dashboard.

It supports the BTLDiT platform's Learning, Productivity, Planning, and Collaboration goals by helping users organize useful content for future reference.

The module must integrate with the existing Facebook Feed, Post Creation, Visibility, Search, Notifications, Database, and Student Dashboard systems.

**Core Rule:** A saved-post record represents a user's bookmark. It does not grant additional permission to view the original post.

Saving a post must never bypass its visibility rules or grant access to private, restricted, deleted, or otherwise inaccessible content.

### 41. Saved Posts Page Structure

The Saved Posts page should contain:

1. Page Header
2. Saved Posts Count
3. Search Input
4. Filter Controls
5. Sorting Controls
6. Saved Posts List or Card Grid
7. Remove Saved Post Action
8. Pagination or Load More
9. Empty State
10. Loading and Error States

#### 41.1 Page Header

Display:

- **Page Title:** Saved Posts
- **Description:** Find and revisit posts you have saved.
- **Saved Count:** Number of valid saved posts available to the current user.

The count must be calculated from actual authorized records. Do not display hardcoded numbers.

#### 41.2 Post Display

Reuse the existing feed card or post component where practical.

Each saved-post item may display:

- Post title or content preview.
- Author name and authorized profile information.
- Post thumbnail, if available and permitted.
- Original publication date.
- Date the user saved the post, if recorded.
- Category or tags, if supported.
- Visibility information, when appropriate.
- A link to open the original post.
- A Remove Saved Post action.

Display only information the user is currently authorized to access.

### 42. Saving a Post

Although this document focuses on the Saved Posts dashboard, the module must support the existing Save Post action used elsewhere in the application.

#### 42.1 Save Action Behavior

When an authorized user saves an eligible post:

- Create the saved-post relationship for the authenticated user.
- Update the saved state in the relevant feed card.
- Update the Saved Posts count where appropriate.
- Make the post available in Saved Posts if it remains accessible.
- Display a clear success or failure message.

#### 42.2 Duplicate Prevention

- A user should not create multiple active bookmarks for the same post.
- Repeated save requests must not create duplicate saved-post records.
- Use an appropriate database uniqueness constraint or equivalent reliable mechanism.
- Handle concurrent save requests safely.
- Keep the frontend state synchronized with the backend result.

A duplicate save request should preserve the existing saved state rather than creating another bookmark.

### 43. Saved Posts Listing

#### 43.1 Default Listing

When the user opens Saved Posts:

- Retrieve the authenticated user's saved-post relationships.
- Resolve the associated posts that remain accessible.
- Display eligible posts in a consistent layout.
- Use the established default ordering, normally newest saved first when the save timestamp is available.
- Apply the current post visibility and deletion rules.
- Provide pagination or Load More for large collections.

#### 43.2 Sorting Options

Supported sorting options may include:

- Recently Saved
- Oldest Saved
- Newest Published
- Oldest Published

Only display sorting options that can be supported by reliable stored data.

#### 43.3 Saved Post Actions

Available actions may include:

- Open Post
- Open Author Profile, when available and permitted
- Remove Saved Post
- Copy Link, if supported
- View Category, if supported

Do not introduce a separate post viewer or duplicate post component solely for Saved Posts.

### 44. Search

#### 44.1 Search Purpose

Search allows users to locate a specific post within their saved collection.

#### 44.2 Searchable Fields

Depending on the existing Search module and database schema, search may include:

- Post title.
- Post body or description.
- Author display name.
- Category.
- Tags.

Search must operate only on saved posts that the current user is authorized to view.

#### 44.3 Search Behavior

- Provide a clearly labelled search input.
- Allow users to clear their query.
- Preserve compatible filters and sorting while searching.
- Display a loading state when a request is running.
- Display an empty state when no saved posts match.
- Avoid unnecessary repeated requests.
- Reuse the existing Search module wherever possible.

#### 44.4 Search Security

- Search must not reveal inaccessible post titles or private content.
- Search results must be authorized before being returned.
- User input must be handled safely.
- Database queries must use safe query construction.
- Search must not expand beyond the user's saved collection unless a separate global search feature is explicitly selected.

### 45. Filters

#### 45.1 Recommended Filters

**Category Filter**

Filter saved posts by an existing category.

**Author Filter**

Filter by an author whose identity is available and authorized for display.

**Date Saved Filter**

Possible options:

- All Time
- Last 7 Days
- Last 30 Days
- Custom Date Range

This filter requires a saved timestamp.

**Publication Date Filter**

Optionally filter by the original post publication date, if available.

**Media Filter**

Possible options:

- All Posts
- Posts with Images
- Posts with Attachments

**Visibility Filter**

Optional filtering by visibility may be provided only when the relevant visibility information is available and appropriate to expose.

#### 45.2 Filter Combination

- Multiple compatible filters may be applied together.
- Search, filters, and sorting must produce consistent results.
- Provide a Clear Filters action.
- Show which filters are currently active.
- Empty results must display a useful message.
- Filters must not override authorization rules.

Do not introduce filters for data that is not stored or reliably available.

### 46. Remove Saved Post

#### 46.1 Remove Action

Users must be able to remove a post from their saved collection without deleting the original post.

When Remove Saved Post is selected:

- Remove the bookmark relationship for the authenticated user.
- Update the Saved Posts list.
- Update the saved-post count.
- Update the saved state in other relevant UI components.
- Display a clear confirmation or status message.

A confirmation dialog is optional for this reversible action. Follow the established design system and avoid unnecessary confirmation steps.

#### 46.2 Remove vs. Delete

These operations must remain separate.

| Action                | Result                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------ |
| Remove Saved Post     | Removes the current user's bookmark                                                                    |
| Delete Post           | Deletes or soft-deletes the original post according to the deletion policy                             |
| Hide or Restrict Post | Changes the original post's availability according to the authorized visibility or moderation workflow |

Removing a bookmark must not modify the original post, its content, its visibility, or its comments.

#### 46.3 Remove Permissions

- Users may remove only their own saved-post relationships.
- The backend must derive the current user from the authenticated session.
- A user must not remove another user's bookmark by modifying a request parameter.
- Requests for nonexistent or already-removed bookmarks must be handled safely.
- Unauthorized requests must not disclose another user's saved-post data.

### 47. Access Control and Visibility

#### 47.1 Fundamental Rule

A bookmark does not create permission to view a post.

Whenever a saved post is listed or opened, the system must evaluate the current user's access to the original post.

#### 47.2 Access Scenarios

| Original Post State               | Saved Posts Behavior                                                                     |
| --------------------------------- | ---------------------------------------------------------------------------------------- |
| Public and available              | Display the post according to normal rules                                               |
| Private and owned by the user     | Display only when the user is authorized to access it                                    |
| Private and owned by another user | Display only if the established visibility rules explicitly grant access                 |
| Restricted to Paid Students       | Allow access only when the user satisfies the required entitlement and permission checks |
| Hidden from the current user      | Do not reveal restricted content                                                         |
| Soft-deleted                      | Follow the established deletion and retention policy                                     |
| Permanently deleted               | Do not display the original post as available content                                    |
| Suspended or moderated            | Follow the existing moderation and visibility rules                                      |
| Author's account unavailable      | Apply the configured content-retention and access policy                                 |

These rules must be consistent with the existing Visibility and Roles documents.

#### 47.3 Inaccessible Saved Posts

If an original post becomes inaccessible after being saved:

- Do not reveal its protected content.
- Do not expose private titles, images, attachments, or author-only information.
- Follow the existing policy for removing, retaining, or displaying a safe placeholder for its bookmark.
- Ensure inaccessible posts are excluded from normal search results.
- Recheck authorization when opening a saved-post URL.

The exact cleanup policy must be consistent across the database, Saved Posts, and post deletion workflows.

### 48. Paid Student and General User Experience

#### 48.1 General Users

General Users may save and revisit posts permitted by their role and the existing platform rules.

They must not access Paid Student-only resources merely because they saved a link to them.

#### 48.2 Paid Students

Paid Students may save and revisit posts they are authorized to access.

Paid Student status does not automatically grant access to every course, private post, or restricted resource.

If a student's entitlement expires or is revoked, access to restricted resources must be re-evaluated.

#### 48.3 Role Consistency

- Both roles must use the same underlying Saved Posts system unless a documented requirement establishes otherwise.
- Do not create duplicate saved-post tables for each role.
- Apply entitlement checks to the original resource.
- Use role-specific labels or actions only when they represent actual supported functionality.

### 49. Database and API Integration

The module must reuse the existing database schema and naming conventions.

A typical saved-post relationship may contain:

- Saved-post record ID, if used by the existing schema.
- User ID.
- Post ID.
- Saved timestamp.

These fields are conceptual requirements, not instructions to create duplicate tables. Reuse the existing saved-post table if it already exists.

#### 49.1 Database Requirements

- Associate each bookmark with the authenticated user and original post.
- Enforce uniqueness for an active user/post bookmark.
- Define appropriate foreign-key relationships.
- Follow the established deletion and retention policy.
- Add indexes for efficient user-scoped retrieval and ordering where appropriate.
- Apply RLS where supported.
- Ensure users cannot access other users' saved-post relationships.

#### 49.2 Backend Operations

Required logical operations may include:

- Save an eligible post.
- Retrieve the current user's saved posts.
- Search within the saved collection.
- Apply supported filters and sorting.
- Remove a saved-post relationship.
- Recalculate or retrieve the saved-post count.
- Verify access to the original post.

Reuse existing API endpoints and database functions when possible. Do not create new endpoints without confirming that the current architecture requires them.

### 50. Performance and State Synchronization

- Fetch only the saved-post records needed for the current page.
- Use pagination for large collections.
- Avoid fetching full post histories.
- Use efficient queries and indexes.
- Avoid unnecessary repeated count requests.
- Update the saved state after successful save or remove actions.
- Keep the feed card, Saved Posts page, and dashboard count consistent.
- Invalidate or refresh cached data when visibility or deletion changes access.
- Avoid displaying stale private content after a permission change.
- Handle concurrent actions without producing duplicate bookmarks.

### 51. Loading, Empty, and Error States

#### 51.1 Loading State

Display a suitable loading indicator while saved posts are retrieved.

#### 51.2 Empty State

Example:

**No saved posts yet.**

Save useful posts from the feed to find them here later.

Provide a link to the existing feed when available.

#### 51.3 Search Empty State

Example:

**No saved posts match your search.**

Try a different keyword or clear your filters.

#### 51.4 Error State

Example:

**We couldn't load your saved posts. Please try again.**

Provide a Retry action when appropriate.

#### 51.5 Save or Remove Failure

If saving or removing a bookmark fails:

- Do not falsely show the action as completed.
- Restore or reconcile the interface state with the backend.
- Display a useful message.
- Prevent duplicate requests while an action is pending.

### 52. Accessibility and Responsive Design

- Use clear page titles and input labels.
- Ensure keyboard-accessible actions.
- Provide visible focus indicators.
- Use accessible names for icon-only buttons.
- Do not communicate saved state through color alone.
- Support screen readers.
- Ensure post cards fit mobile, tablet, and desktop layouts.
- Avoid horizontal overflow.
- Keep search and filters usable on small screens.
- Respect reduced-motion preferences.
- Do not rely on hover-only controls.

### 53. Security and Abuse Prevention

- Enforce user ownership on the backend.
- Protect saved-post records using authorization policies.
- Validate access to original posts.
- Prevent insecure direct object reference vulnerabilities.
- Use safe database query construction.
- Apply existing rate limits and abuse-prevention rules.
- Do not expose private post information in search or error messages.
- Log important actions through the established activity logging system when appropriate.
- Never trust frontend state as proof of permission.

### 54. Integration with Other Modules

**Facebook Feed**

Save and unsave actions must remain synchronized with the feed's saved-state indicator.

**My Posts**

Users may save their own eligible posts if the platform permits it. Removing a bookmark must not delete the original post.

**Visibility**

Access to each original post must follow the existing visibility rules.

**Search**

Search within Saved Posts must use the existing search infrastructure where practical.

**Notifications**

Saving or removing a bookmark should not generate notifications unless explicitly required by a documented notification rule.

**Database**

Reuse the existing saved-post relationship and security policies.

**Admin CMS**

Administrative moderation must follow existing CMS permissions and must not allow ordinary users to inspect other users' bookmarks.

**Student Dashboard**

The Saved Posts count and dashboard shortcut must reflect the same underlying data as the Saved Posts page.

### 55. Future Enhancements

Possible future improvements include:

- Saved-post collections or folders.
- Custom labels for saved content.
- Notes attached to saved posts.
- Advanced filters.
- Bulk remove.
- Learning-related bookmarks.
- Export of a user's saved-post list.
- AI-powered organization of saved content.

These are future enhancements and must not be represented as implemented features until they are built and tested.

### 56. Part 4 Acceptance Criteria

- Users can view their own saved posts.
- Saved-post counts reflect actual eligible records.
- Users can save eligible posts without creating duplicates.
- Users can remove their own bookmarks.
- Removing a bookmark does not delete the original post.
- Search operates only within the authorized saved collection.
- Supported filters and sorting work consistently.
- Inaccessible posts do not leak private content.
- Paid Student entitlements are checked when required.
- General Users cannot bypass restricted-resource permissions.
- The backend verifies ownership and access.
- RLS and database constraints are applied where appropriate.
- Feed, Saved Posts, and dashboard counts remain synchronized.
- Loading, empty, and error states are supported.
- Pagination and queries remain efficient.
- The interface is responsive and accessible.
- No duplicate bookmark system is introduced.

---

### 57. Related Documents

- `02_UI_Design_System.md`
- `03_Authentication.md`
- `04_Database.md`
- `05_Roles.md`
- `06_Facebook_Feed.md`
- `07_Post_Creation.md`
- `08_Visibility.md`
- `11_Notifications.md`
- `12_Search.md`
- `14_Admin_CMS.md`
- `15_Student_Dashboard.md`

Use the filenames already established in the project if numbering differs.

---

### 58. Document Status

- **Part 1:** Dashboard Foundation & Navigation — Implemented 2026-11-19
- **Part 2:** Dashboard Overview, Stats Cards, Quick Actions & Recent Activity — Implemented 2026-12-06
- **Part 3:** My Posts — Listing, Filters, Search, Edit, Delete & Post Status Management — Implemented 2026-12-06
- **Part 4:** Saved Posts — Listing, Search, Filters, Remove Saved Posts & Access Control — Implemented 2026-12-06
- **Part 5:** Notifications — Notification Center, Read/Unread State, Filters, Preferences & Quick Actions — Implemented 2026-12-06
- **Part 6:** Activity Timeline — User Activity History, Comments, Likes, Post Updates & Activity Filters — Implemented 2026-12-07
- **Part 7:** Account Settings, Profile, Password & Privacy — Implemented 2026-12-07
- **Overall Document:** In Progress
- **Implementation Status:** Partially Implemented (Parts 1–7 implemented and smoke-tested through 2026-12-07; backend RLS/API and Parts 8–11 not verified)

**Part 4 Implementation Note (2026-12-06):** `/saved` is implemented in `src/pages/Saved.tsx` behind `RequireAuth`, reusing `PostCard`, `postStore`, `savedPostStore` / `toggleSavedPost`, `canSeePost`, the saved-comment registry and the existing feed deep links. The page header count comes from currently authorised saved relationships only. Search covers title/body/author/category/tags; Category, Author, Visibility and Media filters combine with Recently Saved / Oldest Saved / Newest Published / Oldest Published sorting, active chips, Clear Filters and Load More. Remove clears only the current user's bookmark and leaves the original post untouched; Feed save state and the Dashboard Saved Posts count read the same store afterwards. Loading, empty, no-result, error/retry, auth-guard and responsive states are implemented. Saved timestamps are not recorded, so no fake Date Saved filter or saved date label is shown. The demo store still keeps bookmark ids per browser; live Supabase user ownership, RLS and API enforcement remain pending. Verified: `npm.cmd run typecheck` ✓, `npm.cmd run lint` (no new findings in `Saved.tsx`) ✓, `npm.cmd run build` ✓, `scripts/smoke-dashboard-part4.mjs` 30/30 PASS, `scripts/smoke-dashboard-part2.mjs` 40/40 PASS, `scripts/smoke-dashboard-part3.mjs` 41/41 PASS, `scripts/smoke-comments.mjs` PASS and `scripts/smoke-visibility.mjs` 28/28 PASS.

### Next Part

**Part 5 — Notifications: Notification Center, Read/Unread State, Filters, Preferences & Quick Actions**

## কী কী কাজ হলো?

- Saved Posts পেজের কাঠামো ও পোস্ট লিস্ট নির্ধারণ করা হয়েছে।
- Search, Filter ও Sorting-এর নিয়ম যোগ করা হয়েছে।
- Save/Unsave এবং duplicate bookmark প্রতিরোধের নিয়ম নির্ধারণ করা হয়েছে।
- Paid Student ও General User-এর access control যুক্ত করা হয়েছে।
- Private, deleted বা restricted পোস্টের নিরাপত্তা নির্ধারণ করা হয়েছে।
- Database, RLS, dashboard count এবং feed synchronization-এর নিয়ম যুক্ত করা হয়েছে।
- 2026-12-06: `/saved` পেজ, authorised saved count, Search, Category/Author/Visibility/Media filters, active chips + Clear Filters, Saved/Published sorting, Load More, explicit Open/Remove, honest states এবং `scripts/smoke-dashboard-part4.mjs` (30/30) বাস্তবে যোগ করা হয়েছে। Remove শুধু bookmark মুছে, মূল পোস্ট অপরিবর্তিত রাখে; Saved timestamp না থাকায় fake Date Saved filter রাখা হয়নি।

পরবর্তী কাজ: Part 5 — Notifications। সেখানে Notification Center, Read/Unread State, Filters, Preferences এবং Quick Actions নিয়ে বিস্তারিত লেখা হবে।


#
#
#
#
#

এবার `15_Student_Dashboard.md`-এর Part 5 — Notifications সম্পূর্ণ কপি-পেস্ট করার মতো করে দেওয়া হলো। এতে Notification Center, Read/Unread State, Filters, Preferences, Quick Actions, Security এবং Database Integration অন্তর্ভুক্ত আছে।

# 📘 15_Student_Dashboard.md

## Part 5 — Notifications: Notification Center, Read/Unread State, Filters, Preferences & Quick Actions

### 59. Notifications — Purpose

The Notifications module allows authenticated users to view and manage notifications relevant to their account.

It helps users stay informed about interactions, content updates, and other supported events across the BTLDiT platform.

The module must integrate with the existing Notifications, Facebook Feed, Comments, Likes, Search, Saved Posts, Roles, Database, and Student Dashboard modules.

**Core Rule:** Users may access only notifications they are authorized to view. A notification must not bypass the access permissions of the original post, comment, user profile, or other referenced resource.

### 60. Notification Center Structure

The Notification Center should contain:

1. Page Header
2. Unread Notification Count
3. Mark All as Read Action
4. Search or Filter Controls, where supported
5. Notification Category Filters
6. Notification List
7. Individual Read/Unread Actions
8. Quick Actions
9. Pagination or Load More
10. Empty, Loading, and Error States
11. Notification Preferences Shortcut

#### 60.1 Page Header

Display:

- **Page Title:** Notifications
- **Description:** View updates and activity relevant to your account.
- **Unread Count:** Number of unread notifications available to the current user.
- **Mark All as Read:** Marks eligible notifications as read, subject to the configured policy.
- **Settings:** Opens Notification Preferences when available.

Do not display hardcoded unread counts or fabricated notification records.

#### 60.2 Notification Item Structure

Each notification item may contain:

- Notification type or icon.
- Short notification message.
- Actor name, when available and authorized.
- Related content title or safe preview.
- Timestamp.
- Read/unread indicator.
- A link to the relevant resource, when accessible.
- Contextual actions appropriate to the notification type.

Examples:

- Someone commented on your post.
- Someone reacted to your post.
- Someone replied to your comment.
- A supported system announcement is available.

These are illustrative examples. Actual notification types must match the events implemented in the existing Notifications module.

### 61. Notification Categories

The interface may provide category filters for supported notification types.

Recommended categories:

- **All:** All eligible notifications.
- **Unread:** Notifications not yet marked as read.
- **Comments:** Comment-related notifications.
- **Replies:** Reply-related notifications.
- **Reactions:** Like or reaction-related notifications.
- **Mentions:** Mention notifications, if implemented.
- **System:** Authorized platform announcements or system notifications.
- **Learning:** Student-related notifications, if a learning module is integrated.

Only display categories supported by the backend.

A category filter is a presentation and retrieval option; it must not grant access to additional notification records.

### 62. Read and Unread State

#### 62.1 Purpose

Read/unread state helps users distinguish notifications they have already viewed from notifications requiring attention.

#### 62.2 Individual Notification Actions

Users may be able to:

- Open a notification.
- Mark a notification as read.
- Mark a notification as unread, if supported.
- Open the referenced content when authorized.

When a notification is opened, the system may mark it as read according to the established notification behavior.

#### 62.3 Read State Rules

- Read state must be stored or managed using the existing notification model.
- Only the notification owner may change their notification's read state.
- The backend must validate notification ownership.
- Repeated read requests must be handled safely.
- Marking a notification as read must not delete it.
- Read/unread state must remain consistent across the Notification Center, dashboard overview, and notification indicator.

#### 62.4 Unread Count

The unread count must reflect eligible unread notifications belonging to the authenticated user.

After a notification is marked as read:

- Update the notification's visible state.
- Update the unread count.
- Synchronize the topbar notification indicator.
- Synchronize the dashboard overview count.
- Update any relevant cached data.

Do not decrement the count multiple times for repeated requests.

If the count cannot be retrieved, display a suitable loading or unavailable state rather than inventing a value.

### 63. Mark All as Read

#### 63.1 Purpose

The Mark All as Read action allows users to mark their eligible unread notifications as read in one operation.

#### 63.2 Behavior

When the action is selected:

1. Identify the authenticated user.
2. Retrieve or update only that user's eligible unread notifications.
3. Apply the read-state update through the authorized backend operation.
4. Refresh the visible notification list.
5. Update the unread count.
6. Display a clear success or error message.

#### 63.3 Security Rules

- Never update notifications belonging to other users.
- Never accept a client-supplied user ID as proof of ownership.
- Use a safe, user-scoped backend operation.
- Handle partial failures consistently.
- Do not claim that every notification was updated if the operation failed.

If there are no unread notifications, the action may be disabled or display a suitable message.

### 64. Search and Filters

#### 64.1 Search

Notification search may support:

- Notification message.
- Actor name, where available.
- Related content title, when accessible.
- Other supported notification metadata.

Search must be restricted to the authenticated user's authorized notification collection.

#### 64.2 Filter Options

Possible filters include:

- All Notifications
- Unread
- Read
- Notification Category
- Date Range

Additional filters may be introduced only when the required data is available.

#### 64.3 Sorting

Recommended default:

- Newest First

Optional sorting may include:

- Oldest First
- Unread First

Sorting must use reliable stored timestamps and read-state data.

#### 64.4 Filter Behavior

- Filters may be combined when compatible.
- The active filter must be clearly identifiable.
- Provide a way to reset filters.
- Preserve compatible filters during pagination.
- Display an empty state when no notifications match.
- Do not allow search or filters to reveal notifications outside the user's authorized scope.

### 65. Notification Quick Actions

Quick Actions provide shortcuts to common notification-related tasks.

#### 65.1 Open Related Content

- Open the referenced post, comment, profile, or resource when supported.
- Recheck authorization before showing the destination.
- Display an appropriate unavailable or access-denied state if the resource is no longer accessible.
- Do not expose private content through notification previews.

#### 65.2 Mark as Read

Allow users to mark an individual notification as read without leaving the current page, if supported.

#### 65.3 Mark as Unread

Optionally allow users to mark a notification as unread for later review.

#### 65.4 Dismiss or Delete

A dismissal or deletion action may be provided if the existing notification model supports it.

Rules:

- Distinguish deleting a notification from deleting the original content.
- Do not delete the underlying post, comment, or other referenced resource.
- Follow the configured retention and audit policy.
- Require confirmation only when the action is destructive or difficult to reverse.

#### 65.5 Quick Action Security

- Validate every action on the backend.
- Restrict changes to notifications owned by the current user.
- Prevent duplicate requests while an action is pending.
- Show a success message only after the operation succeeds.
- Reconcile the UI if an action fails.

### 66. Notification Preferences

#### 66.1 Purpose

Notification Preferences allow users to control supported notification delivery and presentation options.

Preferences must apply only to the notification channels and event types actually implemented by the system.

#### 66.2 Recommended Preferences

Potential settings include:

- Enable or disable supported in-app notifications.
- Enable or disable supported email notifications.
- Configure preferences by notification category.
- Configure optional browser push notifications, if implemented.
- Configure learning-related notifications, if applicable.
- Configure system announcement preferences where permitted.

Do not display functional controls for unavailable delivery channels.

#### 66.3 Preference Behavior

- Load the user's saved preferences.
- Display the current state of each supported setting.
- Validate changes on the backend.
- Save changes using the existing account settings or notification preferences system.
- Display a clear success or failure message.
- Restore the previous state if saving fails.
- Apply preferences to future eligible notifications according to the configured rules.

#### 66.4 Important Notification Rules

Disabling a notification delivery channel must not automatically disable essential security or account-related communications if the platform's policy requires them.

Preference settings must not grant access to private data or bypass role-based permissions.

Notification preferences must be separate from authorization settings.

### 67. Paid Student and General User Notifications

#### 67.1 General Users

General Users may receive notifications for events relevant to their accounts and supported by their permissions.

Examples may include:

- Comments and replies on their posts.
- Reactions to their posts.
- Supported mentions.
- System announcements available to their role.

#### 67.2 Paid Students

Paid Students may receive the standard notifications available to their account and additional student-related notifications if the learning system is integrated.

Potential student-related notifications include:

- Course announcements.
- Class schedule updates.
- Assignment updates.
- Student support responses.

These events must not be shown as implemented unless the relevant modules and notification triggers exist.

#### 67.3 Role and Entitlement Changes

When a user's role or student entitlement changes:

- Re-evaluate access to student-specific notification content.
- Prevent unauthorized access to restricted resources.
- Preserve or remove historical notifications according to the established retention policy.
- Do not assume that a historical notification grants ongoing resource access.

### 68. Notification Generation and Duplicate Prevention

Notifications should be created by supported backend events, not by trusting arbitrary frontend requests.

#### 68.1 Supported Event Examples

Depending on the implemented modules:

- A new comment on a user's post.
- A reply to a user's comment.
- A reaction to a user's post or comment.
- A supported mention.
- An authorized system announcement.
- A learning-related event, if integrated.

#### 68.2 Generation Rules

- Validate the triggering event.
- Determine the intended recipient using trusted backend data.
- Do not notify a user about their own action unless explicitly required.
- Avoid duplicate notifications for the same event and recipient.
- Follow user preferences and notification policies.
- Do not create notifications for unauthorized or rejected operations.
- Avoid including private content in notification messages.

The system may use an event identifier or another reliable deduplication strategy when appropriate.

### 69. Database and API Integration

The module must reuse the existing notification schema and backend architecture.

A notification record may conceptually include:

- Notification ID.
- Recipient user ID.
- Notification type.
- Message or structured payload.
- Related resource reference, if applicable.
- Read state or read timestamp.
- Creation timestamp.
- Optional event identifier for duplicate prevention.

These are conceptual fields. Reuse the existing schema instead of creating duplicate tables or conflicting columns.

#### 69.1 Backend Operations

Required logical operations may include:

- Retrieve the authenticated user's notifications.
- Retrieve the unread count.
- Filter and paginate notifications.
- Mark one notification as read or unread.
- Mark eligible notifications as read in bulk.
- Save supported notification preferences.
- Open a related resource after authorization checks.
- Dismiss or delete a notification if supported.

#### 69.2 Backend Requirements

- Derive the recipient identity from the trusted session.
- Enforce notification ownership.
- Apply RLS where supported.
- Validate notification types and actions.
- Use safe database queries.
- Return only authorized notification data.
- Avoid trusting frontend-supplied ownership fields.
- Reuse existing notification services and APIs.

### 70. Realtime Updates and Synchronization

If realtime notification updates are implemented:

- Subscribe only to notification changes the current user is authorized to receive.
- Update the unread indicator when appropriate.
- Avoid creating duplicate notification items.
- Handle reconnects without duplicating events.
- Clean up subscriptions when no longer needed.
- Recheck authorization after session or role changes.

If realtime support is unavailable, use the existing refresh or polling strategy.

Realtime behavior must never weaken database or backend authorization.

### 71. Loading, Empty, and Error States

#### 71.1 Loading State

Display a suitable loading indicator while notifications are retrieved.

#### 71.2 Empty State

Example:

**You're all caught up!**

New notifications will appear here when there is activity relevant to your account.

#### 71.3 No Search Results

Example:

**No notifications match your filters.**

Try another keyword or clear the selected filters.

#### 71.4 Error State

Example:

**We couldn't load your notifications. Please try again.**

Provide a Retry action when appropriate.

#### 71.5 Action Failure

If marking a notification as read, updating preferences, or performing another action fails:

- Do not falsely display the action as completed.
- Restore or reconcile the UI state.
- Display a useful error message.
- Keep the unread count consistent with the actual backend state.

### 72. Performance and Pagination

- Load only the notifications required for the current view.
- Use pagination or Load More for large collections.
- Retrieve unread counts efficiently.
- Avoid loading every notification to calculate a count.
- Add suitable indexes for recipient, read state, and creation timestamp where appropriate.
- Avoid unnecessary repeated requests.
- Keep notification updates responsive.
- Apply caching carefully to avoid stale read states or cross-user data exposure.

### 73. Accessibility and Responsive Design

- Use clear notification labels.
- Provide accessible names for icon-only actions.
- Ensure keyboard navigation and visible focus states.
- Communicate read/unread state through text or accessible indicators, not color alone.
- Support screen readers.
- Keep notification lists usable on mobile, tablet, and desktop.
- Avoid hover-only actions.
- Respect reduced-motion preferences.
- Announce important asynchronous updates appropriately without repeatedly interrupting users.

### 74. Security and Privacy

- Users may access only their own notification records.
- Notification ownership must be verified by the backend.
- Referenced resources must be authorized independently.
- Private post titles and previews must not leak through notifications.
- Notification actions must not bypass post or comment permissions.
- User-controlled notification content must be safely rendered.
- Apply rate limits and abuse-prevention rules to supported notification triggers.
- Avoid exposing internal error details.
- Follow the established data-retention and deletion policy.
- Log important administrative operations through the existing audit system where appropriate.

### 75. Integration with Other Modules

**Dashboard Overview**

The unread count and recent notification preview must use the same underlying notification data.

**Facebook Feed**

Supported feed events may generate notifications according to the existing rules.

**Comments and Likes**

Comment, reply, and reaction events may trigger notifications when configured.

**Saved Posts**

Saving or removing a bookmark must not generate notifications unless explicitly required.

**Search**

Notification search must follow the existing Search architecture and access rules.

**Account Settings**

Notification Preferences should reuse the established account settings patterns where practical.

**Roles**

Role changes and entitlements must be respected when displaying restricted notifications.

**Admin CMS**

System announcements and administrative notification operations must remain restricted to authorized administrators.

**Database**

Reuse the existing notification schema, RLS policies, and relationships.

### 76. Future Enhancements

Potential future features include:

- Browser push notifications.
- Email digest scheduling.
- Advanced notification grouping.
- Notification mute controls.
- Quiet hours.
- Additional supported delivery channels.
- Learning-specific notification workflows.
- Advanced notification analytics.

These features must remain marked as future enhancements until implemented and tested.

### 77. Part 5 Acceptance Criteria

- Users can view their authorized notifications.
- Notification Center displays real notification records.
- Read/unread state works correctly.
- Unread counts remain consistent across dashboard components.
- Mark All as Read affects only the authenticated user's eligible notifications.
- Supported category filters and search work correctly.
- Quick Actions perform their documented operations.
- Notification Preferences reflect supported settings.
- Duplicate notification generation is prevented where required.
- Paid Student notifications respect student entitlements.
- Referenced private resources remain protected.
- Backend authorization and RLS are enforced where applicable.
- Loading, empty, and error states are supported.
- Pagination and count queries are efficient.
- Realtime updates, if enabled, do not duplicate events or leak data.
- The interface is accessible and responsive.
- No duplicate notification system is introduced.

---

### 78. Related Documents

- `02_UI_Design_System.md`
- `03_Authentication.md`
- `04_Database.md`
- `05_Roles.md`
- `06_Facebook_Feed.md`
- `08_Visibility.md`
- `09_Comments.md`
- `10_Likes.md`
- `12_Search.md`
- `14_Admin_CMS.md`
- `15_Student_Dashboard.md`

Use the filenames already established in the project if numbering differs.

---

### 79. Document Status

- **Part 1:** Dashboard Foundation & Navigation — Implemented 2026-11-19
- **Part 2:** Dashboard Overview, Stats Cards, Quick Actions & Recent Activity — Implemented 2026-12-06
- **Part 3:** My Posts — Listing, Filters, Search, Edit, Delete & Post Status Management — Implemented 2026-12-06
- **Part 4:** Saved Posts — Listing, Search, Filters, Remove Saved Posts & Access Control — Implemented 2026-12-06
- **Part 5:** Notifications — Notification Center, Read/Unread State, Filters, Preferences & Quick Actions — Implemented 2026-12-06
- **Part 6:** Activity Timeline — User Activity History, Comments, Likes, Post Updates & Activity Filters — Implemented 2026-12-07
- **Part 7:** Account Settings, Profile, Password & Privacy — Implemented 2026-12-07
- **Overall Document:** In Progress
- **Implementation Status:** Partially Implemented (Parts 1–7 implemented and smoke-tested through 2026-12-07; backend RLS/API and Parts 8–11 not verified)

**Part 5 Implementation Note (2026-12-06):** `/notifications` is implemented by extending the existing `src/pages/Notifications.tsx`, notification store, seed data, preferences and read/unread state behind `RequireAuth`; no duplicate notification system was added. The page now has an authorized count, search across title/message/actor/type/authorized target title, All/Unread/Read/Social/System/Deleted tabs plus category, priority and date filters, active-filter reset, Newest/Oldest/Unread-first sorting and Load More pagination. Individual read/unread and Mark All as Read are owner-checked inside the store, return truthful results, verify persistence and refresh the visible list/count immediately. A shared `NOTIFICATIONS_CHANGED_EVENT` keeps the topbar/sidebar badges and Dashboard preview synced in the same tab, while cross-tab `storage` refresh still works. Post-backed notifications independently re-check `canSeePost`; missing, private or restricted targets render a safe unavailable state with no stored title/body preview and no dead link. Preferences expose only the six supported in-app categories, keep system/critical enabled, and do not pretend email/push channels exist. Loading, empty, no-result, error/retry, auth-guard and 240–1280px responsive states are covered. The demo store remains localStorage-backed, so live Supabase recipient ownership/RLS/API enforcement is still pending. Unsupported future features (push, email, digests, grouping, mute, quiet hours, etc.) remain explicitly unimplemented. Verified: `npm.cmd run typecheck` ✓, `npm.cmd run lint` (no findings in the changed implementation files) ✓, `npm.cmd run build` ✓, `scripts/smoke-dashboard-part5.mjs` 36/36 PASS; regressions `smoke-notifications.mjs` 18/18, `smoke-dashboard-part2.mjs` 40/40, `smoke-dashboard-part3.mjs` 41/41, `smoke-dashboard-part4.mjs` 30/30, `smoke-comments.mjs` PASS and `smoke-visibility.mjs` 28/28 PASS.

**Part 6 Implementation Note (2026-12-07):** `/activity` is implemented in `src/pages/ActivityTimeline.tsx` behind `RequireAuth`, with a sidebar "Activity" entry and a Dashboard quick action. It reuses the existing audit trail through `src/lib/activity-defs.ts` (allowlist + change signal) and `src/lib/user-activity.ts` (owner-scoped list + live target resolution) rather than adding a second activity system. Only events whose `actorId` matches the signed-in user and whose action is user-facing are listed; drafts are excluded. Related posts are re-authorized through `canSeePost` on every read, so restricted, missing and deleted content never exposes a stored title or a dead link. The page supports Posts / Comments & replies / Likes & reactions / Saved posts / Account filters, keyword search over authorized data, preset and validated custom date ranges, Newest/Oldest sorting, Clear Filters, Load More pagination, a details dialog, and loading/empty/no-result/error states at 240–1280px. Genuine recording was extended for `post_created`, approval-time `post_published` (attributed to the author) and `post_saved` / `post_unsaved`; no display-only rows are fabricated. The demo store remains localStorage-backed, so live Supabase ownership/RLS/API, server-side event immutability/retention and cross-device history are still unimplemented and unverified; comment events link to their parent post because per-comment deep links do not exist. Verified: `npm.cmd run typecheck` ✓, `npm.cmd run lint` (no findings in the new Part 6 files; only pre-existing `CoursePlayer.tsx` warnings) ✓, `npm.cmd run build` ✓, `scripts/smoke-dashboard-part6.mjs` 50/50 PASS; regressions `smoke-dashboard-part2.mjs` 40/40, `part3` 41/41, `part4` 30/30, `part5` 36/36, `smoke-notifications.mjs` 18/18, `smoke-comments.mjs` PASS and `smoke-visibility.mjs` 28/28 PASS.

### Next Part

**Part 7 — Account Settings, Profile, Password & Privacy**

## কী কী কাজ হলো?

- Notification Center-এর কাঠামো নির্ধারণ করা হয়েছে।
- Read/Unread ও Mark All as Read-এর নিয়ম যুক্ত হয়েছে।
- Search, Category Filters এবং Quick Actions নির্ধারণ করা হয়েছে।
- Notification Preferences ও Paid Student-এর বিশেষ notification access-এর নিয়ম যুক্ত হয়েছে।
- Duplicate notifications, privacy, RLS এবং backend security অন্তর্ভুক্ত করা হয়েছে।

Part 6 — Activity Timeline সম্পন্ন হয়েছে (`/activity`, 2026-12-07)। পরবর্তী কাজ: Part 7 — Account Settings, Profile, Password & Privacy।


#
#
#
#
#
#
নিচে `15_Student_Dashboard.md` ফাইলের জন্য Part 6 — Activity Timeline সম্পূর্ণ কপি-পেস্ট করার মতো করে সাজিয়ে দিলাম। এতে Activity History, Comments, Likes, Post Updates, Filters, Privacy, Security এবং Acceptance Criteria অন্তর্ভুক্ত রয়েছে।

# Part 6 — Activity Timeline: User Activity History, Comments, Likes, Post Updates & Activity Filters

**Document:** `15_Student_Dashboard.md`\
**Section:** Part 6 — Activity Timeline\
**Project:** Best Time Learn – Digital IT (BTLDiT)\
**Module:** Student Dashboard\
**Feature Category:** Learning + Productivity + Planning + Collaboration

**Document Status:** Specification Draft\
**Implementation Status:** Implemented 2026-12-07 (demo/localStorage) — `/activity` verified by `scripts/smoke-dashboard-part6.mjs` (50/50 PASS); live Supabase RLS/API, server-side event immutability/retention and cross-device history remain unverified\
**Priority:** High

---

## 80. Activity Timeline Overview

### 80.1 Purpose

The Activity Timeline provides users with a chronological history of their supported actions and interactions within the BTLDiT platform.

Users should be able to understand what they have done, identify recent changes, and navigate back to relevant posts or discussions.

The Activity Timeline is a productivity and collaboration feature, not a general-purpose social media feed.

### 80.2 Core Objectives

- Display the user's relevant activity history.
- Show supported post creation and update events.
- Track comments and replies where the feature exists.
- Track likes or reactions where the feature exists.
- Provide activity filters and date-based navigation.
- Respect post visibility, user permissions, and privacy settings.
- Provide links to the related post or discussion when access is permitted.
- Avoid displaying fabricated, duplicated, or unauthorized activity records.

### 80.3 Activity Timeline Location

The Activity Timeline should be accessible from the Student Dashboard.

Suggested navigation:

- Dashboard Overview
- My Posts
- Saved Posts
- Notifications
- Activity Timeline
- Account Settings

The exact sidebar position should follow the existing Student Dashboard navigation design.

---

## 81. Activity Timeline Layout

### 81.1 Page Structure

The Activity Timeline page should contain:

1. Page title and description.
2. Activity summary, if supported by available data.
3. Search input.
4. Activity type filters.
5. Date range filter.
6. Sorting controls.
7. Activity timeline list.
8. Pagination or Load More control.
9. Loading, empty, and error states.

### 81.2 Page Heading

**Title:** Activity Timeline

**Description:** Review your recent activity, post updates, comments, and interactions across BTLDiT.

### 81.3 Activity Item Layout

Each activity item should display only the information available and permitted for that event.

Suggested structure:

- Activity icon or type indicator.
- Short activity description.
- Related post title, if applicable.
- Activity timestamp.
- Relevant status or metadata.
- View Details or Open Post action, when permitted.
- Optional context menu for supported actions.

Example activity descriptions:

- You created a new post.
- You updated your post.
- You published a post.
- You commented on a post.
- You replied to a discussion.
- You liked a post.
- You removed your like from a post.
- You saved a post.
- You removed a saved post.

These descriptions are examples of supported event types, not confirmation that every event is already implemented.

### 81.4 Visual Consistency

- Follow the existing Student Dashboard design system.
- Use consistent typography, spacing, borders, and colors.
- Use clear icons with accessible labels.
- Distinguish activity types without relying on color alone.
- Ensure responsive layouts for mobile, tablet, and desktop.
- Avoid unnecessary decorative effects that reduce readability.

---

## 82. Activity Event Types

### 82.1 Supported Event Categories

The Activity Timeline may support the following event categories, depending on the features implemented in the platform.

| Event Type        | Description                                   |
| ----------------- | --------------------------------------------- |
| `post_created`    | User creates a post                           |
| `post_updated`    | User edits an existing post                   |
| `post_published`  | A draft or pending post becomes published     |
| `post_archived`   | A supported post is archived                  |
| `post_deleted`    | A post is deleted, subject to retention rules |
| `comment_created` | User adds a comment                           |
| `comment_updated` | User edits their comment                      |
| `comment_deleted` | User deletes their comment                    |
| `reply_created`   | User replies to a comment or discussion       |
| `like_added`      | User likes a post or supported item           |
| `like_removed`    | User removes a previous like                  |
| `post_saved`      | User saves a post                             |
| `post_unsaved`    | User removes a saved post                     |

Only record event types corresponding to actual platform features.

### 82.2 Optional Events

The following events should be included only if the corresponding modules exist:

- Profile updated.
- Account settings changed.
- Password changed.
- Learning progress updated.
- Assignment submitted.
- Course completed.
- Certificate issued.

Sensitive security events may belong in a separate security history rather than the general Activity Timeline.

### 82.3 Event Naming Rules

- Use consistent event identifiers.
- Store event types in a controlled set of permitted values.
- Avoid using arbitrary event names from client input.
- Keep event descriptions understandable to users.
- Do not expose internal database operations or sensitive technical details.

---

## 83. Activity History Data Structure

### 83.1 Recommended Data Model

The Activity Timeline should use the existing activity-log or event-record system if one already exists.

Do not create a duplicate activity table without reviewing the current database schema.

If a dedicated table is required, a possible structure is:

**Table:** `user_activity_logs`

| Column        | Suggested Type  | Purpose                                 |
| ------------- | --------------- | --------------------------------------- |
| `id`          | UUID            | Unique activity identifier              |
| `user_id`     | UUID            | User who performed the action           |
| `event_type`  | TEXT            | Type of activity                        |
| `entity_type` | TEXT            | Related entity type                     |
| `entity_id`   | UUID, nullable  | Related entity identifier               |
| `summary`     | TEXT, nullable  | Optional safe display summary           |
| `metadata`    | JSONB, nullable | Allowlisted non-sensitive event details |
| `created_at`  | TIMESTAMPTZ     | Time the event occurred                 |

The final schema must be aligned with the existing database, naming conventions, and relationships.

### 83.2 Data Rules

- Every activity record must have a valid actor.
- Use server-generated timestamps.
- Validate event types against the permitted list.
- Use stable identifiers for related posts and comments.
- Store only the metadata required to display the event.
- Do not store passwords, authentication tokens, private messages, or unnecessary personal information.
- Avoid duplicating large post or comment content inside activity metadata.
- Define retention and deletion behavior for records linked to deleted content.

### 83.3 Historical Accuracy

The Activity Timeline must reflect actual recorded actions.

Do not generate sample activities in production to make the timeline appear populated.

If older actions were never recorded, do not pretend that a complete historical record exists. Historical backfilling should occur only through a verified, authorized migration using reliable source data.

---

## 84. Post Activity Tracking

### 84.1 Post Creation

When a user successfully creates a post, record a `post_created` event if activity logging is enabled.

The event may include:

- Post identifier.
- Post title, if available and safe to display.
- Creation timestamp.
- Relevant visibility information, if needed for permission checks.

Do not create the activity record before the post creation succeeds.

### 84.2 Post Updates

When a user successfully edits a post, record a `post_updated` event.

The activity should identify the updated post without unnecessarily storing the entire previous and current content.

If a change summary is supported, generate it from verified changes and ensure that it does not expose private content.

### 84.3 Publication and Status Changes

Record publication or archive events only when the corresponding transition actually occurs.

Examples:

- Draft → Published.
- Pending → Published.
- Published → Archived, if archiving is supported.

Do not record a publication event when the post remains unpublished.

### 84.4 Deleted Posts

Deleted-post activity requires special handling.

- Do not expose deleted content merely because an activity record exists.
- If the referenced post no longer exists or is inaccessible, show a neutral message such as “This post is no longer available” where appropriate.
- Respect the platform's deletion and retention policy.
- Remove or anonymize linked metadata when required by that policy.
- Do not promise permanent activity history unless the retention rules support it.

---

## 85. Comments and Replies Activity

### 85.1 Comment Creation

When commenting is implemented, record a `comment_created` event after a successful comment submission.

The activity may display:

- A short action description.
- The related post title, if accessible.
- A safe comment preview, if appropriate.
- The event timestamp.
- A link to the discussion, when permitted.

### 85.2 Comment Updates

When a user edits their own comment, record a `comment_updated` event if comment-update history is supported.

Do not expose another user's private or deleted comment content.

### 85.3 Replies

If nested replies are supported, record a `reply_created` event and associate it with the relevant discussion.

The timeline should distinguish a reply from a top-level comment when the distinction is available.

### 85.4 Comment Deletion

When a comment is deleted:

- Do not display its deleted content in the timeline.
- Follow the platform's comment-retention policy.
- Keep only the minimum event information permitted by the policy.
- Ensure that inaccessible parent posts are not exposed through the comment activity.

### 85.5 Comment Access

A user must not gain access to a private post or discussion simply by opening an activity item.

Every navigation action must revalidate access to the referenced content.

---

## 86. Likes and Reactions Activity

### 86.1 Like Added

If the platform supports likes, record a `like_added` event when the user's like is successfully created.

The timeline may display:

“You liked a post.”

The related post should be linked only if the user currently has permission to view it.

### 86.2 Like Removed

If like-removal history is useful and supported, record `like_removed` when a previous like is successfully removed.

Avoid recording a removal event if no existing like was removed.

### 86.3 Duplicate Prevention

- Prevent duplicate like records for the same user and target.
- Use appropriate database constraints or transactional logic.
- Ensure repeated requests do not create duplicate activity events.
- Handle retries and network failures safely.

### 86.4 Privacy and Display

The Activity Timeline is primarily the current user's history.

Do not expose another user's full activity history through this page unless a separately authorized feature explicitly permits it.

A like event must not bypass the visibility restrictions of the related post.

---

## 87. Activity Search and Filters

### 87.1 Search

Provide a search field to filter activity by supported searchable information.

Possible search fields:

- Event description.
- Related post title.
- Safe comment preview, if enabled.
- Other approved metadata.

Do not search or return restricted private content that the user is not authorized to access.

### 87.2 Activity Type Filters

Provide the following filters where supported:

- All Activity
- Posts
- Comments & Replies
- Likes & Reactions
- Saved Posts
- Account Activity, if implemented

Filters must reflect actual event types in the database.

### 87.3 Date Range Filter

Users should be able to select a date range.

Suggested options:

- All Time
- Today
- Last 7 Days
- Last 30 Days
- Custom Range

Rules:

- Validate the selected date range.
- Reject an end date earlier than the start date.
- Apply the user's relevant timezone when displaying timestamps.
- Use consistent server-side timestamp boundaries when querying data.

### 87.4 Sorting

Provide supported sorting options:

- Newest First — default.
- Oldest First.

Sorting must use reliable timestamps and stable secondary ordering so records do not jump unpredictably between pages.

### 87.5 Combined Filters

Search, event type, date range, and sorting should work together.

Example:

A user selects “Comments & Replies,” chooses “Last 7 Days,” and searches for a related post title. The timeline should display only matching events that the user is authorized to view.

### 87.6 Clear Filters

Provide a Clear Filters action.

After clearing:

- Reset the search query.
- Reset the activity type.
- Reset the date range.
- Restore the default sorting.
- Return to the first page of results.

---

## 88. Activity Details and Navigation

### 88.1 Open Related Content

When a user selects an activity item, navigate to the related post, comment, or discussion if it still exists and is accessible.

Possible actions:

- View Post.
- Open Discussion.
- View Comment.
- Return to Dashboard.

Use only actions supported by the existing application routes.

### 88.2 Unavailable Content

If related content has been deleted, archived, or made inaccessible:

- Show a clear, neutral message.
- Do not reveal restricted content in the error message.
- Provide a safe return path to the Activity Timeline.
- Avoid redirect loops.

### 88.3 Activity Details View

A separate details page is optional.

If implemented, it may display:

- Activity type.
- Timestamp.
- Related content reference.
- Safe event summary.
- Available navigation actions.

Do not create a separate route if a simple in-page interaction adequately satisfies the existing application design.

---

## 89. Activity Timeline Pagination and Performance

### 89.1 Pagination

Use server-side pagination or cursor-based loading for large activity histories.

Recommended behavior:

- Load a limited number of records per request.
- Provide Load More or pagination controls.
- Preserve active filters while navigating between pages.
- Reset pagination when filters change.
- Avoid fetching the user's complete history in one request.

### 89.2 Query Optimization

- Filter by authenticated user.
- Apply event-type and date filters on the server.
- Order results using indexed timestamp and identifier fields where appropriate.
- Review indexes against actual query patterns.
- Fetch only fields required for the timeline.
- Avoid unnecessary repeated queries for related post details.

### 89.3 Live Updates

Real-time timeline updates are optional.

If implemented using a supported realtime service:

- Subscribe only to events the current user is authorized to receive.
- Clean up subscriptions when the page is unmounted.
- Prevent duplicate items after reconnecting.
- Keep the server as the source of truth.
- Do not expose other users' private activity.

Real-time functionality must not be assumed to exist simply because the platform uses a realtime-capable backend.

---

## 90. Loading, Empty, and Error States

### 90.1 Loading State

While activity records are being retrieved:

- Display a loading indicator or skeleton.
- Prevent duplicate requests where possible.
- Keep the page layout stable.

### 90.2 Empty State

If the user has no activity:

**Title:** No Activity Yet

**Message:** Your recent activity will appear here when you start creating posts and interacting with discussions.

The message should not imply that activity has been lost.

### 90.3 No Filter Results

If the selected filters return no matches:

**Title:** No Matching Activity

**Message:** No activity matches your current search or filters. Try changing your filters.

Provide a Clear Filters action.

### 90.4 Error State

If activity loading fails:

**Title:** Unable to Load Activity

**Message:** Something went wrong while loading your activity. Please try again.

Provide a Retry action.

Do not display raw database errors, stack traces, SQL details, access tokens, or internal system information.

### 90.5 Partial Data

If an activity record exists but its related content is unavailable:

- Display only the safe information permitted by the retention policy.
- Avoid treating a missing related record as a successful content fetch.
- Keep the timeline usable when one item cannot be resolved.

---

## 91. Privacy, Authorization, and Security

### 91.1 User-Specific Access

Users should see only activity records they are authorized to access.

For a personal Activity Timeline, the default rule is:

A user may view their own activity history, subject to the platform's retention and privacy rules.

### 91.2 Server-Side Authorization

- Derive the current user's identity from the authenticated session.
- Do not trust a client-supplied `user_id` as proof of authorization.
- Validate access to related posts, comments, and other entities on the server.
- Apply database Row-Level Security (RLS) if supported by the selected backend.
- Keep privileged service credentials on the server only.
- Never expose secret keys in frontend code.

### 91.3 Event Integrity

Users must not be able to fabricate activity records by submitting arbitrary event data directly from the client.

Use trusted server-side logic, secure database functions, or verified transactional workflows to record sensitive or important events.

Where client-side event recording is permitted, strictly validate the event, actor, target, and allowed metadata.

### 91.4 Activity Logs vs. Audit Logs

These are separate concepts:

**User Activity Timeline**

- Designed for the user.
- Shows relevant posts and interactions.
- Uses readable descriptions.
- Respects content visibility and retention rules.

**Security or Administrative Audit Log**

- Designed for authorized security or administrative purposes.
- May record privileged actions and security events.
- Requires stricter access control and retention policies.
- Must not be exposed through the ordinary Student Dashboard without explicit authorization.

Do not use the Activity Timeline as a substitute for a security audit system.

### 91.5 Privacy Changes

If a post changes from public to private, its activity item must not continue exposing the private post's content to unauthorized users.

Recheck current access permissions whenever the user opens related content.

### 91.6 Rate Limiting and Abuse Prevention

Where relevant:

- Rate-limit activity retrieval endpoints.
- Validate search input and pagination parameters.
- Prevent unbounded queries.
- Use parameterized database queries or safe query-building methods.
- Avoid allowing arbitrary event creation through public endpoints.

---

## 92. Integration with Existing Student Dashboard Features

### 92.1 My Posts

The Activity Timeline may link to posts listed under My Posts.

The post must still exist and be accessible before showing its current details.

### 92.2 Saved Posts

If saved-post activity is tracked, saving or unsaving a post may generate a timeline event.

Saved Posts and Activity Timeline remain separate features:

- Saved Posts shows the user's current saved collection.
- Activity Timeline shows supported historical events.

### 92.3 Notifications

Activity records and notifications are not the same thing.

- An activity event records something that happened.
- A notification informs a user about an event or action requiring attention.

Creating an activity record must not automatically generate a notification unless the notification rules explicitly require it.

Avoid duplicate notifications when an event is retried.

### 92.4 Comments and Likes

If comment and like modules already exist, integrate with their verified database structures and event workflows.

Do not create duplicate comment or like tables solely for the Activity Timeline.

### 92.5 Authentication

The Activity Timeline should require authentication unless the application explicitly defines another authorized access model.

If the session expires, use the existing authentication flow. After successful sign-in, return the user to the Activity Timeline when the current routing system supports safe return navigation.

### 92.6 Database Compatibility

Before implementing this feature:

1. Review the current database schema.
2. Identify existing activity, post, comment, like, and saved-post tables.
3. Review existing authentication and authorization rules.
4. Reuse suitable tables and event workflows.
5. Add migrations only when required.
6. Verify existing features remain functional after changes.

---

## 93. Responsive Design and Accessibility

### 93.1 Desktop

- Use the existing dashboard content width.
- Keep filters easy to scan.
- Use a clear timeline structure.
- Prevent long post titles or summaries from overflowing.

### 93.2 Tablet

- Allow filter controls to wrap.
- Maintain readable activity descriptions.
- Keep action controls usable with touch input.

### 93.3 Mobile

- Stack filters vertically or use a compact filter panel.
- Ensure search inputs fit the screen.
- Avoid horizontal scrolling.
- Keep activity timestamps readable.
- Provide adequately sized touch targets.

### 93.4 Accessibility

- Use semantic headings and buttons.
- Provide accessible labels for icon-only actions.
- Support keyboard navigation.
- Maintain sufficient text contrast.
- Communicate loading and error states to assistive technologies.
- Do not use color as the only indicator of activity type.

---

## 94. Testing Requirements

### 94.1 Functional Tests

Verify that:

- The Activity Timeline loads for an authenticated user.
- Only authorized activity records are returned.
- Supported post events appear after successful operations.
- Supported comment and reply events appear correctly.
- Supported like and unlike events are recorded accurately.
- Search returns matching permitted results.
- Event type filters work.
- Date range filters work.
- Sorting works in both directions.
- Combined filters work together.
- Clear Filters restores the default view.
- Pagination does not produce unintended duplicates.
- Related content navigation respects current permissions.
- Empty, loading, and error states display correctly.

### 94.2 Security Tests

Verify that:

- A user cannot retrieve another user's private activity by changing a request parameter.
- A user cannot create fabricated activity records.
- Private post content is not exposed through activity metadata.
- Deleted content follows the retention policy.
- Database access policies prevent unauthorized reads and writes.
- Privileged credentials are not exposed to the browser.
- Raw server errors are not shown to end users.

### 94.3 Regression Tests

Confirm that implementing the Activity Timeline does not break:

- Dashboard Overview.
- My Posts.
- Saved Posts.
- Notifications.
- Authentication and authorization.
- Existing comments and likes.
- Existing database policies and routes.

### 94.4 Performance Tests

Test with realistic activity volumes and verify that:

- Initial loading remains responsive.
- Pagination works correctly.
- Filters execute efficiently.
- Related content does not trigger excessive database queries.
- Repeated requests do not create duplicate events.

---

## 95. Acceptance Criteria

Part 6 may be marked **Implementation Complete** only after the applicable requirements have been implemented and verified.

- Activity Timeline is accessible from the Student Dashboard.
- Activity items are based on genuine, recorded events.
- Supported post events are recorded correctly.
- Supported comment and reply events are recorded correctly.
- Supported like and reaction events are recorded correctly.
- Activity search and filters work as specified.
- Date range and sorting work correctly.
- Pagination works without unintended duplicates.
- Related content links respect current permissions.
- Deleted or inaccessible content is handled safely.
- Loading, empty, no-results, and error states work.
- Authentication and database access controls are verified.
- Responsive layouts are tested.
- Existing dashboard features pass regression tests.
- Database migrations, if any, are reviewed and verified.
- No unsupported feature is presented as implemented.
- Final implementation status is documented with evidence.

---

## 96. Implementation Rules

### 96.1 One Prompt = One Feature

Implement the Activity Timeline as a clearly scoped feature.

Do not redesign the entire Student Dashboard or rewrite unrelated modules while implementing this part.

### 96.2 Preserve Existing Functionality

- Inspect existing components before creating replacements.
- Reuse existing database tables where appropriate.
- Preserve existing route names and navigation patterns.
- Do not remove working features.
- Do not change authentication behavior without a specific requirement.
- Do not overwrite existing user data.

### 96.3 Safe Implementation Order

1. Inspect the existing Student Dashboard and database.
2. Confirm the available activity event sources.
3. Define or reuse the activity data model.
4. Verify authentication, permissions, and RLS.
5. Implement activity retrieval.
6. Build the timeline interface.
7. Add search, filters, sorting, and pagination.
8. Integrate supported post, comment, and like events.
9. Test privacy and edge cases.
10. Run regression tests.
11. Update the implementation status with actual results.

### 96.4 No False Completion Claims

Writing this specification does not mean the feature has been implemented.

Mark the feature as implemented only after the relevant code, database configuration, and tests have been verified.

---

## 97. Related Documentation

Review these documents before implementation, where available:

- `15_Student_Dashboard.md` — Dashboard overview and previous parts.
- Authentication and Authorization documentation.
- Database Schema documentation.
- Work Plan Feed System documentation.
- Post Visibility and Access Control documentation.
- Comments and Replies documentation, if available.
- Likes and Reactions documentation, if available.
- Notifications documentation.
- Security and RLS documentation.

If a referenced document does not exist, confirm the actual project structure before creating or assuming it exists.

---

## 98. Part 6 Completion Summary

**Feature:** Activity Timeline

**Scope:**

- User Activity History
- Post Creation and Updates
- Comments and Replies
- Likes and Reactions
- Activity Search and Filters
- Date Range and Sorting
- Pagination and Performance
- Privacy and Authorization
- Database Integration
- Testing and Acceptance Criteria

**Specification Status:** Draft Complete

**Implementation Status:** Implemented 2026-12-07 (demo/localStorage) — verified by `scripts/smoke-dashboard-part6.mjs` 50/50 PASS; live Supabase RLS/API, server-side event immutability/retention and cross-device history remain unverified.

**Important:** The demo implementation and its smoke evidence are recorded in §79 and the Document Status block above. Live backend authorization/RLS and production event retention still require separate verification.

### Next Part

**Part 7 — Account Settings, Profile, Password & Privacy**

The next part will define account profile management, editable personal information, password management, privacy preferences, account security, validation, and settings persistence.

বর্তমান অগ্রগতি

- Part 1–5: Implemented ও smoke-tested (2026-11-19 – 2026-12-06)।
- Part 6: Implemented 2026-12-07 (`/activity`), `scripts/smoke-dashboard-part6.mjs` 50/50 PASS; live Supabase RLS/API এখনো যাচাই করা হয়নি।
- Part 7: Implemented 2026-12-07 (`/settings`), `scripts/smoke-dashboard-part7.mjs` 52/52 PASS; live Supabase RLS/API, cross-device settings, server-side privacy, SMTP verification, MFA ও session management এখনো যাচাই করা হয়নি।
- Part 8–11: Specification Draft প্রস্তুত।
- পরবর্তী কাজ: Part 8 — Student Dashboard Integration, Global Search, Quick Navigation & Cross-Module Consistency




#
#
#
#
#
#
#

নিচে `15_Student_Dashboard.md` ফাইলের জন্য Part 7 — Account Settings, Profile, Password & Privacy সম্পূর্ণ কপি-পেস্ট করার মতো করে দেওয়া হলো। এতে Profile Management, Password Security, Privacy Settings, Session Management, Validation, Database Security এবং Acceptance Criteria অন্তর্ভুক্ত রয়েছে।

# Part 7 — Account Settings, Profile, Password & Privacy

**Document:** `15_Student_Dashboard.md`\
**Section:** Part 7 — Account Settings, Profile, Password & Privacy\
**Project:** Best Time Learn – Digital IT (BTLDiT)\
**Module:** Student Dashboard\
**Feature Category:** Account Management + Security + Privacy

**Document Status:** Specification Draft\
**Implementation Status:** Implemented 2026-12-07 (demo/localStorage) — `/settings` verified by `scripts/smoke-dashboard-part7.mjs` (52/52 PASS); live Supabase RLS/API, cross-device settings, server-side privacy, SMTP verification, MFA and session management remain unverified\
**Priority:** High

---

## 99. Account Settings Overview

### 99.1 Purpose

The Account Settings module allows authenticated users to manage their profile information, password, privacy preferences, and supported account security options.

The feature must provide a secure and user-friendly way to update account information without affecting unrelated Student Dashboard features.

### 99.2 Core Objectives

- View and edit permitted profile information.
- Update the profile photo, if supported.
- Change the account password securely.
- Manage available privacy preferences.
- Configure supported notification preferences.
- Review active sessions, if session management is available.
- Validate form inputs before saving.
- Persist changes to the database or the appropriate account service.
- Protect sensitive account information.
- Provide clear success, validation, and error messages.

### 99.3 Settings Navigation

Suggested Account Settings sections:

1. Profile Information
2. Account Information
3. Password & Security
4. Privacy Settings
5. Notification Preferences
6. Active Sessions, if supported
7. Account Deactivation or Deletion, if supported

Only implement sections that are relevant to the existing application and backend capabilities.

---

## 100. Account Settings Page Layout

### 100.1 Page Structure

The Account Settings page should contain:

- Page title and description.
- Settings navigation or tabs.
- Current account information.
- Editable forms for supported settings.
- Save Changes and Cancel actions where applicable.
- Loading and submission states.
- Clear success and error messages.

### 100.2 Page Heading

**Title:** Account Settings

**Description:** Manage your profile, account security, and privacy preferences.

### 100.3 Design Requirements

- Follow the existing Student Dashboard design system.
- Maintain consistent typography, spacing, buttons, and form styles.
- Use clear labels and helpful validation messages.
- Keep sensitive settings visually distinct from general profile information.
- Ensure the page works on mobile, tablet, and desktop.
- Do not introduce unnecessary animations or decorative effects.
- Do not change the existing dashboard navigation without a specific requirement.

### 100.4 Settings Navigation Behavior

- Selecting a settings section should display the corresponding content.
- The selected section should be visually identifiable.
- If separate routes already exist, reuse them.
- Preserve the selected section when appropriate.
- Prevent navigation away from unsaved changes when practical.
- Do not create duplicate routes for settings that are already available elsewhere.

---

## 101. Profile Information

### 101.1 Profile Fields

The following fields may be available, depending on the existing user schema:

| Field              | Editable    | Rules                                    |
| ------------------ | ----------- | ---------------------------------------- |
| Full Name          | Yes         | Required if the application requires it  |
| Profile Photo      | Optional    | Validate type and size                   |
| Username           | Conditional | Must be unique if uniqueness is required |
| Bio                | Optional    | Enforce a maximum length                 |
| Phone Number       | Conditional | Validate format if supported             |
| Location           | Optional    | Store only if needed                     |
| Website URL        | Optional    | Validate URL format                      |
| Preferred Language | Optional    | Allow supported languages only           |

The actual fields must match the current database schema and product requirements.

### 101.2 Non-Editable Fields

Fields such as the following should not be freely editable unless a verified workflow supports the change:

- Internal user ID.
- Account creation timestamp.
- Account role.
- Subscription or payment status.
- Administrative permissions.
- System-generated account status.

Users must not be able to grant themselves elevated privileges by editing profile data.

### 101.3 View Profile Information

When the settings page loads:

- Retrieve the authenticated user's permitted profile information.
- Populate the form with current saved values.
- Show an appropriate loading state.
- Handle missing optional values gracefully.
- Do not display another user's private account information.

### 101.4 Edit Profile Information

Users may edit supported fields.

Requirements:

- Validate fields before submission.
- Trim unnecessary whitespace.
- Enforce field length limits.
- Validate URLs and other structured values.
- Prevent unsupported fields from being submitted.
- Display field-specific validation errors.
- Do not silently discard valid changes.

### 101.5 Save Profile Changes

When the user selects **Save Changes**:

1. Validate the form.
2. Submit only permitted fields.
3. Verify authorization on the server or through secure database policies.
4. Save the changes.
5. Return the updated permitted profile data.
6. Refresh the displayed values.
7. Show a success message only after the save succeeds.

Suggested success message:

**Profile updated successfully.**

If saving fails, retain the user's form input where safe and provide a retry option.

### 101.6 Cancel Changes

The Cancel action should discard unsaved edits and restore the most recently saved values.

If changes have already been saved, Cancel must not falsely imply that the database changes have been reversed.

---

## 102. Profile Photo Management

### 102.1 Upload Support

Profile photo upload is optional and should be implemented only if supported by the current storage system.

If enabled, users may:

- Upload a new profile photo.
- Preview the selected image.
- Replace the current image.
- Remove the photo if the application supports removal.

### 102.2 File Validation

Validate files on both the client and the server where applicable.

Recommended controls:

- Permit only supported image formats.
- Enforce a configurable file-size limit.
- Verify actual file content rather than relying only on the filename extension.
- Generate safe storage names.
- Reject executable or unsupported files.
- Prevent unauthorized overwriting of another user's files.

The maximum upload size and accepted formats must be configured according to the selected storage provider.

### 102.3 Storage Rules

- Store profile photos in the approved storage location.
- Restrict upload and replacement permissions to the authenticated account owner.
- Avoid exposing private storage objects through public URLs.
- Remove replaced or deleted files according to the storage and retention policy.
- Handle failed uploads without losing the existing profile photo.

### 102.4 Image Display

- Display a default avatar when no photo exists.
- Use appropriate image dimensions and cropping.
- Provide alternative text where required.
- Prevent broken image links from breaking the settings page.

---

## 103. Account Information

### 103.1 Email Address

The email address may be used for authentication, account recovery, and notifications.

If email editing is supported:

- Require a valid email format.
- Check uniqueness where required.
- Require verification of the new email address.
- Keep the existing verified email active until the change is completed, where supported by the authentication provider.
- Notify the user about the change when appropriate and supported.
- Never allow an unverified email change to bypass account security.

If the authentication provider manages the email address, update it through that provider's supported workflow rather than modifying only a separate profile-table field.

### 103.2 Username

If usernames are supported:

- Validate the allowed characters.
- Enforce the configured length.
- Check uniqueness on the server or through a database constraint.
- Handle conflicts with a clear message.
- Prevent unauthorized impersonation or username changes that violate platform rules.

### 103.3 Account Role

The account role must not be editable through ordinary Account Settings.

Examples of protected roles include:

- Admin
- Paid Student
- User

Role changes must follow the application's authorized administrative or subscription workflow.

### 103.4 Account Status

Account status may include supported states such as active, suspended, or deactivated.

Users must not be able to bypass restrictions by modifying client-side account status values.

---

## 104. Password Management

### 104.1 Change Password Page

The Password & Security section may include a Change Password form.

Suggested fields:

- Current Password
- New Password
- Confirm New Password

The current-password field may be omitted only if the authentication provider uses a documented alternative verification process, such as recent reauthentication or a secure recovery flow.

### 104.2 Password Validation

- Require the new password to satisfy the authentication provider's current password policy.
- Ensure the confirmation matches the new password.
- Reject empty or malformed submissions.
- Do not impose arbitrary complexity rules that conflict with the provider's supported policy.
- Use clear validation messages.
- Do not expose the password in URLs, logs, analytics, or error messages.

### 104.3 Password Update Workflow

1. Verify the authenticated user's session.
2. Reauthenticate the user or verify the current password when required.
3. Validate the new password.
4. Confirm the password confirmation matches.
5. Send the update through the approved authentication provider.
6. Handle success and failure responses.
7. Clear password fields after a successful update.
8. Follow the provider's supported session-revocation and reauthentication behavior.

Suggested success message:

**Password updated successfully.**

Never show a success message before the password update has actually succeeded.

### 104.4 Password Storage

- Do not store plain-text passwords in the application database.
- Do not manually implement password hashing when the authentication provider manages credentials.
- Use a reputable authentication system with secure password storage.
- Never expose password hashes or authentication secrets to the frontend.
- Do not store passwords in localStorage, sessionStorage, or ordinary profile records.

### 104.5 Forgot Password

If password recovery is supported, use the existing authentication provider's secure recovery flow.

The flow should:

- Accept the account identifier required by the provider.
- Avoid revealing whether an email address belongs to an account.
- Use time-limited recovery links or codes.
- Validate recovery tokens on the server or through the authentication provider.
- Expire or invalidate recovery credentials according to provider rules.
- Avoid implementing a second, conflicting password-reset system.

### 104.6 Password Change Notifications

A password-change notification may be sent when the notification service supports it.

Do not send duplicate messages because of retried requests.

Do not include the password or other secrets in the notification.

---

## 105. Security Settings

### 105.1 Security Overview

The Security section should show only security information supported by the application.

Possible information:

- Password last changed, if available.
- Email verification status, if available.
- Multi-factor authentication status, if supported.
- Active sessions or devices, if supported.
- Security notification preferences, if supported.

Do not display fabricated security status or timestamps.

### 105.2 Email Verification

If email verification is part of the authentication system:

- Show the current verification status.
- Provide a resend-verification action if supported.
- Rate-limit repeated verification requests.
- Show a neutral confirmation message.
- Verify completion through the authentication provider's trusted state.

### 105.3 Multi-Factor Authentication

Multi-factor authentication (MFA) is optional and depends on provider support.

If implemented:

- Use the provider's supported enrollment and verification process.
- Require appropriate reauthentication for sensitive changes.
- Provide recovery procedures where supported.
- Do not claim MFA is enabled unless the provider confirms it.
- Avoid custom cryptographic implementations without a reviewed security design.

### 105.4 Recent Security Events

A separate security history may display selected events, such as:

- Password changed.
- Email address changed.
- MFA enabled or disabled.
- Session revoked.

Include these events only when reliable records are available and access is appropriately restricted.

The security history must not expose authentication secrets or become a substitute for server-side audit logs.

---

## 106. Active Session Management

### 106.1 Optional Feature

Active session management should be implemented only if the authentication provider exposes sufficient session information and revocation capabilities.

Do not display a fabricated list of devices or sessions.

### 106.2 Session Information

If available, display a safe subset of information, such as:

- Session or device label.
- Last active time.
- Approximate device or browser information.
- Current-session indicator.

Avoid storing or exposing unnecessary IP address or location details.

### 106.3 Revoke a Session

If session revocation is supported:

- Allow the user to revoke an eligible session.
- Ask for confirmation before revocation.
- Verify that the user owns the session or is otherwise authorized.
- Execute revocation through the supported authentication API.
- Update the displayed session list after success.

Suggested confirmation:

**Are you sure you want to sign out this session?**

### 106.4 Sign Out All Sessions

If supported, provide a Sign Out All Sessions action.

Before execution:

- Explain that other sessions may need to sign in again.
- Require explicit confirmation.
- Use the provider's supported global-revocation workflow.
- Handle the current session according to provider behavior.
- Do not claim that every session was revoked unless the provider confirms the operation.

### 106.5 Session Expiration

If a session expires while Account Settings is open:

- Follow the existing authentication flow.
- Do not continue privileged changes using stale client state.
- Preserve non-sensitive form input when safe.
- Require authentication again before sensitive operations.

---

## 107. Privacy Settings

### 107.1 Purpose

Privacy Settings allow users to control supported aspects of their profile visibility and account-related information.

The interface must reflect actual backend permissions rather than acting as a visual-only preference page.

### 107.2 Suggested Privacy Controls

The following controls are conditional on the platform's existing features:

| Setting                        | Purpose                                                      |
| ------------------------------ | ------------------------------------------------------------ |
| Profile Visibility             | Control who can view supported profile information           |
| Public Profile Details         | Choose which permitted profile fields are public             |
| Activity Visibility            | Control visibility of supported activity information         |
| Online Status                  | Control online-status visibility, if implemented             |
| Search Discoverability         | Control whether the profile appears in supported user search |
| Contact Information Visibility | Control visibility of selected contact details, if supported |

Do not implement a control unless its behavior can be enforced consistently.

### 107.3 Profile Visibility Options

If supported, options may include:

- Public
- Authenticated Users
- Private

The exact choices must match the application's role model and content-access requirements.

Definitions:

- **Public:** Information is visible to anyone permitted by the public profile policy.
- **Authenticated Users:** Information is visible only to signed-in users who satisfy the relevant access rules.
- **Private:** Information is restricted to the account owner and explicitly authorized access.

Administrative access must follow a separately documented authorization policy.

### 107.4 Activity Visibility

The user's personal Activity Timeline should remain private by default unless the product explicitly defines another access model.

Changing profile visibility must not automatically expose private activity history.

If public activity sharing is later supported, implement it as a separate, explicit permission with server-side enforcement.

### 107.5 Contact Information

Contact information should be private by default unless there is a clear product requirement for sharing it.

Users should not be able to expose protected authentication or account-recovery information through a public profile field.

### 107.6 Save Privacy Preferences

When a user changes a privacy preference:

1. Validate the selected value.
2. Verify the user's authorization.
3. Save the preference securely.
4. Apply it to relevant profile and content queries.
5. Update the interface after the save succeeds.
6. Show a success or error message.

Suggested success message:

**Privacy settings updated successfully.**

Changing a preference must not bypass post-level visibility rules or existing access controls.

---

## 108. Notification Preferences

### 108.1 Optional Feature

Notification preferences should be included only if the platform has a notification system.

Potential settings:

- Email notifications.
- Product or course announcements.
- Comment or reply notifications.
- Supported account-security alerts.
- Other clearly defined notification categories.

### 108.2 Preference Rules

- Use explicit, understandable labels.
- Distinguish required security messages from optional notifications.
- Do not let users disable mandatory security communications when policy or law requires them.
- Save preferences to the approved backend.
- Apply preferences when notifications are generated or delivered.
- Do not rely only on local component state.

### 108.3 Persistence

After a page refresh or a new sign-in, saved notification preferences should remain consistent with the backend.

If saving fails, restore the previous saved value or clearly identify the unsaved change.

---

## 109. Account Deactivation and Deletion

### 109.1 Optional Feature

Account deactivation and deletion are high-impact operations. Implement them only when the product has a defined account lifecycle and data-retention policy.

Do not add a destructive action merely to fill the settings page.

### 109.2 Account Deactivation

If supported, deactivation may temporarily restrict account access.

The exact behavior must define:

- Whether sign-in is blocked.
- Whether profile content remains visible.
- Whether active sessions are revoked.
- Whether the account can be reactivated.
- How the user is notified.

### 109.3 Account Deletion

If account deletion is supported:

- Clearly explain the consequences before confirmation.
- Require appropriate reauthentication.
- Require explicit confirmation.
- Follow applicable retention and deletion obligations.
- Handle related posts, comments, saved items, and activity records according to documented policy.
- Avoid leaving private personal data in related records unnecessarily.
- Use a secure server-side workflow.
- Provide a clear completion or failure state.

Do not promise immediate, complete deletion if backups, legal retention, or provider policies require additional processing.

### 109.4 Prevent Accidental Deletion

- Use a clearly labeled destructive action.
- Do not place Delete Account beside ordinary Save buttons without distinction.
- Require a deliberate confirmation step.
- Prevent duplicate deletion requests.
- Explain whether the action can be reversed.

---

## 110. Form Validation and Error Handling

### 110.1 Validation Rules

- Validate required fields.
- Enforce configured field lengths.
- Validate email and URL formats where applicable.
- Validate phone numbers only according to the supported format.
- Validate file type and size for uploads.
- Validate privacy options against allowed values.
- Validate password confirmation.
- Reject unauthorized fields and invalid account-role changes.

### 110.2 Server-Side Validation

Client-side validation improves usability but is not a security boundary.

Every sensitive update must also be validated by the server, authentication provider, or database policies.

### 110.3 Error Messages

Use clear, non-sensitive messages.

Examples:

- “Please enter a valid email address.”
- “The new password does not meet the password requirements.”
- “The password confirmation does not match.”
- “You do not have permission to update this setting.”
- “Unable to save your changes. Please try again.”

Do not expose raw SQL errors, stack traces, secrets, or internal infrastructure details.

### 110.4 Loading and Submission States

While saving:

- Show an appropriate loading state.
- Disable duplicate submissions when appropriate.
- Prevent inconsistent concurrent updates.
- Keep the form accessible.
- Re-enable controls after a recoverable failure.

### 110.5 Concurrent Updates

If profile information changes in another session:

- Avoid silently overwriting newer data when conflict detection is available.
- Reload or reconcile conflicting values.
- Explain when the user must review and save again.

---

## 111. Database and Backend Integration

### 111.1 Schema Review

Before implementation, inspect the existing user, profile, preference, and authentication structures.

Reuse existing tables and provider APIs where appropriate.

Do not create duplicate profile, password, or settings tables without a clear requirement.

### 111.2 Suggested Profile Structure

If a separate profile table is needed, a possible structure is:

**Table:** `profiles`

| Column        | Suggested Type | Purpose                                  |
| ------------- | -------------- | ---------------------------------------- |
| `id`          | UUID           | User identifier linked to authentication |
| `full_name`   | TEXT           | Display name                             |
| `username`    | TEXT, nullable | Public username, if supported            |
| `avatar_url`  | TEXT, nullable | Approved profile image reference         |
| `bio`         | TEXT, nullable | Optional profile description             |
| `website_url` | TEXT, nullable | Optional website                         |
| `created_at`  | TIMESTAMPTZ    | Profile creation timestamp               |
| `updated_at`  | TIMESTAMPTZ    | Last profile update                      |

This is a reference design, not a mandatory migration. The final structure must match the current schema.

### 111.3 Suggested Preferences Structure

If preferences need a separate table, a possible structure is:

**Table:** `user_preferences`

| Column                  | Suggested Type | Purpose                            |
| ----------------------- | -------------- | ---------------------------------- |
| `user_id`               | UUID           | Account owner                      |
| `privacy_settings`      | JSONB          | Supported privacy preferences      |
| `notification_settings` | JSONB          | Supported notification preferences |
| `updated_at`            | TIMESTAMPTZ    | Last update timestamp              |

Use structured columns instead of JSON where stronger constraints or frequent queries require them.

Validate all stored preference keys and values against an allowlist.

### 111.4 Authentication Data

Password credentials, authentication tokens, MFA secrets, and recovery credentials must remain under the control of the approved authentication provider or a separately reviewed secure authentication system.

Do not store these secrets in the general profile or preferences tables.

### 111.5 Row-Level Security

If the backend supports Row-Level Security:

- Users may read only permitted profile fields.
- Users may update only their own editable profile fields.
- Users may update only their own allowed preferences.
- Users cannot modify protected role, billing, or administrative fields.
- Private information must not be exposed through public database queries.
- Privileged server operations must use appropriate authorization checks.

Review storage policies separately for profile-photo uploads.

### 111.6 Migration Safety

If database changes are required:

1. Review the existing schema.
2. Write a targeted migration.
3. Add appropriate constraints and indexes.
4. Review RLS and storage policies.
5. Test migration behavior.
6. Confirm existing records remain valid.
7. Verify that unrelated features still work.

---

## 112. Responsive Design and Accessibility

### 112.1 Desktop

- Use a clear settings navigation panel.
- Keep forms within a readable content width.
- Group related settings logically.
- Separate sensitive actions from ordinary profile edits.

### 112.2 Tablet

- Allow settings navigation to collapse or wrap.
- Keep controls readable and accessible.
- Prevent forms from overflowing their containers.

### 112.3 Mobile

- Stack fields vertically.
- Use full-width form controls where appropriate.
- Keep Save and Cancel actions easy to access.
- Ensure password visibility controls, if present, have accessible labels.
- Avoid horizontal scrolling.
- Make destructive confirmation dialogs usable on small screens.

### 112.4 Accessibility

- Associate labels with form controls.
- Provide keyboard-accessible navigation.
- Use accessible names for icon-only buttons.
- Display validation errors near the relevant field.
- Maintain sufficient text contrast.
- Announce important success and error states to assistive technologies.
- Do not rely on color alone to indicate errors or status.

---

## 113. Testing Requirements

### 113.1 Profile Tests

Verify that:

- Current profile information loads correctly.
- Valid edits are saved.
- Invalid values are rejected.
- Cancel restores saved values.
- Unsupported fields cannot be modified.
- Users cannot change protected account roles.
- Profile photo upload follows file and storage restrictions, if enabled.

### 113.2 Password and Security Tests

Verify that:

- Password updates use the approved authentication workflow.
- Invalid or unauthorized updates fail safely.
- Passwords are never stored in plain text.
- Password recovery follows the provider's secure workflow.
- Email verification status is accurate, if supported.
- Session revocation works correctly, if supported.
- Sensitive operations require appropriate verification.

### 113.3 Privacy Tests

Verify that:

- Privacy preferences persist after refresh.
- Preferences are enforced by backend queries and access policies.
- Private profile information is not returned to unauthorized users.
- Activity visibility does not override post visibility.
- Contact information remains protected according to policy.

### 113.4 Notification Tests

If notification preferences are implemented, verify that:

- Preference changes persist.
- Optional notification categories follow saved preferences.
- Required security notifications follow their defined rules.
- Failed updates do not falsely appear successful.

### 113.5 Account Lifecycle Tests

If deactivation or deletion is implemented, verify that:

- Reauthentication and confirmation work.
- Duplicate destructive requests are handled safely.
- Related content follows the documented retention policy.
- Session behavior matches the account lifecycle rules.
- Completion messages reflect the actual result.

### 113.6 Regression Tests

Confirm that Account Settings does not break:

- Authentication and sign-in.
- Password recovery.
- Student Dashboard navigation.
- My Posts.
- Saved Posts.
- Notifications.
- Activity Timeline.
- Existing role and subscription restrictions.

---

## 114. Acceptance Criteria

Part 7 may be marked **Implementation Complete** only after applicable functionality has been implemented and verified.

- Account Settings is accessible to authenticated users.
- Existing profile information loads correctly.
- Supported profile fields can be updated.
- Protected account fields cannot be changed by ordinary users.
- Profile photo handling is secure, if implemented.
- Password changes use the approved authentication workflow.
- Passwords and authentication secrets are not stored in general profile records.
- Privacy settings persist and are enforced by the backend.
- Notification preferences work, if implemented.
- Active session controls work, if implemented.
- Account deactivation or deletion follows an approved lifecycle policy, if implemented.
- Form validation and error handling work correctly.
- Loading and submission states work correctly.
- Database access policies prevent unauthorized updates.
- Sensitive information is not exposed to unauthorized users.
- Responsive design and accessibility are tested.
- Existing dashboard features pass regression tests.
- Any database migrations are reviewed and verified.
- Implementation status reflects actual test results.

---

## 115. Implementation Rules

### 115.1 One Prompt = One Feature

Implement Account Settings as a clearly scoped feature.

Do not rebuild the entire dashboard, replace the authentication provider, or introduce unrelated modules as part of this task.

### 115.2 Preserve Existing Functionality

- Inspect existing authentication and profile components before editing.
- Reuse existing routes and database structures when appropriate.
- Preserve working features.
- Do not modify unrelated permissions.
- Do not expose secret environment variables.
- Do not make unrequested destructive database changes.

### 115.3 Safe Implementation Order

1. Inspect existing authentication and profile architecture.
2. Review the current database schema and access policies.
3. Identify editable and protected fields.
4. Implement profile retrieval and updates.
5. Implement supported profile-photo handling.
6. Integrate the existing password-management workflow.
7. Implement supported privacy preferences.
8. Add notification and session settings only if supported.
9. Implement any approved account lifecycle actions.
10. Test authorization, persistence, and validation.
11. Run regression tests.
12. Update implementation status based on verified results.

### 115.4 No False Completion Claims

This document defines requirements only.

Do not mark Account Settings as implemented until the actual code, authentication workflow, database policies, and applicable tests have been verified.

---

## 116. Related Documentation

Review these documents before implementation, where available:

- `15_Student_Dashboard.md` — Student Dashboard requirements.
- Authentication and Authorization documentation.
- Database Schema documentation.
- User Roles and Permissions documentation.
- Post Visibility and Access Control documentation.
- Activity Timeline documentation.
- Notifications documentation.
- Security and RLS documentation.
- File Storage documentation, if profile photos are supported.

If a referenced document does not exist, inspect the current project before assuming its contents or creating a duplicate.

---

## 116A. Part 7 Implementation Evidence (2026-12-07)

**Route:** `/settings` — lazy-loaded behind `RequireAuth` in `src/App.tsx`. Reachable from the sidebar, account menu, mobile bottom navigation, the Dashboard Account Settings quick action, and the Profile page.

**Reused systems (no duplicate store or route):**

- `src/context/AuthContext.tsx`, `DemoAccount`, `hash.ts` and the existing PBKDF2 flow for profile/password writes.
- `notificationPreferencesStore` + the existing `/notifications` preferences modal (`?prefs=1`).
- Existing `securityEventStore` / security-event history and the existing `/settings/delete-account` lifecycle flow.
- `src/lib/profile.ts` shared validation for name, unique username, bio and safe http(s) website normalisation.
- `src/lib/avatar-image.ts` shared 5 MB JPEG/PNG/WebP validation and 256×256 downscale.
- `src/lib/privacy-preferences.ts` for the one enforceable `discoverable` preference.

**Implemented behaviour:**

- Profile: name, unique username, bio, website and avatar; field-level validation, trimmed/normalised values, success only after persistence, cancel/reset, loading state and `profile_updated` audit event. Email, phone, role and account status are read-only.
- Password: current-password verification, existing admin policy, last-five-password reuse rejection, fresh salt + PBKDF2 hash, `passwordChangedAt`, `password_changed` audit event. Hashes are never rendered or stored in plaintext by the form.
- Privacy: turning `discoverable` off removes the member from the Members directory and global member search for non-admin viewers; the owner and admins retain access, and `profileHiddenAt` cannot be overridden.
- Notifications: settings page summarises saved values and deep-links to the single existing editor.
- Lifecycle: Account Lifecycle links to the reviewed deletion flow. Deactivation, active-session review/revoke, sign-out-all, MFA and email verification are explicitly labelled unavailable.
- Accessibility/UX: keyboard-operable tablist, field errors with alert semantics, loading/saving states, responsive 240–1280 px layout and a before-unload warning for full-page reloads with unsaved profile/privacy edits.

**Verified 2026-12-07:**

- `npm.cmd run typecheck` ✓
- `npm.cmd run lint` ✓ — no new findings attributable to Part 7; pre-existing repository warnings remain
- `npm.cmd run build` ✓
- `scripts/smoke-dashboard-part7.mjs` 52/52 PASS
- Regression: `smoke-dashboard-part2.mjs` 40/40; `part3` 41/41; `part4` 30/30; `part5` 36/36; `part6` 50/50; `smoke-notifications.mjs` 18/18; `smoke-comments.mjs` PASS; `smoke-visibility.mjs` 28/28; `smoke-profile.mjs` 15/15; `smoke-search-global.mjs` 22/22; `smoke-search.mjs` PASS; `smoke-responsive.mjs` ALL PASS; `smoke-accessibility.mjs` 14/14; `smoke-security.mjs` 9/9.
- Known unrelated finding: `smoke-responsive-mobile.mjs` is 86/90 because `/admin/analytics` still overflows horizontally at 240–375 px; this predates Part 7. The `/settings` route itself passes no-overflow checks at 240, 375, 768 and 1280 px.

**Honest limits:**

- The demo is localStorage-backed. Privacy/filtering is a client-side product rule, not a security boundary; live Supabase RLS/API enforcement is Part 9 work.
- Profile photos are downscaled data URLs in this browser; there is no server upload, storage ACL or cleanup policy.
- Email verification, MFA, active-session listing/revocation, sign-out-all and account deactivation are not implemented because the demo authentication layer has no such data.
- Notification editing remains on the existing Notifications page; the settings page only links to it.
- In-app navigation does not block unsaved edits; only a full-page unload triggers the browser warning.
- Password changes update this demo account but do not revoke other devices (no session registry exists).

---

## 117. Part 7 Completion Summary

**Feature:** Account Settings, Profile, Password & Privacy

**Scope:**

- Profile Information Management
- Profile Photo Management
- Account Information
- Password Management
- Email Verification and Recovery, where supported
- Security Settings
- Active Session Management, where supported
- Privacy Preferences
- Notification Preferences
- Account Deactivation and Deletion, where supported
- Database Integration and RLS
- Validation, Testing, and Acceptance Criteria

**Specification Status:** Draft Complete

**Implementation Status:** Implemented 2026-12-07 (demo/localStorage) — verified by `scripts/smoke-dashboard-part7.mjs` 52/52 PASS, with the limits and evidence recorded in §116A. Live Supabase RLS/API, server-side privacy enforcement, cross-device settings, SMTP verification, MFA and session management remain unverified.

**Important:** The demo implementation is real but local to this browser. The read-only identity fields, unavailable security controls and client-side privacy rule are intentional honest limits, not completed backend features. Part 9 must verify the live authorization/RLS layer separately.

### Next Part

**Part 8 — Student Dashboard Integration, Global Search, Quick Navigation & Cross-Module Consistency**

The next part will define how the Student Dashboard modules connect, how global search and quick navigation should work where supported, and how consistent permissions, loading states, and navigation behavior should be maintained across modules.

বর্তমান অগ্রগতি

- Part 1–7: Implemented ও smoke-tested (2026-11-19 – 2026-12-07)।
- Part 8–11: Specification Draft প্রস্তুত।
- পরবর্তী কাজ: Part 8 — Student Dashboard Integration, Global Search, Quick Navigation & Cross-Module Consistency



নিচে `15_Student_Dashboard.md` ফাইলের জন্য Part 8 — Student Dashboard Integration, Global Search, Quick Navigation & Cross-Module Consistency সম্পূর্ণ কপি-পেস্ট করার মতো করে দেওয়া হলো। এতে Dashboard Integration, Global Search, Quick Navigation, Shared UI States, Permission Consistency, Error Handling এবং Acceptance Criteria অন্তর্ভুক্ত রয়েছে।

# Part 8 — Student Dashboard Integration, Global Search, Quick Navigation & Cross-Module Consistency

**Document:** `15_Student_Dashboard.md`\
**Section:** Part 8 — Student Dashboard Integration, Global Search, Quick Navigation & Cross-Module Consistency\
**Project:** Best Time Learn – Digital IT (BTLDiT)\
**Module:** Student Dashboard\
**Feature Category:** Integration + Navigation + Search + UX Consistency

**Document Status:** Specification Draft\
**Implementation Status:** Not Verified\
**Priority:** High

---

## 118. Dashboard Integration Overview

### 118.1 Purpose

This module defines how the existing Student Dashboard features should work together as one consistent learning and productivity workspace.

The goal is to connect dashboard pages, posts, saved posts, notifications, activity history, and account settings without duplicating existing functionality or breaking established routes.

### 118.2 Core Objectives

- Provide consistent navigation across dashboard modules.
- Implement global search where supported by the existing data model.
- Enable quick access to frequently used features.
- Maintain consistent loading, empty, success, and error states.
- Preserve authentication, role permissions, and content visibility.
- Keep navigation and search responsive across devices.
- Reduce duplicated components and conflicting business logic.
- Ensure cross-module links lead to valid, authorized destinations.

### 118.3 Product Direction

The BTLDiT Student Dashboard is a **Learning + Productivity + Planning + Collaboration** workspace.

It should help users find relevant learning resources, manage their posts, revisit saved content, review notifications, and manage their accounts.

It must not become an unrelated general-purpose social network.

---

## 119. Dashboard Module Integration Map

### 119.1 Core Modules

The following modules have been specified in earlier parts of this document.

| Module             | Primary Responsibility                           |
| ------------------ | ------------------------------------------------ |
| Dashboard Overview | Summary, statistics, and quick actions           |
| My Posts           | Manage the user's posts                          |
| Saved Posts        | Access saved content                             |
| Notifications      | Review relevant notifications                    |
| Activity Timeline  | Review supported user activity                   |
| Account Settings   | Manage profile, security, and privacy            |
| Global Search      | Find accessible content across supported modules |

The availability of each module must be verified in the actual application.

### 119.2 Integration Relationships

- Dashboard Overview links to the user's relevant modules.
- My Posts links to accessible post details and supported edit actions.
- Saved Posts links to currently accessible saved content.
- Notifications link to the relevant authorized destination.
- Activity Timeline links to accessible posts and discussions.
- Account Settings manages supported account preferences.
- Global Search returns results from explicitly supported and authorized sources.

### 119.3 Integration Rules

- Reuse existing routes and components where appropriate.
- Avoid creating duplicate pages for the same feature.
- Do not assume a module exists just because it appears in this specification.
- Do not show links to unavailable or unauthorized features.
- Preserve current behavior unless a documented requirement explicitly changes it.

---

## 120. Shared Dashboard Navigation

### 120.1 Navigation Structure

Use the existing dashboard navigation structure.

Suggested navigation items:

1. Dashboard Overview
2. My Posts
3. Saved Posts
4. Notifications
5. Activity Timeline
6. Account Settings

Global Search may be placed in the dashboard header or another consistent location.

### 120.2 Active Navigation State

The navigation should clearly indicate the current page.

Requirements:

- Match the active item to the current route.
- Support nested routes where relevant.
- Avoid highlighting unrelated items.
- Update the active state when navigating without a full page reload.
- Preserve accessible keyboard navigation.

### 120.3 Navigation Behavior

- Use the application's existing routing system.
- Preserve browser Back and Forward behavior.
- Support direct navigation to authorized routes.
- Avoid redirect loops.
- Show a not-found state for invalid routes.
- Redirect unauthorized users through the existing authentication flow.

### 120.4 Mobile Navigation

On mobile devices:

- Use the existing responsive menu or navigation pattern.
- Keep important dashboard destinations easy to reach.
- Prevent the menu from covering essential page controls unexpectedly.
- Close the navigation drawer after a successful route selection where appropriate.
- Preserve keyboard and screen-reader accessibility.

---

## 121. Global Search Overview

### 121.1 Purpose

Global Search allows users to find relevant content across supported dashboard modules from a single search interface.

Search results must be restricted to content the current user is authorized to access.

### 121.2 Searchable Content

Potential search sources include:

- Accessible posts.
- The user's own posts.
- Saved posts that remain accessible.
- Accessible comments or discussions, if supported.
- Notifications, if useful and supported.
- Course or learning resources, if integrated into the Student Dashboard.

Only include sources that actually exist and have a defined search requirement.

### 121.3 Non-Searchable Sensitive Data

Do not include the following in ordinary global search results:

- Passwords or authentication secrets.
- Private authentication credentials.
- Hidden administrative records.
- Other users' private account settings.
- Restricted posts or discussions.
- Internal security logs.
- Private data unrelated to the user's permissions.

### 121.4 Search Interface

The search interface may include:

- Search input.
- Search icon.
- Clear button.
- Search suggestions, if supported.
- Result category filters.
- Loading indicator.
- Search results list.
- No-results state.
- Error and retry state.

The interface should remain simple and consistent with the existing dashboard design.

---

## 122. Global Search Input and Behavior

### 122.1 Search Input

The search field should:

- Accept ordinary text input.
- Trim unnecessary leading and trailing whitespace.
- Support keyboard interaction.
- Provide an accessible label.
- Allow users to clear the current query.
- Handle empty input without unnecessary database requests.

Suggested placeholder:

**Search posts, discussions, and resources...**

The placeholder must be adjusted to match the actual searchable sources.

### 122.2 Search Submission

Support the existing application interaction pattern, such as:

- Pressing Enter.
- Selecting a search icon.
- Choosing a suggestion.
- Selecting a search result.

Do not introduce multiple competing search behaviors.

### 122.3 Debouncing

If results update while the user types, apply a reasonable debounce interval to reduce unnecessary requests.

Requirements:

- Cancel or ignore stale requests where possible.
- Prevent older results from overwriting newer results.
- Avoid querying the backend for every keystroke without a reason.
- Keep the input responsive.

### 122.4 Query Validation

- Enforce a configurable maximum query length.
- Normalize whitespace consistently.
- Handle empty or whitespace-only queries.
- Safely process special characters.
- Use parameterized database queries or a safe query-building approach.
- Do not interpret user search input as executable SQL or code.

### 122.5 Search State

The search interface should maintain a clear distinction between:

- Empty query.
- Active query.
- Loading.
- Results available.
- No matching results.
- Search failed.

Do not display stale results as if they match the current query.

---

## 123. Global Search Filters and Sorting

### 123.1 Result Categories

If the application has multiple searchable sources, provide appropriate category filters.

Possible filters:

- All Results
- Posts
- My Posts
- Saved Posts
- Comments & Discussions
- Learning Resources

Include only categories that are implemented and authorized.

### 123.2 Combined Filtering

The selected category and search query must work together.

Example:

A user searches for “JavaScript” and selects “My Posts.” The results should include matching posts owned by the authenticated user, subject to the configured access rules.

### 123.3 Sorting

Possible sorting methods:

- Relevance, if a reliable ranking method exists.
- Newest First.
- Oldest First, if appropriate.

Do not label results as “Most Relevant” unless a defined ranking mechanism is used.

### 123.4 Pagination

For large result sets:

- Use server-side pagination or cursor-based loading.
- Preserve the query and filters between pages.
- Reset pagination when the query or category changes.
- Avoid loading every matching record at once.
- Use stable ordering to prevent duplicate or missing results between pages.

### 123.5 Result Count

If a result count is displayed, it must reflect the actual query and applied filters.

Do not show fabricated counts or counts derived from inaccessible records.

---

## 124. Search Result Design

### 124.1 Result Information

A search result may display:

- Title.
- Short description or permitted excerpt.
- Result category.
- Relevant timestamp, if available.
- Author information, if permitted.
- Available action or destination.

Only display fields that exist and are authorized.

### 124.2 Result Navigation

Selecting a result should open the relevant page using the existing routing system.

Before displaying protected content, the application must verify current access permissions.

### 124.3 Deleted or Inaccessible Results

If content is deleted or access is revoked:

- Do not expose the deleted or restricted content.
- Exclude it from new search results.
- Handle stale results safely.
- Show a neutral unavailable message if the user opens an old result link.
- Avoid leaking private titles or excerpts through error messages.

### 124.4 No Results

Suggested empty state:

**No Results Found**

Try a different keyword or change the search filters.

Provide a clear way to modify the query or remove filters.

### 124.5 Search Errors

Suggested error state:

**Unable to Complete Search**

Something went wrong while searching. Please try again.

Provide a Retry action and do not expose raw database errors or internal technical details.

---

## 125. Quick Navigation and Quick Actions

### 125.1 Purpose

Quick Navigation helps users reach commonly used dashboard destinations without searching through the entire navigation structure.

### 125.2 Suggested Quick Actions

Depending on implemented features, the dashboard may provide:

- Create Post.
- View My Posts.
- Open Saved Posts.
- View Notifications.
- Open Activity Timeline.
- Open Account Settings.
- Continue Learning, if course integration exists.

Do not show an action that leads to an unavailable route.

### 125.3 Create Post Action

If post creation is implemented:

- Open the existing post composer or creation route.
- Preserve the existing post-creation validation and visibility rules.
- Do not duplicate the post creation form solely for quick navigation.
- Return the user to an appropriate destination after successful creation.

### 125.4 Notification Shortcut

If supported:

- Show a notification shortcut in the dashboard header.
- Display an unread count only when the backend provides a reliable count.
- Update the count after the relevant notification state changes.
- Do not display a fabricated badge count.
- Keep notification access consistent with the existing notification module.

### 125.5 Saved Posts Shortcut

If supported:

- Navigate to the existing Saved Posts page.
- Reflect saved content using the existing database source.
- Do not maintain a second independent saved-post list.

### 125.6 Account Shortcut

If supported, provide a consistent entry point to Account Settings.

Account-related shortcuts must not bypass authentication or authorization.

---

## 126. Cross-Module Data Consistency

### 126.1 Single Source of Truth

Each feature should use the authoritative data source defined for that feature.

Examples:

- Post content comes from the post data source.
- Saved-post status comes from the saved-post relationship.
- Notification status comes from the notification data source.
- Profile settings come from the approved profile or account service.
- Activity history comes from verified activity records.

Avoid maintaining separate conflicting copies of the same information.

### 126.2 Consistent Updates

When a user changes data, related modules should reflect the change appropriately.

Examples:

- Editing a post updates the post view and My Posts list.
- Unsaving a post updates Saved Posts.
- Marking a notification as read updates its read state and any related unread count.
- Updating a profile changes the displayed profile information.
- Changing post visibility affects search results and all relevant content-access checks.

### 126.3 Update Strategy

Use the application's existing data-fetching and cache-management approach.

Depending on the architecture, this may include:

- Refetching affected queries.
- Invalidating cached data.
- Updating local state after a verified server response.
- Using supported realtime events.

Do not add multiple competing state-management systems without a clear need.

### 126.4 Optimistic Updates

Optimistic updates are optional.

If used:

- Apply them only to suitable actions.
- Revert them when the server operation fails.
- Avoid treating an unconfirmed change as permanently saved.
- Keep related modules consistent after rollback.
- Handle duplicate requests safely.

### 126.5 Concurrent Changes

If another session changes the same content:

- Prefer authoritative server data.
- Avoid silently overwriting newer changes.
- Refresh stale views when appropriate.
- Handle update conflicts clearly.

---

## 127. Shared Loading, Empty, Success, and Error States

### 127.1 Loading States

Use consistent loading patterns across dashboard modules.

Requirements:

- Show a loading indicator or skeleton when necessary.
- Avoid flashing unrelated content.
- Prevent duplicate requests where practical.
- Preserve a stable page layout.

### 127.2 Empty States

Empty states should explain what is missing and what the user can do next.

Examples:

- No posts yet.
- No saved posts.
- No notifications.
- No activity yet.
- No search results.

Do not reuse a generic empty message when a feature-specific message would be clearer.

### 127.3 Success States

Success messages must be shown only after the relevant operation succeeds.

Examples:

- Post updated successfully.
- Post removed from Saved Posts.
- Notification marked as read.
- Profile updated successfully.

Do not show a success toast merely because the user clicked a button.

### 127.4 Error States

Error handling should:

- Explain the problem in plain language.
- Provide a retry or recovery action where appropriate.
- Preserve user input when safe.
- Avoid exposing internal infrastructure details.
- Follow the existing authentication flow when access expires.

### 127.5 Shared UI Components

Reusable components may be created for:

- Loading indicators.
- Empty-state panels.
- Error messages.
- Confirmation dialogs.
- Toast notifications.
- Pagination controls.
- Search inputs.
- Filter controls.

Reuse existing components where possible rather than creating duplicate versions.

---

## 128. Authentication and Permission Consistency

### 128.1 Authentication

All protected dashboard routes must follow the existing authentication policy.

Requirements:

- Validate the current session.
- Redirect unauthenticated users through the existing sign-in flow.
- Avoid redirect loops.
- Preserve a safe return destination where supported.
- Revalidate authentication for sensitive operations.

### 128.2 Role-Based Access

The project defines these roles:

- Admin
- Paid Student
- User

The exact permissions must follow the existing authorization documentation.

Do not infer elevated permissions from the user interface, URL, or client-side role value alone.

### 128.3 Consistent Authorization

Every module must enforce its access rules independently on the server or database.

Examples:

- A hidden private post must not become visible through Global Search.
- A notification link must not bypass post visibility.
- An Activity Timeline item must not reveal private content.
- Account Settings must not allow a user to change their own role.
- A saved-post reference must not grant access to a restricted post.

### 128.4 Permission Changes

When a user's access changes:

- Refresh or invalidate relevant cached data.
- Recheck permissions before opening protected content.
- Remove inaccessible content from new search results.
- Handle previously opened pages safely.
- Avoid relying only on hiding navigation links.

### 128.5 Backend Enforcement

Client-side UI restrictions improve usability but are not sufficient for security.

Use appropriate server-side authorization, database policies, and Row-Level Security where supported.

---

## 129. Routes and Deep Linking

### 129.1 Route Reuse

Reuse existing routes defined by the project.

Do not invent new route paths that conflict with existing application routes.

### 129.2 Direct Access

A user may open a dashboard URL directly from a bookmark or shared link.

The application must:

- Validate the route.
- Verify authentication.
- Verify authorization.
- Load the required data.
- Display a suitable error or not-found state when needed.

### 129.3 Return Navigation

After completing an action, return the user to a sensible destination where appropriate.

Examples:

- After editing a post, return to its details or My Posts.
- After opening a notification, return to the Notifications page when appropriate.
- After updating settings, remain in the relevant settings section.

Avoid forcing users back to the Dashboard Overview after every action.

### 129.4 Query Parameters

If search terms or filters are stored in the URL:

- Encode values safely.
- Validate parameters on the server.
- Avoid placing secrets or private data in URLs.
- Keep URLs readable where practical.
- Support browser Back and Forward behavior.

---

## 130. Performance and Reliability

### 130.1 Data Fetching

- Fetch only the data required by the current page.
- Avoid requesting all dashboard records on every navigation.
- Reuse approved shared queries where appropriate.
- Paginate large datasets.
- Avoid unnecessary repeated requests for the same information.

### 130.2 Dashboard Summary Data

Dashboard statistics and badges must use reliable data sources.

Do not display hardcoded values as if they were live statistics.

If a statistic cannot be loaded, display an appropriate unavailable state rather than inventing a value.

### 130.3 Request Failure

When one module fails to load, avoid unnecessarily breaking the entire dashboard.

Where practical:

- Display the failed module's error state.
- Keep other successfully loaded modules usable.
- Provide a retry action.
- Avoid hiding critical authentication or security failures.

### 130.4 Stale Data

If cached data may be outdated:

- Refresh it according to the application's cache policy.
- Update it after successful mutations.
- Avoid showing stale permission-sensitive data.
- Revalidate access before opening protected resources.

### 130.5 Reliability

- Handle slow network responses.
- Prevent duplicate submissions.
- Handle expired sessions.
- Avoid duplicate realtime events.
- Keep UI state consistent after failures.

---

## 131. Responsive Design and Accessibility

### 131.1 Desktop

- Maintain a consistent sidebar and header.
- Keep global search easy to access.
- Align page headings, filters, and content sections.
- Avoid inconsistent spacing between modules.

### 131.2 Tablet

- Allow search and filters to wrap naturally.
- Maintain readable content widths.
- Keep important navigation actions accessible.
- Avoid overlapping menus and dialogs.

### 131.3 Mobile

- Use a responsive navigation pattern.
- Make the search input usable on small screens.
- Stack filters when horizontal space is limited.
- Avoid horizontal page overflow.
- Keep touch targets accessible.
- Ensure dialogs fit the viewport.

### 131.4 Accessibility

- Use semantic navigation and headings.
- Provide labels for search and filter controls.
- Support keyboard navigation.
- Maintain sufficient text contrast.
- Provide accessible feedback for loading and errors.
- Ensure active navigation states are not communicated by color alone.

---

## 132. Testing Requirements

### 132.1 Navigation Tests

Verify that:

- All implemented dashboard links open the correct routes.
- Active navigation states are correct.
- Browser Back and Forward work.
- Invalid routes display an appropriate state.
- Direct links follow authentication and authorization rules.
- Mobile navigation works correctly.

### 132.2 Global Search Tests

Verify that:

- Search returns matching accessible records.
- Search filters work correctly.
- Search queries are validated safely.
- Stale responses do not overwrite newer results.
- Empty queries do not trigger unnecessary requests.
- Pagination preserves the current query and filters.
- Deleted or inaccessible content is excluded.
- Search does not reveal private records.

### 132.3 Cross-Module Tests

Verify that:

- Post edits appear in the appropriate views.
- Saved-post changes are reflected in Saved Posts.
- Notification state changes update supported counts.
- Profile updates are reflected in the UI.
- Privacy changes affect search and content access.
- Activity links respect current permissions.

### 132.4 Error and Performance Tests

Verify that:

- Loading and empty states are consistent.
- Failed requests show useful error messages.
- Retry actions work.
- Large result sets are paginated.
- Dashboard statistics use reliable data.
- One failed non-critical module does not unnecessarily break other modules.

### 132.5 Security Tests

Verify that:

- Client-side route restrictions are backed by server-side checks.
- Unauthorized users cannot retrieve protected records.
- Private content is not exposed through search or shortcuts.
- Role restrictions are enforced.
- Sensitive data does not appear in URLs or error messages.
- Database policies remain effective across all integrated modules.

---

## 133. Acceptance Criteria

Part 8 may be marked **Implementation Complete** only after applicable functionality has been implemented and verified.

- Implemented dashboard modules use consistent navigation.
- Active navigation states work correctly.
- Existing routes are reused where appropriate.
- Global Search works for configured searchable sources.
- Search filters and sorting work correctly.
- Search pagination works without unintended duplicates.
- Quick Actions lead to valid destinations.
- Dashboard statistics and counts use reliable data.
- Cross-module updates are reflected correctly.
- Shared loading, empty, success, and error states are consistent.
- Authentication and permissions are enforced across modules.
- Private content cannot be accessed through search or deep links without authorization.
- Responsive layouts are tested.
- Accessibility requirements are tested.
- Performance and error handling are verified.
- Existing dashboard features pass regression tests.
- No unsupported module is presented as implemented.
- Implementation status reflects actual test results.

---

## 134. Implementation Rules

### 134.1 One Prompt = One Feature

Implement dashboard integration and Global Search as a clearly scoped feature.

Do not rebuild unrelated modules or redesign the entire application.

### 134.2 Preserve Existing Functionality

- Inspect existing routes and navigation components before making changes.
- Reuse existing data-fetching and state-management patterns.
- Reuse the current authentication and authorization system.
- Avoid duplicate search implementations.
- Do not introduce unnecessary dependencies.
- Do not remove working features.

### 134.3 Recommended Implementation Order

1. Inspect the existing Student Dashboard architecture.
2. List implemented routes and modules.
3. Identify existing search capabilities and searchable data sources.
4. Review current authentication and permission rules.
5. Standardize navigation behavior.
6. Implement Global Search for approved data sources.
7. Add supported filters, sorting, and pagination.
8. Connect Quick Actions to existing routes.
9. Verify cross-module data updates.
10. Standardize shared UI states where appropriate.
11. Test authorization, privacy, responsiveness, and performance.
12. Run regression tests.
13. Update the implementation status based on verified results.

### 134.4 No False Completion Claims

This document defines the expected behavior; it does not confirm implementation.

Mark each requirement complete only after verifying the relevant code, backend behavior, and applicable tests.

---

## 135. Related Documentation

Review these documents before implementation, where available:

- `15_Student_Dashboard.md` — Parts 1–7.
- Work Plan Feed System documentation.
- Post Visibility and Access Control documentation.
- Authentication and Authorization documentation.
- Database Schema documentation.
- Notifications documentation.
- Activity Timeline documentation.
- Account Settings documentation.
- Security and RLS documentation.

If any referenced document or module does not exist, inspect the actual project before assuming it is available.

---

## 136. Part 8 Completion Summary

**Feature:** Student Dashboard Integration, Global Search, Quick Navigation & Cross-Module Consistency

**Scope:**

- Dashboard Module Integration
- Shared Navigation
- Global Search
- Search Filters and Sorting
- Search Pagination
- Quick Actions
- Cross-Module Data Consistency
- Shared UI States
- Authentication and Authorization
- Deep Linking
- Performance and Reliability
- Responsive Design and Accessibility
- Testing and Acceptance Criteria

**Specification Status:** Draft Complete

**Implementation Status:** Not Verified

**Important:** The requirements have been documented. Actual implementation and test results must be verified separately.

### Next Part

**Part 9 — Student Dashboard Testing, Quality Assurance, Bug Handling & Release Checklist**

The next part will define functional testing, regression testing, permission testing, responsive checks, bug reporting, release readiness, and final verification for the Student Dashboard.

বর্তমান অগ্রগতি

- Part 1–7: Implemented ও smoke-tested (2026-11-19 – 2026-12-07)।
- Part 8–11: Specification Draft প্রস্তুত।
- Part 8 Implementation: এখনো যাচাই করা হয়নি।
- পরবর্তী কাজ: Part 9 — Student Dashboard Testing, Quality Assurance, Bug Handling & Release Checklist



নিচে `15_Student_Dashboard.md` ফাইলের জন্য Part 9 — Student Dashboard Testing, Quality Assurance, Bug Handling & Release Checklist সম্পূর্ণ কপি-পেস্ট করার মতো করে দেওয়া হলো। এতে Functional Testing, Security Testing, Regression Testing, Bug Severity, QA Workflow, Release Checklist এবং Final Verification অন্তর্ভুক্ত রয়েছে।

# Part 9 — Student Dashboard Testing, Quality Assurance, Bug Handling & Release Checklist

**Document:** `15_Student_Dashboard.md`\
**Section:** Part 9 — Student Dashboard Testing, Quality Assurance, Bug Handling & Release Checklist\
**Project:** Best Time Learn – Digital IT (BTLDiT)\
**Module:** Student Dashboard\
**Feature Category:** Quality Assurance + Testing + Bug Management + Release Readiness

**Document Status:** Specification Draft\
**Implementation Status:** Not Verified\
**Priority:** Critical

---

## 137. Testing and Quality Assurance Overview

### 137.1 Purpose

This document defines the testing and quality assurance requirements for the Student Dashboard.

The purpose is to verify that the dashboard behaves as expected, protects user data, works across supported devices, and does not break existing functionality when new features are introduced.

### 137.2 Core Objectives

- Verify the functionality of each implemented dashboard module.
- Confirm authentication and authorization rules.
- Validate data persistence and database access policies.
- Detect and resolve defects before release.
- Verify responsive layouts and accessibility.
- Test loading, empty, success, and error states.
- Prevent regressions in previously working features.
- Establish clear bug reporting and severity classifications.
- Define release readiness and post-release verification procedures.

### 137.3 QA Principle

**A documented requirement is not proof of a working feature.**

A feature may be marked as verified only after the relevant implementation has been tested and the results have been recorded.

---

## 138. Testing Scope

### 138.1 Dashboard Modules

Testing should cover the modules that are actually implemented.

| Module              | Primary Test Focus                                |
| ------------------- | ------------------------------------------------- |
| Dashboard Overview  | Statistics, summary cards, quick actions          |
| My Posts            | Listing, search, filters, editing, deletion       |
| Saved Posts         | Save state, listing, removal, access control      |
| Notifications       | Read/unread state, filters, navigation            |
| Activity Timeline   | Event accuracy, filters, authorized navigation    |
| Account Settings    | Profile updates, password workflow, privacy       |
| Global Search       | Search accuracy, filters, pagination, permissions |
| Shared Navigation   | Routes, active states, browser history            |
| Authentication      | Session handling, protected routes, logout        |
| Backend Integration | Data persistence, validation, database policies   |

Do not mark an unimplemented module as passed merely because it appears in the documentation.

### 138.2 Out-of-Scope Features

Features that have not been approved or implemented must not be treated as mandatory release functionality.

Examples may include:

- Multi-factor authentication.
- Active session management.
- Advanced search ranking.
- Real-time activity updates.
- Account deletion workflows.

These become test requirements only when included in the approved implementation scope.

---

## 139. Testing Strategy

### 139.1 Unit Testing

Unit tests should verify isolated functions and components.

Examples:

- Form validation.
- Date-range validation.
- Search query normalization.
- Activity-type filtering.
- Permission helper functions.
- Pagination calculations.
- Status-label rendering.

### 139.2 Integration Testing

Integration tests should verify that related components and services work together.

Examples:

- Post creation and My Posts listing.
- Saving a post and displaying it in Saved Posts.
- Updating notification read state and refreshing unread counts.
- Updating a profile and retrieving the saved values.
- Changing post visibility and verifying search access.
- Recording an activity event after a successful operation.

### 139.3 End-to-End Testing

End-to-end tests should verify important user workflows through the application interface.

Examples:

1. Sign in and open the Student Dashboard.
2. Create a post, if supported.
3. Open My Posts and verify the new post.
4. Edit the post and verify the updated information.
5. Save a post and verify it appears in Saved Posts.
6. Open Notifications and mark an item as read.
7. Open Account Settings and update an editable profile field.
8. Sign out and verify that protected routes require authentication.

Only execute workflows supported by the actual application.

### 139.4 Manual Testing

Manual testing should cover:

- Visual consistency.
- Responsive layouts.
- Accessibility checks.
- Error messages.
- Edge cases.
- Unexpected navigation behavior.
- Features that are difficult to test reliably through automation.

### 139.5 Automated Testing

Automated tests should be added where practical using the project's existing testing tools.

Do not introduce a new testing framework without reviewing the current stack and project requirements.

---

## 140. Functional Testing Checklist

### 140.1 Dashboard Overview

- Dashboard page loads successfully.
- Summary cards use actual data.
- Quick actions navigate to valid routes.
- Loading states appear when data is being fetched.
- Empty states display correctly.
- Failed data requests display useful errors.
- Statistics do not display fabricated values.

### 140.2 My Posts

- The authenticated user's permitted posts load.
- Search returns matching posts.
- Filters work correctly.
- Sorting works where supported.
- Editing updates the correct post.
- Deletion follows the confirmation and authorization rules.
- Post status reflects the authoritative data.
- Private posts remain protected.
- Pagination works correctly where implemented.

### 140.3 Saved Posts

- Saved posts load correctly.
- Saving and unsaving follow the supported workflow.
- Duplicate saved relationships are prevented.
- Removing a saved post updates the list.
- Deleted or inaccessible posts are handled safely.
- Saved content does not bypass post visibility rules.
- Search and filters work where implemented.

### 140.4 Notifications

- Notifications load for the authorized user.
- Read/unread status is accurate.
- Mark-as-read actions persist.
- Unread counts reflect actual data.
- Filters work correctly.
- Notification links open authorized destinations.
- Repeated requests do not create unintended duplicate notifications.

### 140.5 Activity Timeline

- Displayed events correspond to genuine recorded activity.
- Supported post events appear correctly.
- Supported comments and replies are handled correctly.
- Supported like and reaction events are accurate.
- Search and filters work together.
- Date-range filtering uses consistent time boundaries.
- Sorting and pagination work correctly.
- Deleted or inaccessible content is not exposed.
- Activity history does not reveal another user's private data.

### 140.6 Account Settings

- Existing profile information loads correctly.
- Supported profile changes persist.
- Protected fields cannot be modified by unauthorized users.
- Password changes use the approved authentication workflow.
- Privacy settings persist and are enforced.
- Notification preferences work if implemented.
- Optional session controls work if implemented.
- Sensitive data is not exposed in frontend responses or logs.

### 140.7 Global Search and Navigation

- Search returns matching authorized results.
- Empty queries are handled correctly.
- Filters and sorting work as specified.
- Pagination preserves the current query.
- Search results do not expose private content.
- Quick actions open valid destinations.
- Active navigation states are correct.
- Browser Back and Forward work.
- Direct route access follows authentication and permission rules.

---

## 141. Authentication and Authorization Testing

### 141.1 Authentication Tests

- An unauthenticated user cannot access protected dashboard data.
- Successful sign-in opens the expected destination.
- Logout follows the existing authentication workflow.
- Expired sessions are handled safely.
- Password recovery works if implemented.
- Email verification behaves correctly if required.
- Session refresh does not expose protected data.

### 141.2 Role-Based Access Tests

The project defines these roles:

- Admin
- Paid Student
- User

The actual access rules must be taken from the approved authorization specification.

For each role, verify:

- Accessible routes.
- Permitted data.
- Allowed create, update, and delete actions.
- Restricted administrative operations.
- Access to private posts and discussions.
- Account-setting permissions.

### 141.3 Cross-User Authorization Tests

Create or use separate test accounts to verify that one user cannot access another user's private information.

Test attempts to:

- Change a URL identifier to access another user's record.
- Modify a request payload to change ownership.
- Submit unauthorized update or delete requests.
- Access restricted posts through search results.
- Open private content through notifications or activity links.
- Modify role or subscription values from the browser.

Expected result: unauthorized requests are rejected by the server or database policy, not merely hidden by the UI.

### 141.4 Row-Level Security

If the backend supports Row-Level Security (RLS):

- Read policies are tested.
- Insert policies are tested.
- Update policies are tested.
- Delete policies are tested.
- Ownership checks are verified.
- Role restrictions are verified.
- Storage access policies are tested where applicable.
- Privileged credentials are not exposed to the browser.

---

## 142. Data Validation and Database Testing

### 142.1 Input Validation

- Required fields reject empty values.
- Text fields enforce configured length limits.
- Search queries handle special characters safely.
- URLs are validated where required.
- Date ranges reject invalid combinations.
- Unsupported status values are rejected.
- Client-supplied ownership values are not trusted.
- Unauthorized fields cannot be modified.

### 142.2 Data Persistence

Verify that saved changes remain consistent after:

- Page refresh.
- Navigation to another module.
- Signing out and signing in again.
- Reopening the relevant page.
- Re-fetching data from the backend.

Do not use browser state alone as proof that a database update succeeded.

### 142.3 Relationship Integrity

- Posts reference valid owners.
- Comments reference valid permitted targets.
- Saved-post relationships do not create unintended duplicates.
- Activity events reference the correct actor and entity.
- Notifications belong to the appropriate recipient.
- Deleted records follow the documented retention policy.

### 142.4 Database Migrations

If migrations are required:

1. Review the existing schema.
2. Test the migration in a safe development or staging environment.
3. Verify existing records remain valid.
4. Confirm constraints and indexes.
5. Review RLS and storage policies.
6. Document rollback or recovery considerations.
7. Do not run destructive migrations against production without explicit approval and a recovery plan.

---

## 143. UI, Responsive Design, and Accessibility QA

### 143.1 Desktop Testing

Test supported desktop viewport sizes.

Verify:

- Sidebar and header alignment.
- Content spacing.
- Table and card layouts.
- Search and filter positioning.
- Modal and dropdown behavior.
- Text wrapping and overflow.
- Loading and error-state presentation.

### 143.2 Tablet Testing

Verify:

- Navigation adapts appropriately.
- Cards and forms fit the available width.
- Filters wrap without overlapping.
- Modals fit within the viewport.
- Touch interactions work correctly.

### 143.3 Mobile Testing

Verify:

- No unintended horizontal page scrolling.
- Navigation menu works.
- Search and form fields remain usable.
- Buttons are accessible by touch.
- Long text wraps correctly.
- Dialogs and dropdowns remain within the screen.
- Critical actions are not hidden behind overlapping elements.

### 143.4 Accessibility QA

- Headings follow a logical structure.
- Form controls have accessible labels.
- Keyboard navigation works.
- Focus states are visible.
- Dialogs manage focus appropriately.
- Color contrast is sufficient.
- Status is not communicated by color alone.
- Error messages are associated with relevant fields.
- Screen readers can identify important interface updates.

### 143.5 Browser Compatibility

Test the browsers officially supported by the project.

At minimum, verify the primary target browser and check another supported browser when practical.

Do not claim universal browser compatibility without testing it.

---

## 144. Performance and Reliability Testing

### 144.1 Page Performance

- Dashboard pages load without unnecessary requests.
- Large lists use pagination or an appropriate loading strategy.
- Search queries are reasonably efficient.
- Images use appropriate dimensions and loading behavior.
- Repeated rendering does not cause avoidable requests.
- No critical browser console errors remain.

### 144.2 Network Failure Testing

Simulate or inspect behavior when:

- The network connection is slow.
- A request times out.
- The server returns an error.
- A session expires during a request.
- A user submits an action more than once.

Expected result: the UI remains understandable, and failed operations are not falsely reported as successful.

### 144.3 Duplicate Submission Testing

- Repeated clicks do not create unintended duplicate records.
- Network retries are handled safely.
- Critical operations use appropriate idempotency or duplicate-prevention logic.
- Loading states prevent accidental repeated submissions where appropriate.

### 144.4 Resource and Query Usage

- Large datasets are not fetched unnecessarily.
- Database queries retrieve only required fields.
- Relevant indexes are considered for common queries.
- Realtime subscriptions are cleaned up if implemented.
- Memory leaks and repeated event handlers are checked where practical.

Performance thresholds should be defined according to the project's real requirements and measured in a representative environment.

---

## 145. Regression Testing

### 145.1 Purpose

Regression testing confirms that new changes do not break previously working functionality.

Every feature update should include targeted regression tests for related modules.

### 145.2 Required Regression Areas

- Authentication and logout.
- Student Dashboard Overview.
- My Posts.
- Saved Posts.
- Notifications.
- Activity Timeline.
- Account Settings.
- Global Search.
- Navigation and routing.
- Database authorization.
- Responsive layouts.

Only mark a test as applicable when the feature exists in the implementation.

### 145.3 Regression Rules

- Test the changed feature.
- Test directly connected features.
- Test affected permissions and data relationships.
- Recheck previously fixed critical bugs.
- Record failures instead of silently ignoring them.
- Do not release with unresolved critical regressions.

---

## 146. Bug Reporting Standard

### 146.1 Required Bug Information

Every reported bug should include:

- Bug ID.
- Short title.
- Affected module.
- Environment.
- Preconditions.
- Steps to reproduce.
- Expected result.
- Actual result.
- Severity.
- Priority.
- Evidence, such as a screenshot or sanitized error message.
- Assigned person, if applicable.
- Current status.

### 146.2 Bug Report Template

Use the following template when reporting a defect:

**Bug ID:** `BUG-XXX`

**Title:** Short and specific description.

**Module:** Name of the affected dashboard module.

**Environment:** Development / Staging / Production.

**Preconditions:** Required account, role, or data state.

**Steps to Reproduce:**

1. Open the relevant page.
2. Perform the required action.
3. Observe the result.

**Expected Result:** What should happen.

**Actual Result:** What happened instead.

**Severity:** Critical / High / Medium / Low.

**Priority:** P0 / P1 / P2 / P3.

**Evidence:** Screenshot, test output, or sanitized logs.

**Status:** New / Triaged / In Progress / Fixed / Retest / Verified / Closed.

Do not include passwords, access tokens, or other secrets in bug reports.

---

## 147. Bug Severity and Priority

### 147.1 Severity Levels

| Severity | Meaning                                                                                | Example                                                         |
| -------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Critical | Major security breach, widespread data exposure, or complete failure of a core service | Users can access other users' private account data              |
| High     | Major feature failure with significant user impact                                     | Users cannot save posts or update essential account information |
| Medium   | Partial feature failure with a workaround                                              | Activity filters return incorrect results                       |
| Low      | Minor visual or usability defect                                                       | Small spacing inconsistency on a supported screen               |

Severity describes the impact of the defect.

### 147.2 Priority Levels

| Priority | Meaning                                             | Typical Handling                                    |
| -------- | --------------------------------------------------- | --------------------------------------------------- |
| P0       | Immediate response required                         | Stop release or address an active critical incident |
| P1       | Must be addressed before the planned release        | Fix major functionality or security defects         |
| P2       | Should be addressed in the normal development cycle | Fix moderate defects                                |
| P3       | Can be scheduled according to impact and capacity   | Minor polish or low-impact issues                   |

Priority may differ from severity depending on exposure, frequency, and business impact.

### 147.3 Release Blocking Bugs

The following generally block release until resolved or formally risk-assessed by an authorized decision-maker:

- Critical security vulnerabilities.
- Unauthorized access to private data.
- Data loss or corruption.
- Broken authentication for core dashboard access.
- A critical workflow failure with no acceptable workaround.
- Severe regressions affecting essential features.

A known security vulnerability must not be ignored merely because it has a workaround in the UI.

---

## 148. Bug Lifecycle and Retesting

### 148.1 Bug Lifecycle

Suggested workflow:

`New → Triaged → In Progress → Fixed → Retest → Verified → Closed`

If retesting fails:

`Retest → Reopened → In Progress`

### 148.2 New

The bug has been reported but not yet reviewed.

### 148.3 Triaged

The team confirms reproducibility, impact, severity, priority, and ownership.

### 148.4 In Progress

The defect is being investigated or fixed.

### 148.5 Fixed

A proposed fix is available. This status does not yet prove the bug is resolved.

### 148.6 Retest

The tester repeats the original reproduction steps and relevant edge cases.

### 148.7 Verified

The fix passes the required retests in the stated environment.

### 148.8 Closed

The bug is closed after verification and documentation.

If the defect returns or the original issue remains, reopen it with updated evidence.

---

## 149. QA Evidence and Test Results

### 149.1 Test Record

Each important test should record:

- Test ID.
- Requirement or feature.
- Preconditions.
- Steps.
- Expected result.
- Actual result.
- Pass / Fail / Blocked / Not Tested.
- Environment.
- Execution date.
- Evidence or bug reference.

### 149.2 Test Status Definitions

**Pass:** The observed result matches the expected result.

**Fail:** The observed result does not match the expected result.

**Blocked:** The test cannot proceed because of an external dependency or unresolved prerequisite.

**Not Tested:** The test has not been executed.

A test must not be marked Pass based only on code review or an assumption that the feature should work.

### 149.3 Evidence Handling

- Use sanitized screenshots and logs.
- Avoid exposing personal information unnecessarily.
- Never include passwords or authentication secrets.
- Record the tested application version or commit where practical.
- Keep evidence linked to the relevant test or bug.

---

## 150. Release Readiness Checklist

### 150.1 Functional Readiness

- All required release features are implemented.
- Critical user workflows pass testing.
- Relevant integration tests pass.
- Required regression tests pass.
- Known defects are documented.
- No unresolved release-blocking bug remains.

### 150.2 Security Readiness

- Authentication and authorization are verified.
- Database access policies are reviewed.
- Private data access is tested.
- Sensitive credentials are not exposed.
- Input validation is tested.
- File upload controls are tested where applicable.
- Production configuration does not use unintended development secrets.
- Security-critical changes are reviewed.

### 150.3 Data and Backend Readiness

- Database migrations are reviewed.
- Required environment variables are configured securely.
- API error handling works.
- Database constraints and policies are verified.
- Backup and recovery arrangements are reviewed where applicable.
- Data persistence is verified.

### 150.4 UI and Accessibility Readiness

- Desktop layouts are tested.
- Tablet layouts are tested.
- Mobile layouts are tested.
- Important keyboard workflows are tested.
- Loading and error states are usable.
- No release-blocking visual defect remains.

### 150.5 Deployment Readiness

- The correct branch and commit are selected.
- Required build and test commands pass.
- Production environment variables are configured.
- The deployment process is reviewed.
- A recovery or rollback plan is available where practical.
- Post-deployment smoke tests are prepared.

### 150.6 Final Approval

- Test results are recorded.
- Remaining known issues are documented.
- Release-blocking bugs are resolved.
- Authorized release approval is recorded.
- Deployment status is documented accurately.

Do not mark the release checklist complete until the relevant items have been verified.

---

## 151. Build and Deployment Verification

### 151.1 Pre-Deployment

Before deployment:

1. Review the changes included in the release.
2. Run the project's configured build command.
3. Run available automated tests.
4. Review build warnings and errors.
5. Verify required environment configuration.
6. Review database migrations and access policies.
7. Confirm that secrets are not committed to the repository.
8. Record the release commit or version.

Use the actual commands defined by the project's package scripts and deployment setup.

### 151.2 Deployment

During deployment:

- Follow the approved deployment procedure.
- Avoid unreviewed destructive database changes.
- Monitor deployment output for failures.
- Keep credentials out of logs.
- Confirm the deployment platform reports the expected status.

### 151.3 Post-Deployment Smoke Tests

After deployment, verify essential workflows:

- The application opens successfully.
- Sign-in and logout work.
- The Student Dashboard loads.
- Core dashboard navigation works.
- Essential data loads.
- A permitted update can be saved safely.
- Unauthorized access remains blocked.
- No critical runtime errors appear.

Use a suitable test account and avoid destructive tests against real user data.

### 151.4 Rollback and Recovery

If a release causes a critical issue:

- Follow the approved incident or rollback procedure.
- Restore the last known good application version when appropriate.
- Evaluate database migration compatibility before rolling back.
- Protect user data during recovery.
- Verify the recovered application.
- Document the cause and corrective actions.

A code rollback alone may not reverse database changes safely.

---

## 152. Post-Release Monitoring

### 152.1 Monitoring Scope

Where appropriate monitoring is available, review:

- Application errors.
- Failed API requests.
- Authentication failures.
- Database errors.
- Unexpected permission denials.
- Performance degradation.
- Repeated user-facing workflow failures.

### 152.2 Privacy-Safe Logging

- Do not log passwords or authentication tokens.
- Minimize personal information in application logs.
- Restrict access to operational logs.
- Use appropriate retention periods.
- Sanitize user-controlled values before including them in logs.

### 152.3 Incident Handling

For a production issue:

1. Record the incident.
2. Determine affected functionality and users.
3. Assess security and data-integrity impact.
4. Apply an appropriate mitigation.
5. Verify the fix.
6. Document the root cause where possible.
7. Add regression tests for the defect.
8. Update the relevant specification if behavior changes.

---

## 153. Final Student Dashboard QA Checklist

Use this consolidated checklist before declaring the Student Dashboard ready.

### Core Functionality

- Dashboard Overview
- My Posts
- Saved Posts
- Notifications
- Activity Timeline
- Account Settings
- Global Search
- Shared Navigation

### Quality

- Unit tests where appropriate
- Integration tests for connected features
- End-to-end tests for essential workflows
- Regression tests
- Data validation
- Loading and error states
- Responsive design
- Accessibility checks

### Security

- Authentication
- Role permissions
- Ownership validation
- Database access policies
- Private-content visibility
- Secure credential handling
- Safe file uploads, if supported

### Release

- Build succeeds
- Required tests pass
- Release-blocking bugs resolved
- Environment configuration verified
- Deployment checks completed
- Post-deployment smoke tests passed
- Release status documented

Mark only applicable, actually tested items as complete.

---

## 154. Part 9 Completion Summary

**Feature:** Student Dashboard Testing, Quality Assurance, Bug Handling & Release Checklist

**Scope:**

- Testing Strategy
- Functional Testing
- Integration and End-to-End Testing
- Authentication and Authorization Testing
- Database and Data Validation
- Responsive Design and Accessibility
- Performance and Reliability
- Regression Testing
- Bug Reporting and Severity
- Bug Lifecycle and Retesting
- QA Evidence and Test Results
- Release Readiness
- Deployment Verification
- Post-Release Monitoring

**Specification Status:** Draft Complete

**Implementation Status:** Not Verified

**Important:** This document defines the QA process and required checks. It does not confirm that tests have been executed, bugs have been fixed, or a release is ready.

### Next Part

**Part 10 — Student Dashboard Documentation Finalization, Feature Traceability, Implementation Status & Maintenance Plan**

The next part will define how to maintain the Student Dashboard documentation, map requirements to implementation and tests, record verified completion status, track changes, and manage future maintenance.

বর্তমান অগ্রগতি

- Part 1–7: Implemented ও smoke-tested (2026-11-19 – 2026-12-07)।
- Part 8–11: Specification Draft প্রস্তুত।
- Part 9 QA Execution: এখনো যাচাই করা হয়নি।
- পরবর্তী কাজ: Part 10 — Student Dashboard Documentation Finalization, Feature Traceability, Implementation Status & Maintenance Plan


এবার `15_Student_Dashboard.md` ডকুমেন্টের Part 10 দেওয়া হলো। এটি আগের Part 1–9-এর ধারাবাহিকতা বজায় রেখে তৈরি করা হয়েছে। সরাসরি কপি করে একই Markdown ফাইলে যুক্ত করতে পারবে।

# Part 10 — Student Dashboard Documentation Finalization, Feature Traceability, Implementation Status & Maintenance Plan

**Document:** `15_Student_Dashboard.md`\
**Project:** Best Time Learn – Digital IT (BTLDiT)\
**Module:** Student Dashboard\
**Part:** 10\
**Specification Status:** Draft Complete\
**Implementation Status:** Not Verified\
**Purpose:** Documentation Finalization, Requirements Traceability, Implementation Tracking, Version Control, and Long-Term Maintenance

---

## 155. Documentation Finalization Objectives

The purpose of this section is to finalize the Student Dashboard documentation and establish a reliable process for tracking its implementation, testing, release, and future maintenance.

The documentation must help the development team understand:

- What the Student Dashboard is expected to do.
- Which features and permissions are required.
- How each requirement will be implemented.
- How completed features will be tested.
- How implementation evidence will be recorded.
- Which features are planned, in progress, implemented, verified, blocked, or deprecated.
- How future changes will be documented without breaking existing functionality.

**Important:** Completing this documentation does not mean that the Student Dashboard has been implemented, tested, or released.

---

## 156. Student Dashboard Documentation Scope

The Student Dashboard documentation covers the following functional areas.

| Area                 | Documentation Scope                                                       |
| -------------------- | ------------------------------------------------------------------------- |
| Dashboard Layout     | Main layout, navigation, content sections, and responsive behavior        |
| Student Profile      | Profile information, account details, and editable fields                 |
| Learning Overview    | Enrolled courses, progress summaries, and learning activity               |
| Course Access        | Course visibility, enrollment validation, and access permissions          |
| Learning Resources   | Notes, lessons, videos, and related learning materials                    |
| Work Plan Feed       | Learning-related posts, planning, productivity, and collaboration         |
| Notifications        | Relevant account, course, and learning notifications                      |
| Student Activity     | Activity summaries and relevant history                                   |
| Search and Filtering | Finding supported courses, resources, and dashboard content               |
| Responsive UI        | Desktop, tablet, and mobile layouts                                       |
| Accessibility        | Keyboard navigation, labels, contrast, and readable content               |
| Security             | Authentication, authorization, data access, and privacy                   |
| Testing              | Functional, responsive, accessibility, security, and regression testing   |
| Maintenance          | Version history, bug tracking, documentation updates, and release records |

The exact availability of each feature depends on the approved requirements and the actual implementation.

---

## 157. Feature Status Definitions

Every Student Dashboard feature must have a clear implementation status.

| Status      | Meaning                                                                                |
| ----------- | -------------------------------------------------------------------------------------- |
| Draft       | The requirement is being discussed or documented                                       |
| Planned     | The requirement has been approved for future implementation                            |
| In Progress | Development has started                                                                |
| Implemented | Development is reported as complete, but verification may be pending                   |
| Verified    | Implementation and relevant acceptance tests have passed with recorded evidence        |
| Blocked     | Development or verification cannot proceed because of a dependency or unresolved issue |
| Deprecated  | The feature is no longer recommended and is scheduled for removal or replacement       |

### Status Management Rules

1. A written requirement must not automatically be marked Implemented.
2. A visually complete UI must not automatically be marked Verified.
3. A successful manual test must include the relevant test result and evidence.
4. A feature that depends on an unavailable API or database must be tracked as Blocked or In Progress, as appropriate.
5. Deprecated features must include a reason and migration or removal plan.
6. Status changes must be recorded in the documentation changelog or project tracking system.

**Current document status:** Specification Draft Complete.

**Current implementation status:** Not Verified. Actual source code, database configuration, permissions, and test results must be inspected before assigning implementation statuses.

---

## 158. Requirements Traceability Matrix

A Requirements Traceability Matrix (RTM) connects requirements with implementation locations, test cases, and verification evidence.

The matrix helps prevent undocumented features, incomplete requirements, and untested functionality.

| Requirement ID | Requirement                      | Implementation Reference | Test Reference | Current Status |
| -------------- | -------------------------------- | ------------------------ | -------------- | -------------- |
| SD-001         | Dashboard layout and navigation  | To be assigned           | SD-T-001       | Draft          |
| SD-002         | Responsive dashboard layout      | To be assigned           | SD-T-002       | Draft          |
| SD-003         | Student profile information      | To be assigned           | SD-T-003       | Draft          |
| SD-004         | Enrolled course overview         | To be assigned           | SD-T-004       | Draft          |
| SD-005         | Course access authorization      | To be assigned           | SD-T-005       | Draft          |
| SD-006         | Learning resource access         | To be assigned           | SD-T-006       | Draft          |
| SD-007         | Work Plan Feed integration       | To be assigned           | SD-T-007       | Draft          |
| SD-008         | Notification behavior            | To be assigned           | SD-T-008       | Draft          |
| SD-009         | Search and filtering             | To be assigned           | SD-T-009       | Draft          |
| SD-010         | Accessibility requirements       | To be assigned           | SD-T-010       | Draft          |
| SD-011         | Student data privacy             | To be assigned           | SD-T-011       | Draft          |
| SD-012         | Error and empty states           | To be assigned           | SD-T-012       | Draft          |
| SD-013         | Loading states and data fetching | To be assigned           | SD-T-013       | Draft          |
| SD-014         | Regression testing               | To be assigned           | SD-T-014       | Draft          |

**Note:** These IDs are documentation references. They do not prove that corresponding components, API endpoints, database tables, or automated tests already exist.

### RTM Maintenance Rules

- Assign a unique ID to every approved requirement.
- Keep the requirement ID stable when only its wording changes.
- Create a new requirement ID when a change introduces a genuinely new requirement.
- Link every requirement to its implementation reference and applicable test cases.
- Record any requirement that cannot be tested and explain why.
- Update the matrix whenever the scope or implementation changes.

---

## 159. Feature-to-Code Traceability

Once implementation begins, each approved feature should be linked to its actual code location.

Possible references include:

- Frontend pages and route files.
- Reusable UI components.
- Server actions, API routes, or backend functions.
- Database tables, views, and migrations.
- Authentication and authorization policies.
- Automated test files.
- Relevant pull requests or commits.

### Example Reference Format

| Item          | Example Format                        |
| ------------- | ------------------------------------- |
| Requirement   | `SD-004`                              |
| Page or Route | Actual dashboard route                |
| Component     | Actual course overview component      |
| Data Source   | Actual API, query, or database table  |
| Authorization | Actual role or access policy          |
| Test Case     | `SD-T-004`                            |
| Evidence      | Test report, screenshot, or CI result |
| Commit        | Actual commit hash or pull request    |

All references must be replaced with verified project locations. Do not invent filenames, database tables, API routes, commit hashes, or test results.

---

## 160. Acceptance Criteria Traceability

Each feature must have measurable acceptance criteria before it can be marked Verified.

### Example: Enrolled Course Overview

**Requirement ID:** `SD-004`

**Acceptance criteria:**

1. An authenticated student can view the courses they are authorized to access.
2. Course information matches the approved data source.
3. A student cannot access another student's private enrollment information.
4. Loading, empty, and error states are handled appropriately.
5. The layout remains usable on supported screen sizes.
6. Relevant functional and authorization tests pass.

**Verification evidence:**

- Test case results.
- Relevant automated test output, if available.
- A manual test record where automation is not available.
- A reference to the implemented code and data access policy.

These criteria are examples and must be confirmed against the final approved feature requirements.

---

## 161. Implementation Evidence Requirements

Every feature marked Implemented or Verified should have appropriate evidence.

| Evidence Type            | Purpose                                          |
| ------------------------ | ------------------------------------------------ |
| Source Code Reference    | Identifies the relevant implementation           |
| Pull Request or Commit   | Shows the recorded code change                   |
| Test Result              | Demonstrates expected behavior                   |
| Screenshot or Recording  | Supports visual or interaction verification      |
| API or Database Evidence | Confirms relevant data behavior where applicable |
| Authorization Test       | Supports role and permission verification        |
| CI Report                | Records automated checks when available          |
| Known Issues Record      | Documents unresolved limitations                 |

### Evidence Rules

- Evidence must correspond to the actual project version being reviewed.
- Screenshots alone are not sufficient to verify backend behavior or authorization.
- A successful build alone does not prove that every feature works correctly.
- Sensitive information, access tokens, passwords, and private student data must not appear in evidence.
- Failed tests must remain visible in the test record until they are resolved or formally accepted as known issues.

---

## 162. Implementation Status Register

Maintain a single register for the Student Dashboard.

| Feature Group        | Specification        | Implementation         | Verification |
| -------------------- | -------------------- | ---------------------- | ------------ |
| Dashboard Layout     | Documented in draft  | Not verified           | Not verified |
| Student Profile      | Documented in draft  | Not verified           | Not verified |
| Learning Overview    | Documented in draft  | Not verified           | Not verified |
| Course Access        | Documented in draft  | Not verified           | Not verified |
| Learning Resources   | Documented in draft  | Not verified           | Not verified |
| Work Plan Feed       | Documented in draft  | Not verified           | Not verified |
| Notifications        | Documented in draft  | Not verified           | Not verified |
| Responsive UI        | Documented in draft  | Not verified           | Not verified |
| Accessibility        | Documented in draft  | Not verified           | Not verified |
| Security and Privacy | Documented in draft  | Not verified           | Not verified |
| Testing and QA       | Test plan documented | Execution not verified | Not verified |

This register describes the current documentation state, not the actual condition of the application.

Update it only after inspecting the codebase, configuration, and available test evidence.

---

## 163. Documentation Version Control

Use version control to maintain a reliable history of changes to `15_Student_Dashboard.md`.

### Recommended Version Format

`MAJOR.MINOR.PATCH`

- **MAJOR:** A significant restructuring or incompatible change to the documented requirements.
- **MINOR:** A new feature specification or substantial addition that remains compatible with existing documentation.
- **PATCH:** A clarification, typo fix, formatting correction, or minor documentation improvement.

### Example

`1.0.0` — Initial approved documentation baseline.

This is an example version, not a claim that the current document has been formally approved as version 1.0.0.

### Version History Template

| Version | Date           | Change Summary                                | Author         | Review Status |
| ------- | -------------- | --------------------------------------------- | -------------- | ------------- |
| 0.1.0   | To be recorded | Initial Student Dashboard documentation draft | To be assigned | Pending       |
| —       | —              | Future updates must be recorded here          | —              | —             |

Use the actual change date and responsible author when recording an update.

---

## 164. Documentation Changelog

The changelog records meaningful changes to the Student Dashboard specification.

Each entry should include:

- Date.
- Document version.
- Requirement ID or affected section.
- Summary of the change.
- Reason for the change.
- Reviewer or approval status, where applicable.
- Related implementation or test references, if available.

### Changelog Entry Template

**Date:** YYYY-MM-DD\
**Version:** X.Y.Z\
**Affected Requirement:** SD-XXX\
**Change:** Describe the change.\
**Reason:** Explain why the change was required.\
**Review Status:** Pending / Approved / Rejected\
**Implementation Reference:** To be assigned.\
**Test Reference:** To be assigned.

Do not record an implementation as completed solely because its documentation entry has been written.

---

## 165. Change Management Workflow

All significant changes to the Student Dashboard should follow a controlled workflow.

1. **Request:** Describe the proposed change and its purpose.
2. **Review:** Check whether it conflicts with existing requirements or permissions.
3. **Impact Analysis:** Identify affected UI components, routes, APIs, database objects, tests, and related documentation.
4. **Approval:** Obtain approval from the responsible project owner when required.
5. **Documentation Update:** Update the affected requirement and traceability references.
6. **Implementation:** Make the approved code changes.
7. **Testing:** Run relevant functional, security, responsive, and regression tests.
8. **Verification:** Review the test evidence and update the feature status.
9. **Release:** Deploy through the approved release process.
10. **Changelog:** Record the final change and any remaining limitations.

Small documentation corrections may follow a lighter review process, but they must not silently alter approved security or access-control requirements.

---

## 166. Maintenance Responsibilities

Assign responsibility for maintaining the Student Dashboard documentation and implementation.

| Responsibility               | Suggested Owner                           |
| ---------------------------- | ----------------------------------------- |
| Requirement Approval         | Project Owner or Authorized Administrator |
| UI and Frontend Maintenance  | Assigned Frontend Developer               |
| API and Backend Maintenance  | Assigned Backend Developer                |
| Database and Access Policies | Authorized Backend or Database Maintainer |
| Quality Assurance            | Assigned Tester or Developer              |
| Documentation Updates        | Feature Owner or Assigned Maintainer      |
| Release Approval             | Authorized Project Owner                  |
| Security Review              | Authorized Security or Technical Reviewer |

These are suggested responsibilities. Actual owners must be assigned by the project team.

### Maintenance Principles

- Preserve existing approved functionality when introducing new features.
- Follow the project's established naming and coding conventions.
- Avoid duplicating existing components or business logic without a reason.
- Keep access-control logic consistent across the frontend and backend.
- Document dependencies and known limitations.
- Remove obsolete code only after checking its dependencies and impact.
- Keep development, testing, and production environments clearly distinguished.

---

## 167. Recommended Maintenance Schedule

The following schedule is a starting recommendation. Adjust it according to the project's release frequency, risk, and available resources.

| Frequency                        | Maintenance Activity                                                                 |
| -------------------------------- | ------------------------------------------------------------------------------------ |
| Every Feature Change             | Update requirements, traceability, and relevant tests                                |
| Every Pull Request               | Review code, permissions, and regression risk                                        |
| Every Release                    | Record version, release notes, test results, and known issues                        |
| Weekly During Active Development | Review blocked tasks and unresolved bugs                                             |
| Monthly                          | Review outdated documentation, dependencies, and recurring issues                    |
| Quarterly                        | Review architecture, role permissions, backup procedures, and maintenance priorities |
| After a Security Incident        | Review affected access policies, logs, fixes, and preventive actions                 |

These intervals are recommendations, not existing automated schedules or completed maintenance activities.

---

## 168. Bug and Issue Management

Every significant bug should have a traceable issue record.

### Required Issue Fields

- Issue ID.
- Short title.
- Description and reproduction steps.
- Expected behavior.
- Actual behavior.
- Affected feature or requirement ID.
- Severity and priority.
- Environment and application version.
- Assigned owner.
- Status.
- Test evidence.
- Resolution and verification notes.

### Suggested Severity Levels

| Severity | Meaning                                                             |
| -------- | ------------------------------------------------------------------- |
| Critical | Major security exposure, serious data loss, or core service failure |
| High     | Major feature failure or unauthorized access risk                   |
| Medium   | Important functionality is impaired, but a workaround may exist     |
| Low      | Minor visual, usability, or non-critical behavior issue             |

Severity and priority are different: severity describes impact, while priority describes how urgently the issue should be addressed.

### Issue Status Flow

`Open → Triaged → In Progress → Fixed → Verification → Closed`

If verification fails, return the issue to an appropriate active status. Blocked issues must include the reason and the dependency preventing progress.

---

## 169. Deprecated Feature Management

A feature may be deprecated when it is replaced, no longer required, unsafe, or incompatible with the approved architecture.

Before deprecation:

1. Identify affected requirements and users.
2. Record the reason for deprecation.
3. Check dependencies and data migration requirements.
4. Define a replacement or removal strategy where applicable.
5. Update relevant documentation and tests.
6. Communicate breaking changes when required.
7. Remove obsolete code only after approval and dependency review.

Never delete student records or other important data solely because a related feature is deprecated. Follow the approved retention, privacy, and migration requirements.

---

## 170. Release Documentation Requirements

Every Student Dashboard release should have a concise release record.

### Release Record Template

**Release Version:** To be assigned\
**Release Date:** To be recorded\
**Release Owner:** To be assigned\
**Included Requirements:** Requirement IDs\
**New Features:** Verified feature summary\
**Bug Fixes:** Related issue IDs\
**Security Changes:** Relevant changes and review status\
**Testing:** Actual test results and evidence\
**Known Issues:** Unresolved issues\
**Deployment Status:** Planned / Deployed / Rolled Back\
**Rollback Plan:** Approved recovery procedure\
**Documentation Version:** Actual document version

Do not publish a release record with invented test results, deployment status, or feature completion claims.

---

## 171. Student Dashboard Completion Criteria

The Student Dashboard may be considered ready for release only when all required acceptance criteria have been met or formally addressed through an approved exception.

### Documentation Checklist

- Required features are documented.
- Requirements have stable IDs.
- Role and access-control expectations are documented.
- Requirements are linked to implementation and test references.
- Known limitations and dependencies are recorded.
- Documentation version and changelog are updated.
- Relevant related documents are linked.
- Final review or approval is recorded.

### Implementation Checklist

- Approved UI and responsive layouts are implemented.
- Required frontend and backend functionality is implemented.
- Database access and authorization rules are configured.
- Loading, empty, success, and error states are handled.
- No known critical security issue remains unresolved.
- Relevant automated and manual tests have been executed.
- Regression testing has been completed.
- Accessibility requirements have been reviewed.
- Release and rollback procedures are documented.
- Implementation evidence is available for review.

**Completion rule:** A checked item must reflect actual work and evidence. Do not check an item simply because it appears in this document.

---

## 172. Final Documentation Review

Before approving this document, review the following:

### Consistency

- Feature names are consistent throughout the document.
- Requirement IDs are unique and traceable.
- Terminology matches the rest of the BTLDiT project documentation.
- Student, Paid Student, and Admin permissions are not contradictory.
- Related modules use consistent naming.

### Technical Accuracy

- File paths match the actual project structure.
- API references match the actual implementation.
- Database references match existing schema and migrations.
- Security claims have supporting evidence.
- Test cases match approved acceptance criteria.
- No unverified implementation claim is presented as fact.

### Maintainability

- Version history is maintained.
- Changelog entries explain meaningful changes.
- Ownership is assigned where necessary.
- Known issues have responsible owners.
- Future changes follow the change-management workflow.

---

## 173. Related Documentation

The Student Dashboard depends on several related BTLDiT documentation areas.

| Related Document                               | Relationship                                                      |
| ---------------------------------------------- | ----------------------------------------------------------------- |
| Authentication and Authorization Documentation | Login, session handling, role permissions, and protected routes   |
| Student Profile Documentation                  | Student information and account settings                          |
| Course Management Documentation                | Courses, enrollment, and access eligibility                       |
| Learning Resources Documentation               | Notes, lessons, and course materials                              |
| Work Plan Feed System Documentation            | Learning-related posts, planning, productivity, and collaboration |
| Notification System Documentation              | Notification rules and delivery behavior                          |
| Database and API Documentation                 | Data structures, API contracts, and access policies               |
| Testing and QA Documentation                   | Test strategy, test cases, and verification evidence              |
| Deployment Documentation                       | Release, environment configuration, and rollback procedures       |
| Project Changelog                              | Project-wide changes and version history                          |

Replace these descriptive references with the exact documentation filenames or links used by the project.

---

## 174. Final Status Summary

The Student Dashboard documentation now has a defined process for requirement traceability, implementation status tracking, evidence collection, version control, issue management, release documentation, and maintenance.

### Current Status

| Item                                | Status       |
| ----------------------------------- | ------------ |
| Parts 1–10 Documentation Draft      | Prepared     |
| Requirements Traceability Structure | Documented   |
| Implementation Status Register      | Documented   |
| Maintenance and Versioning Process  | Documented   |
| Actual Code Verification            | Not Verified |
| Actual Database Verification        | Not Verified |
| Test Execution                      | Not Verified |
| Release Approval                    | Not Verified |

These statuses describe the documentation workflow only. They do not confirm the state of the running application.

---

## 175. Final Maintenance Rule

**Keep the documentation, implementation, and test evidence synchronized.**

When a feature changes, update its requirement, implementation reference, test cases, and status. When verification fails, record the failure and keep the feature unverified until the issue is resolved or an authorized exception is documented.

For every significant change, preserve existing approved behavior, review access permissions, and test the affected functionality before release.

---

## Part 10 Conclusion

Part 10 establishes the final documentation and maintenance framework for the Student Dashboard.

It provides a consistent way to track requirements, connect features to code and tests, record implementation evidence, manage changes, maintain release history, and prevent unsupported completion claims.

**Documentation Status:** Draft Complete\
**Implementation Status:** Not Verified\
**QA Execution Status:** Not Verified\
**Release Status:** Not Approved or Verified

The next practical step is to compare this specification against the actual BTLDiT codebase, update the traceability matrix with real file and database references, and execute the relevant tests before marking any feature as Implemented or Verified.

অগ্রগতি: `15_Student_Dashboard.md` — Part 10-এর ডকুমেন্টেশন ড্রাফট প্রস্তুত। তবে কোড, ডেটাবেস ও টেস্ট যাচাই করা হয়নি।

পরবর্তী কাজ: ডকুমেন্টেশন অনুযায়ী বাস্তব প্রজেক্টের ফিচারগুলো যাচাই করে Implementation Status Register আপডেট করা।



এবার `16_Related_Documents_Future_Features_and_Document_Status.md` ফাইলের Part 11 দিলাম। এটি আগের ১০টি Part-এর ধারাবাহিকতা বজায় রেখে তৈরি করা হয়েছে। সম্পূর্ণ Markdown কপি করে নতুন ফাইলে রাখতে পারবে।

# Part 11 — Related Documents, Future Features & Document Status

**Project:** Best Time Learn – Digital IT (BTLDiT)\
**Module:** Student Dashboard\
**Document File:** `16_Related_Documents_Future_Features_and_Document_Status.md`\
**Part:** 11\
**Specification Status:** Draft Complete\
**Implementation Status:** Not Verified

---

## 176. Purpose of This Document

This document defines how the Student Dashboard documentation connects with other BTLDiT project documents, how future features should be planned, and how documentation status should be tracked.

The objectives are to:

- Maintain a clear documentation structure.
- Prevent duplicated or conflicting requirements.
- Identify dependencies between project modules.
- Record future enhancements without treating them as completed features.
- Track documentation review, approval, and implementation status.
- Establish a consistent process for maintaining project documentation.

This document describes documentation and planning requirements. It does not confirm that any future feature has been implemented.

---

## 177. Related Documents Overview

The Student Dashboard is part of the broader BTLDiT learning and productivity platform.

It may depend on the following documentation areas:

| Document Area                      | Purpose                                                              |
| ---------------------------------- | -------------------------------------------------------------------- |
| Project Overview                   | Defines the overall project goals, scope, and architecture           |
| Authentication Documentation       | Defines login, registration, sessions, and authentication behavior   |
| Role and Permission Documentation  | Defines Admin, Paid Student, and User access rules                   |
| Student Dashboard Documentation    | Defines the dashboard experience and its features                    |
| Work Plan Feed Documentation       | Defines posts, visibility, comments, and collaboration               |
| Course Management Documentation    | Defines course information, enrollment, and course access            |
| Student Profile Documentation      | Defines profile information and account preferences                  |
| Notification Documentation         | Defines notification types, read status, and actions                 |
| Database Documentation             | Defines tables, relationships, migrations, and constraints           |
| API Documentation                  | Defines endpoints, request formats, responses, and error handling    |
| Security Documentation             | Defines RLS, authorization, privacy, and security controls           |
| UI and Design System Documentation | Defines colors, typography, components, and responsive behavior      |
| Testing and QA Documentation       | Defines test cases, acceptance criteria, and verification procedures |
| Deployment Documentation           | Defines environment configuration, release, and rollback procedures  |
| Changelog Documentation            | Records meaningful project and documentation changes                 |

The table identifies relevant documentation areas. Actual filenames and links must be updated to match the existing project repository.

---

## 178. Documentation Index and File Naming Rules

All project documentation should follow a consistent naming convention.

### Recommended File Naming Format

`NN_Descriptive_Document_Name.md`

Examples:

- `15_Student_Dashboard.md`
- `16_Related_Documents_Future_Features_and_Document_Status.md`

### Naming Rules

1. Use a unique number for each top-level document.
2. Use descriptive names that explain the document's purpose.
3. Separate words with underscores.
4. Use the `.md` extension for Markdown documentation.
5. Do not assign the same document number to two active documents.
6. Update references when a document is renamed or moved.
7. Avoid renumbering existing files unless the project owner approves the change.
8. Keep archived or deprecated documentation clearly identified.

### Example Documentation Index

| Document Number | Document Name                                        | Status         |
| --------------- | ---------------------------------------------------- | -------------- |
| 15              | Student Dashboard                                    | Draft Complete |
| 16              | Related Documents, Future Features & Document Status | Draft Complete |
| Future          | Additional approved project documentation            | Not Assigned   |

This is a partial index for the current documentation work, not a complete inventory of the repository.

---

## 179. Documentation Ownership and Source of Truth

Each major project module should have a primary document that acts as its documentation source of truth.

For example:

- Student Dashboard requirements belong in `15_Student_Dashboard.md`.
- Related documents and future enhancements belong in `16_Related_Documents_Future_Features_and_Document_Status.md`.
- Database structure should be documented in the project's designated database documentation.
- API contracts should be documented in the designated API documentation.
- Project-wide changes should be recorded in the project changelog.

### Source-of-Truth Rules

1. Avoid maintaining conflicting copies of the same requirement.
2. Reference another document when its content is already defined elsewhere.
3. If a shared requirement changes, identify all dependent documents.
4. Keep technical documentation consistent with the actual implementation.
5. If documentation and implementation disagree, record the discrepancy and resolve it through the change-management process.
6. Do not assume that documentation is accurate merely because it exists.

---

## 180. Document Status Definitions

Every project document should have a clear status.

| Status           | Meaning                                                                |
| ---------------- | ---------------------------------------------------------------------- |
| Not Started      | Documentation work has not begun                                       |
| Draft            | Content is being prepared                                              |
| Draft Complete   | The planned draft content has been written                             |
| In Review        | The document is being reviewed                                         |
| Changes Required | Review identified necessary corrections                                |
| Approved         | An authorized reviewer approved the document                           |
| Implemented      | Relevant requirements have been implemented; evidence should be linked |
| Verified         | Relevant implementation and verification evidence have been reviewed   |
| Deprecated       | The document or requirements are no longer recommended for active use  |
| Archived         | The document is retained for historical reference                      |

### Important Distinctions

**Draft Complete** does not mean **Approved**.

**Approved** does not mean **Implemented**.

**Implemented** does not automatically mean **Verified**.

**Verified** should only be assigned when the relevant acceptance criteria and supporting evidence have been checked.

---

## 181. Current Document Status Register

Maintain a status register for the Student Dashboard documentation series.

| Document or Area                                                        | Draft Status             | Review Status   | Implementation Status                          |
| ----------------------------------------------------------------------- | ------------------------ | --------------- | ---------------------------------------------- |
| `15_Student_Dashboard.md` — Parts 1–10                                  | Draft Complete           | Not Verified    | Not Verified                                   |
| `16_Related_Documents_Future_Features_and_Document_Status.md` — Part 11 | Draft Complete           | Pending         | Not Applicable to documentation itself         |
| Related module documentation                                            | Must be checked          | Must be checked | Must be checked against actual code            |
| Future feature specifications                                           | Planned as needed        | Pending         | Not Started unless evidence confirms otherwise |
| Project-wide documentation index                                        | Partial example provided | Pending         | Not Applicable                                 |

**Status note:** These entries reflect the documentation work described here. They do not represent a repository audit or a verified review of the running application.

---

## 182. Future Feature Planning Principles

Future features must be evaluated before implementation.

Each proposed feature should answer the following questions:

1. What problem does the feature solve?
2. Who will use it: Admin, Paid Student, or User?
3. What permissions will it require?
4. Does it depend on an existing module?
5. Does it require new database tables, columns, or policies?
6. Does it require a new API or a change to an existing API?
7. What are the privacy and security implications?
8. What acceptance criteria will define success?
9. How will the feature be tested?
10. What maintenance cost or operational dependency will it introduce?

A feature should not be added to the active implementation scope until its requirements, dependencies, and acceptance criteria are sufficiently clear.

---

## 183. Proposed Future Features Roadmap

The following items are possible future enhancements. They are proposals, not confirmed commitments or completed features.

| Feature ID | Proposed Feature                          | Priority       | Status   |
| ---------- | ----------------------------------------- | -------------- | -------- |
| FUT-001    | Advanced Dashboard Search                 | To be assessed | Proposed |
| FUT-002    | Customizable Dashboard Widgets            | To be assessed | Proposed |
| FUT-003    | Advanced Activity Filters                 | To be assessed | Proposed |
| FUT-004    | Notification Preferences                  | To be assessed | Proposed |
| FUT-005    | Learning Progress Visualization           | To be assessed | Proposed |
| FUT-006    | Dashboard Theme Preferences               | To be assessed | Proposed |
| FUT-007    | Exportable Activity Summary               | To be assessed | Proposed |
| FUT-008    | Enhanced Accessibility Controls           | To be assessed | Proposed |
| FUT-009    | Additional Student Productivity Tools     | To be assessed | Proposed |
| FUT-010    | Improved Dashboard Performance Monitoring | To be assessed | Proposed |

The project owner should review these proposals and decide which, if any, should enter the approved roadmap.

---

## 184. Future Feature Details and Acceptance Criteria

Each approved future feature must receive its own detailed specification before development.

### Example: Advanced Dashboard Search

**Feature ID:** `FUT-001`

**Objective:** Help students locate dashboard content more efficiently.

**Potential search targets:**

- The student's own posts.
- Saved posts.
- Available notifications.
- Authorized learning resources.
- Other dashboard content approved for searching.

**Potential acceptance criteria:**

1. Search results include only content the current user is authorized to access.
2. Empty results display a clear message.
3. Search errors are handled without breaking the dashboard.
4. Search controls remain usable on mobile devices.
5. Search behavior is tested against the approved requirements.
6. Private data belonging to other students is not exposed.

**Dependencies:** To be assessed against the actual database, API, and permissions design.

**Implementation status:** Not Started unless later evidence confirms otherwise.

This example illustrates how a proposed feature should be specified. It is not a claim that search has been implemented.

---

## 185. Future Feature Prioritization

Use a consistent prioritization method when deciding which proposals should be implemented first.

| Priority      | Guidance                                                                              |
| ------------- | ------------------------------------------------------------------------------------- |
| P0 — Critical | Required to address a serious security, data integrity, or core-functionality problem |
| P1 — High     | Essential for the approved release or a major user need                               |
| P2 — Medium   | Valuable enhancement that can follow core requirements                                |
| P3 — Low      | Optional improvement with limited immediate impact                                    |

Priority must reflect the actual project context. A proposed enhancement should not be marked P0 simply because it sounds useful.

### Prioritization Factors

- User value.
- Security and privacy impact.
- Implementation complexity.
- Dependency readiness.
- Maintenance cost.
- Compatibility with existing functionality.
- Testing effort.
- Availability of the required infrastructure.

---

## 186. Feature Dependency Tracking

Some Student Dashboard features depend on other modules.

| Feature Area           | Potential Dependency                                     |
| ---------------------- | -------------------------------------------------------- |
| Course Overview        | Course and enrollment data                               |
| Student Profile        | Authentication and profile data                          |
| Saved Posts            | Post data and user-specific saved-post records           |
| Notifications          | Notification storage and read-state handling             |
| Activity Timeline      | Activity events and privacy rules                        |
| Role-Specific Features | Authentication, role assignments, and authorization      |
| Dashboard Search       | Searchable data sources and access-control rules         |
| Progress Visualization | Reliable learning progress data                          |
| Export Features        | Data permissions, formatting, and secure file generation |

These are potential dependencies. The actual architecture must be checked before confirming the implementation design.

### Dependency Management Rules

1. Identify dependencies before approving a feature.
2. Document any required database or API changes.
3. Define what happens if a dependency is unavailable.
4. Test dependent features after relevant module changes.
5. Avoid introducing a new dependency without reviewing its security and maintenance implications.

---

## 187. Document Review and Approval Workflow

Every important document should follow a controlled review process.

1. **Draft:** Prepare the documentation.
2. **Self-Review:** Check completeness, terminology, and consistency.
3. **Dependency Review:** Check links to related modules and requirements.
4. **Technical Review:** Validate technical claims against the intended architecture or actual code.
5. **Security Review:** Review permissions and privacy requirements where relevant.
6. **Approval:** Obtain approval from the authorized project owner or reviewer.
7. **Version Update:** Record the approved document version.
8. **Publication:** Place the document in the correct repository location.
9. **Maintenance:** Update the document when approved requirements change.

Not every typo correction requires a full technical review. However, changes to permissions, data access, security, or system architecture should receive appropriate scrutiny.

---

## 188. Documentation Change Request Template

Use this template when a document needs a significant change.

**Change Request ID:** To be assigned\
**Requested By:** To be assigned\
**Date:** YYYY-MM-DD\
**Affected Document:** Document filename\
**Affected Section:** Section number or heading\
**Change Type:** Addition / Modification / Removal / Correction\
**Reason:** Explain the problem or requirement.\
**Impact:** Describe affected features and documents.\
**Security Impact:** None identified / Requires review / Confirmed impact\
**Implementation Impact:** To be assessed\
**Testing Impact:** To be assessed\
**Approval Status:** Pending / Approved / Rejected\
**Final Decision:** To be recorded

Keep a record of the decision and update the relevant changelog when the change is accepted.

---

## 189. Documentation Versioning and Changelog

Each important document should include a version and a record of significant changes.

### Recommended Version Format

`MAJOR.MINOR.PATCH`

- **MAJOR:** Significant restructuring or incompatible changes to the specification.
- **MINOR:** New sections, requirements, or substantial compatible enhancements.
- **PATCH:** Corrections, clarifications, and minor formatting changes.

### Changelog Template

| Version | Date           | Change         | Status         |
| ------- | -------------- | -------------- | -------------- |
| 0.1.0   | To be recorded | Initial draft  | Draft Complete |
| —       | —              | Future changes | To be updated  |

Use actual dates and approved changes. The sample version is illustrative and does not establish a formally released document version.

---

## 190. Document Quality Checklist

Before a document is approved, verify the following:

### Content Quality

- The purpose and scope are clear.
- Requirements are understandable and testable.
- Terminology is consistent.
- Related documents are referenced correctly.
- Future proposals are distinguished from approved requirements.
- No unsupported implementation claims are included.

### Technical Quality

- API and database references are accurate.
- Role and permission requirements are consistent.
- Security implications have been considered.
- Acceptance criteria are measurable.
- Relevant testing requirements are documented.

### Maintenance Quality

- The document has an identifiable owner or responsible maintainer.
- Its status is current.
- Version history is maintained.
- Significant changes are recorded.
- Obsolete references are updated or clearly marked.

---

## 191. Recommended Next Steps

After completing this documentation draft, follow this sequence:

1. Review `15_Student_Dashboard.md` Parts 1–10.
2. Add the actual related-document filenames to this document.
3. Check the repository to confirm which documents already exist.
4. Replace placeholder references with real file paths and links.
5. Compare documented requirements against the actual application.
6. Update the implementation status register using evidence.
7. Review the proposed future features with the project owner.
8. Approve only the features that should enter the development roadmap.
9. Record the actual document version and review decision.
10. Keep the documentation synchronized with future code changes.

Do not create duplicate documentation files when an equivalent document already exists. Review the repository first.

---

## 192. Final Document Status Summary

| Item                            | Status               |
| ------------------------------- | -------------------- |
| Related Documentation Structure | Draft Complete       |
| Documentation Naming Rules      | Draft Complete       |
| Document Status Definitions     | Draft Complete       |
| Future Feature Proposals        | Draft Complete       |
| Feature Prioritization Guidance | Draft Complete       |
| Dependency Tracking Guidance    | Draft Complete       |
| Review and Approval Workflow    | Draft Complete       |
| Actual Repository Inventory     | Not Verified         |
| Related File Links              | Pending Verification |
| Future Feature Approval         | Pending              |
| Actual Implementation Audit     | Not Verified         |

---

## 193. Final Maintenance Rule

**Documentation must describe the approved requirements and verified implementation accurately.**

Never treat a proposed feature as approved, a written specification as implemented, or a successful visual preview as proof of complete functionality.

When the application changes, review the affected requirements, related documents, permissions, tests, and changelog. Update the relevant status only when the appropriate evidence is available.

---

## Part 11 Conclusion

Part 11 defines how the Student Dashboard documentation connects with related BTLDiT project documents, how future enhancements are proposed and prioritized, and how document status, review, versioning, and maintenance should be managed.

**Documentation Status:** Draft Complete\
**Review Status:** Pending\
**Future Features:** Proposed; approval pending\
**Repository Inventory:** Not Verified\
**Implementation Status:** Not Verified

The next step is to review the actual project repository, confirm the existing documentation filenames, and replace the placeholders with verified references. Future features should enter implementation only after the project owner approves their scope and acceptance criteria.

অগ্রগতি: Part 11-এর ডকুমেন্টেশন ড্রাফট প্রস্তুত। এখানে Future Features-গুলো প্রস্তাব হিসেবে রাখা হয়েছে—বাস্তবে তৈরি হয়েছে এমন দাবি করা হয়নি।
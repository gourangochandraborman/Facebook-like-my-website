# Summary-14-Admin_CMS.md

> **Implementation status (2026-11-15):** ðŸŸ¢ **Demo build-out landed** for the core CMS loop â€” see "Demo reality (2026-11-15)" at the bottom before trusting this spec for production. Part-03 scope = `/admin` dashboard + **Analytics** + **Reports queue** + **Media Library** + **CMS (categories/tags/platform settings)** implemented in the demo build (`smoke-admin.mjs` 13/13 PASS). The full spec below (roles/permissions matrix, backups, maintenance, templates, etc.) remains aspirational.

## Overview
The Admin CMS & Control Center is the platform's central management system for "Best Time Learn". It provides full control over users, content, media, reports, analytics, security, settings, and integrations. Admin-only access with role-based permissions, audit logging, and strict adherence to visibility/RLS rules. Fully integrated with Feed, Comments, Likes, Notifications, Search, and existing modules.

## Core Rules
- **Admin only**: All protected features require admin authentication and proper permissions; no unauthorized access.
- **Least privilege**: Role-based permissions with granular controls, permission validation on every action.
- **Audit everything**: All sensitive/destructive/moderation actions logged with user, action, target, timestamp.
- **Respect existing rules**: Must follow Visibility, Roles, RLS, soft deletes, and not break completed features.
- **Security first**: Backend validation for all operations, no secrets on client, RLS enforcement.
- **Soft delete by default**: Content uses soft deletes where applicable with restore capability.
- **Realtime but secure**: Updates propagate where needed with permission-aware caching.
- **One Prompt = One Feature**: No unnecessary modifications to completed features.

## Key Points

### Dashboard & Navigation
- **Layout**: Top nav, collapsible sidebar, main content area with widgets/statistics.
- **Overview**: Stats cards (users, paid students, posts, comments, likes, notifications, reports, storage), recent activity, pending reports, system health, quick actions.
- **Navigation**: Dashboard, Users, Roles, Posts, Comments, Likes, Notifications, Search, Media, Categories, Tags, Reports, Analytics, Activity Logs, Security, Settings, Backups, Maintenance.
- **Filters**: Time ranges (today/7d/30d/90d/custom), role/status/content filters.

### User & Content Management
- **Users**: View/create/edit/suspend/ban/activate, assign roles, reset password, view activity/login history, bulk actions, export.
- **Roles/Permissions**: Manage roles (Admin, Paid Student, User, future Moderator/Instructor), granular permissions by module, least privilege, hierarchy enforcement.
- **Profiles**: View/edit/verify/hide/restore profiles, manage avatars/covers, audit logged.
- **Posts**: Full moderation (view/edit/hide/pin/feature/approve/reject/delete/restore), filters by status/visibility/reports, soft delete, integrates with Feed.
- **Comments**: Moderate (hide/approve/reject/delete/restore/lock), review reports, spam detection.
- **Likes/Reactions**: View stats/trends, remove invalid reactions (no direct editing), monitoring.
- **Notifications**: Create/send broadcasts/scheduled notifications, manage templates/categories, track delivery.
- **Search**: Monitor analytics, manage index/cache/trending/suggestions, view failed searches.

### Media, Categories, Reports & Analytics
- **Media Library**: Upload/manage images/docs/attachments, preview, rename/move/delete/restore, bulk actions, storage tracking, security validation.
- **Categories/Tags**: CRUD with unique slugs, usage counts, merge/hide, integrated with posts/search/filters.
- **Reports**: Manage reported posts/comments/users/profiles/media, assign/review/resolve/reject, actions (delete/suspend/ban), priority queue.
- **Analytics**: User/content/engagement/search/system analytics with filters/date ranges, accurate counting, sensitive data protected.
- **Activity Logs**: Immutable audit trail of all admin/user actions (login/logout, CRUD, moderation, settings), searchable/filterable/exportable.
- **System Health**: Monitor API/DB/realtime/auth/storage/notifications/search status, alerts, metrics.
- **Storage**: Usage tracking, unused file cleanup, optimization/compression, backups, quotas.

### Settings, Security & System
- **General**: Platform name/logo/favicon, language/timezone/theme, SEO, legal pages, contact/social.
- **Authentication**: Registration/login policies, password complexity/lockout/session timeout, email verification, 2FA (future).
- **Roles/Permissions**: Centralized matrix with validation/audit.
- **Security Center**: Threat monitoring (failed logins/violations/spam/rate limits), block/suspend/terminate sessions, security score/alerts.
- **Backup & Restore**: DB/storage/config backups (manual/scheduled), verify/restore/download, retention, disaster recovery (future).
- **System Config**: App/DB/storage/realtime/notification/search/analytics/AI configs, env isolation.
- **Maintenance Mode**: Enable with message/ETA/whitelist admins, emergency/scheduled maintenance.
- **API/Integrations**: Manage internal APIs, API keys/rotation/revocation, rate limiting, external integrations (OAuth/payments/email/AI future).

### Integration & Finalization
- **Feed Integration**: Post moderation reflects in feed with cache invalidation/realtime updates, respects visibility.
- **User Dashboard Integration**: Account status changes reflect in user dashboards, profile updates synced with permissions.
- **Analytics Integration**: Real data aggregation, proper filtering, no duplicate counting, sensitive data protected.
- **Accessibility**: WCAG 2.2 AA - keyboard nav, ARIA, focus management, screen readers, contrast, reduced motion.
- **Performance**: Lazy loading/code splitting, pagination, optimized queries/indexes, caching with invalidation, realtime fallbacks.
- **Future Enterprise**: Custom roles/workflows, AI moderation/analytics, advanced security, team collaboration.

## Dependencies
- All previous modules: `00-13` (Auth, DB, Roles, Feed, Posts, Editor, Visibility, Comments, Likes, Notifications, Search)
- Related: `15_Student_Dashboard.md`, `16_User_Profile.md`, `17-21` docs

## Must Follow For Coding
- **Admin-only routes/APIs**: Enforce auth + role + permission checks server-side; never trust client.
- **Audit logging**: Log every moderation/config/security action with full context.
- **Visibility/RLS compliance**: Never bypass visibility rules; all queries respect RLS.
- **Soft delete pattern**: Use soft deletes with restore where applicable.
- **Backend validation**: Validate all inputs, ownership, permissions before DB changes.
- **Secure secrets**: No API keys/secrets in client code; use env vars.
- **Cache safety**: Permission-aware caching, invalidate on sensitive changes, isolate per user context.
- **Destructive actions**: Require confirmation, log, support rollback where possible.
- **Performance**: Paginate large lists, optimize queries, use indexes, avoid N+1.
- **Accessibility**: Semantic HTML, keyboard accessible, ARIA labels, focus management.
- **Integration integrity**: Changes in admin must sync correctly to feed/user dashboards without breaking existing functionality.
- **Testing**: Verify permissions, RLS, audit logs, and all acceptance criteria.

## Demo reality (2026-11-15)

**Implemented (demo build, smoke-admin.mjs 13/13):** admin-only routes (\RequireAuth adminOnly\, non-admin redirect tested) · dashboard stat cards from real records · **Analytics** (\/admin/analytics\ — 14-day posts chart, role/visibility distribution, top tags/categories, engagement, storage gauge) · **Reports queue** (\/admin/reports\ — open/resolved/dismissed, mandatory =10-char audit note, \eport_resolved\/\eport_dismissed\ events, feed Reported filter counts open only) · **Media Library** (\/admin/media\ — usage list, quota gauge, per-item hard-delete with confirmation + audit) · **CMS** (\/admin/cms\ — bulk tag/category rename+delete across posts with counts + audit, built-in spec §12 categories read-only, custom category registry, real platform toggles: announce broadcast · comment notifications — enforced in \demo-store.addPost/addComment\) · suspend confirmation modal · sidebar admin links (Reports badge) · all admin actions ? \SecurityEvent\ (per-user + global audit views).

**Still pending (NOT done, production-blocking):** Supabase migration v1.1 unapplied ? **no server-side admin authorization, no live APIs** (client-side guard only; RLS written + PGlite-tested) · real private Storage buckets for KYC/media (demo = data URIs in localStorage; media removal is hard delete) · comments/posts moderation deeper than delete-anywhere + pin/feature/archive · role/permission matrix beyond admin/member · backups/maintenance/templates · search/report analytics · AI moderation. Demo mode loses data on browser reset; everything is device-local.

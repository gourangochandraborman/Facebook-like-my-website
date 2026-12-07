# Summary-12-Notifications.md

## Overview
The Notification System is a Facebook-style real-time notification module for "Best Time Learn". It delivers relevant, secure, and visibility-aware notifications for social (posts/comments/replies/likes/reactions), learning, admin, and system events. It includes a notification bell with badge, dropdown, full notification center, toast notifications, read/unread management, preferences, and real-time delivery via Supabase Realtime. All notifications respect authentication, roles, ownership, and post/comment/visibility rules.

## Core Rules
- **Visibility & privacy first**: Never notify unauthorized users or expose hidden/private content. Notifications follow post/comment visibility rules and RLS.
- **Relevant only**: Avoid spam/duplicates. Self-actions (e.g., self-like) don't generate notifications.
- **Ownership**: Each notification belongs to exactly one recipient. Only the recipient can read/delete/manage their notifications.
- **Permission checks at all layers**: Auth + role + ownership + visibility validated before creation, delivery, and any action.
- **Critical alerts cannot be fully disabled**: Security/system/admin critical notifications may be non-muteable.
- **Audit everything**: Log notification creation/delivery/read/delete/preference changes and permission failures.
- **Realtime but secure**: Channels must be scoped to recipients and respect visibility; no data leakage.
- **Soft delete**: Notifications support soft delete with timestamps.

## Key Points

### Notification Types & Triggers
- **Social**: New post, new comment, comment reply, like added, reaction changed/removed, mentions (future), pins (future)
- **Learning**: New course/lesson, assignment/quiz published, certificate available, reminders
- **Admin**: Announcements, role changes, reports, moderation alerts, system failures
- **Security/System**: Login alerts, password/email changes, permission changes, maintenance notices, version updates
- **Priority**: Low/Medium/High/Critical

### UI/UX
- **Components**: Notification bell with unread badge (shows 99+), dropdown (latest 10), full Notification Center (grouped by Today/Yesterday/This Week/Older with filters), notification cards (avatar/icon/title/description/related post/timestamp/read status), toast notifications (success/info/warning/error/system/learning), action menu (open/read/delete/archive/future actions).
- **States**: Unread (blue dot/bold), read, deleted/archived (future). Mark as read on open, mark all read.
- **Responsive**: Mobile full-screen center, desktop dropdown/modal; keyboard accessible with ARIA/live regions.

### Permissions & Visibility
- **Roles**: Admin (all critical/system/user activity), Paid Student (course + social + personal), User (social + personal + account + security), Guest (future limited).
- **Visibility**: Personal/role-based/system-wide/global/private. Follows resource visibility (post/comment). Hidden resources never generate/ expose notifications.
- **Preferences**: Per-category toggles, sound, email/push/desktop (future), quiet hours (future). Critical/security cannot be fully disabled.

### Database & Backend
- **Main table `notifications`**: `id` (UUID PK), `recipient_id` (FK users), `actor_id` (FK users), `type` (ENUM), `title`, `message`, `resource_type` (ENUM), `resource_id` (UUID), `is_read` (bool), `priority` (ENUM), `status`, `created_at`, `updated_at`, `deleted_at` (soft). 
- **Related**: `users`, `profiles`, `posts`, `comments`, `likes`, `activity_logs`, `notification_preferences`.
- **Relationships**: Notifications link to actors and resources (post/comment/like/course). Referential integrity with constraints.
- **API**: `GET /notifications`, `GET /notifications/unread`, `PATCH /notifications/read`, `PATCH /notifications/read-all`, `DELETE /notifications/:id`, `GET/PATCH /notifications/settings`. All require auth, ownership/permission/visibility checks.
- **Validation**: Sanitize inputs, validate recipient/ownership/type/status, block cross-user access, enforce visibility.
- **Rate limiting**: Per-user/IP limits, abuse detection.
- **Activity logs**: Immutable audit trail for all notification actions.

### Realtime & Integration
- **Realtime**: Supabase Realtime channels per recipient for new/read/delete/unread count updates; low latency, retry/reconnect, multi-device sync (future offline queue).
- **Integrations**: Feed (new posts/pins/announcements), Comments (new comment/reply/mentions), Likes/Reactions (like/reaction added - no self notifications), Notifications searchable, Dashboard widgets/counters, Search integration.
- **Counters**: Unread badge with 99+ cap, category/priority counters, cached and realtime synced.
- **Analytics (future)**: Delivery/read/click rates, trends, AI insights.

### Performance & Accessibility
- **Performance**: Lazy rendering, pagination, debouncing, caching (recent/popular/trending), indexed queries, small payloads, efficient broadcasts.
- **Accessibility**: WCAG 2.2 - keyboard nav, ARIA live regions for announcements, focus management, screen reader support, reduced motion, touch targets, high contrast/dark theme support.

## Dependencies
- `03_Authentication.md` — auth required
- `04_Database.md` — schema, RLS, soft deletes, UUIDs
- `05_Roles.md` — RBAC
- `06_Facebook_Feed.md` — feed events
- `07_Post_Creation.md` — posts
- `09_Visibility.md` — visibility engine
- `10_Comments.md` — comment events
- `11_Likes.md` — reaction events
- Related: `13_Search.md`, `14_Admin_CMS.md`, `15_Student_Dashboard.md`, `16_User_Profile.md`

## Must Follow For Coding
- **Visibility checks mandatory**: Before creating/delivering any notification, verify the target resource is visible to recipient. Never notify for hidden/deleted resources.
- **No self-notifications**: Skip if actor_id === recipient_id (especially for likes).
- **Ownership enforcement**: All notification actions scoped to authenticated recipient; server-side validation required.
- **Duplicate prevention**: Avoid duplicate notifications for same event/context where specified.
- **RLS compliance**: Notification queries must respect RLS; users can only access their own notifications.
- **Realtime security**: Subscribe only to recipient's channel; filter server-side; never broadcast sensitive data.
- **Preferences respected**: Check user notification preferences per category; honor non-muteable critical alerts.
- **Activity logging**: Log create/read/delete/preference changes and authz failures.
- **Performance**: Use pagination, caching, indexes; keep payloads minimal.
- **Accessibility**: Implement ARIA live regions for toast/badge updates, keyboard accessible controls.
- **Soft delete**: Use `deleted_at`/status; don't hard delete by default.
- **Integration consistency**: Work with existing Feed/Comments/Likes without breaking them.

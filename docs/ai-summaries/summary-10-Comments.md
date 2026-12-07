# Summary-10-Comments.md

## Overview
The Comment System is a Facebook-style discussion module for "Best Time Learn" that adds secure, role-based, visibility-aware commenting to posts. Comments are always tied to a parent post and **inherit the post's visibility** (comments cannot have separate privacy settings). The system supports main comments, replies (threaded up to 2 levels currently), rich text formatting, moderation, notifications, and real-time updates. It is fully integrated with Feed, Auth, Roles, Visibility, Database, and Notification systems.

## Core Rules
- **Visibility inheritance**: Comments must always follow the parent post's visibility rules. No separate comment privacy. If a post isn't visible to a user, its comments are not visible.
- **Security first**: Enforce auth, role validation, and visibility checks at UI, API, and DB levels (RLS). Never trust client-side permissions.
- **Ownership & permissions**: Only comment owner or Admin can edit/delete. Only Admin can moderate/hide/pin (future) any comment.
- **Soft delete by default**: Comments use `deleted_at` soft deletes. Hard deletes are not the default behavior.
- **Audit trail**: All major actions (create, edit, delete, hide, report, moderate, pin) must be logged to activity logs.
- **Replies follow rules**: Replies inherit parent visibility and belong to parent comment; follow parent post permissions.
- **Sanitize everything**: All rich text must be sanitized (whitelist-only) to prevent XSS/injection.
- **Rate limiting & spam protection**: Enforce per-user limits and spam detection (repeats, links, flood, duplicates).
- **Realtime but secure**: Live updates must still respect visibility/permissions (never bypass security).
- **One Prompt = One Feature**: Do not modify completed features unless required for integration.

## Key Points

### Comment Types & Structure
- **Levels**: Level 1 = main comment (under post), Level 2 = reply to comment. Future: unlimited threading, quoted/mention replies.
- **Content**: Text and rich text (bold, italic, underline, strikethrough, lists, quote, inline/code block, links, emoji). Attachments/media are planned for future.
- **Status lifecycle**: `published` → `edited` → `reported` → `hidden` → `deleted` (soft delete). Draft/pending/archived planned.
- **Edited indicator**: Show "Edited" label with timestamp when `is_edited=true`.

### Permissions & Visibility
- **Visibility matrix** (comments follow post):
  - Public post → everyone can view comments (authorized)
  - Paid Private post → Admin + Paid Student
  - User Private post → Admin + User
  - Admin-only post → Admin only (per audience rules)
- **Role permissions (core)**:
  - View: based on post visibility + role
  - Create/Reply/Edit own/Delete own: Admin, Paid Student, User (as per auth rules)
  - Moderate/Hide/Delete any/Pin: Admin only
- **Ownership**: Each comment has exactly one owner and one parent post; owner cannot change owner/post/creation time/visibility.

### Database & Backend
- **Primary table `comments`** (suggested): `id` (UUID PK), `post_id` (FK posts), `parent_comment_id` (FK comments, NULL for top-level), `user_id` (FK users), `content` (TEXT/HTML), `status` (ENUM), `is_edited` (bool), `edited_at`, `created_at`, `updated_at`, `deleted_at` (soft delete). Future: mention_data, emoji_data, counts, toxicity_score, etc.
- **Related tables**: `users`, `posts`, `notifications`, `activity_logs`, `comment_reports`. Future: `comment_reactions`, `comment_attachments`.
- **Relationships**: User 1:N Comments, Post 1:N Comments, Comment 1:N Replies (self-referential). Soft delete only; orphan prevention via business logic.
- **API**: CRUD + reply + report + moderate. All requests go through auth → role validation → visibility validation → business rules → DB. Consistent error/response formats.
- **Validation**: Auth, user/post exist, visibility, ownership, content non-empty, length limits, whitelist HTML, sanitization. Transactional with rollback on failure.
- **Security**: Rate limiting (per action), spam protection (repeats/links/flood/duplicates), HTML sanitization (whitelist only, block scripts/iframes/events), activity logging for all major actions.

### UI/UX
- **Feed integration**: Comment button + counter on post card; expand/collapse comment section; load on demand; focus input on expand. Mobile: slide panel behavior.
- **Comment card**: Avatar, author name, role badge, time, visibility badge (inherited), content, edited label, reply/like/more menu.
- **Input**: Rich text editor, placeholder, emoji, submit/cancel. Attachments planned.
- **More menu**: Edit, Delete, Report (+ Copy Link/View History/Pinned future).
- **States**: Empty, loading (skeleton), error with retry, deleted comment placeholder ("This comment has been deleted."), hidden comment (only visible to authorized).
- **Realtime**: New/reply/edit/delete/hide/mod events with animations, auto counter updates; reconnect/retry/offline queue.

### Integration
- **Feed**: On-demand loading, pagination/lazy load, realtime sync, counter updates.
- **Notifications**: Events for new comment (post owner), reply (parent comment owner), mentions (future), moderation actions (author) — respect visibility/permissions.
- **Search/Profile/Dashboard**: Comments searchable (respecting visibility/deleted/hidden), appear in user profile history (authorized only), dashboard shows activity/queues for roles.
- **Accessibility**: WCAG 2.2 considerations (keyboard nav, screen reader/ARIA, focus management, contrast, touch targets).
- **Performance**: Lazy loading, pagination/virtual rendering (future), cached counters, optimized queries, small payloads, optimistic UI.

## Dependencies
- `03_Authentication.md` — auth required for all actions
- `04_Database.md` — schema, RLS, soft deletes, UUIDs, audit fields
- `05_Roles.md` — RBAC matrix and role hierarchy
- `06_Facebook_Feed.md` — feed integration points
- `07_Post_Creation.md` — posts/comments relationship
- `08_Rich_Text_Editor.md` — rich text for comments
- `09_Visibility.md` — core visibility engine (must inherit exactly)
- Related future: `11_Likes.md`, `12_Notifications.md`, `13_Search.md`, `14_Admin_CMS.md`, `15_Student_Dashboard.md`, `16_User_Profile.md`

## Must Follow For Coding
- **Inherit visibility strictly**: Never implement separate comment visibility; always check parent post visibility via the Visibility engine/RLS.
- **Enforce at all layers**: AuthZ/AuthN + role + visibility checks in UI guards, API middleware/services, and DB policies (RLS). 
- **Schema compliance**: Use UUIDs, `snake_case`, `created_at/updated_at/deleted_at`, soft deletes, foreign keys, indexes. Follow DB constitution.
- **Sanitization is mandatory**: Use whitelist HTML sanitization (DOMPurify or equivalent) on both input and render paths.
- **Ownership checks**: For edit/delete, verify `user_id === current_user.id` OR `role === admin`. For moderation, require admin only.
- **Replies**: Set `parent_comment_id`, enforce max depth currently = 2 (main + reply). Future unlimited but plan for it.
- **Soft delete pattern**: Set `deleted_at = now()`, update `status = 'deleted'`; UI shows placeholder; replies handling per rules (configurable but don't hard-delete by default).
- **Activity logging**: Log create/edit/delete/hide/report/mod/pin with user_id, comment_id, post_id, action, timestamp.
- **Rate limiting & spam**: Implement per-action limits and basic spam heuristics before DB writes.
- **Realtime security**: Subscription filters must respect post visibility/permissions; never broadcast restricted content.
- **Integration compatibility**: Don't break existing Feed/Auth/Roles/Visibility; comments must be loaded on-demand in post cards with counters.
- **Accessibility & performance**: Keyboard accessible, ARIA labels, lazy load, pagination, cached counts, skeleton states.
- **Testing/acceptance**: Verify visibility inheritance across all 3 roles and admin, RLS enforcement, XSS protection, soft delete behavior, and notification triggers.

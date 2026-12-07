# Summary-11-Likes.md

## Overview
The Like & Reaction System is a Facebook-style engagement module for "Best Time Learn". It goes beyond a simple "Like" button to support multiple reaction types (👍 Like, ❤️ Love, 😂 Haha, 😮 Wow, 😢 Sad, 😡 Angry) with hover/long-press pickers, animations, counters, and real-time updates. All reactions strictly follow post visibility and role permissions, integrate with Feed/Comments/Notifications, and are secured at UI/API/DB levels.

## Core Rules
- **Visibility first**: Reactions must always respect post visibility rules. If a post is not visible to a user, reactions cannot be added/viewed/counted. Hidden posts never expose reaction data.
- **One reaction per user per post**: Each user can have at most one active reaction on a post; they can change or remove it.
- **Ownership**: Only the reaction owner can change/remove their own reaction. Only Admin may moderate (remove invalid reactions) when necessary; admins cannot impersonate/change others' reactions.
- **Authentication & authorization required**: All write actions require authenticated user with appropriate role and visibility access.
- **No data leakage**: Reaction data, counts, summaries, and user lists must only be returned for authorized viewers based on post visibility/roles/RLS.
- **Realtime but secure**: Live updates must be audience-aware and never bypass visibility/permissions.
- **Audit everything**: All major actions (add/change/remove/moderate) must be logged.
- **Optimistic UI with safety**: Fast feedback is required, but must revert on failure and respect all validations.
- **One Prompt = One Feature**: Don't modify completed features unless required for integration.

## Key Points

### Reaction Types & Behavior
- **Default reactions**: Like, Love, Haha, Wow, Sad, Angry (with order/icons/metadata).
- **Actions**: Add reaction (first time), Change reaction (swap to different), Remove reaction (back to default state).
- **State**: Track current user's reaction per post; UI shows highlighted reaction label/icon.
- **Picker**: Desktop hover popup; Mobile long-press bottom popup with animated icons. Keyboard accessible.
- **Animations**: Smooth scale/bounce/pop/fade with reduced-motion support and GPU acceleration.
- **Summary**: Shows top reactions (up to 3) with counts and total; highlights current user's reaction.

### Permissions & Visibility
- **Visibility matrix**:
  - Public post → all authenticated users with access can react/view counts
  - Paid Private post → Admin + Paid Student
  - User Private post → Admin + User  
  - Admin-private/audience-restricted → only users in selected audience
- **Role permissions**:
  - Admin/Paid Student/User: Like, change own, remove own, view counts (for visible posts)
  - Guest (future): View public counts only, cannot react
- **Moderation**: Admin can view stats, remove invalid reactions, review abuse reports (future). All admin actions logged.
- **Hidden posts**: No reaction button, no counter, no summary exposed to unauthorized users.

### Database & Backend
- **Core table (suggested)**: `post_reactions` with `id` (UUID PK), `post_id` (FK posts), `user_id` (FK users), `reaction_type` (ENUM: like,love,haha,wow,sad,angry), `created_at`, `updated_at`. Enforce **unique(user_id, post_id)** so one active reaction per user per post.
- **Related**: `posts`, `users`, `notifications`, `activity_logs`, `reaction_reports` (future). 
- **Relationships**: User 1:N reactions, Post 1:N reactions. Reactions are removed when user removes them (or admin moderates) - no soft delete required by default for reactions, but audit logs track all actions.
- **API**: `addReaction`, `changeReaction`, `removeReaction`, `getReactionsSummary`, `getUserReaction`. All go through auth → role → visibility → ownership/validation → DB.
- **Validation**: Auth required, post exists and visible, role allowed, valid reaction type, ownership check for change/remove, enforce uniqueness.
- **Security**: Rate limiting, spam/bot/fake-engagement protection, RLS enforcement, activity logging, no ID leakage in public responses.

### UI/UX & Integration
- **Feed integration**: Reaction button + summary on post card, updates counters in real-time, respects visibility.
- **Notifications**: Notify post owner when someone reacts (respecting visibility/privacy). No notification spam on changes/removals in normal flow.
- **Profile/Dashboard/Search**: Reactions visible in contexts consistent with visibility rules; dashboards show stats/queues for admins.
- **Realtime**: Broadcast reaction add/change/remove with audience filtering; optimistic updates with rollback on failure.
- **Accessibility**: WCAG 2.2 - keyboard nav (Tab/Space/Enter/Arrow/Escape), ARIA labels/roles/live regions, focus management, reduced motion, touch targets >= minimum, screen reader announcements.
- **Performance**: Optimistic UI, cached user reaction/counters, indexed queries, efficient aggregation, small payloads, GPU-accelerated animations, lazy rendering.

## Dependencies
- `03_Authentication.md` — auth required
- `04_Database.md` — schema, RLS, UUIDs, constraints
- `05_Roles.md` — RBAC permissions
- `06_Facebook_Feed.md` — feed integration
- `07_Post_Creation.md` — posts
- `08_Rich_Text_Editor.md` — compatibility
- `09_Visibility.md` — core visibility engine (must follow exactly)
- `10_Comments.md` — social module integration
- Related future: `12_Notifications.md`, `13_Search.md`, `14_Admin_CMS.md`, `15_Student_Dashboard.md`, `16_User_Profile.md`

## Must Follow For Coding
- **Enforce visibility everywhere**: Check post visibility before showing button/counter/summary and before any write. Use Visibility engine + RLS.
- **One reaction constraint**: DB unique index on (user_id, post_id). Enforce in API/service layer.
- **Ownership enforcement**: Change/remove only by owner or admin (with strict rules - admin cannot impersonate). Validate ownership server-side.
- **Optimistic updates**: Update UI immediately, rollback on API failure with user-friendly message.
- **Picker behavior**: Desktop hover, mobile long-press. Keyboard accessible. Close on select/Escape/outside click.
- **Counter accuracy**: Update counts atomically/reliably; show top 3 reactions + "and X others" style as specified.
- **Realtime security**: Channel subscriptions must be filtered by audience/visibility; never send reaction data for hidden posts.
- **Activity logging**: Log add/change/remove/moderate with user_id, post_id, reaction_type, action, timestamp.
- **Rate limiting & spam**: Apply per-user/action limits; detect rapid changes/fake patterns.
- **Animations**: Respect `prefers-reduced-motion`; keep performant (60fps target).
- **No cross-feature breaks**: Integrate with existing Feed/Comments without modifying completed logic unless necessary.
- **RLS compliance**: All queries must work with RLS policies defined in DB constitution.

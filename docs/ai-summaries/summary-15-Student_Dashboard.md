# Summary-15-Student_Dashboard.md

## Overview
The Student Dashboard is the personalized workspace for authenticated users of "Best Time Learn" (BTLDiT). It gives each user an overview, My Posts, Saved Posts, Notifications, Activity Timeline, Profile and Account Settings. It serves three roles — Admin (redirected to the Admin CMS), Paid Student, and general User — and reuses existing modules instead of creating a second social network. The specification spans 11 parts: foundation/navigation, overview, posts, saved posts, notifications, activity, account settings, integration/search, QA, documentation traceability, and future features.

## Core Rules
- **Role-based access**: Admin uses the CMS, Paid Student gets only explicitly granted extras, User gets standard features. Paid status alone never unlocks every course/private post.
- **Authentication ≠ authorization**: Every protected route and action is checked server-side; direct URL access follows the same rules as sidebar navigation.
- **Respect visibility/RLS**: Private posts, saved items, activity and notifications must never leak across users or through search.
- **No fabricated data**: Stats, counts and activity must come from real records; loading/empty/error states are mandatory.
- **Reuse existing systems**: Do not duplicate auth, roles, feed, comments, likes, notifications, search or design-system components.
- **Ownership scope**: A user sees and edits only their own posts, saved items, profile and activity unless explicitly authorized.
- **One Prompt = One Feature**: No unrelated redesigns or changes to completed modules.
- **No false completion**: A documented requirement is not proof of a working feature; verification needs evidence.

## Key Points

### Foundation & Navigation
- **Layout**: Sidebar + topbar + main content (+ optional right panel); responsive tablet/mobile variants; touch-friendly controls.
- **Nav items**: Overview, My Posts, Saved Posts, Notifications, Activity, My Profile, Account Settings, optional Learning, Admin CMS (admin only), Help/Support, Sign Out.
- **Access states**: Logged out → sign-in; suspended → restricted actions; expired entitlement → re-evaluate paid access; deleted/unavailable account → blocked.
- **Behavior**: Active state, browser back/forward, deep links, protected routes, optimistic UI with error recovery.

### Overview
- **Stats cards**: Real counts (posts, saved, notifications/unread, activity) scoped to the user and role; time-range filters where supported.
- **Quick actions**: Create Post, My Posts, Saved Posts, Notifications, Account Settings — all must resolve to valid routes.
- **Recent activity/posts/notifications**: Preview with "view all" links; permission-aware.

### My Posts
- **Listing/search/filters**: By status (published/draft/hidden), visibility (public/private), date; sort and pagination.
- **Status management**: Draft/publish/hide/archive where supported; status reflects authoritative data.
- **Edit/Delete**: Ownership + permission checks, confirmation for destructive actions, soft delete/restore where applicable.
- **Visibility management**: Change public/private via the Visibility module rules; changes propagate to feed/search.

### Saved Posts
- **Save/Unsave**: Idempotent (no duplicate saved records); state synced across feed, post view and dashboard.
- **Listing/search/filters**: Saved date, author, category/type where available.
- **Access control**: Removing or losing access to a post removes/hides the saved entry safely; deleted posts are handled gracefully.
- **Paid vs User**: Saved content never bypasses post visibility or paid rules.

### Notifications
- **Center**: Read/unread badge, mark one/all as read, archive/delete where supported.
- **Categories/filters**: System, post, comment, like, admin, announcement, security, learning.
- **Quick actions**: Open related content, follow authorized destination only.
- **Preferences**: Per-category toggles persisted server-side; duplicate notifications prevented; realtime updates with fallback refresh.

### Activity Timeline
- **Events**: Post created/updated/published/deleted, comments/replies, likes/reactions, other approved events.
- **Display**: Chronological timeline, actor/entity metadata, links to related content; unavailable content handled safely.
- **Search/filters**: Type, date range, sort, combined filters, clear filters.
- **Privacy**: User-specific only; activity ≠ audit logs; deleted content and other users' private data never exposed.

### Account Settings
- **Profile**: Editable display name, username, bio, phone, country, language, avatar; system fields (id, role, paid status, timestamps) are read-only.
- **Avatar upload**: Type/size validation, safe filenames, storage permissions, default fallback.
- **Account info**: Email via auth provider, verification status, role, account status.
- **Password/security**: Change password through the auth provider, validation, notifications, optional MFA and active-session management.
- **Privacy**: Profile/activity/contact visibility controls enforced in DB/API, not just hidden in UI.
- **Lifecycle**: Deactivation vs deletion are separate; confirmation + retention policy required.

### Integration, Search & Quality
- **Global search**: Searchable approved content only; debounced input, filters, sorting, pagination, result counts, safe no-results/error states.
- **Cross-module consistency**: Single source of truth; consistent updates, optimistic updates with rollback, conflict handling.
- **Shared states**: Unified loading/empty/success/error components.
- **Routes/deep links**: Reuse routes, preserve return navigation and query parameters.
- **Performance**: Paginated queries, indexed lookups, no N+1, resilient request failure/stale data.
- **QA (Part 9)**: Unit/integration/E2E/manual tests; auth & cross-user authorization tests; RLS tests; validation; responsive/a11y; performance; regression; bug severity/lifecycle; release-readiness checklist; post-release monitoring.
- **Documentation (Parts 10–11)**: Feature status register, requirements-to-code traceability, evidence requirements, versioning, maintenance schedule, future-feature roadmap and approval workflow.

## Dependencies
- `03_Authentication.md` — sessions, protected routes
- `04_Database.md` — schema, RLS, soft deletes
- `05_Roles.md` — Admin/Paid Student/User rules
- `06_Facebook_Feed.md`, `07_Post_Creation.md`, `08_Rich_Text_Editor.md`
- `09_Visibility.md` — post access rules (critical)
- `10_Comments.md`, `11_Likes.md`, `12_Notifications.md`, `13_Search.md`
- `14_Admin_CMS.md`, `16_User_Profile.md`, `17_Roadmap.md`, `18_Testing.md`

## Must Follow For Coding
- **Enforce permissions server-side**: derive user from auth context; never trust client IDs/roles/paid flags.
- **Filter by ownership + visibility**: every list/query scoped to the current user and allowed content.
- **Use real data**: no placeholder stats; implement loading, empty, error and success states.
- **Soft delete + restore** where the module supports it; confirm destructive actions.
- **Upload safety**: validate type/content/size, generate safe names, enforce storage policies.
- **Notification hygiene**: dedupe events, store read state, respect preferences, realtime-safe updates.
- **Activity integrity**: record genuine events with correct actor/entity; don't expose audit-only data.
- **Reuse existing modules/components**; no duplicate auth, role or feed logic.
- **Paginate and index** all large lists; avoid N+1 and unbounded queries.
- **Accessibility**: semantic HTML, keyboard nav, visible focus, ARIA labels/live regions, contrast, no color-only status.
- **Test cross-user access**: URL/payload tampering, direct API calls, and RLS must all reject unauthorized access.
- **No false completion claims**: update status only with implementation and test evidence.

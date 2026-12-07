# Summary-13-Search.md

## Overview
The Global Search & Discovery System is a platform-wide search engine for "Best Time Learn" that finds users, profiles, posts, comments, notifications, categories, tags, and more. It is visibility-aware, role-based, secure, and uses PostgreSQL Full-Text Search with indexing, caching, and ranking. It integrates across Feed, Comments, Likes, Notifications, Dashboard, and Admin CMS, with future AI/Semantic search support.

## Core Rules
- **Visibility-aware**: Only return results the user is authorized to see. Hidden/deleted/private content must never appear.
- **Role-based access**: Respect user roles and permissions (admin has broader search scope with audit logging).
- **Security first**: Authenticate all searches, validate inputs (sanitize), prevent SQL injection/XSS, apply rate limiting, and audit sensitive searches.
- **No data leakage**: Never expose emails/private data to unauthorized users; enforce ownership/visibility on every query.
- **Fast & relevant**: Prioritize relevance, support filters/sorting, use indexes and caching.
- **Respect privacy**: Users can only search their own notifications; search history is private per user.
- **Audit trail**: Log search events (queries, filters, admin searches, permission failures) to activity logs.

## Key Points

### Search Types & Capabilities
- **Global Search**: Unified search across all modules with grouped results (Posts, Users, Comments, Notifications, Categories, Tags).
- **Keyword Search**: Case/accent-insensitive partial/exact matching across titles, content, names, tags.
- **Full-Text Search**: PostgreSQL `tsvector`/GIN indexes on posts/comments/profiles/notifications for fast phrase/weighted search.
- **Module-specific**: Feed, Post, Comment, User, Profile, Notification, Dashboard, Admin search with tailored filters.
- **Suggestions**: Real-time suggestions from popular/recent/trending content and user's search history (debounced).
- **Filters & Sorting**: Filter by type, date range, role, visibility, category/tag; sort by relevance, newest/oldest, popularity, comments/likes.
- **Empty results**: Helpful suggestions (check spelling, try different keywords, clear filters).

### Search Modules
- **Feed/Post Search**: Find posts by title/content/tags/author with visibility/role checks, pin/featured support.
- **Comment Search**: Search comments/replies with nested support, highlight matches, navigate to original post.
- **User/Profile Search**: Find users/profiles (names/bio/skills); hide private profiles/emails from non-admins.
- **Notification Search**: Users search their own notifications; admins can search system notifications with filters.
- **Dashboard/Admin Search**: Quick navigation to widgets/modules; admin has advanced filters, bulk search, audit logging.

### Database & Backend
- **Data sources**: `users`, `profiles`, `posts`, `comments`, `notifications`, `categories`, `tags`, `attachments`, etc. (uses existing schema, no separate search store required).
- **Indexing**: GIN for full-text, BTREE for lookups, composite/partial indexes; index title/content/username/display_name/category/tag/visibility/created_at.
- **API**: REST endpoints for global/module searches with pagination, metadata (count, time), and ranking. Stateless, versioned, modular.
- **Validation**: Auth required, permission/visibility checks, input sanitization, min/max length, SQL injection/XSS protection.
- **Performance**: Debouncing, pagination/incremental loading, query optimization, caching (recent/popular/trending/filters), low-latency targets.
- **Security**: RLS-aware queries, hide deleted/hidden/private content, rate limiting, audit logging for admin/sensitive searches.

### Integration & Realtime
- **Integrations**: Feed, Comments, Likes, Notifications, Dashboard, Admin CMS, Activity Logs - all respect visibility/RLS.
- **Search History**: Per-user private history (keywords/posts/users/comments), max limit, clear/delete individual, newest first.
- **Trending Searches**: Ranked by frequency/engagement/recency with scheduled/realtime updates and caching.
- **Realtime**: Compatible with live updates; suggestions/history update responsively.
- **Future**: AI/Natural Language search, Semantic search (vector embeddings), Voice/Image/Document search, AI assistant integration.

### Performance & Accessibility
- **Performance**: Indexed queries, GIN full-text, pagination, caching, debounced input, optimized ranking, minimal payloads.
- **Accessibility**: WCAG 2.2 - keyboard navigation (Tab/Arrow/Escape), ARIA labels/live regions for results count/announcements, focus management, screen reader support, reduced motion, touch targets, high contrast/dark theme.

## Dependencies
- `03_Authentication.md` — auth required
- `04_Database.md` — schema, RLS, indexes, soft deletes
- `05_Roles.md` — RBAC
- `06_Facebook_Feed.md` — feed integration
- `07_Post_Creation.md` — posts
- `08_Rich_Text_Editor.md` — content
- `09_Visibility.md` — visibility engine (critical)
- `10_Comments.md` — comments
- `11_Likes.md` — engagement signals for ranking
- `12_Notifications.md` — notification search
- Related: `14_Admin_CMS.md`, `15_Student_Dashboard.md`, `16_User_Profile.md`

## Must Follow For Coding
- **Enforce visibility everywhere**: Apply visibility/role checks in all search queries; never return unauthorized results. Use RLS-aligned filters.
- **Use full-text search properly**: Implement PostgreSQL `to_tsvector`/`plainto_tsquery` with GIN indexes; weight title higher than content.
- **Sanitize inputs**: Strip/escape dangerous chars, enforce length limits, block injection patterns.
- **Respect privacy**: User search limited to appropriate fields; emails only for admins; profiles respect privacy settings.
- **Pagination required**: All result lists must be paginated with metadata.
- **Debounce suggestions**: Debounce input (e.g., 300ms) to reduce queries.
- **Caching strategy**: Cache suggestions/history/trending with proper invalidation on content changes.
- **Audit logging**: Log searches, especially admin/global searches and permission denials.
- **Ranking**: Combine relevance (text match), recency, engagement (likes/comments), and visibility priority.
- **No breaking changes**: Integrate without modifying completed Feed/Comments/Likes/Notifications logic.
- **Accessibility**: Implement ARIA live regions, keyboard nav for results/suggestions, focus trap in search modal.
- **Performance**: Use indexes, avoid N+1, limit result counts, optimize for large datasets.

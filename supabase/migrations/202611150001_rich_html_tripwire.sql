-- ============================================================================
-- Rich-HTML tripwire constraints (08_Rich_Text_Editor.md — Part 4, §42
-- "XSS Protection → Database Validation")
-- ----------------------------------------------------------------------------
-- Status: WRITTEN, NOT APPLIED. The demo build persists to localStorage and
-- never reaches this database; apply together with
--   supabase/migrations/202611140001_initial_schema.sql
-- when a live project is linked (`supabase db push`).
--
-- Scope & honesty notes
-- * TRIPWIRE ONLY — a last line of defense, not a sanitizer. The real
--   protection is `sanitizeRichHtml()` (src/lib/sanitize.ts) running at
--   write-time (publish/draft) and render-time (feed). If this constraint
--   ever fires on legitimate content, the bug is in the app pipeline, not
--   in the tripwire.
-- * Patterns target **markup context only** (inside a `<…>` tag) so plain-text
--   bodies containing words like "online=" or "a < b" are not rejected.
-- * Matches the sanitizer's DROP_WITH_CONTENT set plus inline event handlers
--   and javascript:/vbscript: URLs in href/src.
-- ============================================================================

begin;

-- posts.content --------------------------------------------------------------
alter table public.posts
  add constraint posts_content_no_active_html
  check (
    content !~* '<\s*(script|iframe|object|embed|frame|frameset|form|link|meta|base|template|noscript|svg|math)\b'
    and content !~* '<[^>]*\son[a-z]+\s*='
    and content !~* '<[^>]*(href|src|xlink:href)\s*=\s*"?\s*(javascript|vbscript)'
  );

comment on constraint posts_content_no_active_html on public.posts is
  'Tripwire (Part 4 §42): reject active-content markup even if the app-layer sanitizer is bypassed. Not a sanitizer — see src/lib/sanitize.ts.';

-- comments.content -----------------------------------------------------------
alter table public.comments
  add constraint comments_content_no_active_html
  check (
    content !~* '<\s*(script|iframe|object|embed|frame|frameset|form|link|meta|base|template|noscript|svg|math)\b'
    and content !~* '<[^>]*\son[a-z]+\s*='
    and content !~* '<[^>]*(href|src|xlink:href)\s*=\s*"?\s*(javascript|vbscript)'
  );

comment on constraint comments_content_no_active_html on public.comments is
  'Tripwire (Part 4 §42): reject active-content markup even if the app-layer sanitizer is bypassed. Comments are plain text today; same fence for when the editor lands there.';

commit;

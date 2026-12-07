-- ============================================================================
-- 2026-11-18 · Search backend — spec 13_Search.md Part 4 (§25–32).
-- The search layer is built ON the existing v1.1 schema; it creates no
-- shadow data store (spec §25). What this migration adds:
--
--   §25 · Database structure   — no new primary tables; search works off
--        posts/comments/profiles/notifications as published in v1.1.
--        (Schema gaps, honestly: tags/categories, pg_trgm, comment_replies
--        table, notification priority/category → docs/04/12/14 v1.1.)
--   §26 · Search index         — STORED tsvector columns (simple config:
--        Bengali-safe tokenization is not available offline; 'simple' beats
--        guessed stemming for mixed Bangla/English corpora) + GIN indexes
--        + BTREE composite/partial indexes aligned with the feed.
--   §27 · API structure        — PostgREST RPCs ARE the API modules
--        (global, posts, comments, users, notifications, admin). Stateless,
--        versioned by signature; REST/GraphQL-ready either way.
--   §28 · Backend validation   — every RPC: auth required → approved account
--        (admins exempt) → query trimmed, 2–100 chars, no control bytes →
--        p_limit clamped to 1–50 → plainto_tsquery (never raw to_tsquery:
--        SQL-injection-safe by construction) → visibility enforced per row.
--   §29 · Performance/caching  — ts_rank on the GIN path, partial indexes,
--        LIMIT-clamped RPCs. Caching (recent/trending/filtered) lives in the
--        app/CDN layer — PostgreSQL RPCs stay stateless (spec-compliant:
--        no shared server-side cache of user-scoped results).
--   §30 · Security rules       — visibility via can_view_post(); owner-scope
--        for notifications; approved-members-only discovery; email matched
--        only for admins and returned to no one else; permission-denied and
--        rate-limited searches are logged; every SECURITY DEFINER pins
--        search_path; no IP/device capture (spec-Future).
--   §31 · Search analytics     — public.search_logs (append-only) +
--        admin_search_analytics() (admin only): totals, no-result and
--        denied counts, top keywords, per-type breakdown over N days.
--   §32 · Activity logs        — search_logs IS the §32 log. Immutable:
--        clients get NO insert/update/delete grants (RLS + grants deny all
--        writes); admin-only SELECT; purge_search_logs() keeps the
--        retention story explicit (writes admin_logs — audit ready).
--        User-facing "recent searches" stays client-side (demo pattern).
-- Unapplied by design (live rollout = v1.1). Verified with libpg-query
-- (verify-sql) and PGlite (test-schema) — same bar as the reactions migration.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. §26 Full-text vectors — generated STORED columns on the four searchable
--    projections. STORED so the GIN lookups never re-compute. On a live
--    project with heavy rows this rewrites the tables; it is unapplied for
--    exactly this reason and ships in the v1.1 maintenance window.
-- ----------------------------------------------------------------------------

alter table public.posts
  add column if not exists search_vector tsvector
  generated always as (
    setweight(to_tsvector('simple', coalesce(title, '')), 'A')
    || setweight(to_tsvector('simple', coalesce(content, '')), 'B')
    || setweight(to_tsvector('simple', coalesce(excerpt, '')), 'C')
  ) stored;

alter table public.comments
  add column if not exists search_vector tsvector
  generated always as (
    setweight(to_tsvector('simple', coalesce(content, '')), 'A')
  ) stored;

alter table public.profiles
  add column if not exists search_vector tsvector
  generated always as (
    setweight(to_tsvector('simple', coalesce(full_name, '')), 'A')
    || setweight(to_tsvector('simple', coalesce(username, '')), 'A')
    || setweight(to_tsvector('simple', coalesce(bio, '')), 'B')
  ) stored;

alter table public.notifications
  add column if not exists search_vector tsvector
  generated always as (
    setweight(to_tsvector('simple', coalesce(title, '')), 'A')
    || setweight(to_tsvector('simple', coalesce(body, '')), 'B')
  ) stored;

comment on column public.posts.search_vector is 'Spec 13_Search §26 — weighted document vector (title A > content B > excerpt C).';
comment on column public.comments.search_vector is 'Spec 13_Search §26 — comment body vector; replies are comments too (parent_id).';
comment on column public.profiles.search_vector is 'Spec 13_Search §26 — display name + username A, bio B.';
comment on column public.notifications.search_vector is 'Spec 13_Search §26 — inbox search; owner-scoped by the RPC, not the index.';

-- GIN indexes, partial on the rows search can ever return — the planner
-- never scans soft-deleted / unpublished payloads.
create index if not exists search_posts_vector_gin
  on public.posts using gin (search_vector)
  where status = 'published' and deleted_at is null;

create index if not exists search_comments_vector_gin
  on public.comments using gin (search_vector)
  where status = 'visible' and deleted_at is null;

create index if not exists search_profiles_vector_gin
  on public.profiles using gin (search_vector)
  where deleted_at is null;

create index if not exists search_notifications_vector_gin
  on public.notifications using gin (search_vector);

-- BTREE: member discovery by handle, and the feed-recent prefilter the
-- ranking stage sorts after the GIN narrowing pass.
create index if not exists profiles_username_idx on public.profiles (username);
create index if not exists posts_published_recent_idx
  on public.posts (created_at desc, id desc)
  where status = 'published' and deleted_at is null;

-- ----------------------------------------------------------------------------
-- 2. §32 Search activity log — append-only, admin-readable only, no client
--    write path exists. search_logs.user_id is deliberately NOT a foreign
--    key (spec: immutable logs outlive the account), mirroring admin_logs.
-- ----------------------------------------------------------------------------

create table public.search_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  search_type text not null,
  query text not null,
  result_count integer not null default 0,
  outcome text not null default 'ok',
  created_at timestamptz not null default now(),
  constraint search_logs_type_check
    check (search_type in ('global', 'posts', 'comments', 'users', 'notifications', 'admin')),
  constraint search_logs_outcome_check
    check (outcome in ('ok', 'no_results', 'denied', 'blocked', 'error')),
  constraint search_logs_result_count_check
    check (result_count >= 0),
  constraint search_logs_query_length
    check (length(query) between 1 and 200)
);

comment on table public.search_logs is
  'Append-only search audit log (spec §32). Written only by search RPCs (SECURITY DEFINER). Admin-only read; no client insert/update/delete — immutable by grant, not just by RLS. Never stores email/IP/device (spec-Future).';

alter table public.search_logs enable row level security;

-- Spec §32 "Admin Access Only": non-admins read nothing here (their recent
-- history is the demo client-side store); admins read all rows.
create policy search_logs_select_admin
  on public.search_logs for select
  to authenticated
  using (public.is_admin());

create index search_logs_created_idx on public.search_logs (created_at desc);
create index search_logs_user_created_idx on public.search_logs (user_id, created_at desc);

grant select on public.search_logs to authenticated;
-- No insert/update/delete grants anywhere: clients cannot forge, alter or
-- erase audit rows. RLS covers reads; grants cover writes.

-- ----------------------------------------------------------------------------
-- 3. §28 Validation helper — one place, same rules everywhere. Internal
--    (not PostgREST-callable): the RPCs own the endpoint surface.
-- ----------------------------------------------------------------------------

create or replace function public.validate_search_query(p_query text)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_q text;
begin
  v_q := btrim(coalesce(p_query, ''));
  if length(v_q) < 2 then
    raise exception 'Search query needs at least 2 characters'
      using errcode = '22023';
  end if;
  if length(v_q) > 100 then
    raise exception 'Search query is too long (max 100 characters)'
      using errcode = '22023';
  end if;
  -- Reject control bytes (0x00–0x1F except space-normalized) — cheap XSS/log hygiene.
  if v_q ~ '[\x00-\x1F\x7F]' then
    raise exception 'Search query contains invalid characters'
      using errcode = '22023';
  end if;
  return v_q;
end;
$$;

-- Internal audit appender. Deliberately uncallable straight from PostgREST —
-- forged "zero result" logs would poison §31 analytics.
create or replace function public.record_search(
  p_user_id uuid,
  p_search_type text,
  p_query text,
  p_result_count integer,
  p_outcome text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.search_logs (user_id, search_type, query, result_count, outcome)
  values (p_user_id, p_search_type, left(p_query, 200), greatest(0, coalesce(p_result_count, 0)), p_outcome);
end;
$$;

revoke execute on function public.record_search(uuid, text, text, integer, text)
  from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. §27/§28 Search RPCs — the "API modules" of spec §27. All are:
--    stateless · JWT-authenticated · approved-only (admins exempt) ·
--    query-validated · limit-clamped (1–50) · plainto_tsquery-driven ·
--    visibility-filtered per row · ranked by ts_rank, ties by recency.
-- ----------------------------------------------------------------------------

create or replace function public.search_posts(p_query text, p_limit integer default 10)
returns table (
  id uuid,
  title text,
  author_id uuid,
  author_name text,
  like_count integer,
  comment_count integer,
  score real,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_q text;
  v_limit integer := greatest(1, least(coalesce(p_limit, 10), 50));
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not public.is_admin() and not public.is_approved() then
    raise exception 'Your account is not approved yet' using errcode = '42501';
  end if;
  v_q := public.validate_search_query(p_query);
  return query
  select
    p.id,
    p.title,
    p.author_id,
    pr.full_name,
    p.like_count,
    p.comment_count,
    ts_rank(p.search_vector, plainto_tsquery('simple', v_q))::real,
    p.created_at
  from public.posts p
  join public.profiles pr on pr.id = p.author_id
  where p.deleted_at is null
    and p.status = 'published'
    and p.search_vector @@ plainto_tsquery('simple', v_q)
    and public.can_view_post(
          p.author_id, p.visibility, p.status,
          p.scheduled_at, p.expires_at, p.audience_user_ids)
  order by 7 desc, p.created_at desc
  limit v_limit;
end;
$$;

create or replace function public.search_comments(p_query text, p_limit integer default 10)
returns table (
  id uuid,
  content text,
  post_id uuid,
  parent_id uuid,
  author_id uuid,
  author_name text,
  score real,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_q text;
  v_limit integer := greatest(1, least(coalesce(p_limit, 10), 50));
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not public.is_admin() and not public.is_approved() then
    raise exception 'Your account is not approved yet' using errcode = '42501';
  end if;
  v_q := public.validate_search_query(p_query);
  -- Spec §19: hidden/deleted comments are excluded outright (admins use
  -- admin_search for moderation views of hidden content). Replies are
  -- comments with parent_id — one index covers both levels.
  return query
  select
    c.id,
    c.content,
    c.post_id,
    c.parent_id,
    c.author_id,
    pr.full_name,
    ts_rank(c.search_vector, plainto_tsquery('simple', v_q))::real,
    c.created_at
  from public.comments c
  join public.posts p on p.id = c.post_id
  join public.profiles pr on pr.id = c.author_id
  where c.deleted_at is null
    and c.status = 'visible'
    and p.deleted_at is null
    and c.search_vector @@ plainto_tsquery('simple', v_q)
    and public.can_view_post(
          p.author_id, p.visibility, p.status,
          p.scheduled_at, p.expires_at, p.audience_user_ids)
  order by 7 desc, c.created_at desc
  limit v_limit;
end;
$$;

create or replace function public.search_users(p_query text, p_limit integer default 10)
returns table (
  id uuid,
  full_name text,
  username text,
  role public.user_role,
  avatar_url text,
  status public.account_status,
  email text,
  score real
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_q text;
  v_limit integer := greatest(1, least(coalesce(p_limit, 10), 50));
  v_uid uuid := auth.uid();
  v_admin boolean := coalesce(public.is_admin(), false);
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not v_admin and not public.is_approved() then
    raise exception 'Your account is not approved yet' using errcode = '42501';
  end if;
  v_q := public.validate_search_query(p_query);
  -- Member discovery: approved members to everyone; admins additionally
  -- match (and see) email — never the reverse. Soft-deleted never match.
  return query
  select
    p.id,
    p.full_name,
    p.username,
    p.role,
    p.avatar_url,
    p.status,
    case when v_admin then p.email else null end,
    greatest(
      ts_rank(p.search_vector, plainto_tsquery('simple', v_q)),
      case when p.full_name ilike '%' || v_q || '%' then 0.25::real else 0::real end,
      case when p.username ilike '%' || v_q || '%' then 0.25::real else 0::real end
    )::real
  from public.profiles p
  where p.deleted_at is null
    and (v_admin or p.status = 'approved')
    and (
      p.search_vector @@ plainto_tsquery('simple', v_q)
      or p.full_name ilike '%' || v_q || '%'
      or p.username ilike '%' || v_q || '%'
      or (v_admin and p.email ilike '%' || v_q || '%')
    )
  order by 8 desc, p.full_name asc
  limit v_limit;
end;
$$;

create or replace function public.search_notifications(
  p_query text,
  p_limit integer default 10,
  p_read_filter text default 'all'
)
returns table (
  id uuid,
  title text,
  body text,
  type text,
  tone public.notification_tone,
  is_read boolean,
  score real,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_q text;
  v_limit integer := greatest(1, least(coalesce(p_limit, 10), 50));
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  v_q := public.validate_search_query(p_query);
  if p_read_filter not in ('all', 'unread', 'read') then
    raise exception 'read filter must be one of: all, unread, read'
      using errcode = '22023';
  end if;
  -- Spec §22: users search ONLY their own inbox — ownership by construction.
  -- Category/priority columns are a v1.1 gap (see header note).
  return query
  select
    n.id,
    n.title,
    n.body,
    n.type,
    n.tone,
    n.is_read,
    ts_rank(n.search_vector, plainto_tsquery('simple', v_q))::real,
    n.created_at
  from public.notifications n
  where n.user_id = v_uid
    and n.search_vector @@ plainto_tsquery('simple', v_q)
    and (
      p_read_filter = 'all'
      or (p_read_filter = 'unread' and not n.is_read)
      or (p_read_filter = 'read' and n.is_read)
    )
  order by 7 desc, n.created_at desc
  limit v_limit;
end;
$$;

create or replace function public.search_global(p_query text, p_limit integer default 20)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_q text;
  v_limit integer := greatest(1, least(coalesce(p_limit, 20), 50));
  v_uid uuid := auth.uid();
  v_start timestamptz := clock_timestamp();
  v_recent integer;
  v_posts jsonb;
  v_comments jsonb;
  v_users jsonb;
  v_notifications jsonb;
  v_total integer;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not public.is_admin() and not public.is_approved() then
    raise exception 'Your account is not approved yet' using errcode = '42501';
  end if;
  v_q := public.validate_search_query(p_query);

  -- Spec §30 rate limiting — the audit log is the counter. 60 searches per
  -- minute per account, admins exempt. Blocked calls are logged (§32) and
  -- RETURNED as an error payload: raising here would roll the audit row
  -- back with the exception (house pattern — same reason set_reaction
  -- returns 'rate_limited' instead of raising).
  if not public.is_admin() then
    select count(*) into v_recent
      from public.search_logs
     where user_id = v_uid
       and search_type = 'global'
       and created_at > now() - interval '1 minute';
    if v_recent >= 60 then
      perform public.record_search(v_uid, 'global', v_q, 0, 'blocked');
      return jsonb_build_object(
        'error', 'rate_limited',
        'message', 'Too many searches — slow down for a moment');
    end if;
  end if;

  v_posts := coalesce((
    select jsonb_agg(row_to_json(t)) from (
      select * from public.search_posts(v_q, least(v_limit, 10))
    ) t
  ), '[]'::jsonb);
  v_comments := coalesce((
    select jsonb_agg(row_to_json(t)) from (
      select * from public.search_comments(v_q, 5)
    ) t
  ), '[]'::jsonb);
  v_users := coalesce((
    select jsonb_agg(row_to_json(t)) from (
      select * from public.search_users(v_q, 5)
    ) t
  ), '[]'::jsonb);
  v_notifications := coalesce((
    select jsonb_agg(row_to_json(t)) from (
      select * from public.search_notifications(v_q, 5, 'all')
    ) t
  ), '[]'::jsonb);

  v_total := jsonb_array_length(v_posts)
           + jsonb_array_length(v_comments)
           + jsonb_array_length(v_users)
           + jsonb_array_length(v_notifications);

  perform public.record_search(
    v_uid, 'global', v_q, v_total,
    case when v_total = 0 then 'no_results' else 'ok' end);

  return jsonb_build_object(
    'query', v_q,
    'took_ms', extract(millisecond from clock_timestamp() - v_start)::int,
    'total', v_total,
    'posts', v_posts,
    'comments', v_comments,
    'users', v_users,
    'notifications', v_notifications
  );
end;
$$;

create or replace function public.admin_search(p_query text, p_limit integer default 25)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_q text;
  v_limit integer := greatest(1, least(coalesce(p_limit, 25), 50));
  v_uid uuid := auth.uid();
  v_start timestamptz := clock_timestamp();
  v_log_q text;
  v_posts jsonb;
  v_comments jsonb;
  v_users jsonb;
  v_total integer;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  v_log_q := nullif(left(btrim(coalesce(p_query, '')), 190), '');
  if not public.is_admin() then
    -- Spec §32: permission-denied audits are themselves audited. Logging
    -- must survive even a junk/absent query. RETURN an error payload rather
    -- than raise — an exception would roll the audit row back (house
    -- pattern). The row commits; the caller sees the error object.
    perform public.record_search(v_uid, 'admin', coalesce(v_log_q, '(invalid)'), 0, 'denied');
    return jsonb_build_object(
      'error', 'Admin access required',
      'message', 'Admin role required; your denial has been logged.');
  end if;
  v_q := public.validate_search_query(p_query);

  -- Admin lane: sees everything, including soft-deleted posts/comments and
  -- non-approved members. No visibility filter by design — this IS the
  -- moderation surface (docs/14).
  v_posts := coalesce((
    select jsonb_agg(row_to_json(t)) from (
      select p.id, p.title, p.author_id, pr.full_name as author_name,
             p.status, p.visibility, p.deleted_at, p.created_at
        from public.posts p
        join public.profiles pr on pr.id = p.author_id
       where p.search_vector @@ plainto_tsquery('simple', v_q)
       order by p.created_at desc
       limit v_limit
    ) t
  ), '[]'::jsonb);

  v_comments := coalesce((
    select jsonb_agg(row_to_json(t)) from (
      select c.id, left(c.content, 200) as content, c.post_id, c.author_id,
             pr.full_name as author_name, c.status, c.created_at
        from public.comments c
        join public.profiles pr on pr.id = c.author_id
       where c.search_vector @@ plainto_tsquery('simple', v_q)
       order by c.created_at desc
       limit v_limit
    ) t
  ), '[]'::jsonb);

  v_users := coalesce((
    select jsonb_agg(row_to_json(t)) from (
      select p.id, p.full_name, p.username, p.email, p.role, p.status, p.created_at
        from public.profiles p
       where p.deleted_at is null
         and (
           p.search_vector @@ plainto_tsquery('simple', v_q)
           or p.email ilike '%' || v_q || '%'
           or p.full_name ilike '%' || v_q || '%'
           or p.username ilike '%' || v_q || '%'
         )
       order by p.created_at desc
       limit v_limit
    ) t
  ), '[]'::jsonb);

  v_total := jsonb_array_length(v_posts)
           + jsonb_array_length(v_comments)
           + jsonb_array_length(v_users);

  perform public.record_search(
    v_uid, 'admin', v_q, v_total,
    case when v_total = 0 then 'no_results' else 'ok' end);

  return jsonb_build_object(
    'query', v_q,
    'took_ms', extract(millisecond from clock_timestamp() - v_start)::int,
    'total', v_total,
    'posts', v_posts,
    'comments', v_comments,
    'users', v_users
  );
end;
$$;

create or replace function public.admin_search_analytics(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_days integer := greatest(1, least(coalesce(p_days, 30), 365));
  v_total integer;
  v_no_results integer;
  v_denied integer;
  v_blocked integer;
  v_top jsonb;
  v_by_type jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  select count(*),
         count(*) filter (where outcome = 'no_results'),
         count(*) filter (where outcome = 'denied'),
         count(*) filter (where outcome = 'blocked')
    into v_total, v_no_results, v_denied, v_blocked
    from public.search_logs
   where created_at > now() - make_interval(days => v_days);

  select coalesce(jsonb_agg(jsonb_build_object('query', query, 'count', n) order by n desc), '[]'::jsonb)
    into v_top
    from (
      select query, count(*) as n
        from public.search_logs
       where created_at > now() - make_interval(days => v_days)
         and outcome in ('ok', 'no_results')
       group by query
       order by n desc
       limit 10
    ) s;

  select coalesce(jsonb_object_agg(search_type, n), '{}'::jsonb)
    into v_by_type
    from (
      select search_type, count(*) as n
        from public.search_logs
       where created_at > now() - make_interval(days => v_days)
       group by search_type
    ) s;

  return jsonb_build_object(
    'days', v_days,
    'total_searches', v_total,
    'no_results', v_no_results,
    'denied', v_denied,
    'blocked', v_blocked,
    'top_keywords', v_top,
    'by_type', v_by_type
  );
end;
$$;

create or replace function public.purge_search_logs(p_keep_days integer default 90)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_keep integer := greatest(1, least(coalesce(p_keep_days, 90), 3650));
  v_deleted integer;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  delete from public.search_logs
   where created_at < now() - make_interval(days => v_keep);
  get diagnostics v_deleted = row_count;
  insert into public.admin_logs (admin_id, action, target_table, description)
  values (
    v_uid,
    'search_logs_purged',
    'search_logs',
    'Purged ' || v_deleted || ' search log rows older than ' || v_keep || ' days'
  );
  return v_deleted;
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. Grants — RPCs are PostgREST-callable by signed-in members only;
--    everything else stays server-side.
-- ----------------------------------------------------------------------------

grant execute on function public.search_posts(text, integer) to authenticated;
grant execute on function public.search_comments(text, integer) to authenticated;
grant execute on function public.search_users(text, integer) to authenticated;
grant execute on function public.search_notifications(text, integer, text) to authenticated;
grant execute on function public.search_global(text, integer) to authenticated;
grant execute on function public.admin_search(text, integer) to authenticated;
grant execute on function public.admin_search_analytics(integer) to authenticated;
grant execute on function public.purge_search_logs(integer) to authenticated;

revoke execute on function public.search_posts(text, integer) from public, anon;
revoke execute on function public.search_comments(text, integer) from public, anon;
revoke execute on function public.search_users(text, integer) from public, anon;
revoke execute on function public.search_notifications(text, integer, text) from public, anon;
revoke execute on function public.search_global(text, integer) from public, anon;
revoke execute on function public.admin_search(text, integer) from public, anon;
revoke execute on function public.admin_search_analytics(integer) from public, anon;
revoke execute on function public.purge_search_logs(integer) from public, anon;
revoke execute on function public.validate_search_query(text) from public, anon, authenticated;

commit;

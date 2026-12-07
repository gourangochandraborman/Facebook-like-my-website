-- ============================================================================
-- 2026-11-17 · Reaction kinds — spec 11_Likes.md Part 4 (§25–32).
-- Extends the unapplied v1.1 schema so the live project can enforce the same
-- rules the demo build enforces:
--   • public.reaction_kind enum (like, love, haha, wow, sad, angry)
--   • public.likes.reaction reaction_kind not null default 'like'
--       — legacy rows default to 'like' (spec §25, backwards-compatible)
--   • likes_post_user_key → PARTIAL unique (post_id, user_id) WHERE deleted_at
--       IS NULL — "One ACTIVE reaction per user per post" (spec §26). The old
--       full-unique index made remove → re-add impossible alongside the
--       no-restore guard; the partial recreate is strictly more permissive and
--       can never fail on existing data. Dead rows stay as immutable audit.
--   • grant update (reaction) on public.likes — clients may change their own
--       reaction kind (updated_at is bumped by set_audit_fields)
--   • guard_like_update extended — a soft-deleted row is dead: its reaction
--       can never change either (errcode 42501); post/user immutable and
--       no-restore rules unchanged
--   • likes_post_reaction_idx partial summary index (post_id, reaction)
--   • public.reaction_events — append-only §31 activity log (reaction_added /
--       reaction_changed / reaction_removed / reaction_blocked). Written ONLY
--       by the RPCs (security definer); clients get owner/admin read access,
--       no insert grant. Backs the §29 per-minute rate limits and the audit
--       trail. §23: no IP/device capture (spec-Future) and never the other
--       user the actor targeted beyond post_id.
--   • public.set_reaction(post_id, reaction) RPC — server-side §28 validation
--       order: auth → approved → post exists → visible (can_view_post) →
--       allow_reactions → §29 rate limit (returns 'rate_limited' AND logs the
--       block — spec §29 "Activity Log (reaction_blocked)") → conflict check →
--       insert or change. Idempotent: same reaction = 'unchanged' (no writes,
--       no counter movement, no event).
--   • public.remove_reaction(post_id) RPC — soft-deletes the caller's ACTIVE
--       reaction only (ownership by construction). Idempotent: no active row
--       = 'unchanged'. Logs reaction_removed with the previous kind (§31).
-- Unapplied by design (live rollout = v1.1). Verified with libpg-query
-- (verify-sql) and PGlite (test-schema) — same bar as the comments migration.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. reaction_kind enum
-- ----------------------------------------------------------------------------

create type public.reaction_kind as enum ('like', 'love', 'haha', 'wow', 'sad', 'angry');

-- ----------------------------------------------------------------------------
-- 2. likes.reaction — NOT NULL default 'like' (legacy rows stay 'like')
-- ----------------------------------------------------------------------------

alter table public.likes
  add column if not exists reaction public.reaction_kind not null default 'like';

comment on column public.likes.reaction is
  'Spec 11_Likes.md §08/§25 — the six default reactions. Legacy rows default to like.';

-- ----------------------------------------------------------------------------
-- 3. One ACTIVE reaction per (user, post) — partial unique index.
--    Dead (soft-deleted) rows are exempt, so remove → re-add inserts a NEW
--    row and the old one remains an immutable audit trail. The recreate is
--    data-safe: the partial index only ever lifts the restriction.
-- ----------------------------------------------------------------------------

drop index if exists public.likes_post_user_key;
create unique index likes_post_user_key
  on public.likes (post_id, user_id)
  where deleted_at is null;

-- Summary reads grouped by kind (§27 "Get Reaction Summary").
create index likes_post_reaction_idx
  on public.likes (post_id, reaction)
  where deleted_at is null;

-- ----------------------------------------------------------------------------
-- 4. Clients may change their own reaction kind. updated_at and deleted_by
--    are maintained by set_audit_fields(); posts.like_count stays trigger-owned
--    and never client-writable (§32).
-- ----------------------------------------------------------------------------

grant update (reaction) on public.likes to authenticated;

-- ----------------------------------------------------------------------------
-- 5. guard_like_update — extended, not replaced in spirit:
--    post_id/user_id immutable · dead rows are never restored · and now dead
--    rows' reaction is immutable too.
-- ----------------------------------------------------------------------------

create or replace function public.guard_like_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.post_id is distinct from old.post_id
     or new.user_id is distinct from old.user_id
  then
    raise exception 'A like cannot be moved' using errcode = '42501';
  end if;

  if old.deleted_at is not null and new.deleted_at is null then
    raise exception 'A removed like cannot be restored' using errcode = '42501';
  end if;

  if old.deleted_at is not null and new.reaction is distinct from old.reaction then
    raise exception 'A removed reaction cannot be changed' using errcode = '42501';
  end if;

  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 6. reaction_events — append-only §31 activity log. No client insert grant;
--    owner/admin read only. Backs the §29 rate limits.
-- ----------------------------------------------------------------------------

create table public.reaction_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  action text not null,
  old_reaction public.reaction_kind,
  new_reaction public.reaction_kind,
  created_at timestamptz not null default now(),
  constraint reaction_events_action_check
    check (action in ('reaction_added', 'reaction_changed', 'reaction_removed', 'reaction_blocked'))
);

comment on table public.reaction_events is
  'Append-only reaction audit trail (spec §31). Written only by set_reaction/remove_reaction. No IP/device capture yet (spec-Future).';

alter table public.reaction_events enable row level security;

create policy reaction_events_select_own
  on public.reaction_events for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy reaction_events_select_admin
  on public.reaction_events for select
  to authenticated
  using (public.is_admin());

create index reaction_events_user_time_idx
  on public.reaction_events (user_id, created_at desc);
create index reaction_events_post_idx
  on public.reaction_events (post_id);

grant select on public.reaction_events to authenticated;

-- ----------------------------------------------------------------------------
-- 7. set_reaction — §28 validation order + §29 rate limit (admins exempt).
--    Auth/visibility/disabled failures raise; a rate-limited call returns
--    'rate_limited' AND writes a reaction_blocked event in the same
--    transaction (spec §29 "Activity Log"), so the caller can show the
--    friendly "একটু থেমো" notice without an exception unwinding the log.
-- ----------------------------------------------------------------------------

create or replace function public.set_reaction(
  p_post_id uuid,
  p_reaction public.reaction_kind default 'like'
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_post record;
  v_is_admin boolean := public.is_admin();
  v_active public.reaction_kind;
  v_recent_added int;
  v_recent_changed int;
  v_today_added int;
begin
  -- Authentication → Authorization → Visibility → Post exists → Allowed reaction
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not v_is_admin and not public.is_approved() then
    raise exception 'Your account is not approved yet' using errcode = '42501';
  end if;

  select p.id, p.author_id, p.visibility, p.status, p.scheduled_at, p.expires_at,
         p.audience_user_ids, p.allow_reactions, p.deleted_at
    into v_post
    from public.posts p
   where p.id = p_post_id;

  if not found then
    raise exception 'Post not found' using errcode = 'P0002';
  end if;
  if v_post.deleted_at is not null then
    raise exception 'This post is not available' using errcode = '42501';
  end if;
  if not public.can_view_post(
           v_post.author_id, v_post.visibility, v_post.status,
           v_post.scheduled_at, v_post.expires_at, v_post.audience_user_ids) then
    raise exception 'This post is not visible to you' using errcode = '42501';
  end if;
  if not v_post.allow_reactions then
    raise exception 'Reactions are disabled on this post' using errcode = '42501';
  end if;

  -- §29 rate limit — event log is the single source of truth (a single row
  -- toggled many times still counts many changes). Admins unlimited.
  if not v_is_admin then
    select count(*) into v_recent_added
      from public.reaction_events
     where user_id = v_uid
       and action = 'reaction_added'
       and created_at > now() - interval '1 minute';
    if v_recent_added >= 30 then
      insert into public.reaction_events (user_id, post_id, action, new_reaction)
      values (v_uid, p_post_id, 'reaction_blocked', p_reaction);
      return 'rate_limited';
    end if;

    select count(*) into v_recent_changed
      from public.reaction_events
     where user_id = v_uid
       and action = 'reaction_changed'
       and created_at > now() - interval '1 minute';
    if v_recent_changed >= 15 then
      insert into public.reaction_events (user_id, post_id, action, old_reaction, new_reaction)
      values (v_uid, p_post_id, 'reaction_blocked',
              (select l.reaction from public.likes l
                where l.post_id = p_post_id and l.user_id = v_uid and l.deleted_at is null),
              p_reaction);
      return 'rate_limited';
    end if;

    select count(*) into v_today_added
      from public.reaction_events
     where user_id = v_uid
       and action = 'reaction_added'
       and created_at >= date_trunc('day', now());
    if v_today_added >= 500 then
      insert into public.reaction_events (user_id, post_id, action, new_reaction)
      values (v_uid, p_post_id, 'reaction_blocked', p_reaction);
      return 'rate_limited';
    end if;
  end if;

  -- Conflict check → insert or change. 'unchanged' writes nothing at all.
  select reaction into v_active
    from public.likes
   where post_id = p_post_id
     and user_id = v_uid
     and deleted_at is null;

  if not found then
    insert into public.likes (post_id, user_id, reaction)
    values (p_post_id, v_uid, p_reaction);
    insert into public.reaction_events (user_id, post_id, action, new_reaction)
    values (v_uid, p_post_id, 'reaction_added', p_reaction);
    return 'added';
  end if;

  if v_active = p_reaction then
    return 'unchanged';
  end if;

  update public.likes
     set reaction = p_reaction
   where post_id = p_post_id
     and user_id = v_uid
     and deleted_at is null;
  insert into public.reaction_events (user_id, post_id, action, old_reaction, new_reaction)
  values (v_uid, p_post_id, 'reaction_changed', v_active, p_reaction);
  return 'changed';
end;
$$;

-- ----------------------------------------------------------------------------
-- 8. remove_reaction — soft-delete of the caller's ACTIVE reaction only.
--    Ownership is by construction (user_id = auth.uid()); nothing else may be
--    touched, admin or not. Idempotent: no active row = 'unchanged'.
-- ----------------------------------------------------------------------------

create or replace function public.remove_reaction(p_post_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row record;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select l.id, l.reaction into v_row
    from public.likes l
   where l.post_id = p_post_id
     and l.user_id = v_uid
     and l.deleted_at is null;

  if not found then
    return 'unchanged';
  end if;

  update public.likes
     set deleted_at = now()
   where id = v_row.id;

  insert into public.reaction_events (user_id, post_id, action, old_reaction)
  values (v_uid, p_post_id, 'reaction_removed', v_row.reaction);
  return 'removed';
end;
$$;

grant execute on function public.set_reaction(uuid, public.reaction_kind) to authenticated;
grant execute on function public.remove_reaction(uuid) to authenticated;
revoke execute on function public.set_reaction(uuid, public.reaction_kind) from public, anon;
revoke execute on function public.remove_reaction(uuid) from public, anon;

commit;

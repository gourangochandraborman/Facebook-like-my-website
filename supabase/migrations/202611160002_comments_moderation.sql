-- ============================================================================
-- 2026-11-16 · Comments moderation mirror — spec 10_Comments.md (A-scope).
-- Extends the unapplied v1.1 schema so the live project can enforce the same
-- rules the demo build enforces in localStorage:
--   • comments.edited_at           — last edit time (mirrors is_edited)
--   • public.comment_reports       — one report per (comment, reporter) while open
--   • comments_select_own_hidden   — hidden comments visible only to author
--     (admins already see everything via comments_select_admin)
-- Unapplied by design (live rollout = v1.1). Verified with libpg-query
-- (verify-sql) and PGlite (test-schema).
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. comments.edited_at + grant (is_edited already exists; edit flow is owner/admin)
-- ---------------------------------------------------------------------------

alter table public.comments
  add column if not exists edited_at timestamptz;

comment on column public.comments.edited_at is
  'Set by the owner/admin edit flow. is_edited = true is the boolean mirror.';

grant update (edited_at) on public.comments to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Admin-only hide/unhide RPCs (security definer — bypasses column grants,
--    enforces is_admin(), writes to admin_logs). Same pattern as
--    admin_decide_registration(). Direct status updates are NOT granted to
--    regular users, so an author can never flip `status` (spam/hide evidence).
-- ---------------------------------------------------------------------------

create or replace function public.admin_hide_comment(
  p_comment_id uuid,
  p_reason text default 'Manual Moderation'
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_post uuid;
  v_note text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  if not public.is_admin() then
    raise exception 'Admin only' using errcode = '42501';
  end if;

  select post_id into v_post
    from public.comments
   where id = p_comment_id
     and deleted_at is null;

  if not found then
    raise exception 'Comment not found' using errcode = 'P0002';
  end if;

  update public.comments
     set status = 'hidden',
         updated_at = now(),
         updated_by = v_uid
   where id = p_comment_id;

  insert into public.admin_logs (admin_id, action, target_table, target_id, description)
  values (
    v_uid,
    'hide_comment',
    'comments',
    p_comment_id,
    'Comment hidden — ' || coalesce(v_note, 'Manual Moderation')
  );
end;
$$;

create or replace function public.admin_unhide_comment(
  p_comment_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_post uuid;
begin
  if not public.is_admin() then
    raise exception 'Admin only' using errcode = '42501';
  end if;

  select post_id into v_post
    from public.comments
   where id = p_comment_id
     and deleted_at is null;

  if not found then
    raise exception 'Comment not found' using errcode = 'P0002';
  end if;

  update public.comments
     set status = 'visible',
         updated_at = now(),
         updated_by = v_uid
   where id = p_comment_id;

  insert into public.admin_logs (admin_id, action, target_table, target_id, description)
  values (
    v_uid,
    'unhide_comment',
    'comments',
    p_comment_id,
    'Comment unhidden'
  );
end;
$$;

grant execute on function public.admin_hide_comment(uuid, text) to authenticated;
grant execute on function public.admin_unhide_comment(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Comment reports — one open report per (comment, reporter)
-- ---------------------------------------------------------------------------

create table public.comment_reports (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.comments (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  reported_by uuid not null references public.profiles (id) on delete cascade,
  reason text not null,
  detail text,
  status text not null default 'open',
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by text,
  resolution_note text,
  constraint comment_reports_reason_check
    check (reason in ('spam', 'harassment', 'fake', 'violence', 'adult', 'copyright', 'other')),
  constraint comment_reports_status_check
    check (status in ('open', 'resolved', 'dismissed'))
);

comment on table public.comment_reports is
  'User-filed moderation reports against comments. Owners cannot see reports; admins moderate.';

alter table public.comment_reports enable row level security;

-- Reporter files a report (one open report per reporter per comment, enforced by the partial unique index).
create policy comment_reports_insert_own
  on public.comment_reports for insert
  to authenticated
  with check (
    reported_by = (select auth.uid())
    and status = 'open'
  );

-- Admin-only read.
create policy comment_reports_select_admin
  on public.comment_reports for select
  to authenticated
  using (public.is_admin());

-- Admin-only update (resolve / dismiss).
create policy comment_reports_update_admin
  on public.comment_reports for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create unique index comment_reports_open_unique
  on public.comment_reports (comment_id, reported_by)
  where status = 'open';

create index comment_reports_comment_idx on public.comment_reports (comment_id);
create index comment_reports_status_idx on public.comment_reports (status, created_at desc);

grant insert (comment_id, post_id, reported_by, reason, detail)
  on public.comment_reports to authenticated;
grant select on public.comment_reports to authenticated;
grant update (status, resolved_at, resolved_by, resolution_note)
  on public.comment_reports to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Hidden comments — the author can still see their own hidden comment
--    (admins see everything via comments_select_admin).
-- ---------------------------------------------------------------------------

drop policy if exists comments_select_visible on public.comments;

create policy comments_select_visible
  on public.comments for select
  to authenticated
  using (
    deleted_at is null
    and status = 'visible'
    and exists (
      select 1
      from public.posts p
      where p.id = comments.post_id
        and p.deleted_at is null
        and public.can_view_post(p.author_id, p.visibility, p.status, p.scheduled_at, p.expires_at, p.audience_user_ids)
    )
  );

create policy comments_select_own_hidden
  on public.comments for select
  to authenticated
  using (
    deleted_at is null
    and status = 'hidden'
    and author_id = (select auth.uid())
    and exists (
      select 1
      from public.posts p
      where p.id = comments.post_id
        and p.deleted_at is null
        and public.can_view_post(p.author_id, p.visibility, p.status, p.scheduled_at, p.expires_at, p.audience_user_ids)
    )
  );

commit;

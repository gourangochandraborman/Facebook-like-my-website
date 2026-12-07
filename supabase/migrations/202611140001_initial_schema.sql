-- ============================================================================
-- Best Time Learn — Initial database schema + Row Level Security
-- ----------------------------------------------------------------------------
-- Scope: step 1 of docs/23_Implementation_Status.md §6 ("Supabase schema + RLS")
-- Specs: docs/04_Database.md, docs/05_Roles.md, docs/09_Visibility.md,
--        docs/RuleOfThisWev.md
--
-- Design notes
-- * Identity lives in auth.users (Supabase Auth). public.profiles is a 1:1
--   extension row created by a trigger, never by the browser.
-- * KYC data is isolated in public.profile_kyc so ordinary users can never
--   select another person's NID / passport / video metadata.
-- * The master registration lock is enforced at auth.users insert time, so
--   hiding the UI is not enough to bypass it (RuleOfThisWev.md).
-- * Visibility is evaluated by public.can_view_post(), which implements the
--   matrix in docs/09_Visibility.md §11–§13 and §27.
-- * Clients get column-level grants; counters, moderation flags and account
--   state can only be written by SECURITY DEFINER functions.
-- * Nothing is hard-deleted from the client. Deletion goes through
--   deletion_requests -> audit_snapshots (Trust-Draft) and a soft-deleted
--   profile. Purging auth.users is a later, audited service-role job.
--
-- Apply with:
--   psql "$DATABASE_URL" -f supabase/migrations/202611140001_initial_schema.sql
-- or, with the Supabase CLI linked to a project:
--   supabase db push
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. Enums (mirror src/types/index.ts, plus the account states required by
--    docs/000_ChatgptWithMePlanProjectOverview.md §3)
-- ----------------------------------------------------------------------------
create type public.user_role as enum ('admin', 'paid_student', 'user');

create type public.account_status as enum (
  'pending',
  'approved',
  'rejected',
  'suspended',
  'deletion_requested',
  'trust_draft'
);

create type public.post_visibility as enum (
  'public',
  'private',
  'admin_only',
  'paid_students',
  'users',
  'unlisted',
  'selected_users'
);

create type public.post_status as enum ('draft', 'published', 'archived');

create type public.comment_status as enum ('visible', 'hidden', 'removed');

create type public.notification_tone as enum ('info', 'success', 'warning', 'danger');

create type public.deletion_status as enum ('pending', 'approved', 'rejected');

-- ----------------------------------------------------------------------------
-- 2. Tables
-- ----------------------------------------------------------------------------

-- Public/community-facing account data. No KYC material here.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null,
  username text,
  avatar_url text,
  cover_photo_url text,
  bio text,
  phone text not null default '',
  country text,
  website text,
  role public.user_role not null default 'user',
  status public.account_status not null default 'pending',
  review_note text,
  approved_at timestamptz,
  approved_by uuid,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  created_by uuid default auth.uid(),
  updated_by uuid default auth.uid(),
  deleted_by uuid,
  constraint profiles_email_lowercase check (email = lower(email)),
  constraint profiles_full_name_not_blank check (length(btrim(full_name)) > 0)
);

comment on table public.profiles is
  'Community profile, 1:1 with auth.users. KYC lives in profile_kyc.';

-- Private identity material captured during registration (docs/RuleOfThisWev.md).
create table public.profile_kyc (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  nid_number text not null,
  passport_file_name text not null,
  video_file_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  updated_by uuid default auth.uid()
);

comment on table public.profile_kyc is
  'Admin + owner only. Never exposed to other members.';

-- The application the admin reviews. Kept separate from profiles so a
-- rejected application never becomes a usable account.
create table public.registration_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  full_name text not null,
  email text not null,
  phone text not null,
  nid_number text not null,
  passport_file_name text not null,
  video_file_name text not null,
  message text,
  status public.account_status not null default 'pending',
  review_note text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint registration_requests_email_lowercase check (email = lower(email)),
  constraint registration_requests_message_length check (message is null or length(message) <= 2000)
);

comment on table public.registration_requests is
  'KYC application queue. status is driven by admin RPCs, never by clients.';

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  slug text,
  content text not null,
  excerpt text,
  visibility public.post_visibility not null default 'public',
  status public.post_status not null default 'published',
  is_pinned boolean not null default false,
  is_featured boolean not null default false,
  allow_comments boolean not null default true,
  allow_reactions boolean not null default true,
  like_count integer not null default 0 check (like_count >= 0),
  comment_count integer not null default 0 check (comment_count >= 0),
  published_at timestamptz default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  created_by uuid default auth.uid(),
  updated_by uuid default auth.uid(),
  deleted_by uuid,
  audience_user_ids uuid[],
  scheduled_at timestamptz,
  expires_at timestamptz,
  constraint posts_title_not_blank check (length(btrim(title)) > 0),
  constraint posts_content_not_blank check (length(btrim(content)) > 0),
  constraint posts_pinned_only_when_published check (not is_pinned or status = 'published'),
  constraint posts_featured_only_when_published check (not is_featured or status = 'published')
);

comment on table public.posts is
  'Work-plan feed posts. Visibility rules live in can_view_post().';

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  parent_id uuid references public.comments (id) on delete cascade,
  content text not null,
  status public.comment_status not null default 'visible',
  is_edited boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  created_by uuid default auth.uid(),
  updated_by uuid default auth.uid(),
  deleted_by uuid,
  constraint comments_content_not_blank check (length(btrim(content)) > 0),
  constraint comments_content_length check (length(content) <= 5000)
);

create table public.likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  created_by uuid default auth.uid(),
  deleted_by uuid
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null default 'system',
  tone public.notification_tone not null default 'info',
  title text not null,
  body text not null,
  link text,
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.notifications is
  'Inserted by SECURITY DEFINER functions only; clients may only mark their own as read.';

create table public.deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null,
  status public.deletion_status not null default 'pending',
  reviewed_by uuid,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint deletion_requests_reason_length check (length(btrim(reason)) between 10 and 2000)
);

-- Trust-Draft: immutable denormalised copy of the account at deletion time.
-- Deliberately has no FK to profiles, so it survives the account purge.
create table public.audit_snapshots (
  id uuid primary key default gen_random_uuid(),
  deletion_request_id uuid unique references public.deletion_requests (id) on delete set null,
  user_id uuid not null,
  full_name text not null,
  email text not null,
  phone text,
  nid_number text,
  role public.user_role not null,
  reason text not null,
  snapshot jsonb not null,
  created_at timestamptz not null default now()
);

comment on table public.audit_snapshots is
  'Trust-Draft record. Admin-only read; written by admin_decide_deletion().';

-- Single-row platform settings, source of the master registration lock.
create table public.platform_settings (
  id boolean primary key default true,
  registration_open boolean not null default true,
  require_identity_verification boolean not null default true,
  require_admin_approval boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid,
  constraint platform_settings_single_row check (id)
);

create table public.admin_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid,
  action text not null,
  target_table text,
  target_id uuid,
  description text,
  created_at timestamptz not null default now()
);

comment on table public.admin_logs is
  'Append-only audit trail for every admin decision (RuleOfThisWev.md).';

-- Community-safe projection of a profile: no email, phone or moderation data.
-- security_invoker makes the underlying RLS + column grants apply to the view.
create view public.profile_cards
with (security_invoker = true) as
select
  id,
  full_name,
  username,
  avatar_url,
  cover_photo_url,
  bio,
  country,
  website,
  role,
  created_at
from public.profiles
where deleted_at is null
  and status = 'approved';

comment on view public.profile_cards is
  'Public member cards for the feed. Use my_profile()/admin_* RPCs for private fields.';

-- ----------------------------------------------------------------------------
-- 3. Indexes (docs/04_Database.md §Index Strategy)
-- ----------------------------------------------------------------------------
create unique index profiles_email_lower_key on public.profiles (lower(email));
create unique index profiles_username_lower_key on public.profiles (lower(username))
  where username is not null;
create index profiles_role_status_idx on public.profiles (role, status)
  where deleted_at is null;

create unique index registration_requests_email_lower_key
  on public.registration_requests (lower(email));
create index registration_requests_status_idx
  on public.registration_requests (status, created_at);
create index registration_requests_user_idx on public.registration_requests (user_id);

create index posts_feed_idx on public.posts (created_at desc)
  where deleted_at is null and status = 'published';
create index posts_author_idx on public.posts (author_id, created_at desc)
  where deleted_at is null;
create index posts_visibility_idx on public.posts (visibility)
  where deleted_at is null;
create index posts_scheduled_idx on public.posts (scheduled_at)
  where scheduled_at is not null and deleted_at is null;
create index posts_expires_idx on public.posts (expires_at)
  where expires_at is not null and deleted_at is null;
create index posts_audience_gin_idx on public.posts using gin (audience_user_ids)
  where audience_user_ids is not null and deleted_at is null;

create index comments_post_idx on public.comments (post_id, created_at)
  where deleted_at is null;
create index comments_parent_idx on public.comments (parent_id)
  where parent_id is not null;

create unique index likes_post_user_key on public.likes (post_id, user_id)
  where deleted_at is null;
create index likes_post_idx on public.likes (post_id)
  where deleted_at is null;

create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id)
  where is_read = false;

create unique index deletion_requests_one_pending_idx
  on public.deletion_requests (user_id) where status = 'pending';
create index deletion_requests_status_idx
  on public.deletion_requests (status, created_at);
create index audit_snapshots_user_idx on public.audit_snapshots (user_id);
create index admin_logs_admin_idx on public.admin_logs (admin_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 4. Helper functions
-- ----------------------------------------------------------------------------
-- Stamps updated_at/updated_by/deleted_by from the JWT, so clients never have to
-- (and never get to) claim an audit identity. System writes (counters) opt out
-- with the btl.system_update flag to avoid faking author activity.
create or replace function public.set_audit_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- Read optional columns through jsonb: not every audited table has
  -- deleted_at/deleted_by, and `new.<missing column>` raises at runtime.
  v_new jsonb := to_jsonb(new);
  v_old jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else '{}'::jsonb end;
begin
  if current_setting('btl.system_update', true) = 'on' then
    return new;
  end if;

  new.updated_at := now();

  if v_new ? 'updated_by' then
    new.updated_by := coalesce(auth.uid(), new.updated_by);
  end if;

  if v_new ? 'deleted_at'
     and v_new ->> 'deleted_at' is not null
     and v_old ->> 'deleted_at' is null
  then
    if v_new ? 'deleted_by' then
      new.deleted_by := coalesce(auth.uid(), new.deleted_by);
    end if;
  end if;

  return new;
end;
$$;

-- JWT role, tolerant of both the legacy single-claim and the JSON claims form.
create or replace function public.jwt_role()
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_role text;
begin
  v_role := nullif(current_setting('request.jwt.claim.role', true), '');
  if v_role is null then
    begin
      v_role := nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role';
    exception
      when others then
        v_role := null;
    end;
  end if;
  return v_role;
end;
$$;

create or replace function public.current_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = auth.uid()
    and p.deleted_at is null
$$;

create or replace function public.current_status()
returns public.account_status
language sql
stable
security definer
set search_path = ''
as $$
  select p.status
  from public.profiles p
  where p.id = auth.uid()
    and p.deleted_at is null
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_role() = 'admin', false)
$$;

create or replace function public.is_approved()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_status() = 'approved', false)
$$;

create or replace function public.registration_open()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select s.registration_open from public.platform_settings s where s.id),
    false
  )
$$;

-- Visibility matrix: docs/09_Visibility.md §11–§13, §27, §33.
-- Author always sees their own row; admin sees everything; private posts are
-- visible only to the author's own role; audience posts only to that role.
-- §33 Unlisted: any signed-in user holding the link (feed/search filtering is
-- an application-layer concern). §33 Scheduled/Temporary: hidden until the
-- start / after the end for non-author/non-admin viewers. §33 Selected Users:
-- explicit allow-list `audience_user_ids` overrides the base enum matrix.
create or replace function public.can_view_post(
  p_author_id uuid,
  p_visibility public.post_visibility,
  p_status public.post_status,
  p_scheduled_at timestamptz default null,
  p_expires_at timestamptz default null,
  p_audience_user_ids uuid[] default null
)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_role public.user_role;
  v_author_role public.user_role;
begin
  if v_uid is null then
    return false;
  end if;

  if p_author_id = v_uid then
    return true;
  end if;

  if p_status <> 'published' then
    return false;
  end if;

  if not public.is_approved() then
    return false;
  end if;

  v_role := public.current_role();

  if v_role = 'admin' then
    return true;
  end if;

  if p_scheduled_at is not null and p_scheduled_at > now() then
    return false;
  end if;

  if p_expires_at is not null and p_expires_at <= now() then
    return false;
  end if;

  if p_audience_user_ids is not null and cardinality(p_audience_user_ids) > 0 then
    if v_uid = any (p_audience_user_ids) then
      return true;
    end if;
    return false;
  end if;

  select p.role into v_author_role
  from public.profiles p
  where p.id = p_author_id
    and p.status = 'approved'
    and p.deleted_at is null;

  if v_author_role is null then
    return false;
  end if;

  case p_visibility
    when 'public' then
      return true;
    when 'private' then
      return v_author_role = v_role;
    when 'admin_only' then
      return false;
    when 'paid_students' then
      return v_role = 'paid_student';
    when 'users' then
      return v_role = 'user';
    when 'unlisted' then
      return true;
    when 'selected_users' then
      return false;
  end case;

  return false;
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. Integrity triggers
-- ----------------------------------------------------------------------------

-- A reply must point at a comment on the same post.
create or replace function public.validate_comment_parent()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.parent_id is not null then
    if new.parent_id = new.id then
      raise exception 'A comment cannot reply to itself' using errcode = '23514';
    end if;

    if not exists (
      select 1
      from public.comments c
      where c.id = new.parent_id
        and c.post_id = new.post_id
        and c.deleted_at is null
    ) then
      raise exception 'Parent comment does not belong to this post'
        using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

-- Keep posts.like_count accurate without letting clients write the counter.
-- Like rows cannot be moved (guard_like_update), so one post id is enough.
create or replace function public.sync_post_like_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_post uuid;
  v_delta integer := 0;
begin
  if tg_op = 'INSERT' then
    v_post := new.post_id;
    v_delta := case when new.deleted_at is null then 1 else 0 end;
  elsif tg_op = 'DELETE' then
    v_post := old.post_id;
    v_delta := case when old.deleted_at is null then -1 else 0 end;
  else
    v_post := new.post_id;
    v_delta := (case when new.deleted_at is null then 1 else 0 end)
             - (case when old.deleted_at is null then 1 else 0 end);
  end if;

  if v_delta <> 0 then
    perform set_config('btl.system_update', 'on', true);
    update public.posts
       set like_count = greatest(like_count + v_delta, 0)
     where id = v_post;
    perform set_config('btl.system_update', 'off', true);
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

-- Keep posts.comment_count accurate; counts only visible, non-deleted comments.
-- Comments cannot be moved between posts (guard_comment_update).
create or replace function public.sync_post_comment_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_post uuid;
  v_delta integer := 0;
begin
  if tg_op = 'INSERT' then
    v_post := new.post_id;
    v_delta := case
      when new.status = 'visible' and new.deleted_at is null then 1
      else 0
    end;
  elsif tg_op = 'DELETE' then
    v_post := old.post_id;
    v_delta := case
      when old.status = 'visible' and old.deleted_at is null then -1
      else 0
    end;
  else
    v_post := new.post_id;
    v_delta :=
      (case when new.status = 'visible' and new.deleted_at is null then 1 else 0 end)
      - (case when old.status = 'visible' and old.deleted_at is null then 1 else 0 end);
  end if;

  if v_delta <> 0 then
    perform set_config('btl.system_update', 'on', true);
    update public.posts
       set comment_count = greatest(comment_count + v_delta, 0)
     where id = v_post;
    perform set_config('btl.system_update', 'off', true);
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

-- Defence in depth: even if a column grant is broadened later, a non-admin
-- cannot promote themselves or change verification state directly.
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Direct database sessions (SQL editor, migrations) are trusted maintenance.
  if session_user in ('postgres', 'supabase_admin') then
    return new;
  end if;

  -- Set by trusted SECURITY DEFINER functions (e.g. request_account_deletion).
  if current_setting('btl.allow_profile_status_change', true) = 'on' then
    return new;
  end if;

  if public.is_admin() then
    return new;
  end if;

  if new.role is distinct from old.role
     or new.status is distinct from old.status
     or new.email is distinct from old.email
     or new.approved_at is distinct from old.approved_at
     or new.approved_by is distinct from old.approved_by
     or new.review_note is distinct from old.review_note
     or new.deleted_at is distinct from old.deleted_at
     or new.deleted_by is distinct from old.deleted_by
     or new.created_at is distinct from old.created_at
  then
    raise exception 'Only an admin can change protected profile fields'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create or replace function public.guard_comment_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_admin() then
    return new;
  end if;

  if new.post_id is distinct from old.post_id
     or new.author_id is distinct from old.author_id
     or new.parent_id is distinct from old.parent_id
     or new.status is distinct from old.status
     or new.created_at is distinct from old.created_at
  then
    raise exception 'Only an admin can change comment ownership or moderation state'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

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

  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 6. Auth triggers (registration lock + profile bootstrap)
-- ----------------------------------------------------------------------------

-- Server-side master lock. UI hiding alone must never be enough
-- (RuleOfThisWev.md: "The registration lock must be enforced server-side").
create or replace function public.enforce_registration_lock()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Service-role callers (admin tooling, migrations, seeding) may bypass.
  if public.jwt_role() = 'service_role'
     or session_user in ('postgres', 'supabase_admin')
  then
    return new;
  end if;

  if not public.registration_open() then
    raise exception 'Registration is currently closed'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_phone text;
begin
  v_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, 'user'), '@', 1)
  );
  v_phone := coalesce(new.raw_user_meta_data ->> 'phone', '');

  insert into public.profiles (id, email, full_name, phone, role, status)
  values (new.id, lower(new.email), v_name, v_phone, 'user', 'pending')
  on conflict (id) do nothing;

  insert into public.notifications (user_id, type, tone, title, body)
  select p.id,
         'registration',
         'warning',
         'New account awaiting review',
         v_name || ' created an account and needs identity review.'
  from public.profiles p
  where p.role = 'admin'
    and p.deleted_at is null;

  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 7. Admin / account RPCs (SECURITY DEFINER, admin-checked)
-- ----------------------------------------------------------------------------
create or replace function public.admin_set_registration_open(p_open boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_previous boolean;
begin
  if not public.is_admin() then
    raise exception 'Admin only' using errcode = '42501';
  end if;

  select registration_open into v_previous
  from public.platform_settings
  where id;

  update public.platform_settings
     set registration_open = p_open,
         updated_at = now(),
         updated_by = v_uid
   where id;

  insert into public.admin_logs (admin_id, action, target_table, description)
  values (
    v_uid,
    'set_registration_open',
    'platform_settings',
    'registration_open: ' || coalesce(v_previous::text, '?') || ' -> ' || p_open::text
  );
end;
$$;

create or replace function public.admin_decide_registration(
  p_request_id uuid,
  p_approve boolean,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_request public.registration_requests%rowtype;
  v_profile public.profiles%rowtype;
  v_status public.account_status;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if not public.is_admin() then
    raise exception 'Admin only' using errcode = '42501';
  end if;

  select * into v_request
  from public.registration_requests
  where id = p_request_id
    and deleted_at is null
  for update;

  if not found then
    raise exception 'Registration request not found' using errcode = 'P0002';
  end if;

  if v_request.status <> 'pending' then
    raise exception 'This request has already been decided' using errcode = '23514';
  end if;

  v_status := case
    when p_approve then 'approved'::public.account_status
    else 'rejected'::public.account_status
  end;

  update public.registration_requests
     set status = v_status,
         review_note = v_note,
         reviewed_by = v_uid,
         reviewed_at = now(),
         updated_at = now()
   where id = p_request_id;

  select * into v_profile
  from public.profiles p
  where (v_request.user_id is not null and p.id = v_request.user_id)
     or lower(p.email) = lower(v_request.email)
  order by (v_request.user_id is not null and p.id = v_request.user_id) desc
  limit 1;

  if v_profile.id is not null then
    update public.profiles
       set status = v_status,
           review_note = v_note,
           approved_at = case when p_approve then now() else null end,
           approved_by = case when p_approve then v_uid else null end,
           updated_at = now(),
           updated_by = v_uid
     where id = v_profile.id;

    insert into public.notifications (user_id, type, tone, title, body)
    values (
      v_profile.id,
      'account',
      case
        when p_approve then 'success'::public.notification_tone
        else 'danger'::public.notification_tone
      end,
      case when p_approve then 'Account approved' else 'Application rejected' end,
      case
        when p_approve then 'Your identity verification is complete. You can use the feed now.'
        else coalesce(v_note, 'Your application was not approved.')
      end
    );
  end if;

  insert into public.admin_logs (admin_id, action, target_table, target_id, description)
  values (
    v_uid,
    case when p_approve then 'approve_registration' else 'reject_registration' end,
    'registration_requests',
    p_request_id,
    v_note
  );
end;
$$;

create or replace function public.request_account_deletion(p_reason text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_reason text := btrim(coalesce(p_reason, ''));
  v_request_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not public.is_approved() then
    raise exception 'Only approved accounts can request deletion' using errcode = '42501';
  end if;

  if length(v_reason) < 10 then
    raise exception 'Please provide a reason of at least 10 characters' using errcode = '23514';
  end if;

  insert into public.deletion_requests (user_id, reason)
  values (v_uid, v_reason)
  returning id into v_request_id;

  -- Trusted status transition: guard_profile_update honours this flag.
  perform set_config('btl.allow_profile_status_change', 'on', true);
  update public.profiles
     set status = 'deletion_requested',
         updated_at = now(),
         updated_by = v_uid
   where id = v_uid;
  perform set_config('btl.allow_profile_status_change', 'off', true);

  insert into public.notifications (user_id, type, tone, title, body)
  select p.id,
         'deletion',
         'warning',
         'Account deletion request',
         v_reason
  from public.profiles p
  where p.role = 'admin'
    and p.deleted_at is null;

  return v_request_id;
end;
$$;

create or replace function public.admin_decide_deletion(
  p_request_id uuid,
  p_approve boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_request public.deletion_requests%rowtype;
  v_profile public.profiles%rowtype;
  v_kyc public.profile_kyc%rowtype;
  v_kyc_json jsonb;
begin
  if not public.is_admin() then
    raise exception 'Admin only' using errcode = '42501';
  end if;

  select * into v_request
  from public.deletion_requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'Deletion request not found' using errcode = 'P0002';
  end if;

  if v_request.status <> 'pending' then
    raise exception 'This request has already been decided' using errcode = '23514';
  end if;

  select * into v_profile
  from public.profiles
  where id = v_request.user_id;

  if not p_approve then
    update public.deletion_requests
       set status = 'rejected',
           reviewed_by = v_uid,
           decided_at = now(),
           updated_at = now()
     where id = p_request_id;

    update public.profiles
       set status = 'approved',
           updated_at = now(),
           updated_by = v_uid
     where id = v_request.user_id;

    insert into public.notifications (user_id, type, tone, title, body)
    values (
      v_request.user_id,
      'deletion',
      'info',
      'Deletion request declined',
      'Your account remains active.'
    );

    insert into public.admin_logs (admin_id, action, target_table, target_id)
    values (v_uid, 'reject_deletion', 'deletion_requests', p_request_id);

    return;
  end if;

  -- Trust-Draft snapshot must be written before anything is hidden.
  if v_profile.id is not null then
    select * into v_kyc
    from public.profile_kyc
    where profile_id = v_profile.id;

    select to_jsonb(v_kyc) into v_kyc_json;

    insert into public.audit_snapshots (
      deletion_request_id,
      user_id,
      full_name,
      email,
      phone,
      nid_number,
      role,
      reason,
      snapshot
    )
    values (
      v_request.id,
      v_profile.id,
      v_profile.full_name,
      v_profile.email,
      v_profile.phone,
      v_kyc.nid_number,
      v_profile.role,
      v_request.reason,
      jsonb_build_object(
        'profile', to_jsonb(v_profile),
        'kyc', coalesce(v_kyc_json, 'null'::jsonb),
        'deletion_request', to_jsonb(v_request)
      )
    );

    -- Hide owned content; rows are kept for the audit trail.
    update public.posts
       set deleted_at = now(),
           deleted_by = v_uid,
           updated_at = now()
     where author_id = v_profile.id
       and deleted_at is null;

    update public.comments
       set deleted_at = now(),
           deleted_by = v_uid,
           updated_at = now()
     where author_id = v_profile.id
       and deleted_at is null;

    update public.profiles
       set status = 'trust_draft',
           deleted_at = now(),
           deleted_by = v_uid,
           updated_at = now()
     where id = v_profile.id;
  end if;

  update public.deletion_requests
     set status = 'approved',
         reviewed_by = v_uid,
         decided_at = now(),
         updated_at = now()
   where id = p_request_id;

  insert into public.admin_logs (admin_id, action, target_table, target_id, description)
  values (
    v_uid,
    'approve_deletion',
    'deletion_requests',
    p_request_id,
    'Trust-Draft snapshot retained; account soft-deleted.'
  );
end;
$$;

-- Read RPCs: the base profile table does not grant email/phone to ordinary
-- members, so the owner and admin fetch the full row through these.
create or replace function public.my_profile()
returns setof public.profiles
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  return query
    select p.*
    from public.profiles p
    where p.id = auth.uid();
end;
$$;

create or replace function public.admin_profile_detail(p_user_id uuid)
returns setof public.profiles
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin only' using errcode = '42501';
  end if;

  return query
    select p.*
    from public.profiles p
    where p.id = p_user_id;
end;
$$;

create or replace function public.admin_profile_kyc(p_user_id uuid)
returns setof public.profile_kyc
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin only' using errcode = '42501';
  end if;

  return query
    select k.*
    from public.profile_kyc k
    where k.profile_id = p_user_id;
end;
$$;

-- ----------------------------------------------------------------------------
-- 8. Triggers
-- ----------------------------------------------------------------------------
create trigger profiles_set_audit_fields
  before update on public.profiles
  for each row execute function public.set_audit_fields();

create trigger profiles_guard_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

create trigger profile_kyc_set_audit_fields
  before update on public.profile_kyc
  for each row execute function public.set_audit_fields();

create trigger registration_requests_set_audit_fields
  before update on public.registration_requests
  for each row execute function public.set_audit_fields();

create trigger posts_set_audit_fields
  before update on public.posts
  for each row execute function public.set_audit_fields();

create trigger comments_set_audit_fields
  before update on public.comments
  for each row execute function public.set_audit_fields();

create trigger comments_validate_parent
  before insert or update of parent_id, post_id on public.comments
  for each row execute function public.validate_comment_parent();

create trigger comments_guard_update
  before update on public.comments
  for each row execute function public.guard_comment_update();

create trigger comments_sync_count
  after insert or update or delete on public.comments
  for each row execute function public.sync_post_comment_count();

create trigger likes_set_audit_fields
  before update on public.likes
  for each row execute function public.set_audit_fields();

create trigger likes_guard_update
  before update on public.likes
  for each row execute function public.guard_like_update();

create trigger likes_sync_count
  after insert or update or delete on public.likes
  for each row execute function public.sync_post_like_count();

create trigger notifications_set_audit_fields
  before update on public.notifications
  for each row execute function public.set_audit_fields();

create trigger deletion_requests_set_audit_fields
  before update on public.deletion_requests
  for each row execute function public.set_audit_fields();

create trigger platform_settings_set_audit_fields
  before update on public.platform_settings
  for each row execute function public.set_audit_fields();

create trigger on_auth_user_lock_registration
  before insert on auth.users
  for each row execute function public.enforce_registration_lock();

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 9. Seed: the lock exists from day one, matching the demo default.
-- ----------------------------------------------------------------------------
insert into public.platform_settings (id, registration_open)
values (true, true)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 10. Row Level Security
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.profile_kyc enable row level security;
alter table public.registration_requests enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;
alter table public.notifications enable row level security;
alter table public.deletion_requests enable row level security;
alter table public.audit_snapshots enable row level security;
alter table public.platform_settings enable row level security;
alter table public.admin_logs enable row level security;

-- profiles: own row, approved community members, admin audit.
create policy profiles_select_own_or_admin
  on public.profiles for select
  to authenticated
  using (
    (id = (select auth.uid()) and deleted_at is null)
    or public.is_admin()
  );

create policy profiles_select_community
  on public.profiles for select
  to authenticated
  using (
    public.is_approved()
    and status = 'approved'
    and deleted_at is null
  );

create policy profiles_update_own
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()) and deleted_at is null)
  with check (id = (select auth.uid()));

create policy profiles_update_admin
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy profiles_insert_admin
  on public.profiles for insert
  to authenticated
  with check (public.is_admin());

-- profile_kyc: owner can submit/read; admin can audit. Nobody else.
create policy profile_kyc_select_own_or_admin
  on public.profile_kyc for select
  to authenticated
  using (profile_id = (select auth.uid()) or public.is_admin());

create policy profile_kyc_insert_own_pending
  on public.profile_kyc for insert
  to authenticated
  with check (
    profile_id = (select auth.uid())
    and public.current_status() = 'pending'
  );

create policy profile_kyc_insert_admin
  on public.profile_kyc for insert
  to authenticated
  with check (public.is_admin());

create policy profile_kyc_update_own_pending
  on public.profile_kyc for update
  to authenticated
  using (
    profile_id = (select auth.uid())
    and public.current_status() = 'pending'
  )
  with check (profile_id = (select auth.uid()));

create policy profile_kyc_update_admin
  on public.profile_kyc for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- registration_requests: public application only while the lock is open.
create policy registration_requests_insert_open
  on public.registration_requests for insert
  to anon, authenticated
  with check (
    public.registration_open()
    and status = 'pending'
    and (user_id is null or user_id = (select auth.uid()))
  );

create policy registration_requests_select_admin
  on public.registration_requests for select
  to authenticated
  using (public.is_admin());

create policy registration_requests_select_own
  on public.registration_requests for select
  to authenticated
  using (user_id = (select auth.uid()));

-- posts: visibility matrix + author/admin.
create policy posts_select_visible
  on public.posts for select
  to authenticated
  using (
    deleted_at is null
    and public.can_view_post(author_id, visibility, status, scheduled_at, expires_at, audience_user_ids)
  );

create policy posts_select_admin
  on public.posts for select
  to authenticated
  using (public.is_admin());

create policy posts_insert_own
  on public.posts for insert
  to authenticated
  with check (
    author_id = (select auth.uid())
    and public.is_approved()
    and deleted_at is null
    and (visibility not in ('admin_only', 'paid_students', 'users') or public.is_admin())
    and (not is_pinned or public.is_admin())
    and (not is_featured or public.is_admin())
  );

create policy posts_update_own
  on public.posts for update
  to authenticated
  using (author_id = (select auth.uid()) and deleted_at is null)
  with check (
    author_id = (select auth.uid())
    and (visibility not in ('admin_only', 'paid_students', 'users') or public.is_admin())
  );

create policy posts_update_admin
  on public.posts for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- comments: readable/writable only where the parent post is readable.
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

create policy comments_select_admin
  on public.comments for select
  to authenticated
  using (public.is_admin());

create policy comments_insert_own
  on public.comments for insert
  to authenticated
  with check (
    author_id = (select auth.uid())
    and public.is_approved()
    and deleted_at is null
    and status = 'visible'
    and exists (
      select 1
      from public.posts p
      where p.id = comments.post_id
        and p.deleted_at is null
        and p.allow_comments
        and public.can_view_post(p.author_id, p.visibility, p.status, p.scheduled_at, p.expires_at, p.audience_user_ids)
    )
  );

create policy comments_update_own
  on public.comments for update
  to authenticated
  using (author_id = (select auth.uid()) and deleted_at is null)
  with check (author_id = (select auth.uid()));

create policy comments_update_admin
  on public.comments for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- likes: one active like per user/post, only on readable posts.
create policy likes_select_visible
  on public.likes for select
  to authenticated
  using (
    deleted_at is null
    and exists (
      select 1
      from public.posts p
      where p.id = likes.post_id
        and p.deleted_at is null
        and public.can_view_post(p.author_id, p.visibility, p.status, p.scheduled_at, p.expires_at, p.audience_user_ids)
    )
  );

create policy likes_select_admin
  on public.likes for select
  to authenticated
  using (public.is_admin());

create policy likes_insert_own
  on public.likes for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and public.is_approved()
    and deleted_at is null
    and exists (
      select 1
      from public.posts p
      where p.id = likes.post_id
        and p.deleted_at is null
        and p.allow_reactions
        and public.can_view_post(p.author_id, p.visibility, p.status, p.scheduled_at, p.expires_at, p.audience_user_ids)
    )
  );

create policy likes_update_own
  on public.likes for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- notifications: the owner (and admin audit view) only. No client inserts.
create policy notifications_select_own_or_admin
  on public.notifications for select
  to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

create policy notifications_update_own
  on public.notifications for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- deletion_requests: owner submits, admin decides.
create policy deletion_requests_insert_own
  on public.deletion_requests for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and public.is_approved()
    and status = 'pending'
  );

create policy deletion_requests_select_own_or_admin
  on public.deletion_requests for select
  to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- audit_snapshots: admin only, append-only via definer RPC.
create policy audit_snapshots_select_admin
  on public.audit_snapshots for select
  to authenticated
  using (public.is_admin());

-- platform_settings: everyone may read the lock flag; only RPC may write.
create policy platform_settings_select_all
  on public.platform_settings for select
  to anon, authenticated
  using (true);

-- admin_logs: admin read only, append-only via definer RPC.
create policy admin_logs_select_admin
  on public.admin_logs for select
  to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- 11. Privileges (RLS filters rows; grants limit columns)
-- ----------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;

grant usage on schema public to anon, authenticated;

grant select on public.platform_settings to anon, authenticated;
grant insert (
  user_id, full_name, email, phone, nid_number,
  passport_file_name, video_file_name, message
) on public.registration_requests to anon, authenticated;

-- No email/phone/moderation columns here; my_profile() and admin_* RPCs
-- return the full row only to the owner or an admin.
grant select (
  id, full_name, username, avatar_url, cover_photo_url, bio, country,
  website, role, status, created_at, updated_at, deleted_at
) on public.profiles to authenticated;
grant update (
  full_name, username, avatar_url, cover_photo_url, bio, phone,
  country, website
) on public.profiles to authenticated;

grant select on public.profile_cards to authenticated;

grant select (
  profile_id, nid_number, passport_file_name, video_file_name,
  created_at, updated_at
) on public.profile_kyc to authenticated;
grant insert (
  profile_id, nid_number, passport_file_name, video_file_name
) on public.profile_kyc to authenticated;
grant update (
  nid_number, passport_file_name, video_file_name
) on public.profile_kyc to authenticated;

grant select on public.posts to authenticated;
grant insert (
  author_id, title, slug, content, excerpt, visibility, status,
  allow_comments, allow_reactions
) on public.posts to authenticated;
grant update (
  title, slug, content, excerpt, visibility, status,
  allow_comments, allow_reactions, deleted_at
) on public.posts to authenticated;

grant select on public.comments to authenticated;
grant insert (post_id, author_id, parent_id, content) on public.comments to authenticated;
grant update (content, is_edited, deleted_at) on public.comments to authenticated;

grant select on public.likes to authenticated;
grant insert (post_id, user_id) on public.likes to authenticated;
grant update (deleted_at) on public.likes to authenticated;

grant select on public.notifications to authenticated;
grant update (is_read, read_at) on public.notifications to authenticated;

grant select on public.deletion_requests to authenticated;
grant insert (user_id, reason) on public.deletion_requests to authenticated;

grant select on public.audit_snapshots to authenticated;
grant select on public.admin_logs to authenticated;

-- Helper functions are called from RLS policies.
grant execute on function public.current_role() to authenticated;
grant execute on function public.current_status() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_approved() to authenticated;
grant execute on function public.can_view_post(
  uuid, public.post_visibility, public.post_status,
  timestamptz, timestamptz, uuid[]
) to authenticated;
grant execute on function public.registration_open() to anon, authenticated;

-- Public RPCs.
revoke execute on function public.request_account_deletion(text)
  from public, anon, authenticated;
grant execute on function public.request_account_deletion(text) to authenticated;

revoke execute on function public.my_profile()
  from public, anon, authenticated;
grant execute on function public.my_profile() to authenticated;

revoke execute on function public.admin_profile_detail(uuid)
  from public, anon, authenticated;
grant execute on function public.admin_profile_detail(uuid) to authenticated;

revoke execute on function public.admin_profile_kyc(uuid)
  from public, anon, authenticated;
grant execute on function public.admin_profile_kyc(uuid) to authenticated;

revoke execute on function public.admin_set_registration_open(boolean)
  from public, anon, authenticated;
grant execute on function public.admin_set_registration_open(boolean) to authenticated;

revoke execute on function public.admin_decide_registration(uuid, boolean, text)
  from public, anon, authenticated;
grant execute on function public.admin_decide_registration(uuid, boolean, text)
  to authenticated;

revoke execute on function public.admin_decide_deletion(uuid, boolean)
  from public, anon, authenticated;
grant execute on function public.admin_decide_deletion(uuid, boolean) to authenticated;

-- Trigger-only functions must not be callable through PostgREST.
revoke execute on function public.enforce_registration_lock() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.guard_profile_update() from public, anon, authenticated;
revoke execute on function public.guard_comment_update() from public, anon, authenticated;
revoke execute on function public.guard_like_update() from public, anon, authenticated;
revoke execute on function public.validate_comment_parent() from public, anon, authenticated;
revoke execute on function public.sync_post_like_count() from public, anon, authenticated;
revoke execute on function public.sync_post_comment_count() from public, anon, authenticated;
revoke execute on function public.set_audit_fields() from public, anon, authenticated;

commit;

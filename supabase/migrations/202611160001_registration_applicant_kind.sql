-- ============================================================================
-- 2026-11-16 · Registration: "Who are you?" (তুমি কে?) fields + BTLDIT batch
-- registry. Mirrors the demo build's registration update (v0.3.x).
--
-- Scope:
--   • public.batches                 — BTLDIT batch registry (Batch 1, Batch 2
--                                      seeded). Readable pre-auth so the public
--                                      registration form can render the dropdown;
--                                      writable by admins only (CMS & Settings).
--   • public.registration_requests   — applicant_kind / batch_name / team_role
--   • public.profiles                — same three columns, copied over on approval
--                                      via admin_decide_registration()
--
-- Snapshot policy: applications store the batch NAME (not an FK). The registry
-- can be renamed/deleted at any time without orphaning historical records —
-- exactly the contract the demo build implements in localStorage.
--
-- This migration is unapplied by design (live rollout = v1.1); the demo build
-- persists to localStorage. Verified with libpg-query (verify-sql) and PGlite
-- (test-schema).
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. BTLDIT batch registry
-- ---------------------------------------------------------------------------

create table public.batches (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now(),
  constraint batches_name_length check (length(btrim(name)) between 2 and 40)
);

comment on table public.batches is
  'BTLDIT batch registry — feeds the registration "কোন ব্যাচের স্টুডেন্ট?" dropdown. Admin-managed via CMS & Settings.';

insert into public.batches (name) values ('Batch 1'), ('Batch 2')
on conflict (name) do nothing;

alter table public.batches enable row level security;

-- The public (pre-auth) registration form reads this list.
create policy batches_select_all
  on public.batches for select
  to anon, authenticated
  using (true);

create policy batches_insert_admin
  on public.batches for insert
  to authenticated
  with check (public.is_admin());

create policy batches_update_admin
  on public.batches for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy batches_delete_admin
  on public.batches for delete
  to authenticated
  using (public.is_admin());

grant select on public.batches to anon, authenticated;
grant insert, update, delete on public.batches to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Registration application + profile: "who are you?" columns
-- ---------------------------------------------------------------------------

alter table public.registration_requests
  add column if not exists applicant_kind text,
  add column if not exists batch_name text,
  add column if not exists team_role text;

alter table public.registration_requests
  add constraint registration_requests_applicant_kind_check
    check (applicant_kind is null or applicant_kind in ('btldit_student', 'btldit_team', 'external')),
  add constraint registration_requests_team_role_check
    check (team_role is null or team_role in ('mentor', 'teacher', 'support_mentor'));

alter table public.profiles
  add column if not exists applicant_kind text,
  add column if not exists batch_name text,
  add column if not exists team_role text;

alter table public.profiles
  add constraint profiles_applicant_kind_check
    check (applicant_kind is null or applicant_kind in ('btldit_student', 'btldit_team', 'external')),
  add constraint profiles_team_role_check
    check (team_role is null or team_role in ('mentor', 'teacher', 'support_mentor'));

-- Public registration may now write the three new fields as well.
grant insert (
  applicant_kind, batch_name, team_role
) on public.registration_requests to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Approval copies the applicant's "who are you?" answers onto the profile,
--    keeping the demo contract: approved user records carry the same fields.
-- ---------------------------------------------------------------------------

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
           applicant_kind = v_request.applicant_kind,
           batch_name = v_request.batch_name,
           team_role = v_request.team_role,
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
    case when p_approve then 'Registration request approved' else 'Registration request rejected' end
  );
end;
$$;

comment on function public.admin_decide_registration(uuid, boolean, text) is
  'Approve/reject a registration request. Approval also copies applicant_kind/batch_name/team_role into the profile.';

commit;

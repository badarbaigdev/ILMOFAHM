-- Staff leave applications (teachers & school staff → school admins).

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.can_apply_school_staff_leave(p_school_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.school_memberships as m
    where m.school_id = p_school_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and m.role in ('teacher', 'staff')
  );
$$;

comment on function public.can_apply_school_staff_leave(uuid) is
  'True when the caller is an active teacher or staff member at the school.';

revoke all on function public.can_apply_school_staff_leave(uuid) from public;
grant execute on function public.can_apply_school_staff_leave(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- school_staff_leave_requests
-- ---------------------------------------------------------------------------

create table if not exists public.school_staff_leave_requests (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null
    references public.schools (id)
    on delete cascade,
  applicant_membership_id uuid not null
    references public.school_memberships (id)
    on delete restrict,
  start_date date not null,
  end_date date not null,
  reason text not null,
  status text not null default 'pending',
  review_note text,
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint school_staff_leave_end_on_or_after_start check (end_date >= start_date),
  constraint school_staff_leave_reason_len check (char_length(reason) between 3 and 500),
  constraint school_staff_leave_status_valid check (
    status in ('pending', 'approved', 'rejected', 'cancelled')
  ),
  constraint school_staff_leave_review_note_len check (
    review_note is null or char_length(review_note) <= 500
  )
);

create index if not exists school_staff_leave_school_status_idx
  on public.school_staff_leave_requests (school_id, status, start_date);

create index if not exists school_staff_leave_applicant_idx
  on public.school_staff_leave_requests (applicant_membership_id, created_at desc);

alter table public.school_staff_leave_requests enable row level security;

revoke all on table public.school_staff_leave_requests from public, anon;
grant select on table public.school_staff_leave_requests to authenticated;

create policy school_staff_leave_select_manager
on public.school_staff_leave_requests
for select
to authenticated
using (public.is_school_manager(school_id));

create policy school_staff_leave_select_own
on public.school_staff_leave_requests
for select
to authenticated
using (
  exists (
    select 1
    from public.school_memberships as m
    where m.id = school_staff_leave_requests.applicant_membership_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
  )
);

-- ---------------------------------------------------------------------------
-- apply_school_staff_leave
-- ---------------------------------------------------------------------------

create or replace function public.apply_school_staff_leave(
  p_school_id uuid,
  p_start_date date,
  p_end_date date,
  p_reason text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_membership_id uuid;
  v_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_school_id is null or p_start_date is null or p_end_date is null then
    raise exception 'School and dates are required' using errcode = '22023';
  end if;
  if p_end_date < p_start_date then
    raise exception 'End date must be on or after start date' using errcode = '22023';
  end if;
  if nullif(trim(p_reason), '') is null or char_length(trim(p_reason)) < 3 then
    raise exception 'Please provide a short reason for leave' using errcode = '22023';
  end if;
  if not public.school_supports_school_workflows(p_school_id) then
    raise exception 'School workflows are not enabled for this institution'
      using errcode = '22023';
  end if;
  if not public.can_apply_school_staff_leave(p_school_id) then
    raise exception 'Only teachers and staff can apply for leave' using errcode = '42501';
  end if;

  select m.id
  into v_membership_id
  from public.school_memberships as m
  where m.school_id = p_school_id
    and m.user_id = v_user_id
    and m.status = 'active'
    and m.role in ('teacher', 'staff')
  limit 1;

  if v_membership_id is null then
    raise exception 'Active membership not found' using errcode = '42501';
  end if;

  insert into public.school_staff_leave_requests (
    school_id,
    applicant_membership_id,
    start_date,
    end_date,
    reason,
    status
  )
  values (
    p_school_id,
    v_membership_id,
    p_start_date,
    p_end_date,
    trim(p_reason),
    'pending'
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.apply_school_staff_leave(uuid, date, date, text)
  from public;
grant execute on function public.apply_school_staff_leave(uuid, date, date, text)
  to authenticated;

-- ---------------------------------------------------------------------------
-- decide_school_staff_leave
-- ---------------------------------------------------------------------------

create or replace function public.decide_school_staff_leave(
  p_request_id uuid,
  p_decision text,
  p_review_note text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_school_id uuid;
  v_status text;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_request_id is null or p_decision is null then
    raise exception 'Request and decision are required' using errcode = '22023';
  end if;
  if p_decision not in ('approved', 'rejected') then
    raise exception 'Decision must be approved or rejected' using errcode = '22023';
  end if;

  select r.school_id, r.status
  into v_school_id, v_status
  from public.school_staff_leave_requests as r
  where r.id = p_request_id
  for update;

  if not found then
    raise exception 'Leave request not found' using errcode = 'P0002';
  end if;

  if not public.is_school_manager(v_school_id) then
    raise exception 'Only school admins can review leave requests' using errcode = '42501';
  end if;

  if v_status <> 'pending' then
    raise exception 'Only pending requests can be reviewed' using errcode = '22023';
  end if;

  update public.school_staff_leave_requests
  set
    status = p_decision,
    review_note = nullif(trim(coalesce(p_review_note, '')), ''),
    reviewed_by = v_user_id,
    reviewed_at = now(),
    updated_at = now()
  where id = p_request_id;
end;
$$;

revoke all on function public.decide_school_staff_leave(uuid, text, text)
  from public;
grant execute on function public.decide_school_staff_leave(uuid, text, text)
  to authenticated;

-- ---------------------------------------------------------------------------
-- cancel_school_staff_leave
-- ---------------------------------------------------------------------------

create or replace function public.cancel_school_staff_leave(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_membership_id uuid;
  v_status text;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_request_id is null then
    raise exception 'Request is required' using errcode = '22023';
  end if;

  select r.applicant_membership_id, r.status
  into v_membership_id, v_status
  from public.school_staff_leave_requests as r
  where r.id = p_request_id
  for update;

  if not found then
    raise exception 'Leave request not found' using errcode = 'P0002';
  end if;

  if not exists (
    select 1
    from public.school_memberships as m
    where m.id = v_membership_id
      and m.user_id = v_user_id
      and m.status = 'active'
  ) then
    raise exception 'Not authorized to cancel this request' using errcode = '42501';
  end if;

  if v_status <> 'pending' then
    raise exception 'Only pending requests can be cancelled' using errcode = '22023';
  end if;

  update public.school_staff_leave_requests
  set status = 'cancelled', updated_at = now()
  where id = p_request_id;
end;
$$;

revoke all on function public.cancel_school_staff_leave(uuid) from public;
grant execute on function public.cancel_school_staff_leave(uuid) to authenticated;
-- SaaS catalog: Demo / Basic / Premium / Custom + school plan-change requests.
-- Manual operator approval only (no payment gateway).

-- ---------------------------------------------------------------------------
-- Plan catalog refresh
-- ---------------------------------------------------------------------------

insert into public.subscription_plans (
  id, name, summary, billing_interval, example_amount, currency_code,
  highlights, entitlements, is_public, is_active, sort_order
)
values
  (
    'demo',
    'Demo',
    'Time-boxed evaluation workspace with full module access at small scale.',
    'monthly',
    null,
    'PKR',
    '["Up to 50 students · 15 staff","14-day evaluation window","All current school modules enabled","Attendance offline draft queue included","Self-serve onboarding"]'::jsonb,
    '{
      "max_students": 50,
      "max_staff": 15,
      "campus_limit": 1,
      "trial_days": 14,
      "support_level": "self_serve",
      "modules": {
        "students": true, "teachers": true, "guardians": true, "members": true,
        "classes": true, "timetable": true, "attendance": true, "exams": true,
        "fees": true, "inventory": true, "branding": true,
        "multi_campus": false, "offline_attendance_drafts": true,
        "priority_support": false, "named_operator": false
      }
    }'::jsonb,
    true,
    true,
    5
  ),
  (
    'basic',
    'Basic',
    'Single-campus schools running day-to-day administration on ILMOFAHM.',
    'monthly',
    null,
    'PKR',
    '["Up to 500 students · 80 staff","1 campus","Students, teachers, guardians, staff roles","Classes, timetable, attendance, exams","Fees and inventory","School branding + email support"]'::jsonb,
    '{
      "max_students": 500,
      "max_staff": 80,
      "campus_limit": 1,
      "trial_days": null,
      "support_level": "email",
      "modules": {
        "students": true, "teachers": true, "guardians": true, "members": true,
        "classes": true, "timetable": true, "attendance": true, "exams": true,
        "fees": true, "inventory": true, "branding": true,
        "multi_campus": false, "offline_attendance_drafts": true,
        "priority_support": false, "named_operator": false
      }
    }'::jsonb,
    true,
    true,
    10
  ),
  (
    'premium',
    'Premium',
    'Larger schools needing higher capacity, multi-campus, and priority help.',
    'monthly',
    null,
    'PKR',
    '["Up to 2,000 students · 250 staff","Up to 5 campuses","Everything in Basic","Multi-campus structure","Priority onboarding & support","Attendance offline draft reliability"]'::jsonb,
    '{
      "max_students": 2000,
      "max_staff": 250,
      "campus_limit": 5,
      "trial_days": null,
      "support_level": "priority",
      "modules": {
        "students": true, "teachers": true, "guardians": true, "members": true,
        "classes": true, "timetable": true, "attendance": true, "exams": true,
        "fees": true, "inventory": true, "branding": true,
        "multi_campus": true, "offline_attendance_drafts": true,
        "priority_support": true, "named_operator": false
      }
    }'::jsonb,
    true,
    true,
    20
  ),
  (
    'custom',
    'Custom',
    'Networks and large institutions with negotiated limits and named support.',
    'monthly',
    null,
    'PKR',
    '["Student & staff caps negotiated","Campus limits negotiated","All current modules","Named platform operator contact","Coordinated rollout planning","Manual subscription management"]'::jsonb,
    '{
      "max_students": null,
      "max_staff": null,
      "campus_limit": null,
      "trial_days": null,
      "support_level": "named",
      "modules": {
        "students": true, "teachers": true, "guardians": true, "members": true,
        "classes": true, "timetable": true, "attendance": true, "exams": true,
        "fees": true, "inventory": true, "branding": true,
        "multi_campus": true, "offline_attendance_drafts": true,
        "priority_support": true, "named_operator": true
      }
    }'::jsonb,
    true,
    true,
    30
  )
on conflict (id) do update set
  name = excluded.name,
  summary = excluded.summary,
  billing_interval = excluded.billing_interval,
  highlights = excluded.highlights,
  entitlements = excluded.entitlements,
  is_public = excluded.is_public,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order,
  updated_at = now();

-- Keep legacy starter/growth/institution rows for existing FKs; hide from catalog.
update public.subscription_plans
set
  is_public = false,
  is_active = false,
  updated_at = now()
where id in ('starter', 'growth', 'institution');

-- Remap common legacy current subscriptions toward the new names.
update public.school_subscriptions as s
set plan_id = 'basic', updated_at = now()
where s.plan_id = 'starter'
  and s.is_current
  and exists (select 1 from public.subscription_plans p where p.id = 'basic');

update public.school_subscriptions as s
set plan_id = 'premium', updated_at = now()
where s.plan_id = 'growth'
  and s.is_current
  and exists (select 1 from public.subscription_plans p where p.id = 'premium');

update public.school_subscriptions as s
set plan_id = 'custom', updated_at = now()
where s.plan_id = 'institution'
  and s.is_current
  and exists (select 1 from public.subscription_plans p where p.id = 'custom');

-- ---------------------------------------------------------------------------
-- Trial helper defaults to Demo
-- ---------------------------------------------------------------------------

create or replace function public.ensure_school_trial_subscription(
  p_school_id uuid,
  p_plan_id text default 'demo',
  p_trial_days integer default 14
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := (select auth.uid());
  v_plan_id text := coalesce(nullif(trim(p_plan_id), ''), 'demo');
  v_existing uuid;
  v_id uuid;
  v_interval text;
  v_trial_days integer := greatest(coalesce(p_trial_days, 14), 1);
begin
  if p_school_id is null then
    raise exception 'school_id is required'
      using errcode = '22023';
  end if;

  if not exists (select 1 from public.schools as s where s.id = p_school_id) then
    raise exception 'School not found'
      using errcode = 'P0002';
  end if;

  if not exists (
    select 1 from public.subscription_plans as p
    where p.id = v_plan_id and p.is_active
  ) then
    v_plan_id := 'demo';
  end if;

  select s.id
  into v_existing
  from public.school_subscriptions as s
  where s.school_id = p_school_id
    and s.is_current
  limit 1;

  if v_existing is not null then
    return v_existing;
  end if;

  select p.billing_interval
  into v_interval
  from public.subscription_plans as p
  where p.id = v_plan_id;

  -- Prefer plan entitlement trial_days when present.
  select coalesce(
    nullif((p.entitlements ->> 'trial_days')::integer, 0),
    v_trial_days
  )
  into v_trial_days
  from public.subscription_plans as p
  where p.id = v_plan_id;

  insert into public.school_subscriptions (
    school_id,
    plan_id,
    status,
    billing_interval,
    starts_at,
    trial_ends_at,
    is_current,
    created_by,
    updated_by
  )
  values (
    p_school_id,
    v_plan_id,
    'trial',
    coalesce(v_interval, 'monthly'),
    now(),
    now() + make_interval(days => greatest(coalesce(v_trial_days, 14), 1)),
    true,
    v_actor,
    v_actor
  )
  returning id into v_id;

  perform public.write_audit_event(
    null,
    v_actor,
    'platform.subscription.created',
    'school_subscription',
    v_id,
    jsonb_build_object(
      'school_id', p_school_id,
      'plan_id', v_plan_id,
      'status', 'trial',
      'source', 'ensure_school_trial_subscription'
    ),
    'success',
    null,
    null
  );

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Change requests
-- ---------------------------------------------------------------------------

create table if not exists public.school_subscription_change_requests (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null
    references public.schools (id)
    on delete restrict,
  subscription_id uuid
    references public.school_subscriptions (id)
    on delete set null,
  request_type text not null,
  from_plan_id text
    references public.subscription_plans (id)
    on delete restrict,
  target_plan_id text
    references public.subscription_plans (id)
    on delete restrict,
  status text not null default 'pending',
  message text,
  review_notes text,
  requested_by uuid references public.profiles (id) on delete set null,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint school_subscription_change_requests_type_valid check (
    request_type in ('upgrade', 'downgrade', 'cancel')
  ),
  constraint school_subscription_change_requests_status_valid check (
    status in ('pending', 'approved', 'rejected', 'withdrawn')
  ),
  constraint school_subscription_change_requests_target_required check (
    (request_type = 'cancel' and target_plan_id is null)
    or (request_type in ('upgrade', 'downgrade') and target_plan_id is not null)
  ),
  constraint school_subscription_change_requests_message_len check (
    message is null or char_length(message) <= 2000
  ),
  constraint school_subscription_change_requests_notes_len check (
    review_notes is null or char_length(review_notes) <= 2000
  )
);

create unique index if not exists school_subscription_change_requests_one_pending
  on public.school_subscription_change_requests (school_id)
  where status = 'pending';

create index if not exists school_subscription_change_requests_status_idx
  on public.school_subscription_change_requests (status, created_at desc);

create trigger school_subscription_change_requests_set_updated_at
before update on public.school_subscription_change_requests
for each row
execute function public.set_updated_at();

alter table public.school_subscription_change_requests enable row level security;
alter table public.school_subscription_change_requests force row level security;

revoke all on table public.school_subscription_change_requests from anon, authenticated;
grant select, insert on table public.school_subscription_change_requests to authenticated;
-- Updates go through security-definer RPCs for review/withdraw.

drop policy if exists school_subscription_change_requests_select
  on public.school_subscription_change_requests;
create policy school_subscription_change_requests_select
on public.school_subscription_change_requests
for select
to authenticated
using (
  public.is_platform_operator()
  or public.is_active_school_member(school_id)
);

drop policy if exists school_subscription_change_requests_insert_manager
  on public.school_subscription_change_requests;
create policy school_subscription_change_requests_insert_manager
on public.school_subscription_change_requests
for insert
to authenticated
with check (
  public.is_platform_operator()
  or exists (
    select 1
    from public.school_memberships as m
    where m.school_id = school_id
      and m.user_id = auth.uid()
      and m.status = 'active'
      and m.role in ('owner', 'admin')
  )
);

-- ---------------------------------------------------------------------------
-- Request RPC (school owner/admin)
-- ---------------------------------------------------------------------------

create or replace function public.request_school_subscription_change(
  p_school_id uuid,
  p_request_type text,
  p_target_plan_id text default null,
  p_message text default null
)
returns public.school_subscription_change_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := (select auth.uid());
  v_type text := lower(trim(p_request_type));
  v_target text := nullif(trim(p_target_plan_id), '');
  v_message text := nullif(trim(p_message), '');
  v_sub public.school_subscriptions%rowtype;
  v_row public.school_subscription_change_requests%rowtype;
begin
  if v_actor is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_school_id is null then
    raise exception 'school_id is required' using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.school_memberships as m
    where m.school_id = p_school_id
      and m.user_id = v_actor
      and m.status = 'active'
      and m.role in ('owner', 'admin')
  ) and not public.is_platform_operator() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  if v_type not in ('upgrade', 'downgrade', 'cancel') then
    raise exception 'Invalid request type' using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.school_subscription_change_requests as r
    where r.school_id = p_school_id
      and r.status = 'pending'
  ) then
    raise exception 'A pending plan change request already exists for this school'
      using errcode = '23505';
  end if;

  select * into v_sub
  from public.school_subscriptions as s
  where s.school_id = p_school_id
    and s.is_current
  order by s.created_at desc
  limit 1;

  if not found then
    raise exception 'No current subscription found' using errcode = 'P0002';
  end if;

  if v_type = 'cancel' then
    v_target := null;
  else
    if v_target is null then
      raise exception 'target_plan_id is required' using errcode = '22023';
    end if;
    if v_target = v_sub.plan_id then
      raise exception 'Target plan must differ from the current plan'
        using errcode = '22023';
    end if;
    if not exists (
      select 1 from public.subscription_plans as p
      where p.id = v_target and p.is_active
    ) then
      raise exception 'Target plan is not available' using errcode = '22023';
    end if;
  end if;

  if v_message is not null and char_length(v_message) > 2000 then
    raise exception 'Message is too long' using errcode = '22023';
  end if;

  insert into public.school_subscription_change_requests (
    school_id,
    subscription_id,
    request_type,
    from_plan_id,
    target_plan_id,
    status,
    message,
    requested_by
  )
  values (
    p_school_id,
    v_sub.id,
    v_type,
    v_sub.plan_id,
    v_target,
    'pending',
    v_message,
    v_actor
  )
  returning * into v_row;

  perform public.write_audit_event(
    p_school_id,
    v_actor,
    'school.subscription.change_requested',
    'school_subscription_change_request',
    v_row.id,
    jsonb_build_object(
      'request_type', v_type,
      'from_plan_id', v_sub.plan_id,
      'target_plan_id', v_target
    ),
    'success',
    null,
    null
  );

  return v_row;
end;
$$;

revoke all on function public.request_school_subscription_change(uuid, text, text, text)
  from public, anon, authenticated;
grant execute on function public.request_school_subscription_change(uuid, text, text, text)
  to authenticated;

-- ---------------------------------------------------------------------------
-- Withdraw (school) / review (operator)
-- ---------------------------------------------------------------------------

create or replace function public.withdraw_school_subscription_change_request(
  p_request_id uuid
)
returns public.school_subscription_change_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := (select auth.uid());
  v_row public.school_subscription_change_requests%rowtype;
begin
  if v_actor is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select * into v_row
  from public.school_subscription_change_requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'Request not found' using errcode = 'P0002';
  end if;

  if v_row.status <> 'pending' then
    raise exception 'Only pending requests can be withdrawn' using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.school_memberships as m
    where m.school_id = v_row.school_id
      and m.user_id = v_actor
      and m.status = 'active'
      and m.role in ('owner', 'admin')
  ) and not public.is_platform_operator() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  update public.school_subscription_change_requests
  set status = 'withdrawn', updated_at = now()
  where id = p_request_id
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.withdraw_school_subscription_change_request(uuid)
  from public, anon, authenticated;
grant execute on function public.withdraw_school_subscription_change_request(uuid)
  to authenticated;

create or replace function public.review_school_subscription_change_request(
  p_request_id uuid,
  p_decision text,
  p_review_notes text default null
)
returns public.school_subscription_change_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := (select auth.uid());
  v_decision text := lower(trim(p_decision));
  v_notes text := nullif(trim(p_review_notes), '');
  v_row public.school_subscription_change_requests%rowtype;
begin
  if v_actor is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if not public.is_platform_operator() then
    raise exception 'Not authorized as platform operator' using errcode = '42501';
  end if;

  if v_decision not in ('approve', 'reject') then
    raise exception 'Decision must be approve or reject' using errcode = '22023';
  end if;

  select * into v_row
  from public.school_subscription_change_requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'Request not found' using errcode = 'P0002';
  end if;

  if v_row.status <> 'pending' then
    raise exception 'Only pending requests can be reviewed' using errcode = '22023';
  end if;

  if v_decision = 'reject' then
    update public.school_subscription_change_requests
    set
      status = 'rejected',
      review_notes = v_notes,
      reviewed_by = v_actor,
      reviewed_at = now(),
      updated_at = now()
    where id = p_request_id
    returning * into v_row;

    perform public.write_audit_event(
      v_row.school_id,
      v_actor,
      'platform.subscription.change_rejected',
      'school_subscription_change_request',
      v_row.id,
      jsonb_build_object('request_type', v_row.request_type),
      'success',
      null,
      null
    );

    return v_row;
  end if;

  -- Approve: apply cancel or plan change via existing operator RPCs.
  if v_row.request_type = 'cancel' then
    perform public.set_school_subscription_status(
      v_row.subscription_id,
      'cancelled',
      coalesce(v_notes, 'Cancelled via approved school request')
    );
  else
    perform public.assign_school_subscription(
      v_row.school_id,
      v_row.target_plan_id,
      'active',
      null,
      null,
      null,
      coalesce(v_notes, 'Applied via approved school request')
    );
  end if;

  update public.school_subscription_change_requests
  set
    status = 'approved',
    review_notes = v_notes,
    reviewed_by = v_actor,
    reviewed_at = now(),
    updated_at = now()
  where id = p_request_id
  returning * into v_row;

  perform public.write_audit_event(
    v_row.school_id,
    v_actor,
    'platform.subscription.change_approved',
    'school_subscription_change_request',
    v_row.id,
    jsonb_build_object(
      'request_type', v_row.request_type,
      'target_plan_id', v_row.target_plan_id
    ),
    'success',
    null,
    null
  );

  return v_row;
end;
$$;

revoke all on function public.review_school_subscription_change_request(uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.review_school_subscription_change_request(uuid, text, text)
  to authenticated;

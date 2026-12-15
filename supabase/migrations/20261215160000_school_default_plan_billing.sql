-- Default institution SaaS plan (basic, active) + billing helpers + custom entitlements.

alter table public.school_subscriptions
  add column if not exists entitlement_overrides jsonb not null default '{}'::jsonb;

alter table public.school_subscription_change_requests
  add column if not exists requested_entitlements jsonb;

comment on column public.school_subscriptions.entitlement_overrides is
  'Optional per-school overrides (e.g. custom module picks) merged with plan catalog entitlements.';

-- ---------------------------------------------------------------------------
-- ensure_school_trial_subscription — default basic / active for production tiers
-- ---------------------------------------------------------------------------

create or replace function public.ensure_school_trial_subscription(
  p_school_id uuid,
  p_plan_id text default 'basic',
  p_trial_days integer default 14
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := (select auth.uid());
  v_plan_id text := coalesce(nullif(trim(p_plan_id), ''), 'basic');
  v_existing uuid;
  v_id uuid;
  v_interval text;
  v_trial_days integer := greatest(coalesce(p_trial_days, 14), 1);
  v_status text;
  v_trial_ends timestamptz;
begin
  if p_school_id is null then
    raise exception 'school_id is required' using errcode = '22023';
  end if;

  if not exists (select 1 from public.schools as s where s.id = p_school_id) then
    raise exception 'School not found' using errcode = 'P0002';
  end if;

  if v_plan_id in ('starter', 'growth', 'institution') then
    v_plan_id := case v_plan_id
      when 'starter' then 'basic'
      when 'growth' then 'premium'
      else 'custom'
    end;
  end if;

  if not exists (
    select 1 from public.subscription_plans as p
    where p.id = v_plan_id and p.is_active
  ) then
    v_plan_id := 'basic';
  end if;

  select s.id into v_existing
  from public.school_subscriptions as s
  where s.school_id = p_school_id and s.is_current
  limit 1;

  if v_existing is not null then
    return v_existing;
  end if;

  select p.billing_interval into v_interval
  from public.subscription_plans as p
  where p.id = v_plan_id;

  if v_plan_id = 'demo' then
    select coalesce(
      nullif((p.entitlements ->> 'trial_days')::integer, 0),
      v_trial_days
    )
    into v_trial_days
    from public.subscription_plans as p
    where p.id = v_plan_id;
    v_status := 'trial';
    v_trial_ends := now() + make_interval(days => greatest(v_trial_days, 1));
  else
    v_status := 'active';
    v_trial_ends := null;
  end if;

  insert into public.school_subscriptions (
    school_id, plan_id, status, billing_interval, starts_at,
    trial_ends_at, is_current, created_by, updated_by
  )
  values (
    p_school_id, v_plan_id, v_status,
    coalesce(v_interval, 'monthly'), now(),
    v_trial_ends, true, v_actor, v_actor
  )
  returning id into v_id;

  perform public.write_audit_event(
    null, v_actor, 'platform.subscription.created', 'school_subscription', v_id,
    jsonb_build_object(
      'school_id', p_school_id, 'plan_id', v_plan_id,
      'status', v_status, 'source', 'ensure_school_trial_subscription'
    ),
    'success', null, null
  );

  return v_id;
end;
$$;

-- Backfill schools missing a current subscription → basic active.
insert into public.school_subscriptions (
  school_id, plan_id, status, billing_interval, starts_at, is_current
)
select s.id, 'basic', 'active', 'monthly', now(), true
from public.schools as s
where not exists (
  select 1 from public.school_subscriptions as sub
  where sub.school_id = s.id and sub.is_current
)
and exists (select 1 from public.subscription_plans as p where p.id = 'basic' and p.is_active);

-- School managers may idempotently ensure subscription when opening billing.
create or replace function public.ensure_school_billing_subscription(p_school_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := (select auth.uid());
begin
  if v_actor is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_school_id is null then
    raise exception 'school_id is required' using errcode = '22023';
  end if;
  if not public.is_platform_operator()
    and not exists (
      select 1 from public.school_memberships as m
      where m.school_id = p_school_id
        and m.user_id = v_actor
        and m.status = 'active'
        and m.role in ('owner', 'admin')
    ) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  return public.ensure_school_trial_subscription(p_school_id, 'basic', null);
end;
$$;

revoke all on function public.ensure_school_billing_subscription(uuid) from public;
grant execute on function public.ensure_school_billing_subscription(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Plan change requests — optional custom entitlements payload
-- ---------------------------------------------------------------------------

drop function if exists public.request_school_subscription_change(uuid, text, text, text);

create or replace function public.request_school_subscription_change(
  p_school_id uuid,
  p_request_type text,
  p_target_plan_id text default null,
  p_message text default null,
  p_requested_entitlements jsonb default null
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
  v_entitlements jsonb := p_requested_entitlements;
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
    select 1 from public.school_memberships as m
    where m.school_id = p_school_id and m.user_id = v_actor
      and m.status = 'active' and m.role in ('owner', 'admin')
  ) and not public.is_platform_operator() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if v_type not in ('upgrade', 'downgrade', 'cancel') then
    raise exception 'Invalid request type' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.school_subscription_change_requests as r
    where r.school_id = p_school_id and r.status = 'pending'
  ) then
    raise exception 'A pending plan change request already exists for this school'
      using errcode = '23505';
  end if;

  select * into v_sub
  from public.school_subscriptions as s
  where s.school_id = p_school_id and s.is_current
  order by s.created_at desc limit 1;

  if not found then
    raise exception 'No current subscription found' using errcode = 'P0002';
  end if;

  if v_type = 'cancel' then
    v_target := null;
    v_entitlements := null;
  else
    if v_target is null then
      raise exception 'target_plan_id is required' using errcode = '22023';
    end if;
    if v_target = v_sub.plan_id then
      raise exception 'Target plan must differ from the current plan' using errcode = '22023';
    end if;
    if not exists (
      select 1 from public.subscription_plans as p
      where p.id = v_target and p.is_active
    ) then
      raise exception 'Target plan is not available' using errcode = '22023';
    end if;
    if v_target <> 'custom' then
      v_entitlements := null;
    elsif v_entitlements is null or jsonb_typeof(v_entitlements) <> 'object' then
      raise exception 'Custom plan requests must include module selections'
        using errcode = '22023';
    end if;
  end if;

  insert into public.school_subscription_change_requests (
    school_id, subscription_id, request_type, from_plan_id,
    target_plan_id, status, message, requested_entitlements, requested_by
  )
  values (
    p_school_id, v_sub.id, v_type, v_sub.plan_id,
    v_target, 'pending', v_message, v_entitlements, v_actor
  )
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.request_school_subscription_change(uuid, text, text, text, jsonb)
  from public;
grant execute on function public.request_school_subscription_change(uuid, text, text, text, jsonb)
  to authenticated;

-- Apply custom module picks when operator approves custom upgrade.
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
  if v_actor is null or not public.is_platform_operator() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_request_id is null then
    raise exception 'request_id is required' using errcode = '22023';
  end if;
  if v_decision not in ('approve', 'reject') then
    raise exception 'decision must be approve or reject' using errcode = '22023';
  end if;

  select * into v_row
  from public.school_subscription_change_requests
  where id = p_request_id for update;

  if not found then
    raise exception 'Request not found' using errcode = 'P0002';
  end if;
  if v_row.status <> 'pending' then
    raise exception 'Only pending requests can be reviewed' using errcode = '22023';
  end if;

  if v_decision = 'reject' then
    update public.school_subscription_change_requests
    set status = 'rejected', review_notes = v_notes,
        reviewed_by = v_actor, reviewed_at = now(), updated_at = now()
    where id = p_request_id returning * into v_row;

    perform public.write_audit_event(
      v_row.school_id, v_actor, 'platform.subscription.change_rejected',
      'school_subscription_change_request', v_row.id,
      jsonb_build_object('request_type', v_row.request_type),
      'success', null, null
    );

    return v_row;
  end if;

  if v_row.request_type = 'cancel' then
    perform public.set_school_subscription_status(
      v_row.subscription_id, 'cancelled',
      coalesce(v_notes, 'Cancelled via approved school request')
    );
  else
    perform public.assign_school_subscription(
      v_row.school_id, v_row.target_plan_id, 'active',
      null, null, null,
      coalesce(v_notes, 'Applied via approved school request')
    );
    if v_row.target_plan_id = 'custom'
      and v_row.requested_entitlements is not null
      and jsonb_typeof(v_row.requested_entitlements) = 'object' then
      update public.school_subscriptions as s
      set entitlement_overrides = v_row.requested_entitlements,
          updated_at = now()
      where s.school_id = v_row.school_id and s.is_current;
    end if;
  end if;

  update public.school_subscription_change_requests
  set status = 'approved', review_notes = v_notes,
      reviewed_by = v_actor, reviewed_at = now(), updated_at = now()
  where id = p_request_id returning * into v_row;

  perform public.write_audit_event(
    v_row.school_id, v_actor, 'platform.subscription.change_approved',
    'school_subscription_change_request', v_row.id,
    jsonb_build_object(
      'request_type', v_row.request_type,
      'target_plan_id', v_row.target_plan_id
    ),
    'success', null, null
  );

  return v_row;
end;
$$;

revoke all on function public.review_school_subscription_change_request(uuid, text, text)
  from public;
grant execute on function public.review_school_subscription_change_request(uuid, text, text)
  to authenticated;
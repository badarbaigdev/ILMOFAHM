-- Allow renewal requests (same plan) when subscription is trial/expired.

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
  v_allow_same boolean := false;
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

  v_allow_same := v_sub.status in ('expired', 'trial');

  if v_type = 'cancel' then
    v_target := null;
    v_entitlements := null;
  else
    if v_target is null then
      raise exception 'target_plan_id is required' using errcode = '22023';
    end if;
    if v_target = v_sub.plan_id and not v_allow_same then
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
      'success', null, v_row.school_id
    );

    return v_row;
  end if;

  if v_row.request_type = 'cancel' then
    perform public.set_school_subscription_status(
      v_row.subscription_id, 'cancelled',
      coalesce(v_notes, 'Cancelled via approved school request')
    );
  elsif v_row.target_plan_id = v_row.from_plan_id then
    perform public.assign_school_subscription(
      v_row.school_id, v_row.target_plan_id, 'active',
      null, null, null,
      coalesce(v_notes, 'Renewal after trial approved')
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
    'success', null, v_row.school_id
  );

  return v_row;
end;
$$;
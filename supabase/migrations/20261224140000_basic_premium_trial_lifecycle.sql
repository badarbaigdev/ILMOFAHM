-- Basic / Premium: 15-day trial (clock starts on first manager login). Expired → status expired (read-only data, writes blocked in app + RPC).

create or replace function public.ensure_school_trial_subscription(
  p_school_id uuid,
  p_plan_id text default 'basic',
  p_trial_days integer default 15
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
  v_trial_days integer := greatest(coalesce(p_trial_days, 15), 1);
  v_status text;
  v_trial_ends timestamptz;
begin
  if p_school_id is null then
    raise exception 'school_id is required' using errcode = '22023';
  end if;

  if not exists (select 1 from public.schools as s where s.id = p_school_id) then
    raise exception 'School not found' using errcode = 'P0002';
  end if;

  if v_plan_id in ('starter', 'growth', 'institution', 'standard') then
    v_plan_id := case v_plan_id
      when 'starter' then 'basic'
      when 'growth' then 'premium'
      when 'standard' then 'basic'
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

  if v_plan_id in ('basic', 'premium') then
    v_status := 'trial';
  elsif v_plan_id = 'demo' then
    select coalesce(
      nullif((p.entitlements ->> 'trial_days')::integer, 0),
      v_trial_days
    )
    into v_trial_days
    from public.subscription_plans as p
    where p.id = v_plan_id;
    v_status := 'trial';
  else
    v_status := 'active';
  end if;

  if v_status = 'trial' then
    v_trial_ends := null;
  else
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

create or replace function public.refresh_school_subscription_trial_status(p_school_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sub public.school_subscriptions%rowtype;
  v_now timestamptz := now();
begin
  if p_school_id is null then
    raise exception 'school_id is required' using errcode = '22023';
  end if;

  select * into v_sub
  from public.school_subscriptions as s
  where s.school_id = p_school_id and s.is_current
  order by s.created_at desc
  limit 1
  for update;

  if not found then
    return jsonb_build_object('found', false);
  end if;

  if v_sub.status = 'trial'
     and v_sub.trial_ends_at is not null
     and v_sub.trial_ends_at <= v_now then
    update public.school_subscriptions as s
    set status = 'expired', updated_at = v_now
    where s.id = v_sub.id;
    v_sub.status := 'expired';
  end if;

  return jsonb_build_object(
    'found', true,
    'plan_id', v_sub.plan_id,
    'status', v_sub.status,
    'trial_ends_at', v_sub.trial_ends_at,
    'write_blocked', v_sub.status in ('expired', 'suspended', 'cancelled')
  );
end;
$$;

revoke all on function public.refresh_school_subscription_trial_status(uuid) from public;
grant execute on function public.refresh_school_subscription_trial_status(uuid) to authenticated;

create or replace function public.start_school_trial_period(p_school_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := (select auth.uid());
  v_sub public.school_subscriptions%rowtype;
  v_days integer := 15;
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

  perform public.refresh_school_subscription_trial_status(p_school_id);

  select * into v_sub
  from public.school_subscriptions as s
  where s.school_id = p_school_id and s.is_current
  order by s.created_at desc
  limit 1
  for update;

  if not found then
    raise exception 'No current subscription' using errcode = 'P0002';
  end if;

  if v_sub.status <> 'trial' then
    return jsonb_build_object(
      'started', false,
      'status', v_sub.status,
      'trial_ends_at', v_sub.trial_ends_at
    );
  end if;

  if v_sub.trial_ends_at is not null then
    return jsonb_build_object(
      'started', false,
      'status', v_sub.status,
      'trial_ends_at', v_sub.trial_ends_at
    );
  end if;

  if v_sub.plan_id = 'demo' then
    select coalesce(nullif((p.entitlements ->> 'trial_days')::integer, 0), 15)
    into v_days
    from public.subscription_plans as p
    where p.id = v_sub.plan_id;
  elsif v_sub.plan_id not in ('basic', 'premium', 'demo') then
    return jsonb_build_object(
      'started', false,
      'status', v_sub.status,
      'trial_ends_at', v_sub.trial_ends_at
    );
  end if;

  update public.school_subscriptions as s
  set
    trial_ends_at = now() + make_interval(days => greatest(v_days, 1)),
    updated_at = now()
  where s.id = v_sub.id
  returning * into v_sub;

  perform public.write_audit_event(
    null,
    v_actor,
    'platform.subscription.trial_started',
    'school_subscription',
    v_sub.id,
    jsonb_build_object('trial_ends_at', v_sub.trial_ends_at, 'plan_id', v_sub.plan_id),
    'success',
    null,
    p_school_id
  );

  return jsonb_build_object(
    'started', true,
    'status', v_sub.status,
    'trial_ends_at', v_sub.trial_ends_at
  );
end;
$$;

revoke all on function public.start_school_trial_period(uuid) from public;
grant execute on function public.start_school_trial_period(uuid) to authenticated;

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
  return public.ensure_school_trial_subscription(p_school_id, 'basic', 15);
end;
$$;

update public.subscription_plans
set
  entitlements = jsonb_set(coalesce(entitlements, '{}'::jsonb), '{trial_days}', '15'::jsonb),
  updated_at = now()
where id in ('basic', 'premium');
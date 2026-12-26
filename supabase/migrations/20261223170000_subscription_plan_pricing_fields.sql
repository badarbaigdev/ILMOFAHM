-- Public / billing formula fields for SaaS plans (does not alter entitlements or subscriptions).

alter table public.subscription_plans
  add column if not exists pricing_base_amount numeric(12, 2),
  add column if not exists pricing_per_student_amount numeric(12, 2),
  add column if not exists pricing_max_students integer;

alter table public.subscription_plans
  drop constraint if exists subscription_plans_pricing_amounts_non_negative;

alter table public.subscription_plans
  add constraint subscription_plans_pricing_amounts_non_negative check (
    (pricing_base_amount is null or pricing_base_amount >= 0)
    and (pricing_per_student_amount is null or pricing_per_student_amount >= 0)
  );

alter table public.subscription_plans
  drop constraint if exists subscription_plans_pricing_max_students_positive;

alter table public.subscription_plans
  add constraint subscription_plans_pricing_max_students_positive check (
    pricing_max_students is null or pricing_max_students > 0
  );

comment on column public.subscription_plans.pricing_base_amount is
  'Monthly SaaS base fee (PKR) for public pricing formula; null for negotiated tiers.';

comment on column public.subscription_plans.pricing_per_student_amount is
  'Monthly SaaS fee per active student (PKR); null for negotiated tiers.';

comment on column public.subscription_plans.pricing_max_students is
  'Active students included in published pricing formula cap; null when not applicable.';

update public.subscription_plans
set
  pricing_base_amount = 1900.00,
  pricing_per_student_amount = 20.00,
  pricing_max_students = 200,
  updated_at = now()
where id = 'basic';

update public.subscription_plans
set
  pricing_base_amount = 3500.00,
  pricing_per_student_amount = 15.00,
  pricing_max_students = 500,
  updated_at = now()
where id = 'premium';

update public.subscription_plans
set
  pricing_base_amount = null,
  pricing_per_student_amount = null,
  pricing_max_students = null,
  updated_at = now()
where id = 'custom';

-- 15-day evaluation window on Demo plan (entitlements only; existing demo subscriptions unchanged).
update public.subscription_plans
set
  entitlements = jsonb_set(
    coalesce(entitlements, '{}'::jsonb),
    '{trial_days}',
    '15'::jsonb,
    true
  ),
  updated_at = now()
where id = 'demo';

create or replace function public.update_subscription_plan_pricing(
  p_plan_id text,
  p_pricing_base_amount numeric default null,
  p_pricing_per_student_amount numeric default null,
  p_pricing_max_students integer default null
)
returns public.subscription_plans
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_row public.subscription_plans;
  v_id text := nullif(trim(p_plan_id), '');
begin
  if v_actor is null or not public.is_platform_operator() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  if v_id is null then
    raise exception 'plan_id is required' using errcode = '22023';
  end if;

  if v_id not in ('basic', 'premium', 'custom', 'demo') then
    raise exception 'Unsupported plan for pricing update' using errcode = '22023';
  end if;

  if p_pricing_base_amount is not null and p_pricing_base_amount < 0 then
    raise exception 'Base amount must be non-negative' using errcode = '22023';
  end if;
  if p_pricing_per_student_amount is not null and p_pricing_per_student_amount < 0 then
    raise exception 'Per-student amount must be non-negative' using errcode = '22023';
  end if;
  if p_pricing_max_students is not null and p_pricing_max_students <= 0 then
    raise exception 'Max students must be positive' using errcode = '22023';
  end if;

  update public.subscription_plans as p
  set
    pricing_base_amount = case when v_id = 'custom' then null else p_pricing_base_amount end,
    pricing_per_student_amount = case when v_id = 'custom' then null else p_pricing_per_student_amount end,
    pricing_max_students = case when v_id = 'custom' then null else p_pricing_max_students end,
    updated_at = now()
  where p.id = v_id
  returning * into v_row;

  if not found then
    raise exception 'Plan not found' using errcode = 'P0002';
  end if;

  perform public.write_audit_event(
    null,
    v_actor,
    'platform.subscription_plan.pricing_updated',
    'subscription_plan',
    null,
    jsonb_build_object(
      'plan_id', v_id,
      'pricing_base_amount', v_row.pricing_base_amount,
      'pricing_per_student_amount', v_row.pricing_per_student_amount,
      'pricing_max_students', v_row.pricing_max_students
    ),
    'success',
    'operator',
    null
  );

  return v_row;
end;
$$;

revoke all on function public.update_subscription_plan_pricing(text, numeric, numeric, integer) from public;
grant execute on function public.update_subscription_plan_pricing(text, numeric, numeric, integer) to authenticated;
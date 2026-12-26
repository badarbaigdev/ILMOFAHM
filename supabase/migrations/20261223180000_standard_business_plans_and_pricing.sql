-- Standard & Business public tiers + refreshed PKR formula defaults (entitlements on existing plans unchanged).

alter table public.subscription_plans
  add column if not exists pricing_min_students integer;

alter table public.subscription_plans
  drop constraint if exists subscription_plans_pricing_min_students_positive;

alter table public.subscription_plans
  add constraint subscription_plans_pricing_min_students_positive check (
    pricing_min_students is null or pricing_min_students > 0
  );

comment on column public.subscription_plans.pricing_min_students is
  'Optional lower bound for active-student billing (e.g. Business tier above 1,000 students).';

insert into public.subscription_plans (
  id, name, summary, billing_interval, example_amount, currency_code,
  highlights, entitlements, is_public, is_active, sort_order
)
select
  'standard',
  'Standard',
  'For growing educational institutions.',
  p.billing_interval,
  null,
  p.currency_code,
  p.highlights,
  p.entitlements,
  true,
  true,
  15
from public.subscription_plans as p
where p.id = 'basic'
on conflict (id) do update set
  name = excluded.name,
  summary = excluded.summary,
  highlights = excluded.highlights,
  entitlements = excluded.entitlements,
  is_public = excluded.is_public,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.subscription_plans (
  id, name, summary, billing_interval, example_amount, currency_code,
  highlights, entitlements, is_public, is_active, sort_order
)
select
  'business',
  'Business',
  'For large educational institutions.',
  p.billing_interval,
  null,
  p.currency_code,
  p.highlights,
  p.entitlements,
  true,
  true,
  25
from public.subscription_plans as p
where p.id = 'premium'
on conflict (id) do update set
  name = excluded.name,
  summary = excluded.summary,
  highlights = excluded.highlights,
  entitlements = excluded.entitlements,
  is_public = excluded.is_public,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order,
  updated_at = now();

update public.subscription_plans
set summary = 'For small schools and academies.', updated_at = now()
where id = 'basic';

update public.subscription_plans
set summary = 'For established schools and colleges.', updated_at = now()
where id = 'premium';

update public.subscription_plans
set
  highlights = '[
    "Negotiated pricing",
    "Multiple campuses",
    "All available features",
    "Custom student capacity",
    "Centralized management",
    "Dedicated support as agreed"
  ]'::jsonb,
  summary = 'Negotiated pricing for networks and multi-campus groups.',
  updated_at = now()
where id = 'custom';

update public.subscription_plans
set
  pricing_base_amount = 1900.00,
  pricing_per_student_amount = 20.00,
  pricing_max_students = 200,
  pricing_min_students = null,
  updated_at = now()
where id = 'basic';

update public.subscription_plans
set
  pricing_base_amount = 2400.00,
  pricing_per_student_amount = 15.00,
  pricing_max_students = 500,
  pricing_min_students = null,
  updated_at = now()
where id = 'standard';

update public.subscription_plans
set
  pricing_base_amount = 3300.00,
  pricing_per_student_amount = 12.00,
  pricing_max_students = 1000,
  pricing_min_students = null,
  updated_at = now()
where id = 'premium';

update public.subscription_plans
set
  pricing_base_amount = 4800.00,
  pricing_per_student_amount = 10.00,
  pricing_max_students = 5000,
  pricing_min_students = 1001,
  updated_at = now()
where id = 'business';

update public.subscription_plans
set
  pricing_base_amount = null,
  pricing_per_student_amount = null,
  pricing_max_students = null,
  pricing_min_students = null,
  updated_at = now()
where id = 'custom';

drop function if exists public.update_subscription_plan_pricing(text, numeric, numeric, integer);

create or replace function public.update_subscription_plan_pricing(
  p_plan_id text,
  p_pricing_base_amount numeric default null,
  p_pricing_per_student_amount numeric default null,
  p_pricing_max_students integer default null,
  p_pricing_min_students integer default null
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

  if v_id not in ('basic', 'standard', 'premium', 'business', 'custom', 'demo') then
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
  if p_pricing_min_students is not null and p_pricing_min_students <= 0 then
    raise exception 'Min students must be positive' using errcode = '22023';
  end if;

  update public.subscription_plans as p
  set
    pricing_base_amount = case when v_id = 'custom' then null else p_pricing_base_amount end,
    pricing_per_student_amount = case when v_id = 'custom' then null else p_pricing_per_student_amount end,
    pricing_max_students = case when v_id = 'custom' then null else p_pricing_max_students end,
    pricing_min_students = case when v_id = 'custom' then null else p_pricing_min_students end,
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
      'pricing_max_students', v_row.pricing_max_students,
      'pricing_min_students', v_row.pricing_min_students
    ),
    'success',
    'operator',
    null
  );

  return v_row;
end;
$$;

revoke all on function public.update_subscription_plan_pricing(text, numeric, numeric, integer, integer) from public;
grant execute on function public.update_subscription_plan_pricing(text, numeric, numeric, integer, integer) to authenticated;
-- Standard (Growth): 2-day support; Premium: 2 campuses, working-week support.

update public.subscription_plans
set
  entitlements = jsonb_set(
    jsonb_set(
      coalesce(entitlements, '{}'::jsonb),
      '{support_days_per_week}',
      '2'::jsonb
    ),
    '{campus_limit}',
    '1'::jsonb
  ),
  highlights = '[
    "Up to 500 active students",
    "20 teachers + 2 accountants",
    "Everything in Basic, plus exams & inventory",
    "Bulk import & activity logs",
    "Customize branding & localization",
    "Support team available 2 days per week"
  ]'::jsonb,
  updated_at = now()
where id = 'standard';

update public.subscription_plans
set
  entitlements = jsonb_set(
    jsonb_set(
      coalesce(entitlements, '{}'::jsonb),
      '{campus_limit}',
      '2'::jsonb
    ),
    '{support_days_per_week}',
    '5'::jsonb
  ),
  highlights = '[
    "Up to 1,000 active students",
    "60 teachers + 3 accountants",
    "Everything in Standard",
    "Up to 2 campuses",
    "Support team on working days",
    "Design studio for print & ID layouts"
  ]'::jsonb,
  updated_at = now()
where id = 'premium';
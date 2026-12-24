-- Three public tiers: Basic, Premium, Custom. Legacy Standard/Business hidden from pricing.

update public.subscription_plans
set
  is_public = false,
  updated_at = now()
where id in ('standard', 'business');

update public.subscription_plans
set
  sort_order = 10,
  pricing_base_amount = 1900.00,
  pricing_per_student_amount = 25.00,
  pricing_max_students = 200,
  entitlements = jsonb_set(
    jsonb_set(
      jsonb_set(
        coalesce(entitlements, '{}'::jsonb),
        '{max_teachers}',
        '10'::jsonb
      ),
      '{max_accountants}',
      '1'::jsonb
    ),
    '{max_students}',
    '200'::jsonb
  ),
  highlights = '[
    "Up to 200 active students",
    "10 teachers + 1 accountant",
    "Rs. 1,900/mo base + Rs. 25 per active student",
    "Attendance & fee reports with invoices",
    "System-generated student & teacher ID cards",
    "Support team available 1 day per week"
  ]'::jsonb,
  updated_at = now()
where id = 'basic';

update public.subscription_plans
set
  sort_order = 20,
  is_public = true,
  pricing_base_amount = 3300.00,
  pricing_per_student_amount = 15.00,
  pricing_max_students = 1000,
  entitlements = jsonb_set(
    jsonb_set(
      jsonb_set(
        jsonb_set(
          coalesce(entitlements, '{}'::jsonb),
          '{max_teachers}',
          '50'::jsonb
        ),
        '{max_accountants}',
        '2'::jsonb
      ),
      '{campus_limit}',
      '1'::jsonb
    ),
    '{max_students}',
    '1000'::jsonb
  ),
  highlights = '[
    "Up to 1,000 active students",
    "50 teachers + 2 accountants",
    "Rs. 3,300/mo base + Rs. 15 per active student",
    "Exams, inventory, design studio & bulk tools",
    "Branding, localization & activity logs",
    "Support team on working days"
  ]'::jsonb,
  updated_at = now()
where id = 'premium';

update public.subscription_plans
set
  sort_order = 30,
  is_public = true,
  pricing_base_amount = null,
  pricing_per_student_amount = null,
  pricing_max_students = null,
  highlights = '[
    "Negotiated student, teacher & accountant limits",
    "Multiple campuses & networks",
    "All available features",
    "Custom capacity & modules",
    "Centralized management",
    "Dedicated support as agreed"
  ]'::jsonb,
  updated_at = now()
where id = 'custom';
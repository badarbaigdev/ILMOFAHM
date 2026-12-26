-- Plan entitlements: staff caps, student caps (match pricing), module gates, marketing highlights.

-- Basic tier
update public.subscription_plans
set
  highlights = '[
    "Up to 200 active students",
    "5 teachers + 1 accountant",
    "Attendance & fee reports with invoices",
    "System-generated student & teacher ID cards",
    "School profile (general details only)",
    "Support team available 1 day per week"
  ]'::jsonb,
  entitlements = jsonb_set(
    jsonb_set(
      jsonb_set(
        jsonb_set(
          jsonb_set(
            jsonb_set(
              jsonb_set(
                coalesce(entitlements, '{}'::jsonb),
                '{max_students}',
                '200'::jsonb
              ),
              '{max_teachers}',
              '5'::jsonb
            ),
            '{max_accountants}',
            '1'::jsonb
          ),
          '{support_days_per_week}',
          '1'::jsonb
        ),
        '{max_staff}',
        'null'::jsonb
      ),
      '{modules}',
      coalesce(entitlements->'modules', '{}'::jsonb) || '{
        "exams": false,
        "inventory": false,
        "branding": false,
        "design_studio": false,
        "bulk_management": false,
        "activity_logs": false,
        "settings_profile": true,
        "settings_branding": false,
        "settings_campuses": false,
        "settings_localization": false,
        "multi_campus": false,
        "offline_attendance_drafts": true,
        "students": true,
        "teachers": true,
        "guardians": true,
        "members": true,
        "classes": true,
        "timetable": true,
        "attendance": true,
        "fees": true,
        "priority_support": false,
        "named_operator": false
      }'::jsonb
    ),
    '{support_level}',
    '"email"'::jsonb
  ),
  updated_at = now()
where id = 'basic';

-- Standard tier
update public.subscription_plans
set
  highlights = '[
    "Up to 500 active students",
    "20 teachers + 2 accountants",
    "Everything in Basic, plus exams & inventory",
    "Bulk import & activity logs",
    "Customize branding & localization",
    "Email support"
  ]'::jsonb,
  entitlements = jsonb_set(
    jsonb_set(
      jsonb_set(
        jsonb_set(
          jsonb_set(
            coalesce(entitlements, '{}'::jsonb),
            '{max_students}',
            '500'::jsonb
          ),
          '{max_teachers}',
          '20'::jsonb
        ),
        '{max_accountants}',
        '2'::jsonb
      ),
      '{support_days_per_week}',
      'null'::jsonb
    ),
    '{modules}',
    coalesce(entitlements->'modules', '{}'::jsonb) || '{
      "exams": true,
      "inventory": true,
      "branding": true,
      "design_studio": true,
      "bulk_management": true,
      "activity_logs": true,
      "settings_profile": true,
      "settings_branding": true,
      "settings_campuses": false,
      "settings_localization": true,
      "multi_campus": false,
      "offline_attendance_drafts": true,
      "students": true,
      "teachers": true,
      "guardians": true,
      "members": true,
      "classes": true,
      "timetable": true,
      "attendance": true,
      "fees": true,
      "priority_support": false,
      "named_operator": false
    }'::jsonb
  ),
  updated_at = now()
where id = 'standard';

-- Premium tier
update public.subscription_plans
set
  highlights = '[
    "Up to 1,000 active students",
    "60 teachers + 3 accountants",
    "Everything in Standard",
    "Up to 5 campuses",
    "Priority onboarding & support",
    "Design studio for ID cards"
  ]'::jsonb,
  entitlements = jsonb_set(
    jsonb_set(
      jsonb_set(
        jsonb_set(
          jsonb_set(
            jsonb_set(
              coalesce(entitlements, '{}'::jsonb),
              '{max_students}',
              '1000'::jsonb
            ),
            '{max_teachers}',
            '60'::jsonb
          ),
          '{max_accountants}',
          '3'::jsonb
        ),
        '{campus_limit}',
        '5'::jsonb
      ),
      '{support_days_per_week}',
      'null'::jsonb
    ),
    '{modules}',
    coalesce(entitlements->'modules', '{}'::jsonb) || '{
      "exams": true,
      "inventory": true,
      "branding": true,
      "design_studio": true,
      "bulk_management": true,
      "activity_logs": true,
      "settings_profile": true,
      "settings_branding": true,
      "settings_campuses": true,
      "settings_localization": true,
      "multi_campus": true,
      "offline_attendance_drafts": true,
      "priority_support": true,
      "named_operator": false
    }'::jsonb
  ),
  updated_at = now()
where id = 'premium';

-- Business tier
update public.subscription_plans
set
  highlights = '[
    "Up to 5,000 active students",
    "120 teachers + 5 accountants",
    "Everything in Premium at scale",
    "Multi-campus structure",
    "Priority onboarding & support",
    "From 1,001 billed students"
  ]'::jsonb,
  entitlements = jsonb_set(
    jsonb_set(
      jsonb_set(
        jsonb_set(
          jsonb_set(
            jsonb_set(
              coalesce(entitlements, '{}'::jsonb),
              '{max_students}',
              '5000'::jsonb
            ),
            '{max_teachers}',
            '120'::jsonb
          ),
          '{max_accountants}',
          '5'::jsonb
        ),
        '{campus_limit}',
        '10'::jsonb
      ),
      '{support_days_per_week}',
      'null'::jsonb
    ),
    '{modules}',
    coalesce(entitlements->'modules', '{}'::jsonb) || '{
      "exams": true,
      "inventory": true,
      "branding": true,
      "design_studio": true,
      "bulk_management": true,
      "activity_logs": true,
      "settings_profile": true,
      "settings_branding": true,
      "settings_campuses": true,
      "settings_localization": true,
      "multi_campus": true,
      "offline_attendance_drafts": true,
      "priority_support": true,
      "named_operator": false
    }'::jsonb
  ),
  updated_at = now()
where id = 'business';

-- Custom tier (negotiated limits)
update public.subscription_plans
set
  highlights = '[
    "Negotiated student, teacher & accountant limits",
    "Multiple campuses",
    "All available features",
    "Custom capacity & modules",
    "Centralized management",
    "Dedicated support as agreed"
  ]'::jsonb,
  entitlements = jsonb_set(
    jsonb_set(
      jsonb_set(
        jsonb_set(
          jsonb_set(
            coalesce(entitlements, '{}'::jsonb),
            '{max_students}',
            'null'::jsonb
          ),
          '{max_teachers}',
          'null'::jsonb
        ),
        '{max_accountants}',
        'null'::jsonb
      ),
      '{support_days_per_week}',
      'null'::jsonb
    ),
    '{modules}',
    coalesce(entitlements->'modules', '{}'::jsonb) || '{
      "design_studio": true,
      "bulk_management": true,
      "activity_logs": true,
      "settings_profile": true,
      "settings_branding": true,
      "settings_campuses": true,
      "settings_localization": true,
      "multi_campus": true,
      "priority_support": true,
      "named_operator": true
    }'::jsonb
  ),
  updated_at = now()
where id = 'custom';

-- Demo evaluation tier
update public.subscription_plans
set
  highlights = '[
    "Up to 50 students · 5 teachers · 1 accountant",
    "15-day evaluation window",
    "All current school modules enabled",
    "Attendance offline draft queue included",
    "Self-serve onboarding"
  ]'::jsonb,
  entitlements = jsonb_set(
    jsonb_set(
      jsonb_set(
        jsonb_set(
          coalesce(entitlements, '{}'::jsonb),
          '{max_teachers}',
          '5'::jsonb
        ),
        '{max_accountants}',
        '1'::jsonb
      ),
      '{support_days_per_week}',
      '1'::jsonb
    ),
    '{modules}',
    coalesce(entitlements->'modules', '{}'::jsonb) || '{
      "design_studio": true,
      "bulk_management": true,
      "activity_logs": true,
      "settings_profile": true,
      "settings_branding": true,
      "settings_campuses": true,
      "settings_localization": true
    }'::jsonb
  ),
  updated_at = now()
where id = 'demo';
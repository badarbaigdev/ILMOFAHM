-- Staff leave requests: allow/deny
-- Run: supabase test db

begin;

create extension if not exists pgtap with schema extensions;

select plan(11);

reset role;

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'authenticated', 'authenticated', 'owner.leave@school-app.test',
    crypt('test-password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'authenticated', 'authenticated', 'teacher.leave@school-app.test',
    crypt('test-password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    'authenticated', 'authenticated', 'other.leave@school-app.test',
    crypt('test-password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    'authenticated', 'authenticated', 'staff.leave@school-app.test',
    crypt('test-password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    now(), now()
  );

insert into public.profiles (id, full_name)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Owner'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Teacher'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Other Owner'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'Staff');

insert into public.schools (
  id, name, slug, status, email, institution_type, timezone, default_locale
)
values
  (
    '11111111-1111-1111-1111-111111111111',
    'Leave School A', 'leave-school-a', 'active',
    'owner.leave@school-app.test', 'school', 'Asia/Karachi', 'en'
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    'Leave School B', 'leave-school-b', 'active',
    'other.leave@school-app.test', 'school', 'Asia/Karachi', 'en'
  );

insert into public.school_memberships (id, school_id, user_id, role, status)
values
  (
    'eeeeeeee-1111-4111-8111-111111111111',
    '11111111-1111-1111-1111-111111111111',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'owner', 'active'
  ),
  (
    'eeeeeeee-2222-4222-8222-222222222222',
    '11111111-1111-1111-1111-111111111111',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'teacher', 'active'
  ),
  (
    'eeeeeeee-3333-4333-8333-333333333333',
    '11111111-1111-1111-1111-111111111111',
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    'staff', 'active'
  ),
  (
    'eeeeeeee-4444-4444-8444-444444444444',
    '22222222-2222-2222-2222-222222222222',
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    'owner', 'active'
  );

-- Teacher applies
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"}', true);

select lives_ok(
  $$
    select public.apply_school_staff_leave(
      '11111111-1111-1111-1111-111111111111',
      '2026-12-20'::date,
      '2026-12-22'::date,
      'Family event'
    )
  $$,
  'teacher can apply for leave'
);

select is(
  (select count(*)::integer from public.school_staff_leave_requests
   where school_id = '11111111-1111-1111-1111-111111111111'
     and status = 'pending'),
  1,
  'pending leave row exists'
);

-- Staff applies
select set_config('request.jwt.claims', '{"sub":"dddddddd-dddd-dddd-dddd-dddddddddddd"}', true);

select lives_ok(
  $$
    select public.apply_school_staff_leave(
      '11111111-1111-1111-1111-111111111111',
      '2026-12-24'::date,
      '2026-12-24'::date,
      'Medical'
    )
  $$,
  'staff can apply for leave'
);

-- Owner cannot apply via applicant RPC
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"}', true);

select throws_ok(
  $$
    select public.apply_school_staff_leave(
      '11111111-1111-1111-1111-111111111111',
      '2026-12-01'::date,
      '2026-12-01'::date,
      'Should fail'
    )
  $$,
  '42501',
  null,
  'owner cannot apply as staff leave applicant'
);

-- Manager approves teacher request
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"}', true);

select lives_ok(
  $$
    select public.decide_school_staff_leave(
      (select id from public.school_staff_leave_requests
       where applicant_membership_id = 'eeeeeeee-2222-4222-8222-222222222222'
       limit 1),
      'approved',
      'Approved'
    )
  $$,
  'owner can approve leave'
);

-- Teacher cannot approve
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"}', true);

select throws_ok(
  $$
    select public.decide_school_staff_leave(
      (select id from public.school_staff_leave_requests
       where applicant_membership_id = 'eeeeeeee-3333-4333-8333-333333333333'
       limit 1),
      'approved',
      'Nope'
    )
  $$,
  '42501',
  null,
  'teacher cannot approve leave'
);

-- Cross-tenant manager deny select
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc"}', true);

select is(
  (select count(*)::integer from public.school_staff_leave_requests
   where school_id = '11111111-1111-1111-1111-111111111111'),
  0,
  'cross-tenant cannot select leave requests'
);

-- Applicant sees own
select set_config('request.jwt.claims', '{"sub":"dddddddd-dddd-dddd-dddd-dddddddddddd"}', true);

select is(
  (select count(*)::integer from public.school_staff_leave_requests
   where applicant_membership_id = 'eeeeeeee-3333-4333-8333-333333333333'),
  1,
  'staff sees own leave request'
);

-- Cancel pending
select lives_ok(
  $$
    select public.cancel_school_staff_leave(
      (select id from public.school_staff_leave_requests
       where applicant_membership_id = 'eeeeeeee-3333-4333-8333-333333333333'
       limit 1)
    )
  $$,
  'applicant can cancel pending leave'
);

select is(
  (select status from public.school_staff_leave_requests
   where applicant_membership_id = 'eeeeeeee-3333-4333-8333-333333333333'),
  'cancelled',
  'status is cancelled'
);

-- Direct insert denied
select throws_ok(
  $$
    insert into public.school_staff_leave_requests (
      school_id, applicant_membership_id, start_date, end_date, reason, status
    )
    values (
      '11111111-1111-1111-1111-111111111111',
      'eeeeeeee-2222-4222-8222-222222222222',
      '2026-01-01', '2026-01-02', 'Hack', 'pending'
    )
  $$,
  '42501',
  null,
  'direct insert denied without grant'
);

select * from finish();
rollback;
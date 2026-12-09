-- School RBAC phase 3: manager staff password recovery RPC + RLS visibility
begin;

create extension if not exists pgtap with schema extensions;

select plan(4);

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
    'authenticated', 'authenticated', 'admin.phase3@school-app.test',
    crypt('test-password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'authenticated', 'authenticated', 'teacher.phase3@school-app.test',
    crypt('test-password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    now(), now()
  );

insert into public.profiles (id, full_name)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Admin Phase3'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Teacher Phase3');

insert into public.schools (id, name, slug, status, institution_type)
values (
  '11111111-1111-1111-1111-111111111111',
  'Phase3 School',
  'phase3-school',
  'active',
  'school'
);

insert into public.school_memberships (id, school_id, user_id, role, status)
values
  (
    '33333333-3333-3333-3333-333333333333',
    '11111111-1111-1111-1111-111111111111',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'admin',
    'active'
  ),
  (
    '44444444-4444-4444-4444-444444444444',
    '11111111-1111-1111-1111-111111111111',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'teacher',
    'active'
  );

-- Admin can request recovery for teacher
set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  true
);
select set_config('request.jwt.claim.role', 'authenticated', true);

select lives_ok(
  $$
    select public.request_school_staff_password_recovery(
      '44444444-4444-4444-4444-444444444444'::uuid,
      'Locked out after laptop replacement'
    )
  $$,
  'admin requests staff password recovery'
);

select is(
  (
    select count(*)::bigint
    from public.school_password_recovery_requests
    where school_id = '11111111-1111-1111-1111-111111111111'
      and membership_id = '44444444-4444-4444-4444-444444444444'
      and status = 'pending'
  ),
  1::bigint,
  'pending recovery row created for teacher'
);

-- Teacher cannot read recovery queue
select set_config(
  'request.jwt.claim.sub',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  true
);

select is(
  (
    select count(*)::bigint
    from public.school_password_recovery_requests
    where school_id = '11111111-1111-1111-1111-111111111111'
  ),
  0::bigint,
  'teacher cannot select school password recovery requests'
);

-- Teacher cannot request recovery for another member
select throws_ok(
  $$
    select public.request_school_staff_password_recovery(
      '33333333-3333-3333-3333-333333333333'::uuid,
      'Should not be allowed by teacher'
    )
  $$,
  '42501',
  'Not authorized to request staff password recovery',
  'teacher cannot submit manager recovery RPC'
);

select * from finish();
rollback;
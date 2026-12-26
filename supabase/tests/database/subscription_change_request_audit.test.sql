-- Approving a school plan change writes school-scoped audit rows (not organization_id).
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
    'authenticated', 'authenticated', 'op.change@school-app.test',
    crypt('test-password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'authenticated', 'authenticated', 'owner.change@school-app.test',
    crypt('test-password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    now(), now()
  );

insert into public.profiles (id, full_name)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Operator'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'School Owner');

insert into public.platform_operators (user_id, role, status)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'operator', 'active');

insert into public.schools (id, name, slug, status, institution_type)
values (
  '22222222-2222-2222-2222-222222222222',
  'Change Audit School',
  'change-audit-school',
  'active',
  'school'
);

insert into public.school_memberships (school_id, user_id, role, status)
values (
  '22222222-2222-2222-2222-222222222222',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  'owner',
  'active'
);

set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  true
);
select set_config('request.jwt.claim.role', 'authenticated', true);

select lives_ok(
  $$
    select * from public.assign_school_subscription(
      '22222222-2222-2222-2222-222222222222',
      'basic',
      'active'
    )
  $$,
  'operator assigns basic plan'
);

select set_config(
  'request.jwt.claim.sub',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  true
);

select lives_ok(
  $$
    select * from public.request_school_subscription_change(
      '22222222-2222-2222-2222-222222222222',
      'upgrade',
      'premium'
    )
  $$,
  'owner requests upgrade to premium'
);

select set_config(
  'request.jwt.claim.sub',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  true
);

select lives_ok(
  $$
    select * from public.review_school_subscription_change_request(
      (
        select id from public.school_subscription_change_requests
        where school_id = '22222222-2222-2222-2222-222222222222'
          and status = 'pending'
        limit 1
      ),
      'approve',
      'Approved in test'
    )
  $$,
  'operator approves plan change without audit FK error'
);

select results_eq(
  $$
    select organization_id is null, school_id
    from public.audit_events
    where action = 'platform.subscription.change_approved'
      and target_type = 'school_subscription_change_request'
    order by created_at desc
    limit 1
  $$,
  $$
    values (
      true,
      '22222222-2222-2222-2222-222222222222'::uuid
    )
  $$,
  'approval audit is school-scoped with null organization_id'
);

select * from finish();

rollback;
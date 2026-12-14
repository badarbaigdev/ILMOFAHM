-- School setup guide prefs (managers only)
-- Run: supabase test db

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
    'authenticated', 'authenticated', 'owner.guide@school-app.test',
    crypt('test-password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'authenticated', 'authenticated', 'teacher.guide@school-app.test',
    crypt('test-password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    now(), now()
  );

insert into public.schools (
  id, name, slug, status, email, institution_type, timezone, default_locale
)
values
  (
    '11111111-1111-1111-1111-111111111111',
    'Guide School', 'guide-school', 'active',
    'owner.guide@school-app.test', 'school', 'Asia/Karachi', 'en'
  );

insert into public.school_memberships (school_id, user_id, role, status)
values
  (
    '11111111-1111-1111-1111-111111111111',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'owner', 'active'
  ),
  (
    '11111111-1111-1111-1111-111111111111',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'teacher', 'active'
  );

select set_config(
  'request.jwt.claim.sub',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  true
);

select lives_ok(
  $$
    select public.upsert_school_setup_guide_state(
      '11111111-1111-1111-1111-111111111111',
      true,
      false,
      false,
      '{"profile":false}'::jsonb
    )
  $$,
  'owner can record setup guide presentation'
);

select isnt(
  (
    select first_presented_at is not null
    from public.school_admin_setup_guide
    where school_id = '11111111-1111-1111-1111-111111111111'
      and user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
  ),
  false,
  'first_presented_at is set'
);

select set_config(
  'request.jwt.claim.sub',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  true
);

select is_empty(
  $$
    select school_id from public.school_admin_setup_guide
  $$,
  'teacher cannot read setup guide prefs'
);

select throws_ok(
  $$
    select public.upsert_school_setup_guide_state(
      '11111111-1111-1111-1111-111111111111',
      true,
      false,
      false,
      '{}'::jsonb
    )
  $$,
  '42501',
  'Not authorized to update setup guide',
  'teacher cannot upsert setup guide'
);

select * from finish();
rollback;
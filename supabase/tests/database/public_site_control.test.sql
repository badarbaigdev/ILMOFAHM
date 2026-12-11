-- Public Site Control allow/deny tests

begin;

create extension if not exists pgtap with schema extensions;

select plan(10);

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
    'authenticated', 'authenticated', 'operator@example.test',
    crypt('test-password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'authenticated', 'authenticated', 'member@example.test',
    crypt('test-password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    now(), now()
  );

insert into public.profiles (id, full_name)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Platform Operator'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'School Member');

insert into public.platform_operators (user_id, role, status)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'operator', 'active');

insert into public.schools (id, name, slug, status)
values (
  '22222222-2222-2222-2222-222222222222',
  'Public Site Test School',
  'public-site-test-school',
  'active'
);

insert into public.public_school_display (
  school_id, is_public_visible, include_in_showcase
)
values (
  '22222222-2222-2222-2222-222222222222',
  true,
  true
)
on conflict (school_id) do update
set
  is_public_visible = excluded.is_public_visible,
  include_in_showcase = excluded.include_in_showcase,
  listing_status = 'approved',
  published_name = 'Public Site Test School',
  published_address_line1 = '1 Test Street',
  published_city = 'Karachi',
  published_institution_label = 'School',
  published_admin_review = 'We run smoothly on ILMOFAHM.';

insert into public.public_school_reviews (
  id, school_id, body, rating, moderation_status, is_publicly_visible
)
values (
  '33333333-3333-3333-3333-333333333333',
  '22222222-2222-2222-2222-222222222222',
  'Hidden pending review',
  5,
  'pending',
  false
);

-- Anonymous public payload excludes pending review
set local role anon;
select is(
  (
    select jsonb_array_length(
      public.get_public_site_payload(false) -> 'reviews'
    )
  ),
  0::bigint,
  'anon payload omits pending reviews'
);

select is(
  (
    select jsonb_array_length(
      public.get_public_site_payload(false) -> 'showcaseSchools'
    )
  ),
  1::bigint,
  'anon payload includes visible showcase school'
);

-- Non-operator cannot read management tables
set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  true
);

select is(
  (
    select count(*)::int
    from public.public_school_display
  ),
  0,
  'non-operator cannot read public_school_display rows'
);

-- Operator can moderate review and expose publicly
select set_config(
  'request.jwt.claim.sub',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  true
);

select lives_ok(
  $$
    select public.moderate_public_school_review(
      '33333333-3333-3333-3333-333333333333',
      'approved',
      true
    )
  $$,
  'operator can approve and publish review'
);

select is(
  (
    select count(*)::bigint
    from public.public_school_reviews
    where id = '33333333-3333-3333-3333-333333333333'
      and moderation_status = 'approved'
      and is_publicly_visible
  ),
  1::bigint,
  'review row is approved and visible'
);

set local role anon;

select is(
  (
    select jsonb_array_length(
      public.get_public_site_payload(false) -> 'reviews'
    )
  ),
  1::bigint,
  'anon payload includes approved published review'
);

select is(
  (
    select (public.get_public_site_payload(false) -> 'showcaseSchools' -> 0 ->> 'name')
  ),
  'Public Site Test School',
  'public school card uses live school record'
);

select throws_ok(
  $$ select public.get_public_site_payload(true) $$,
  '42501',
  null,
  'anon cannot request draft preview payload'
);

select * from finish();

rollback;
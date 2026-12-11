-- Owner login email {slug}.school@ilmofahm.com on provision
begin;

create extension if not exists pgtap with schema extensions;

select plan(6);

select is(
  public.format_school_owner_login_email('allied'),
  'allied.school@ilmofahm.com',
  'formats owner login email'
);

select is(
  public.format_school_owner_login_email('allied', 'academy'),
  'allied.academy@ilmofahm.com',
  'formats academy owner login email'
);

select ok(
  public.is_valid_school_owner_login_email_for_slug(
    'allied.campus@ilmofahm.com',
    'allied'
  ),
  'campus owner login is allowed for slug'
);

select throws_ok(
  $$ select public.normalize_school_provision_slug('admin') $$,
  '22023',
  null,
  'reserved slug rejected'
);

reset role;

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at
)
values (
  '00000000-0000-0000-0000-000000000000',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'authenticated', 'authenticated', 'op-owner@example.test',
  crypt('test-password', gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
  now(), now()
);

insert into public.profiles (id) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
insert into public.platform_operators (user_id, role, status)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'operator', 'active');

insert into public.school_applications (
  id, school_name, applicant_name, applicant_email, city, institution_type, status
)
values (
  '11111111-1111-1111-1111-111111111111',
  'Allied Public School',
  'Principal',
  'principal@gmail.com',
  'Lahore',
  'school',
  'pending'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select lives_ok(
  $$
    select * from public.approve_school_application(
      '11111111-1111-1111-1111-111111111111',
      'approved',
      'Main campus',
      'Allied School',
      'allied',
      null
    )
  $$,
  'approve with custom slug'
);

select is(
  (
    select si.email
    from public.school_invitations as si
    join public.schools as s on s.id = si.school_id
    where s.slug = 'allied'
      and si.role = 'owner'
    limit 1
  ),
  'allied.school@ilmofahm.com',
  'owner invitation uses school login email'
);

select * from finish();
rollback;
begin;
select plan(8);

-- anon submit
select lives_ok(
  $$
    select public.submit_marketing_inbound_lead(
      'contact',
      'Test User',
      'lead@example.test',
      null, null, null,
      'Hello',
      'Message body here',
      '{}'::jsonb,
      '/contact',
      null
    )
  $$,
  'anon can submit contact lead via RPC'
);

select throws_ok(
  $$
    select public.submit_marketing_inbound_lead(
      'contact',
      'Bot',
      'bot@example.test',
      null, null, null, null, null,
      '{}'::jsonb,
      '/contact',
      'http://spam.test'
    )
  $$,
  '42501',
  null,
  'honeypot rejects submission'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000099', true);

select is(
  (select count(*)::int from public.marketing_inbound_leads),
  0,
  'authenticated non-operator cannot select leads (RLS)'
);

-- bootstrap operator for read
insert into public.profiles (id) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')
on conflict do nothing;

insert into public.platform_operators (user_id, role, status)
values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'operator', 'active')
on conflict (user_id) do update set status = 'active';

select set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', true);

select ok(
  (select count(*) >= 1 from public.marketing_inbound_leads),
  'operator can read submitted leads'
);

select lives_ok(
  $$
    select public.set_marketing_inbound_lead_status(
      (select id from public.marketing_inbound_leads limit 1),
      'in_progress',
      'Following up'
    )
  $$,
  'operator can update lead status'
);

select throws_ok(
  $$
    insert into public.marketing_inbound_leads (kind, contact_email)
    values ('contact', 'x@y.z')
  $$,
  '42501',
  null,
  'direct insert denied for authenticated'
);

select * from finish();
rollback;
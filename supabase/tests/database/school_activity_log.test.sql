-- School activity log + attendance reminders
-- Run: supabase test db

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
    'authenticated', 'authenticated', 'owner.log@school-app.test',
    crypt('test-password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'authenticated', 'authenticated', 'teacher.log@school-app.test',
    crypt('test-password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    'authenticated', 'authenticated', 'staff.log@school-app.test',
    crypt('test-password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    now(), now()
  );

insert into public.profiles (id, full_name)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Owner Ali'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Teacher Sara');

insert into public.schools (
  id, name, slug, status, email, institution_type, timezone, default_locale
)
values
  (
    '11111111-1111-1111-1111-111111111111',
    'Log School', 'log-school', 'active',
    'owner.log@school-app.test', 'school', 'Asia/Karachi', 'en'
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
  ),
  (
    '11111111-1111-1111-1111-111111111111',
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    'staff', 'active'
  );

insert into public.school_academic_years (
  id, school_id, name, start_date, end_date, status
)
values
  (
    'eeeeeeee-1111-4111-8111-111111111111',
    '11111111-1111-1111-1111-111111111111',
    '2026', '2026-01-01', '2026-12-31', 'active'
  );

insert into public.school_grades (id, school_id, academic_year_id, name, sort_order)
values
  (
    'ffffffff-1111-4111-8111-111111111111',
    '11111111-1111-1111-1111-111111111111',
    'eeeeeeee-1111-4111-8111-111111111111',
    '2', 2
  );

insert into public.school_sections (id, school_id, grade_id, name)
values
  (
    'cccccccc-1111-4111-8111-111111111111',
    '11111111-1111-1111-1111-111111111111',
    'ffffffff-1111-4111-8111-111111111111',
    'A'
  );

insert into public.school_students (
  id, school_id, student_number, first_name, last_name, status
)
values
  (
    '99999999-1111-4111-8111-111111111111',
    '11111111-1111-1111-1111-111111111111',
    'S001', 'Student', 'One', 'active'
  );

insert into public.school_enrolments (
  id, school_id, student_id, section_id, status
)
values
  (
    '88888888-1111-4111-8111-111111111111',
    '11111111-1111-1111-1111-111111111111',
    '99999999-1111-4111-8111-111111111111',
    'cccccccc-1111-4111-8111-111111111111',
    'active'
  );

insert into public.school_teacher_section_assignments (
  school_id, section_id, teacher_user_id
)
values
  (
    '11111111-1111-1111-1111-111111111111',
    'cccccccc-1111-4111-8111-111111111111',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
  );

select set_config(
  'request.jwt.claim.sub',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  true
);

select lives_ok(
  $$
    select public.open_school_attendance_session(
      '11111111-1111-1111-1111-111111111111',
      'cccccccc-1111-4111-8111-111111111111',
      '2026-10-22'
    )
  $$,
  'teacher opens attendance session'
);

select lives_ok(
  $$
    select public.save_school_attendance_marks(
      (select id from public.school_attendance_sessions limit 1),
      jsonb_build_array(
        jsonb_build_object(
          'student_id', '99999999-1111-4111-8111-111111111111',
          'status', 'present'
        )
      )
    )
  $$,
  'teacher saves marks'
);

select cmp_ok(
  (
    select char_length(activity_summary)
    from public.submit_school_attendance_session(
      (select id from public.school_attendance_sessions limit 1)
    )
  ),
  '>',
  10,
  'submit returns human-readable activity summary'
);

select set_config(
  'request.jwt.claim.sub',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  true
);

select results_eq(
  $$
    select count(*)::integer
    from public.school_activity_log
    where school_id = '11111111-1111-1111-1111-111111111111'
      and event_type = 'attendance_submitted'
  $$,
  $$ values (1) $$,
  'owner sees attendance submitted log'
);

select set_config(
  'request.jwt.claim.sub',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  true
);

select is_empty(
  $$
    select id from public.school_activity_log
    where event_type = 'attendance_submitted'
  $$,
  'teacher cannot read submitted attendance logs'
);

select set_config(
  'request.jwt.claim.sub',
  'dddddddd-dddd-dddd-dddd-dddddddddddd',
  true
);

select is_empty(
  $$
    select id from public.school_activity_log
  $$,
  'staff cannot read school activity log'
);

select set_config(
  'request.jwt.claim.sub',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  true
);

select lives_ok(
  $$
    select public.request_school_attendance_marking_reminder(
      '11111111-1111-1111-1111-111111111111',
      'cccccccc-1111-4111-8111-111111111111',
      '2026-10-23'
    )
  $$,
  'owner can send attendance reminder'
);

select set_config(
  'request.jwt.claim.sub',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  true
);

select results_eq(
  $$
    select count(*)::integer
    from public.school_activity_log
    where event_type = 'attendance_reminder'
  $$,
  $$ values (1) $$,
  'teacher sees attendance reminder log'
);

select throws_ok(
  $$
    select public.request_school_attendance_marking_reminder(
      '11111111-1111-1111-1111-111111111111',
      'cccccccc-1111-4111-8111-111111111111',
      '2026-10-24'
    )
  $$,
  '42501',
  'Not authorized to send attendance reminders',
  'teacher cannot send reminders'
);

select throws_ok(
  $$
    select public.append_school_activity_log(
      '11111111-1111-1111-1111-111111111111',
      'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      'attendance_submitted',
      'forged',
      '{}'::jsonb
    )
  $$,
  '42501',
  null,
  'authenticated cannot call append_school_activity_log directly'
);

select * from finish();
rollback;
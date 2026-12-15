-- Human-readable school activity feed (attendance marked, reminders, etc.)

create table if not exists public.school_activity_log (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  actor_user_id uuid references auth.users (id) on delete set null,
  event_type text not null,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint school_activity_log_event_type_check check (
    event_type in ('attendance_submitted', 'attendance_reminder')
  ),
  constraint school_activity_log_summary_len check (char_length(summary) <= 500)
);

create index if not exists school_activity_log_school_created_idx
  on public.school_activity_log (school_id, created_at desc);

alter table public.school_activity_log enable row level security;

revoke all on table public.school_activity_log from public, anon;
grant select on table public.school_activity_log to authenticated;

-- Managers read all school logs; teachers may read reminders for their school.
create policy school_activity_log_select_manager
on public.school_activity_log
for select
to authenticated
using (public.is_school_manager(school_id));

create policy school_activity_log_select_teacher_reminder
on public.school_activity_log
for select
to authenticated
using (
  event_type = 'attendance_reminder'
  and exists (
    select 1
    from public.school_memberships as m
    where m.school_id = school_activity_log.school_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and m.role = 'teacher'
  )
  and (
    coalesce(jsonb_array_length(metadata -> 'teacher_user_ids'), 0) = 0
    or exists (
      select 1
      from jsonb_array_elements_text(metadata -> 'teacher_user_ids') as tid
      where tid::uuid = (select auth.uid())
    )
  )
);

-- Inserts only via security definer RPCs (append_school_activity_log).
create policy school_activity_log_deny_insert
on public.school_activity_log
for insert
to authenticated
with check (false);

create or replace function public.append_school_activity_log(
  p_school_id uuid,
  p_actor_user_id uuid,
  p_event_type text,
  p_summary text,
  p_metadata jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if p_school_id is null or p_event_type is null or nullif(trim(p_summary), '') is null then
    raise exception 'school_id, event_type, and summary are required'
      using errcode = '22023';
  end if;
  if p_event_type not in ('attendance_submitted', 'attendance_reminder') then
    raise exception 'invalid event_type' using errcode = '22023';
  end if;

  insert into public.school_activity_log (
    school_id, actor_user_id, event_type, summary, metadata
  )
  values (
    p_school_id,
    p_actor_user_id,
    p_event_type,
    trim(p_summary),
    coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.append_school_activity_log(
  uuid, uuid, text, text, jsonb
) from public, anon, authenticated;

create or replace function public.request_school_attendance_marking_reminder(
  p_school_id uuid,
  p_section_id uuid,
  p_attendance_date date default (current_date)
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_role text;
  v_grade_name text;
  v_section_name text;
  v_actor_name text;
  v_tz text;
  v_summary text;
  v_log_id uuid;
  v_teacher_ids uuid[];
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if not public.is_school_manager(p_school_id) then
    raise exception 'Not authorized to send attendance reminders'
      using errcode = '42501';
  end if;

  select g.name, sec.name, s.timezone
  into v_grade_name, v_section_name, v_tz
  from public.school_sections as sec
  join public.school_grades as g on g.id = sec.grade_id
  join public.schools as s on s.id = sec.school_id
  where sec.id = p_section_id
    and sec.school_id = p_school_id;

  if v_grade_name is null then
    raise exception 'Section not found' using errcode = 'P0002';
  end if;

  select coalesce(
    nullif(trim(p.full_name), ''),
    u.email::text,
    'School admin'
  )
  into v_actor_name
  from auth.users as u
  left join public.profiles as p on p.id = u.id
  where u.id = v_user_id;

  select m.role into v_role
  from public.school_memberships as m
  where m.school_id = p_school_id
    and m.user_id = v_user_id
    and m.status = 'active'
  limit 1;

  select coalesce(array_agg(distinct a.teacher_user_id), '{}'::uuid[])
  into v_teacher_ids
  from public.school_teacher_section_assignments as a
  where a.school_id = p_school_id
    and a.section_id = p_section_id;

  v_summary := format(
    '%s %s attendance reminder for %s — sent by %s at %s',
    v_grade_name,
    v_section_name,
    to_char(p_attendance_date, 'YYYY-MM-DD'),
    v_actor_name,
    to_char(
      now() at time zone coalesce(nullif(v_tz, ''), 'Asia/Karachi'),
      'HH12:MI AM'
    )
  );

  v_log_id := public.append_school_activity_log(
    p_school_id,
    v_user_id,
    'attendance_reminder',
    v_summary,
    jsonb_build_object(
      'section_id', p_section_id,
      'grade_name', v_grade_name,
      'section_name', v_section_name,
      'attendance_date', p_attendance_date,
      'teacher_user_ids', to_jsonb(v_teacher_ids)
    )
  );

  perform public.write_audit_event(
    null,
    v_user_id,
    'school.attendance.reminder_sent',
    'school_section',
    p_section_id,
    jsonb_build_object(
      'attendance_date', p_attendance_date,
      'teacher_count', coalesce(array_length(v_teacher_ids, 1), 0)
    ),
    'success',
    v_role,
    p_school_id
  );

  return v_log_id;
end;
$$;

revoke all on function public.request_school_attendance_marking_reminder(
  uuid, uuid, date
) from public, anon;
grant execute on function public.request_school_attendance_marking_reminder(
  uuid, uuid, date
) to authenticated;

-- Postgres cannot change RETURNS TABLE shape with CREATE OR REPLACE.
drop function if exists public.submit_school_attendance_session(uuid);

-- After successful attendance submit, append a human-readable school log line.
create function public.submit_school_attendance_session(
  p_session_id uuid
)
returns table (
  session_id uuid,
  status text,
  submitted_at timestamptz,
  activity_summary text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_role text;
  v_school_id uuid;
  v_section_id uuid;
  v_status text;
  v_submitted_at timestamptz;
  v_mark_count integer;
  v_grade_name text;
  v_section_name text;
  v_actor_name text;
  v_tz text;
  v_summary text;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_session_id is null then
    raise exception 'session is required' using errcode = '22023';
  end if;

  select s.school_id, s.section_id, s.status
  into v_school_id, v_section_id, v_status
  from public.school_attendance_sessions as s
  where s.id = p_session_id;
  if not found then
    raise exception 'Attendance session not found' using errcode = 'P0002';
  end if;
  if not public.can_record_school_attendance_section(v_school_id, v_section_id) then
    raise exception 'Not authorized to record attendance' using errcode = '42501';
  end if;
  if v_status = 'submitted' then
    raise exception 'Attendance session is already submitted'
      using errcode = '22023';
  end if;

  select count(*)::integer into v_mark_count
  from public.school_attendance_marks as mk
  where mk.session_id = p_session_id;
  if coalesce(v_mark_count, 0) < 1 then
    raise exception 'Cannot submit an empty attendance roster'
      using errcode = '22023';
  end if;

  select m.role into v_role
  from public.school_memberships as m
  where m.school_id = v_school_id
    and m.user_id = v_user_id
    and m.status = 'active'
  limit 1;

  v_submitted_at := now();
  update public.school_attendance_sessions as s
  set status = 'submitted',
      submitted_by = v_user_id,
      submitted_at = v_submitted_at
  where s.id = p_session_id;

  select g.name, sec.name, sch.timezone
  into v_grade_name, v_section_name, v_tz
  from public.school_sections as sec
  join public.school_grades as g on g.id = sec.grade_id
  join public.schools as sch on sch.id = sec.school_id
  where sec.id = v_section_id;

  select coalesce(
    nullif(trim(p.full_name), ''),
    u.email::text,
    'Staff'
  )
  into v_actor_name
  from auth.users as u
  left join public.profiles as p on p.id = u.id
  where u.id = v_user_id;

  v_summary := format(
    'Class %s %s attendance marked by %s at %s',
    coalesce(v_grade_name, '—'),
    coalesce(v_section_name, '—'),
    v_actor_name,
    to_char(
      v_submitted_at at time zone coalesce(nullif(v_tz, ''), 'Asia/Karachi'),
      'HH12:MI AM'
    )
  );

  perform public.append_school_activity_log(
    v_school_id,
    v_user_id,
    'attendance_submitted',
    v_summary,
    jsonb_build_object(
      'session_id', p_session_id,
      'section_id', v_section_id,
      'grade_name', v_grade_name,
      'section_name', v_section_name,
      'mark_count', v_mark_count
    )
  );

  perform public.write_audit_event(
    null,
    v_user_id,
    'school.attendance.session_submitted',
    'school_attendance_session',
    p_session_id,
    jsonb_build_object('mark_count', v_mark_count),
    'success',
    v_role,
    v_school_id
  );

  session_id := p_session_id;
  status := 'submitted';
  submitted_at := v_submitted_at;
  activity_summary := v_summary;
  return next;
end;
$$;

revoke all on function public.submit_school_attendance_session(uuid)
  from public, anon;
grant execute on function public.submit_school_attendance_session(uuid)
  to authenticated;
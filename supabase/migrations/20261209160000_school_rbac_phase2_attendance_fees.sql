-- School RBAC phase 2: class-scoped attendance, fee read isolation, guardian updates.

-- ---------------------------------------------------------------------------
-- Attendance helpers
-- ---------------------------------------------------------------------------

create or replace function public.can_read_school_attendance_section(
  p_school_id uuid,
  p_section_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_school_manager(p_school_id)
    or exists (
      select 1
      from public.school_memberships as m
      where m.school_id = p_school_id
        and m.user_id = (select auth.uid())
        and m.status = 'active'
        and m.role = 'staff'
    )
    or public.teacher_assigned_to_section(p_school_id, p_section_id);
$$;

revoke all on function public.can_read_school_attendance_section(uuid, uuid)
  from public;
grant execute on function public.can_read_school_attendance_section(uuid, uuid)
  to authenticated;

create or replace function public.can_record_school_attendance_section(
  p_school_id uuid,
  p_section_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_school_manager(p_school_id)
    or public.teacher_assigned_to_section(p_school_id, p_section_id);
$$;

comment on function public.can_record_school_attendance_section(uuid, uuid) is
  'Managers or teachers assigned to the section may open/save/submit attendance.';

revoke all on function public.can_record_school_attendance_section(uuid, uuid)
  from public;
grant execute on function public.can_record_school_attendance_section(uuid, uuid)
  to authenticated;

create or replace function public.can_record_school_attendance(p_school_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_school_manager(p_school_id)
    or (
      public.is_school_teacher(p_school_id)
      and public.teacher_has_section_assignments(p_school_id)
    );
$$;

comment on function public.can_record_school_attendance(uuid) is
  'School-level gate: manager or teacher with at least one class assignment.';

-- ---------------------------------------------------------------------------
-- Fee read helper (accountant / owner / admin only)
-- ---------------------------------------------------------------------------

create or replace function public.can_read_school_fee_records(p_school_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_school_fee_manager(p_school_id);
$$;

revoke all on function public.can_read_school_fee_records(uuid) from public;
grant execute on function public.can_read_school_fee_records(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Attendance RLS (section-scoped for teachers)
-- ---------------------------------------------------------------------------

drop policy if exists school_attendance_sessions_select_member
  on public.school_attendance_sessions;

create policy school_attendance_sessions_select_scoped
on public.school_attendance_sessions
for select to authenticated
using (
  public.is_platform_operator()
  or public.can_read_school_attendance_section(school_id, section_id)
);

drop policy if exists school_attendance_marks_select_member
  on public.school_attendance_marks;

create policy school_attendance_marks_select_scoped
on public.school_attendance_marks
for select to authenticated
using (
  public.is_platform_operator()
  or exists (
    select 1
    from public.school_attendance_sessions as sess
    where sess.id = session_id
      and public.can_read_school_attendance_section(sess.school_id, sess.section_id)
  )
);

-- ---------------------------------------------------------------------------
-- Fee RLS (fee managers only)
-- ---------------------------------------------------------------------------

drop policy if exists school_fee_heads_select_member on public.school_fee_heads;
create policy school_fee_heads_select_fee_roles
on public.school_fee_heads
for select to authenticated
using (
  public.is_platform_operator()
  or public.can_read_school_fee_records(school_id)
);

drop policy if exists school_fee_charges_select_member on public.school_fee_charges;
create policy school_fee_charges_select_fee_roles
on public.school_fee_charges
for select to authenticated
using (
  public.is_platform_operator()
  or public.can_read_school_fee_records(school_id)
);

drop policy if exists school_fee_payments_select_member on public.school_fee_payments;
create policy school_fee_payments_select_fee_roles
on public.school_fee_payments
for select to authenticated
using (
  public.is_platform_operator()
  or public.can_read_school_fee_records(school_id)
);

-- ---------------------------------------------------------------------------
-- Attendance RPCs: section assignment enforcement
-- ---------------------------------------------------------------------------

create or replace function public.open_school_attendance_session(
  p_school_id uuid,
  p_section_id uuid,
  p_attendance_date date
)
returns table (
  session_id uuid,
  school_id uuid,
  section_id uuid,
  attendance_date date,
  status text,
  mark_count integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_role text;
  v_section_school uuid;
  v_id uuid;
  v_status text;
  v_count integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_school_id is null or p_section_id is null or p_attendance_date is null then
    raise exception 'school, section, and date are required' using errcode = '22023';
  end if;
  if not public.can_record_school_attendance_section(p_school_id, p_section_id) then
    raise exception 'Not authorized to record attendance' using errcode = '42501';
  end if;
  if not public.school_supports_school_workflows(p_school_id) then
    raise exception 'School workflows are not enabled for this institution'
      using errcode = '22023';
  end if;

  select s.school_id into v_section_school
  from public.school_sections as s
  where s.id = p_section_id
    and s.status = 'active';
  if not found then
    raise exception 'Section not found' using errcode = 'P0002';
  end if;
  if v_section_school is distinct from p_school_id then
    raise exception 'Section does not belong to this school' using errcode = '22023';
  end if;

  select m.role into v_role
  from public.school_memberships as m
  where m.school_id = p_school_id
    and m.user_id = v_user_id
    and m.status = 'active'
  limit 1;

  select sess.id, sess.status into v_id, v_status
  from public.school_attendance_sessions as sess
  where sess.section_id = p_section_id
    and sess.attendance_date = p_attendance_date;

  if found then
    select count(*)::integer into v_count
    from public.school_attendance_marks as mk
    where mk.session_id = v_id;

    session_id := v_id;
    school_id := p_school_id;
    section_id := p_section_id;
    attendance_date := p_attendance_date;
    status := v_status;
    mark_count := coalesce(v_count, 0);
    return next;
    return;
  end if;

  insert into public.school_attendance_sessions (
    school_id, section_id, attendance_date, status, opened_by
  )
  values (
    p_school_id, p_section_id, p_attendance_date, 'draft', v_user_id
  )
  returning id into v_id;

  insert into public.school_attendance_marks (
    school_id, session_id, student_id, status
  )
  select
    p_school_id,
    v_id,
    e.student_id,
    'present'
  from public.school_enrolments as e
  inner join public.school_students as st on st.id = e.student_id
  where e.school_id = p_school_id
    and e.section_id = p_section_id
    and e.status = 'enrolled'
    and st.status = 'active';

  get diagnostics v_count = row_count;

  perform public.write_audit_event(
    null,
    v_user_id,
    'school.attendance.session_opened',
    'school_attendance_session',
    v_id,
    jsonb_build_object(
      'section_id', p_section_id,
      'attendance_date', p_attendance_date,
      'mark_count', v_count
    ),
    'success',
    v_role,
    p_school_id
  );

  session_id := v_id;
  school_id := p_school_id;
  section_id := p_section_id;
  attendance_date := p_attendance_date;
  status := 'draft';
  mark_count := coalesce(v_count, 0);
  return next;
end;
$$;

create or replace function public.save_school_attendance_marks(
  p_session_id uuid,
  p_marks jsonb
)
returns table (
  session_id uuid,
  updated_count integer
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
  v_item jsonb;
  v_student_id uuid;
  v_mark_status text;
  v_note text;
  v_updated integer := 0;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_session_id is null then
    raise exception 'session is required' using errcode = '22023';
  end if;
  if p_marks is null or jsonb_typeof(p_marks) <> 'array' then
    raise exception 'marks must be a JSON array' using errcode = '22023';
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
  if v_status <> 'draft' then
    raise exception 'Submitted attendance cannot be bulk-edited; use correction'
      using errcode = '22023';
  end if;

  select m.role into v_role
  from public.school_memberships as m
  where m.school_id = v_school_id
    and m.user_id = v_user_id
    and m.status = 'active'
  limit 1;

  for v_item in select * from jsonb_array_elements(p_marks)
  loop
    begin
      v_student_id := (v_item ->> 'student_id')::uuid;
    exception
      when others then
        raise exception 'Invalid student_id in marks' using errcode = '22023';
    end;
    v_mark_status := nullif(trim(v_item ->> 'status'), '');
    if v_mark_status is null
       or v_mark_status not in (
         'present', 'absent', 'late', 'excused', 'leave', 'half_day'
       ) then
      raise exception 'Invalid attendance status' using errcode = '22023';
    end if;
    v_note := nullif(trim(v_item ->> 'note'), '');
    if v_note is not null and length(v_note) > 500 then
      raise exception 'Note must be 500 characters or fewer' using errcode = '22023';
    end if;

    update public.school_attendance_marks as mk
    set status = v_mark_status,
        note = v_note
    where mk.session_id = p_session_id
      and mk.student_id = v_student_id;

    if found then
      v_updated := v_updated + 1;
    else
      raise exception 'Student is not on this attendance roster'
        using errcode = 'P0002';
    end if;
  end loop;

  perform public.write_audit_event(
    null,
    v_user_id,
    'school.attendance.marks_saved',
    'school_attendance_session',
    p_session_id,
    jsonb_build_object('updated_count', v_updated),
    'success',
    v_role,
    v_school_id
  );

  session_id := p_session_id;
  updated_count := v_updated;
  return next;
end;
$$;

create or replace function public.submit_school_attendance_session(
  p_session_id uuid
)
returns table (
  session_id uuid,
  status text,
  submitted_at timestamptz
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
  return next;
end;
$$;

-- ---------------------------------------------------------------------------
-- Guardian update: teachers with access to a linked student
-- ---------------------------------------------------------------------------

create or replace function public.update_school_guardian(
  p_guardian_id uuid,
  p_first_name text,
  p_last_name text,
  p_email text default null,
  p_phone text default null,
  p_photo_url text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_role text;
  v_school_id uuid;
  v_first text := nullif(trim(p_first_name), '');
  v_last text := nullif(trim(p_last_name), '');
  v_email text := lower(nullif(trim(p_email), ''));
  v_phone text := nullif(trim(p_phone), '');
  v_photo text := nullif(trim(p_photo_url), '');
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_guardian_id is null then
    raise exception 'guardian_id is required' using errcode = '22023';
  end if;
  if v_first is null or v_last is null then
    raise exception 'Guardian name is required' using errcode = '22023';
  end if;
  if v_email is not null and v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Enter a valid email address' using errcode = '22023';
  end if;
  if v_photo is not null and v_photo !~* '^https://[^\s]+$' then
    raise exception 'Photo URL must be an https URL' using errcode = '22023';
  end if;

  select g.school_id into v_school_id
  from public.school_guardians as g
  where g.id = p_guardian_id
  for update;

  if not found then
    raise exception 'Guardian not found' using errcode = 'P0002';
  end if;

  if not (
    public.is_school_manager(v_school_id)
    or public.teacher_can_access_guardian(v_school_id, p_guardian_id)
  ) then
    raise exception 'Not authorized to manage guardians' using errcode = '42501';
  end if;

  select m.role into v_role
  from public.school_memberships as m
  where m.school_id = v_school_id
    and m.user_id = v_user_id
    and m.status = 'active'
  limit 1;

  update public.school_guardians
  set first_name = v_first,
      last_name = v_last,
      email = v_email,
      phone = v_phone,
      photo_url = v_photo
  where id = p_guardian_id;

  perform public.write_audit_event(
    null,
    v_user_id,
    'school.guardian.updated',
    'school_guardian',
    p_guardian_id,
    jsonb_build_object('first_name', v_first, 'last_name', v_last),
    'success',
    v_role,
    v_school_id
  );
end;
$$;
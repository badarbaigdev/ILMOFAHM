-- Student lifecycle: inactive + deleted statuses, gender required (male/female), status RPCs.

update public.school_students
set status = 'inactive'
where status = 'withdrawn';

alter table public.school_students
  drop constraint if exists school_students_status_valid;

alter table public.school_students
  add constraint school_students_status_valid check (
    status in ('active', 'inactive', 'deleted', 'archived')
  );

comment on column public.school_students.status is
  'active: on roll; inactive: deactivated; deleted: soft-deleted (id retained); archived: legacy.';

-- ---------------------------------------------------------------------------
-- create_school_student — require male/female gender
-- ---------------------------------------------------------------------------

create or replace function public.create_school_student(
  p_school_id uuid,
  p_student_number text,
  p_first_name text,
  p_last_name text,
  p_date_of_birth date default null,
  p_gender text default null,
  p_school_campus_id uuid default null
)
returns table (
  student_id uuid,
  school_id uuid,
  student_number text,
  first_name text,
  last_name text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_role text;
  v_number text := nullif(trim(p_student_number), '');
  v_first text := nullif(trim(p_first_name), '');
  v_last text := nullif(trim(p_last_name), '');
  v_gender text := nullif(trim(p_gender), '');
  v_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_school_id is null then
    raise exception 'school_id is required' using errcode = '22023';
  end if;
  if not public.can_create_school_student(p_school_id) then
    raise exception 'Not authorized to manage students' using errcode = '42501';
  end if;
  if not public.school_supports_school_workflows(p_school_id) then
    raise exception 'Students require a school or mixed institution'
      using errcode = '22023';
  end if;
  if v_number is null then
    raise exception 'Student number is required' using errcode = '22023';
  end if;
  if v_first is null or v_last is null then
    raise exception 'First and last name are required' using errcode = '22023';
  end if;
  if v_gender is null or v_gender not in ('female', 'male') then
    raise exception 'Gender is required (male or female)' using errcode = '22023';
  end if;
  if p_school_campus_id is not null then
    if not exists (
      select 1 from public.school_campuses as c
      where c.id = p_school_campus_id
        and c.school_id = p_school_id
    ) then
      raise exception 'Campus not found in this school' using errcode = 'P0002';
    end if;
  end if;

  select m.role into v_role
  from public.school_memberships as m
  where m.school_id = p_school_id
    and m.user_id = v_user_id
    and m.status = 'active'
  limit 1;

  insert into public.school_students (
    school_id, school_campus_id, student_number, first_name, last_name,
    date_of_birth, gender
  )
  values (
    p_school_id, p_school_campus_id, v_number, v_first, v_last,
    p_date_of_birth, v_gender
  )
  returning id into v_id;

  perform public.write_audit_event(
    null,
    v_user_id,
    'school.student.created',
    'school_student',
    v_id,
    jsonb_build_object(
      'student_number', v_number,
      'first_name', v_first,
      'last_name', v_last
    ),
    'success',
    v_role,
    p_school_id
  );

  student_id := v_id;
  school_id := p_school_id;
  student_number := v_number;
  first_name := v_first;
  last_name := v_last;
  return next;
end;
$$;

-- ---------------------------------------------------------------------------
-- update_school_student — require male/female when gender provided; block deleted
-- ---------------------------------------------------------------------------

create or replace function public.update_school_student(
  p_student_id uuid,
  p_student_number text,
  p_first_name text,
  p_last_name text,
  p_date_of_birth date default null,
  p_gender text default null,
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
  v_current_status text;
  v_number text := nullif(trim(p_student_number), '');
  v_first text := nullif(trim(p_first_name), '');
  v_last text := nullif(trim(p_last_name), '');
  v_gender text := nullif(trim(p_gender), '');
  v_photo text := nullif(trim(p_photo_url), '');
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_student_id is null then
    raise exception 'student_id is required' using errcode = '22023';
  end if;
  if v_number is null or v_first is null or v_last is null then
    raise exception 'Student number and name are required' using errcode = '22023';
  end if;
  if v_gender is null or v_gender not in ('female', 'male') then
    raise exception 'Gender is required (male or female)' using errcode = '22023';
  end if;
  if v_photo is not null and v_photo !~* '^https://[^\s]+$' then
    raise exception 'Photo URL must be an https URL' using errcode = '22023';
  end if;

  select s.school_id, s.status
  into v_school_id, v_current_status
  from public.school_students as s
  where s.id = p_student_id
  for update;

  if not found then
    raise exception 'Student not found' using errcode = 'P0002';
  end if;
  if v_current_status = 'deleted' then
    raise exception 'Deleted student records cannot be edited' using errcode = '22023';
  end if;
  if not public.is_school_manager(v_school_id) then
    raise exception 'Not authorized to manage students' using errcode = '42501';
  end if;

  select m.role into v_role
  from public.school_memberships as m
  where m.school_id = v_school_id
    and m.user_id = v_user_id
    and m.status = 'active'
  limit 1;

  update public.school_students
  set student_number = v_number,
      first_name = v_first,
      last_name = v_last,
      date_of_birth = p_date_of_birth,
      gender = v_gender,
      photo_url = v_photo
  where id = p_student_id;

  perform public.write_audit_event(
    null,
    v_user_id,
    'school.student.updated',
    'school_student',
    p_student_id,
    jsonb_build_object(
      'student_number', v_number,
      'first_name', v_first,
      'last_name', v_last
    ),
    'success',
    v_role,
    v_school_id
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- set_school_student_status — deactivate, reactivate, soft-delete
-- ---------------------------------------------------------------------------

create or replace function public.set_school_student_status(
  p_student_id uuid,
  p_status text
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
  v_before text;
  v_status text := nullif(lower(trim(p_status)), '');
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_student_id is null or v_status is null then
    raise exception 'student_id and status are required' using errcode = '22023';
  end if;
  if v_status not in ('active', 'inactive', 'deleted') then
    raise exception 'Invalid student status' using errcode = '22023';
  end if;

  select s.school_id, s.status
  into v_school_id, v_before
  from public.school_students as s
  where s.id = p_student_id
  for update;

  if not found then
    raise exception 'Student not found' using errcode = 'P0002';
  end if;
  if not public.is_school_manager(v_school_id) then
    raise exception 'Not authorized to manage students' using errcode = '42501';
  end if;
  if v_before = 'deleted' then
    raise exception 'Deleted student records cannot change status' using errcode = '22023';
  end if;
  if v_before = v_status then
    return;
  end if;

  if v_status = 'deleted' and exists (
    select 1
    from public.school_enrolments as e
    where e.student_id = p_student_id
      and e.status = 'enrolled'
  ) then
    raise exception 'Withdraw active enrolments before deleting this student'
      using errcode = '22023';
  end if;

  select m.role into v_role
  from public.school_memberships as m
  where m.school_id = v_school_id
    and m.user_id = v_user_id
    and m.status = 'active'
  limit 1;

  update public.school_students
  set status = v_status
  where id = p_student_id;

  perform public.write_audit_event(
    null,
    v_user_id,
  case
    when v_status = 'inactive' then 'school.student.deactivated'
    when v_status = 'deleted' then 'school.student.deleted'
    else 'school.student.reactivated'
  end,
    'school_student',
    p_student_id,
    jsonb_build_object(
      'before', v_before,
      'after', v_status
    ),
    'success',
    v_role,
    v_school_id
  );
end;
$$;

revoke all on function public.set_school_student_status(uuid, text) from public, anon;
grant execute on function public.set_school_student_status(uuid, text) to authenticated;
-- School staff RBAC phase 1: teacher section assignments, scoped reads, selected writes.

-- ---------------------------------------------------------------------------
-- school_teacher_section_assignments
-- ---------------------------------------------------------------------------

create table public.school_teacher_section_assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null
    references public.schools (id)
    on delete restrict,
  user_id uuid not null
    references public.profiles (id)
    on delete restrict,
  section_id uuid not null
    references public.school_sections (id)
    on delete restrict,
  assigned_at timestamptz not null default now(),
  assigned_by uuid
    references public.profiles (id),
  constraint school_teacher_section_assignments_unique
    unique (school_id, user_id, section_id)
);

comment on table public.school_teacher_section_assignments is
  'Maps teacher login users to class sections for class-scoped access.';

create index school_teacher_section_assignments_school_user_idx
  on public.school_teacher_section_assignments (school_id, user_id);

create index school_teacher_section_assignments_section_idx
  on public.school_teacher_section_assignments (section_id);

-- Section must belong to the same school (school_id is not derivable from section_id alone in RLS).
create or replace function public.validate_school_teacher_section_assignment()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if not exists (
    select 1
    from public.school_sections as s
    where s.id = new.section_id
      and s.school_id = new.school_id
  ) then
    raise exception 'Section does not belong to this school' using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger school_teacher_section_assignments_validate_section_school
before insert or update of school_id, section_id
on public.school_teacher_section_assignments
for each row execute function public.validate_school_teacher_section_assignment();

create trigger school_teacher_section_assignments_reject_school_id_change
before update on public.school_teacher_section_assignments
for each row execute function public.reject_school_id_change();

alter table public.school_teacher_section_assignments enable row level security;
alter table public.school_teacher_section_assignments force row level security;
revoke all on table public.school_teacher_section_assignments from anon, authenticated;
grant select on table public.school_teacher_section_assignments to authenticated;

create policy school_teacher_section_assignments_select
on public.school_teacher_section_assignments
for select to authenticated
using (
  public.is_platform_operator()
  or public.is_school_manager(school_id)
  or (
    user_id = (select auth.uid())
    and public.is_active_school_member(school_id)
  )
);

-- ---------------------------------------------------------------------------
-- Authorization helpers
-- ---------------------------------------------------------------------------

create or replace function public.is_school_teacher(p_school_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.school_memberships as m
    where m.school_id = p_school_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and m.role = 'teacher'
  );
$$;

comment on function public.is_school_teacher(uuid) is
  'True when the caller is an active teacher membership for the school.';

revoke all on function public.is_school_teacher(uuid) from public;
grant execute on function public.is_school_teacher(uuid) to authenticated;

create or replace function public.teacher_has_section_assignments(p_school_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.school_teacher_section_assignments as a
    where a.school_id = p_school_id
      and a.user_id = (select auth.uid())
  );
$$;

revoke all on function public.teacher_has_section_assignments(uuid) from public;
grant execute on function public.teacher_has_section_assignments(uuid) to authenticated;

create or replace function public.teacher_assigned_to_section(
  p_school_id uuid,
  p_section_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.school_teacher_section_assignments as a
    where a.school_id = p_school_id
      and a.section_id = p_section_id
      and a.user_id = (select auth.uid())
  );
$$;

revoke all on function public.teacher_assigned_to_section(uuid, uuid) from public;
grant execute on function public.teacher_assigned_to_section(uuid, uuid) to authenticated;

create or replace function public.teacher_can_access_student(
  p_school_id uuid,
  p_student_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.school_enrolments as e
    inner join public.school_teacher_section_assignments as a
      on a.school_id = e.school_id
     and a.section_id = e.section_id
     and a.user_id = (select auth.uid())
    where e.school_id = p_school_id
      and e.student_id = p_student_id
      and e.status = 'enrolled'
      and e.section_id is not null
  );
$$;

comment on function public.teacher_can_access_student(uuid, uuid) is
  'True when the caller is assigned to an enrolled section for the student.';

revoke all on function public.teacher_can_access_student(uuid, uuid) from public;
grant execute on function public.teacher_can_access_student(uuid, uuid) to authenticated;

create or replace function public.can_read_school_student(
  p_school_id uuid,
  p_student_id uuid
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
        and m.role in ('accountant', 'staff')
    )
    or public.teacher_can_access_student(p_school_id, p_student_id);
$$;

revoke all on function public.can_read_school_student(uuid, uuid) from public;
grant execute on function public.can_read_school_student(uuid, uuid) to authenticated;

create or replace function public.teacher_can_access_guardian(
  p_school_id uuid,
  p_guardian_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.school_student_guardians as l
    where l.school_id = p_school_id
      and l.guardian_id = p_guardian_id
      and l.status = 'active'
      and public.teacher_can_access_student(p_school_id, l.student_id)
  );
$$;

revoke all on function public.teacher_can_access_guardian(uuid, uuid) from public;
grant execute on function public.teacher_can_access_guardian(uuid, uuid) to authenticated;

create or replace function public.can_read_school_guardian(
  p_school_id uuid,
  p_guardian_id uuid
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
        and m.role in ('accountant', 'staff')
    )
    or public.teacher_can_access_guardian(p_school_id, p_guardian_id);
$$;

revoke all on function public.can_read_school_guardian(uuid, uuid) from public;
grant execute on function public.can_read_school_guardian(uuid, uuid) to authenticated;

create or replace function public.can_manage_school_student(
  p_school_id uuid,
  p_student_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_school_manager(p_school_id)
    or public.teacher_can_access_student(p_school_id, p_student_id);
$$;

revoke all on function public.can_manage_school_student(uuid, uuid) from public;
grant execute on function public.can_manage_school_student(uuid, uuid) to authenticated;

create or replace function public.can_create_school_student(p_school_id uuid)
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

revoke all on function public.can_create_school_student(uuid) from public;
grant execute on function public.can_create_school_student(uuid) to authenticated;

create or replace function public.can_manage_school_guardians_at_school(
  p_school_id uuid
)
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

revoke all on function public.can_manage_school_guardians_at_school(uuid) from public;
grant execute on function public.can_manage_school_guardians_at_school(uuid)
  to authenticated;

-- ---------------------------------------------------------------------------
-- Row level security: scoped reads for students, enrolments, guardians
-- ---------------------------------------------------------------------------

drop policy if exists school_students_select_member on public.school_students;

create policy school_students_select_scoped
on public.school_students
for select to authenticated
using (
  public.is_platform_operator()
  or public.can_read_school_student(school_id, id)
);

drop policy if exists school_enrolments_select_member on public.school_enrolments;

create policy school_enrolments_select_scoped
on public.school_enrolments
for select to authenticated
using (
  public.is_platform_operator()
  or public.can_read_school_student(school_id, student_id)
);

drop policy if exists school_guardians_select_member on public.school_guardians;

create policy school_guardians_select_scoped
on public.school_guardians
for select to authenticated
using (
  public.is_platform_operator()
  or public.can_read_school_guardian(school_id, id)
);

drop policy if exists school_student_guardians_select_member
  on public.school_student_guardians;

create policy school_student_guardians_select_scoped
on public.school_student_guardians
for select to authenticated
using (
  public.is_platform_operator()
  or public.can_read_school_student(school_id, student_id)
);

-- ---------------------------------------------------------------------------
-- set_teacher_section_assignments (principal only)
-- ---------------------------------------------------------------------------

create or replace function public.set_teacher_section_assignments(
  p_school_id uuid,
  p_teacher_user_id uuid,
  p_section_ids uuid[]
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := (select auth.uid());
  v_role text;
  v_target_role text;
  v_section_id uuid;
begin
  if v_actor is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_school_id is null or p_teacher_user_id is null then
    raise exception 'school_id and teacher user_id are required'
      using errcode = '22023';
  end if;
  if not public.can_manage_school_staff(p_school_id) then
    raise exception 'Not authorized to manage teacher assignments'
      using errcode = '42501';
  end if;

  select m.role into v_target_role
  from public.school_memberships as m
  where m.school_id = p_school_id
    and m.user_id = p_teacher_user_id
    and m.status = 'active';
  if v_target_role is distinct from 'teacher' then
    raise exception 'Target user must be an active teacher membership'
      using errcode = '22023';
  end if;

  select m.role into v_role
  from public.school_memberships as m
  where m.school_id = p_school_id
    and m.user_id = v_actor
    and m.status = 'active'
  limit 1;

  delete from public.school_teacher_section_assignments as a
  where a.school_id = p_school_id
    and a.user_id = p_teacher_user_id
    and (
      p_section_ids is null
      or cardinality(p_section_ids) = 0
      or a.section_id <> all (p_section_ids)
    );

  if p_section_ids is not null then
    foreach v_section_id in array p_section_ids loop
      if v_section_id is null then
        continue;
      end if;
      if not exists (
        select 1 from public.school_sections as s
        where s.id = v_section_id
          and s.school_id = p_school_id
          and s.status = 'active'
      ) then
        raise exception 'Section not found in this school' using errcode = 'P0002';
      end if;
      insert into public.school_teacher_section_assignments (
        school_id, user_id, section_id, assigned_by
      )
      values (
        p_school_id, p_teacher_user_id, v_section_id, v_actor
      )
      on conflict on constraint school_teacher_section_assignments_unique
      do nothing;
    end loop;
  end if;

  perform public.write_audit_event(
    null,
    v_actor,
    'school.teacher_section_assignments.updated',
    'school_membership',
    p_teacher_user_id,
    jsonb_build_object(
      'teacher_user_id', p_teacher_user_id,
      'section_ids', coalesce(to_jsonb(p_section_ids), '[]'::jsonb)
    ),
    'success',
    v_role,
    p_school_id
  );
end;
$$;

revoke all on function public.set_teacher_section_assignments(uuid, uuid, uuid[])
  from public, anon;
grant execute on function public.set_teacher_section_assignments(uuid, uuid, uuid[])
  to authenticated;

-- ---------------------------------------------------------------------------
-- Student / enrolment / guardian RPC authorization updates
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
  if v_gender is not null
     and v_gender not in ('female', 'male', 'other', 'unspecified') then
    raise exception 'Invalid gender value' using errcode = '22023';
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
  if v_gender is not null
     and v_gender not in ('female', 'male', 'other', 'unspecified') then
    raise exception 'Invalid gender' using errcode = '22023';
  end if;
  if v_photo is not null and v_photo !~* '^https://[^\s]+$' then
    raise exception 'Photo URL must be an https URL' using errcode = '22023';
  end if;

  select s.school_id into v_school_id
  from public.school_students as s
  where s.id = p_student_id
  for update;

  if not found then
    raise exception 'Student not found' using errcode = 'P0002';
  end if;
  if not public.can_manage_school_student(v_school_id, p_student_id) then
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

create or replace function public.create_school_enrolment(
  p_student_id uuid,
  p_academic_year_id uuid,
  p_grade_id uuid,
  p_section_id uuid default null,
  p_enrolled_on date default null
)
returns table (
  enrolment_id uuid,
  school_id uuid,
  student_id uuid,
  academic_year_id uuid,
  grade_id uuid
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_role text;
  v_school_id uuid;
  v_student_status text;
  v_year_school uuid;
  v_grade_school uuid;
  v_section_grade uuid;
  v_section_school uuid;
  v_enrolled_on date := coalesce(p_enrolled_on, current_date);
  v_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_student_id is null or p_academic_year_id is null or p_grade_id is null then
    raise exception 'student, academic year, and grade are required'
      using errcode = '22023';
  end if;

  select s.school_id, s.status
  into v_school_id, v_student_status
  from public.school_students as s
  where s.id = p_student_id
  for update;

  if not found then
    raise exception 'Student not found' using errcode = 'P0002';
  end if;

  if public.is_school_manager(v_school_id) then
    null;
  elsif public.is_school_teacher(v_school_id) then
    if p_section_id is null then
      raise exception 'Section is required for teacher enrolment'
        using errcode = '22023';
    end if;
    if not public.teacher_assigned_to_section(v_school_id, p_section_id) then
      raise exception 'Not authorized to manage enrolments' using errcode = '42501';
    end if;
  else
    raise exception 'Not authorized to manage enrolments' using errcode = '42501';
  end if;

  if v_student_status is distinct from 'active' then
    raise exception 'Only active students can be enrolled' using errcode = '22023';
  end if;

  select y.school_id into v_year_school
  from public.school_academic_years as y
  where y.id = p_academic_year_id;
  if not found or v_year_school is distinct from v_school_id then
    raise exception 'Academic year not found in this school' using errcode = 'P0002';
  end if;

  select g.school_id into v_grade_school
  from public.school_grades as g
  where g.id = p_grade_id
    and g.status = 'active';
  if not found or v_grade_school is distinct from v_school_id then
    raise exception 'Grade not found in this school' using errcode = 'P0002';
  end if;

  if p_section_id is not null then
    select sec.school_id, sec.grade_id
    into v_section_school, v_section_grade
    from public.school_sections as sec
    where sec.id = p_section_id
      and sec.status = 'active';
    if not found
       or v_section_school is distinct from v_school_id
       or v_section_grade is distinct from p_grade_id then
      raise exception 'Section not found for this grade'
        using errcode = 'P0002';
    end if;
  end if;

  select m.role into v_role
  from public.school_memberships as m
  where m.school_id = v_school_id
    and m.user_id = v_user_id
    and m.status = 'active'
  limit 1;

  insert into public.school_enrolments (
    school_id, student_id, academic_year_id, grade_id, section_id,
    status, enrolled_on
  )
  values (
    v_school_id, p_student_id, p_academic_year_id, p_grade_id, p_section_id,
    'enrolled', v_enrolled_on
  )
  returning id into v_id;

  perform public.write_audit_event(
    null,
    v_user_id,
    'school.enrolment.created',
    'school_enrolment',
    v_id,
    jsonb_build_object(
      'student_id', p_student_id,
      'academic_year_id', p_academic_year_id,
      'grade_id', p_grade_id,
      'section_id', p_section_id
    ),
    'success',
    v_role,
    v_school_id
  );

  enrolment_id := v_id;
  school_id := v_school_id;
  student_id := p_student_id;
  academic_year_id := p_academic_year_id;
  grade_id := p_grade_id;
  return next;
exception
  when unique_violation then
    raise exception 'Student already has an active enrolment for this year'
      using errcode = '23505';
end;
$$;

create or replace function public.create_school_guardian(
  p_school_id uuid,
  p_first_name text,
  p_last_name text,
  p_email text default null,
  p_phone text default null
)
returns table (
  guardian_id uuid,
  school_id uuid,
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
  v_first text := nullif(trim(p_first_name), '');
  v_last text := nullif(trim(p_last_name), '');
  v_email text := lower(nullif(trim(p_email), ''));
  v_phone text := nullif(trim(p_phone), '');
  v_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_school_id is null then
    raise exception 'school_id is required' using errcode = '22023';
  end if;
  if not public.can_manage_school_guardians_at_school(p_school_id) then
    raise exception 'Not authorized to manage guardians' using errcode = '42501';
  end if;
  if not public.school_supports_school_workflows(p_school_id) then
    raise exception 'Guardians require a school or mixed institution'
      using errcode = '22023';
  end if;
  if v_first is null or v_last is null then
    raise exception 'First and last name are required' using errcode = '22023';
  end if;
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Valid email is required' using errcode = '22023';
  end if;

  select m.role into v_role
  from public.school_memberships as m
  where m.school_id = p_school_id
    and m.user_id = v_user_id
    and m.status = 'active'
  limit 1;

  insert into public.school_guardians (
    school_id, first_name, last_name, email, phone
  )
  values (p_school_id, v_first, v_last, v_email, v_phone)
  returning id into v_id;

  perform public.write_audit_event(
    null,
    v_user_id,
    'school.guardian.created',
    'school_guardian',
    v_id,
    jsonb_build_object(
      'first_name', v_first,
      'last_name', v_last,
      'email', v_email
    ),
    'success',
    v_role,
    p_school_id
  );

  guardian_id := v_id;
  school_id := p_school_id;
  first_name := v_first;
  last_name := v_last;
  return next;
end;
$$;

create or replace function public.link_school_student_guardian(
  p_student_id uuid,
  p_guardian_id uuid,
  p_relationship text,
  p_is_primary boolean default false
)
returns table (
  link_id uuid,
  school_id uuid,
  student_id uuid,
  guardian_id uuid
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_role text;
  v_school_id uuid;
  v_student_school uuid;
  v_guardian_school uuid;
  v_rel text := nullif(trim(p_relationship), '');
  v_primary boolean := coalesce(p_is_primary, false);
  v_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_student_id is null or p_guardian_id is null then
    raise exception 'student and guardian are required' using errcode = '22023';
  end if;
  if v_rel is null
     or v_rel not in (
       'mother', 'father', 'guardian', 'grandparent', 'sibling', 'other'
     ) then
    raise exception 'Invalid relationship' using errcode = '22023';
  end if;

  select s.school_id into v_student_school
  from public.school_students as s
  where s.id = p_student_id;
  if not found then
    raise exception 'Student not found' using errcode = 'P0002';
  end if;

  select g.school_id into v_guardian_school
  from public.school_guardians as g
  where g.id = p_guardian_id
    and g.status = 'active';
  if not found then
    raise exception 'Guardian not found' using errcode = 'P0002';
  end if;

  if v_student_school is distinct from v_guardian_school then
    raise exception 'Student and guardian must belong to the same school'
      using errcode = '22023';
  end if;

  v_school_id := v_student_school;

  if not public.can_manage_school_student(v_school_id, p_student_id) then
    raise exception 'Not authorized to manage guardians' using errcode = '42501';
  end if;

  select m.role into v_role
  from public.school_memberships as m
  where m.school_id = v_school_id
    and m.user_id = v_user_id
    and m.status = 'active'
  limit 1;

  if v_primary then
    update public.school_student_guardians as l
    set is_primary = false
    where l.student_id = p_student_id
      and l.is_primary
      and l.status = 'active';
  end if;

  insert into public.school_student_guardians (
    school_id, student_id, guardian_id, relationship, is_primary
  )
  values (
    v_school_id, p_student_id, p_guardian_id, v_rel, v_primary
  )
  returning id into v_id;

  perform public.write_audit_event(
    null,
    v_user_id,
    'school.student_guardian.linked',
    'school_student_guardian',
    v_id,
    jsonb_build_object(
      'student_id', p_student_id,
      'guardian_id', p_guardian_id,
      'relationship', v_rel,
      'is_primary', v_primary
    ),
    'success',
    v_role,
    v_school_id
  );

  link_id := v_id;
  school_id := v_school_id;
  student_id := p_student_id;
  guardian_id := p_guardian_id;
  return next;
end;
$$;
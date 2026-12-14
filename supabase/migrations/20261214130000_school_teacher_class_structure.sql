-- Teachers and school admins may manage grades/sections (classes).
create or replace function public.school_can_manage_class_structure(p_school_id uuid)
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
      and m.role in ('owner', 'admin', 'teacher')
  );
$$;

comment on function public.school_can_manage_class_structure(uuid) is
  'Owner, admin, or active teacher may create/edit/archive grades and sections.';

revoke all on function public.school_can_manage_class_structure(uuid) from public;
grant execute on function public.school_can_manage_class_structure(uuid) to authenticated;

create or replace function public.create_school_grade(
  p_school_id uuid,
  p_name text,
  p_code text default null,
  p_sort_order integer default 1,
  p_school_campus_id uuid default null
)
returns table (
  grade_id uuid,
  school_id uuid,
  name text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_role text;
  v_name text := nullif(trim(p_name), '');
  v_code text := nullif(trim(p_code), '');
  v_sort integer := coalesce(p_sort_order, 1);
  v_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_school_id is null then
    raise exception 'school_id is required' using errcode = '22023';
  end if;
  if not public.school_can_manage_class_structure(p_school_id) then
    raise exception 'Not authorized to manage grades' using errcode = '42501';
  end if;
  if not public.school_supports_school_workflows(p_school_id) then
    raise exception 'Grades require a school or mixed institution'
      using errcode = '22023';
  end if;
  if v_name is null then
    raise exception 'Grade name is required' using errcode = '22023';
  end if;
  if v_sort < 1 then
    raise exception 'sort_order must be >= 1' using errcode = '22023';
  end if;
  if p_school_campus_id is not null then
    if not exists (
      select 1 from public.school_campuses as c
      where c.id = p_school_campus_id
        and c.school_id = p_school_id
    ) then
      raise exception 'Campus not found in this school'
        using errcode = 'P0002';
    end if;
  end if;

  select m.role into v_role
  from public.school_memberships as m
  where m.school_id = p_school_id
    and m.user_id = v_user_id
    and m.status = 'active'
  limit 1;

  insert into public.school_grades (
    school_id, school_campus_id, name, code, sort_order
  )
  values (
    p_school_id, p_school_campus_id, v_name, v_code, v_sort
  )
  returning id into v_id;

  perform public.write_audit_event(
    null,
    v_user_id,
    'school.grade.created',
    'school_grade',
    v_id,
    jsonb_build_object(
      'name', v_name,
      'code', v_code,
      'sort_order', v_sort,
      'school_campus_id', p_school_campus_id
    ),
    'success',
    v_role,
    p_school_id
  );

  grade_id := v_id;
  school_id := p_school_id;
  name := v_name;
  return next;
end;
$$;

create or replace function public.create_school_section(
  p_grade_id uuid,
  p_name text,
  p_capacity integer default null,
  p_school_campus_id uuid default null
)
returns table (
  section_id uuid,
  grade_id uuid,
  school_id uuid,
  name text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_role text;
  v_school_id uuid;
  v_name text := nullif(trim(p_name), '');
  v_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_grade_id is null then
    raise exception 'grade_id is required' using errcode = '22023';
  end if;
  if v_name is null then
    raise exception 'Section name is required' using errcode = '22023';
  end if;
  if p_capacity is not null and p_capacity < 1 then
    raise exception 'capacity must be >= 1' using errcode = '22023';
  end if;

  select g.school_id into v_school_id
  from public.school_grades as g
  where g.id = p_grade_id;

  if not found then
    raise exception 'Grade not found' using errcode = 'P0002';
  end if;
  if not public.school_can_manage_class_structure(v_school_id) then
    raise exception 'Not authorized to manage sections'
      using errcode = '42501';
  end if;
  if not public.school_supports_school_workflows(v_school_id) then
    raise exception 'Sections require a school or mixed institution'
      using errcode = '22023';
  end if;
  if p_school_campus_id is not null then
    if not exists (
      select 1 from public.school_campuses as c
      where c.id = p_school_campus_id
        and c.school_id = v_school_id
    ) then
      raise exception 'Campus not found in this school'
        using errcode = 'P0002';
    end if;
  end if;

  select m.role into v_role
  from public.school_memberships as m
  where m.school_id = v_school_id
    and m.user_id = v_user_id
    and m.status = 'active'
  limit 1;

  insert into public.school_sections (
    school_id, grade_id, school_campus_id, name, capacity
  )
  values (
    v_school_id, p_grade_id, p_school_campus_id, v_name, p_capacity
  )
  returning id into v_id;

  perform public.write_audit_event(
    null,
    v_user_id,
    'school.section.created',
    'school_section',
    v_id,
    jsonb_build_object(
      'grade_id', p_grade_id,
      'name', v_name,
      'capacity', p_capacity,
      'school_campus_id', p_school_campus_id
    ),
    'success',
    v_role,
    v_school_id
  );

  section_id := v_id;
  grade_id := p_grade_id;
  school_id := v_school_id;
  name := v_name;
  return next;
end;
$$;

create or replace function public.archive_school_grade(p_grade_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_role text;
  v_school_id uuid;
  v_old jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select g.school_id,
         jsonb_build_object('name', g.name, 'status', g.status)
  into v_school_id, v_old
  from public.school_grades as g
  where g.id = p_grade_id
  for update;

  if not found then
    raise exception 'Grade not found' using errcode = 'P0002';
  end if;
  if not public.school_can_manage_class_structure(v_school_id) then
    raise exception 'Not authorized to manage grades' using errcode = '42501';
  end if;

  select m.role into v_role
  from public.school_memberships as m
  where m.school_id = v_school_id
    and m.user_id = v_user_id
    and m.status = 'active'
  limit 1;

  update public.school_grades set status = 'archived' where id = p_grade_id;

  perform public.write_audit_event(
    null,
    v_user_id,
    'school.grade.archived',
    'school_grade',
    p_grade_id,
    jsonb_build_object(
      'before', v_old,
      'after', jsonb_build_object('name', v_old->>'name', 'status', 'archived')
    ),
    'success',
    v_role,
    v_school_id
  );
end;
$$;

create or replace function public.update_school_grade(
  p_grade_id uuid,
  p_name text,
  p_code text default null,
  p_sort_order integer default 1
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
  v_name text := nullif(trim(p_name), '');
  v_code text := nullif(trim(p_code), '');
  v_sort integer := coalesce(p_sort_order, 1);
  v_old jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_grade_id is null then
    raise exception 'grade_id is required' using errcode = '22023';
  end if;
  if v_name is null then
    raise exception 'Grade name is required' using errcode = '22023';
  end if;
  if v_sort < 1 then
    raise exception 'sort_order must be >= 1' using errcode = '22023';
  end if;

  select g.school_id,
         jsonb_build_object(
           'name', g.name,
           'code', g.code,
           'sort_order', g.sort_order,
           'status', g.status
         )
  into v_school_id, v_old
  from public.school_grades as g
  where g.id = p_grade_id
  for update;

  if not found then
    raise exception 'Grade not found' using errcode = 'P0002';
  end if;
  if not public.school_can_manage_class_structure(v_school_id) then
    raise exception 'Not authorized to manage grades' using errcode = '42501';
  end if;

  select m.role into v_role
  from public.school_memberships as m
  where m.school_id = v_school_id
    and m.user_id = v_user_id
    and m.status = 'active'
  limit 1;

  update public.school_grades
  set name = v_name,
      code = v_code,
      sort_order = v_sort
  where id = p_grade_id;

  perform public.write_audit_event(
    null,
    v_user_id,
    'school.grade.updated',
    'school_grade',
    p_grade_id,
    jsonb_build_object(
      'before', v_old,
      'after', jsonb_build_object(
        'name', v_name,
        'code', v_code,
        'sort_order', v_sort,
        'status', v_old->>'status'
      )
    ),
    'success',
    v_role,
    v_school_id
  );
end;
$$;

create or replace function public.update_school_section(
  p_section_id uuid,
  p_name text,
  p_capacity integer default null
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
  v_name text := nullif(trim(p_name), '');
  v_old jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_section_id is null then
    raise exception 'section_id is required' using errcode = '22023';
  end if;
  if v_name is null then
    raise exception 'Section name is required' using errcode = '22023';
  end if;
  if p_capacity is not null and p_capacity < 1 then
    raise exception 'capacity must be >= 1' using errcode = '22023';
  end if;

  select s.school_id,
         jsonb_build_object(
           'name', s.name,
           'capacity', s.capacity,
           'status', s.status,
           'grade_id', s.grade_id
         )
  into v_school_id, v_old
  from public.school_sections as s
  where s.id = p_section_id
  for update;

  if not found then
    raise exception 'Section not found' using errcode = 'P0002';
  end if;
  if not public.school_can_manage_class_structure(v_school_id) then
    raise exception 'Not authorized to manage sections' using errcode = '42501';
  end if;

  select m.role into v_role
  from public.school_memberships as m
  where m.school_id = v_school_id
    and m.user_id = v_user_id
    and m.status = 'active'
  limit 1;

  update public.school_sections
  set name = v_name,
      capacity = p_capacity
  where id = p_section_id;

  perform public.write_audit_event(
    null,
    v_user_id,
    'school.section.updated',
    'school_section',
    p_section_id,
    jsonb_build_object(
      'before', v_old,
      'after', jsonb_build_object(
        'name', v_name,
        'capacity', p_capacity,
        'status', v_old->>'status',
        'grade_id', v_old->>'grade_id'
      )
    ),
    'success',
    v_role,
    v_school_id
  );
end;
$$;

create or replace function public.archive_school_section(p_section_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_role text;
  v_school_id uuid;
  v_old jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select s.school_id,
         jsonb_build_object('name', s.name, 'status', s.status)
  into v_school_id, v_old
  from public.school_sections as s
  where s.id = p_section_id
  for update;

  if not found then
    raise exception 'Section not found' using errcode = 'P0002';
  end if;
  if not public.school_can_manage_class_structure(v_school_id) then
    raise exception 'Not authorized to manage sections' using errcode = '42501';
  end if;

  select m.role into v_role
  from public.school_memberships as m
  where m.school_id = v_school_id
    and m.user_id = v_user_id
    and m.status = 'active'
  limit 1;

  update public.school_sections set status = 'archived' where id = p_section_id;

  perform public.write_audit_event(
    null,
    v_user_id,
    'school.section.archived',
    'school_section',
    p_section_id,
    jsonb_build_object(
      'before', v_old,
      'after', jsonb_build_object('name', v_old->>'name', 'status', 'archived')
    ),
    'success',
    v_role,
    v_school_id
  );
end;
$$;


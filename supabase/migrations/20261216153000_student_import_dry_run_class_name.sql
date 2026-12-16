-- Dry-run reads class_name from CSV JSON (matches update_school_student_import_row).

create or replace function public.student_import_row_class_name(p_item jsonb)
returns text
language sql
immutable
parallel safe
as $$
  select nullif(trim(coalesce(p_item ->> 'class_name', p_item ->> 'grade_name', '')), '');
$$;

create or replace function public.create_school_student_import_dry_run(
  p_school_id uuid,
  p_filename text,
  p_rows jsonb
)
returns table (
  batch_id uuid,
  school_id uuid,
  status text,
  row_count integer,
  valid_count integer,
  error_count integer,
  duplicate_count integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_role text;
  v_filename text := nullif(trim(p_filename), '');
  v_batch_id uuid;
  v_item jsonb;
  v_row_number integer;
  v_number text;
  v_first text;
  v_last text;
  v_dob date;
  v_gender text;
  v_year_name text;
  v_grade_name text;
  v_section_name text;
  v_g_first text;
  v_g_last text;
  v_g_email text;
  v_g_phone text;
  v_g_rel text;
  v_g_primary boolean := false;
  v_g_primary_raw text;
  v_has_guardian boolean;
  v_status text;
  v_error text;
  v_row_count integer := 0;
  v_valid integer := 0;
  v_errors integer := 0;
  v_dupes integer := 0;
  v_seen text[];
  v_year_id uuid;
  v_grade_id uuid;
  v_section_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_school_id is null then
    raise exception 'school_id is required' using errcode = '22023';
  end if;
  if not public.is_school_manager(p_school_id) then
    raise exception 'Not authorized to import students' using errcode = '42501';
  end if;
  if not public.school_supports_school_workflows(p_school_id) then
    raise exception 'Students require a school or mixed institution'
      using errcode = '22023';
  end if;
  if v_filename is null or length(v_filename) > 255 then
    raise exception 'filename is required' using errcode = '22023';
  end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' then
    raise exception 'rows must be a JSON array' using errcode = '22023';
  end if;
  if jsonb_array_length(p_rows) < 1 then
    raise exception 'Import requires at least one data row' using errcode = '22023';
  end if;
  if jsonb_array_length(p_rows) > 500 then
    raise exception 'Import is limited to 500 rows per batch' using errcode = '22023';
  end if;

  select m.role into v_role
  from public.school_memberships as m
  where m.school_id = p_school_id
    and m.user_id = v_user_id
    and m.status = 'active'
  limit 1;

  insert into public.school_student_import_batches (
    school_id, filename, status, created_by
  )
  values (p_school_id, v_filename, 'dry_run', v_user_id)
  returning id into v_batch_id;

  v_seen := array[]::text[];

  for v_item in select * from jsonb_array_elements(p_rows)
  loop
    v_row_count := v_row_count + 1;
    v_status := 'valid';
    v_error := null;
    v_dob := null;
    v_year_id := null;
    v_grade_id := null;
    v_section_id := null;
    v_g_primary := false;

    begin
      v_row_number := coalesce((v_item ->> 'row_number')::integer, v_row_count);
    exception
      when others then
        v_row_number := v_row_count;
        v_status := 'error';
        v_error := 'Invalid row_number';
    end;

    v_number := nullif(trim(v_item ->> 'student_number'), '');
    v_first := nullif(trim(v_item ->> 'first_name'), '');
    v_last := nullif(trim(v_item ->> 'last_name'), '');
    v_gender := lower(nullif(trim(v_item ->> 'gender'), ''));
    v_year_name := public.normalize_academic_year_import_name(v_item ->> 'academic_year_name');
    v_grade_name := public.student_import_row_class_name(v_item);
    v_section_name := nullif(trim(v_item ->> 'section_name'), '');

    v_g_first := nullif(trim(v_item ->> 'guardian_first_name'), '');
    v_g_last := nullif(trim(v_item ->> 'guardian_last_name'), '');
    v_g_email := lower(nullif(trim(v_item ->> 'guardian_email'), ''));
    v_g_phone := nullif(trim(v_item ->> 'guardian_phone'), '');
    v_g_rel := lower(nullif(trim(v_item ->> 'guardian_relationship'), ''));
    v_g_primary_raw := lower(nullif(trim(v_item ->> 'guardian_is_primary'), ''));
    if v_g_primary_raw in ('1', 'true', 'yes', 'y') then
      v_g_primary := true;
    end if;

    v_has_guardian := coalesce(
      v_g_first is not null
        or v_g_last is not null
        or v_g_email is not null
        or v_g_phone is not null
        or v_g_rel is not null
        or v_g_primary_raw is not null,
      false
    );

    if v_status = 'valid' and v_number is null then
      v_status := 'error';
      v_error := 'Student number is required';
    elsif v_status = 'valid' and length(v_number) > 64 then
      v_status := 'error';
      v_error := 'Student number must be 64 characters or fewer';
    end if;

    if v_status = 'valid' and (v_first is null or v_last is null) then
      v_status := 'error';
      v_error := 'First and last name are required';
    elsif v_status = 'valid'
       and (length(v_first) > 120 or length(v_last) > 120) then
      v_status := 'error';
      v_error := 'Names must be 120 characters or fewer';
    end if;

    if v_status = 'valid' and (v_item ? 'date_of_birth')
       and nullif(trim(v_item ->> 'date_of_birth'), '') is not null then
      begin
        v_dob := (trim(v_item ->> 'date_of_birth'))::date;
      exception
        when others then
          v_status := 'error';
          v_error := 'Invalid date_of_birth (use YYYY-MM-DD)';
      end;
    end if;

    if v_status = 'valid' and v_gender is not null
       and v_gender not in ('female', 'male', 'other', 'unspecified') then
      v_status := 'error';
      v_error := 'Invalid gender (female|male|other|unspecified)';
    end if;

    if v_status = 'valid' and v_has_guardian then
      if v_g_first is null or v_g_last is null then
        v_status := 'error';
        v_error := 'Guardian first and last name are required when using guardian columns';
      elsif length(v_g_first) > 120 or length(v_g_last) > 120 then
        v_status := 'error';
        v_error := 'Guardian names must be 120 characters or fewer';
      elsif not public.can_manage_school_guardians_at_school(p_school_id) then
        v_status := 'error';
        v_error := 'Not authorized to add guardian contacts on import';
      else
        if v_g_rel is null then
          v_g_rel := 'guardian';
        end if;
        if v_g_rel not in (
          'mother', 'father', 'guardian', 'grandparent', 'sibling', 'other'
        ) then
          v_status := 'error';
          v_error := 'Invalid guardian_relationship';
        elsif v_g_email is not null
           and v_g_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
          v_status := 'error';
          v_error := 'Invalid guardian_email';
        elsif v_g_phone is not null and length(v_g_phone) > 40 then
          v_status := 'error';
          v_error := 'Guardian phone must be 40 characters or fewer';
        end if;
      end if;
    else
      v_g_first := null;
      v_g_last := null;
      v_g_email := null;
      v_g_phone := null;
      v_g_rel := null;
      v_g_primary := false;
    end if;

    if v_status = 'valid' and v_number = any (v_seen) then
      v_status := 'duplicate';
      v_error := 'Duplicate student_number within this file';
    end if;

    if v_status = 'valid' and exists (
      select 1 from public.school_students as s
      where s.school_id = p_school_id
        and s.student_number = v_number
    ) then
      v_status := 'duplicate';
      v_error := 'Student number already exists in this school';
    end if;

    if v_status = 'valid' and (
      v_year_name is not null or v_grade_name is not null or v_section_name is not null
    ) then
      if v_year_name is null or v_grade_name is null then
        v_status := 'error';
        v_error := 'Class placement needs academic_year_name and class_name (or grade_name)';
      else
        v_year_id := public.resolve_school_academic_year_id(p_school_id, v_year_name);
        if v_year_id is null then
          v_status := 'error';
          v_error := public.school_student_import_academic_year_error(p_school_id, v_year_name);
        end if;

        if v_status = 'valid' then
          select g.id into v_grade_id
          from public.school_grades as g
          where g.school_id = p_school_id
            and g.status = 'active'
            and lower(g.name) = lower(v_grade_name)
          limit 1;
          if v_grade_id is null then
            v_status := 'error';
            v_error := 'Grade not found: ' || v_grade_name;
          end if;
        end if;

        if v_status = 'valid' and v_section_name is not null then
          select sec.id into v_section_id
          from public.school_sections as sec
          where sec.school_id = p_school_id
            and sec.grade_id = v_grade_id
            and sec.status = 'active'
            and lower(sec.name) = lower(v_section_name)
          limit 1;
          if v_section_id is null then
            v_status := 'error';
            v_error := 'Section not found for grade: ' || v_section_name;
          end if;
        end if;
      end if;
    end if;

    if v_number is not null then
      v_seen := array_append(v_seen, v_number);
    end if;

    if v_status = 'valid' then
      v_valid := v_valid + 1;
    elsif v_status = 'duplicate' then
      v_dupes := v_dupes + 1;
    else
      v_errors := v_errors + 1;
    end if;

    insert into public.school_student_import_rows (
      school_id, batch_id, row_number,
      student_number, first_name, last_name, date_of_birth, gender,
      academic_year_name, grade_name, section_name,
      guardian_first_name, guardian_last_name, guardian_email, guardian_phone,
      guardian_relationship, guardian_is_primary,
      validation_status, error_message
    )
    values (
      p_school_id, v_batch_id, v_row_number,
      v_number, v_first, v_last, v_dob, v_gender,
      v_year_name, v_grade_name, v_section_name,
      v_g_first, v_g_last, v_g_email, v_g_phone, v_g_rel, v_g_primary,
      v_status, v_error
    );
  end loop;

  update public.school_student_import_batches as b
  set row_count = v_row_count,
      valid_count = v_valid,
      error_count = v_errors,
      duplicate_count = v_dupes
  where b.id = v_batch_id;

  perform public.write_audit_event(
    null,
    v_user_id,
    'school.student_import.dry_run',
    'school_student_import_batch',
    v_batch_id,
    jsonb_build_object(
      'filename', v_filename,
      'row_count', v_row_count,
      'valid_count', v_valid,
      'error_count', v_errors,
      'duplicate_count', v_dupes
    ),
    'success',
    v_role,
    p_school_id
  );

  batch_id := v_batch_id;
  school_id := p_school_id;
  status := 'dry_run';
  row_count := v_row_count;
  valid_count := v_valid;
  error_count := v_errors;
  duplicate_count := v_dupes;
  return next;
end;
$$;





-- Student import: Excel-friendly academic years, row edit/delete, batch revalidate.

create or replace function public.normalize_academic_year_import_name(p_name text)
returns text
language sql
immutable
as $$
  select nullif(
    regexp_replace(
      trim(coalesce(p_name, '')),
      U&'\2010|\2011|\2012|\2013|\2014|\2015|\2212',
      '-',
      'g'
    ),
    ''
  );
$$;

create or replace function public.resolve_school_academic_year_id(
  p_school_id uuid,
  p_name text
)
returns uuid
language plpgsql
stable
set search_path = public
as $$
declare
  v_norm text := public.normalize_academic_year_import_name(p_name);
  v_id uuid;
  v_count integer;
begin
  if v_norm is null or p_school_id is null then
    return null;
  end if;

  select y.id into v_id
  from public.school_academic_years as y
  where y.school_id = p_school_id
    and y.status in ('planned', 'active')
    and lower(public.normalize_academic_year_import_name(y.name)) = lower(v_norm)
  limit 1;
  if found then
    return v_id;
  end if;

  if v_norm ~ '^\d{4}$' then
    select count(*)::integer into v_count
    from public.school_academic_years as y
    where y.school_id = p_school_id
      and y.status in ('planned', 'active')
      and lower(trim(y.name)) ~ (
        '^' || lower(v_norm) || '(\-|'
        || U&'\2013|\2014|\2015)?'
      );

    if v_count = 1 then
      select y.id into v_id
      from public.school_academic_years as y
      where y.school_id = p_school_id
        and y.status in ('planned', 'active')
        and lower(trim(y.name)) ~ (
          '^' || lower(v_norm) || '(\-|'
          || U&'\2013|\2014|\2015)?'
        )
      limit 1;
      return v_id;
    end if;
  end if;

  return null;
end;
$$;

create or replace function public.school_student_import_academic_year_error(
  p_school_id uuid,
  p_name text
)
returns text
language plpgsql
stable
set search_path = public
as $$
declare
  v_norm text := public.normalize_academic_year_import_name(p_name);
  v_hint text;
begin
  select string_agg(y.name, ', ' order by y.is_current desc, y.starts_on desc)
  into v_hint
  from public.school_academic_years as y
  where y.school_id = p_school_id
    and y.status in ('planned', 'active');

  if v_hint is null then
    return 'Add an academic year under Academics first, then use that exact name here (e.g. 2026-27).';
  end if;

  return format(
    'No academic year matching "%s". Use one from Academics: %s',
    coalesce(v_norm, p_name),
    v_hint
  );
end;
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
    v_grade_name := nullif(trim(v_item ->> 'grade_name'), '');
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
        v_error := 'Enrolment requires academic_year_name and grade_name';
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


create or replace function public.commit_school_student_import_batch(
  p_batch_id uuid
)
returns table (
  batch_id uuid,
  status text,
  imported_count integer,
  skipped_count integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_role text;
  v_school_id uuid;
  v_batch_status text;
  v_valid integer;
  v_imported integer := 0;
  v_skipped integer := 0;
  v_row record;
  v_student_id uuid;
  v_enrolment_id uuid;
  v_year_id uuid;
  v_grade_id uuid;
  v_section_id uuid;
  v_guardian_id uuid;
  v_guardian_note text;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_batch_id is null then
    raise exception 'batch_id is required' using errcode = '22023';
  end if;

  select b.school_id, b.status, b.valid_count
  into v_school_id, v_batch_status, v_valid
  from public.school_student_import_batches as b
  where b.id = p_batch_id
  for update;

  if not found then
    raise exception 'Import batch not found' using errcode = 'P0002';
  end if;
  if not public.is_school_manager(v_school_id) then
    raise exception 'Not authorized to import students' using errcode = '42501';
  end if;
  if v_batch_status <> 'dry_run' then
    raise exception 'Only dry-run batches can be committed' using errcode = '22023';
  end if;
  if coalesce(v_valid, 0) < 1 then
    raise exception 'No valid rows to import' using errcode = '22023';
  end if;

  select m.role into v_role
  from public.school_memberships as m
  where m.school_id = v_school_id
    and m.user_id = v_user_id
    and m.status = 'active'
  limit 1;

  for v_row in
    select *
    from public.school_student_import_rows as r
    where r.batch_id = p_batch_id
    order by r.row_number
  loop
    if v_row.validation_status <> 'valid' then
      v_skipped := v_skipped + 1;
      continue;
    end if;

    if exists (
      select 1 from public.school_students as s
      where s.school_id = v_school_id
        and s.student_number = v_row.student_number
    ) then
      update public.school_student_import_rows as r
      set validation_status = 'skipped',
          error_message = 'Student number already exists at commit'
      where r.id = v_row.id;
      v_skipped := v_skipped + 1;
      continue;
    end if;

    insert into public.school_students (
      school_id, student_number, first_name, last_name, date_of_birth, gender
    )
    values (
      v_school_id,
      v_row.student_number,
      v_row.first_name,
      v_row.last_name,
      v_row.date_of_birth,
      v_row.gender
    )
    returning id into v_student_id;

    v_enrolment_id := null;
    if v_row.academic_year_name is not null and v_row.grade_name is not null then
      v_year_id := public.resolve_school_academic_year_id(
        v_school_id,
        v_row.academic_year_name
      );

      select g.id into v_grade_id
      from public.school_grades as g
      where g.school_id = v_school_id
        and g.status = 'active'
        and lower(g.name) = lower(v_row.grade_name)
      limit 1;

      v_section_id := null;
      if v_row.section_name is not null then
        select sec.id into v_section_id
        from public.school_sections as sec
        where sec.school_id = v_school_id
          and sec.grade_id = v_grade_id
          and sec.status = 'active'
          and lower(sec.name) = lower(v_row.section_name)
        limit 1;
      end if;

      if v_year_id is not null and v_grade_id is not null then
        insert into public.school_enrolments (
          school_id, student_id, academic_year_id, grade_id, section_id
        )
        values (
          v_school_id, v_student_id, v_year_id, v_grade_id, v_section_id
        )
        returning id into v_enrolment_id;
      end if;
    end if;

    v_guardian_note := null;
    if v_row.guardian_first_name is not null
       and v_row.guardian_last_name is not null then
      begin
        v_guardian_id := null;
        if v_row.guardian_email is not null then
          select g.id into v_guardian_id
          from public.school_guardians as g
          where g.school_id = v_school_id
            and g.status = 'active'
            and lower(g.email) = lower(v_row.guardian_email)
          limit 1;
        end if;

        if v_guardian_id is null then
          insert into public.school_guardians (
            school_id, first_name, last_name, email, phone
          )
          values (
            v_school_id,
            v_row.guardian_first_name,
            v_row.guardian_last_name,
            v_row.guardian_email,
            v_row.guardian_phone
          )
          returning id into v_guardian_id;
        elsif v_row.guardian_phone is not null then
          update public.school_guardians as g
          set phone = coalesce(g.phone, v_row.guardian_phone)
          where g.id = v_guardian_id;
        end if;

        perform 1
        from public.link_school_student_guardian(
          v_student_id,
          v_guardian_id,
          coalesce(v_row.guardian_relationship, 'guardian'),
          coalesce(v_row.guardian_is_primary, false)
        );
      exception
        when others then
          v_guardian_note :=
            'Student imported; guardian not linked: ' || sqlerrm;
      end;
    end if;

    update public.school_student_import_rows as r
    set validation_status = 'imported',
        student_id = v_student_id,
        enrolment_id = v_enrolment_id,
        error_message = v_guardian_note
    where r.id = v_row.id;

    v_imported := v_imported + 1;
  end loop;

  update public.school_student_import_batches as b
  set status = 'committed',
      imported_count = v_imported,
      skipped_count = v_skipped,
      committed_by = v_user_id,
      committed_at = now()
  where b.id = p_batch_id;

  perform public.write_audit_event(
    null,
    v_user_id,
    'school.student_import.committed',
    'school_student_import_batch',
    p_batch_id,
    jsonb_build_object(
      'imported_count', v_imported,
      'skipped_count', v_skipped
    ),
    'success',
    v_role,
    v_school_id
  );

  batch_id := p_batch_id;
  status := 'committed';
  imported_count := v_imported;
  skipped_count := v_skipped;
  return next;
end;
$$;

create or replace function public.revalidate_school_student_import_batch(
  p_batch_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_school_id uuid;
  v_batch_status text;
  v_row record;
  v_seen text[] := array[]::text[];
  v_status text;
  v_error text;
  v_valid integer := 0;
  v_errors integer := 0;
  v_dupes integer := 0;
  v_year_id uuid;
  v_grade_id uuid;
  v_section_id uuid;
  v_g_primary boolean;
  v_has_guardian boolean;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select b.school_id, b.status
  into v_school_id, v_batch_status
  from public.school_student_import_batches as b
  where b.id = p_batch_id
  for update;

  if not found then
    raise exception 'Import batch not found' using errcode = 'P0002';
  end if;
  if not public.is_school_manager(v_school_id) then
    raise exception 'Not authorized to import students' using errcode = '42501';
  end if;
  if v_batch_status <> 'dry_run' then
    raise exception 'Only dry-run batches can be edited' using errcode = '22023';
  end if;

  for v_row in
    select *
    from public.school_student_import_rows as r
    where r.batch_id = p_batch_id
    order by r.row_number
  loop
    v_status := 'valid';
    v_error := null;
    v_year_id := null;
    v_grade_id := null;
    v_section_id := null;

    if v_row.student_number is null then
      v_status := 'error';
      v_error := 'Student number is required';
    elsif length(v_row.student_number) > 64 then
      v_status := 'error';
      v_error := 'Student number must be 64 characters or fewer';
    end if;

    if v_status = 'valid' and (v_row.first_name is null or v_row.last_name is null) then
      v_status := 'error';
      v_error := 'First and last name are required';
    end if;

    if v_status = 'valid' and v_row.gender is not null
       and v_row.gender not in ('female', 'male', 'other', 'unspecified') then
      v_status := 'error';
      v_error := 'Invalid gender';
    end if;

    v_has_guardian := coalesce(
      v_row.guardian_first_name is not null
        or v_row.guardian_last_name is not null
        or v_row.guardian_email is not null
        or v_row.guardian_phone is not null
        or v_row.guardian_relationship is not null
        or v_row.guardian_is_primary,
      false
    );

    if v_status = 'valid' and v_has_guardian then
      if v_row.guardian_first_name is null or v_row.guardian_last_name is null then
        v_status := 'error';
        v_error := 'Guardian first and last name are required when using guardian columns';
      elsif not public.can_manage_school_guardians_at_school(v_school_id) then
        v_status := 'error';
        v_error := 'Not authorized to add guardian contacts on import';
      end if;
    end if;

    if v_status = 'valid' and v_row.student_number = any (v_seen) then
      v_status := 'duplicate';
      v_error := 'Duplicate student number in this file';
    end if;

    if v_status = 'valid' and exists (
      select 1 from public.school_students as s
      where s.school_id = v_school_id
        and s.student_number = v_row.student_number
    ) then
      v_status := 'duplicate';
      v_error := 'Student number already exists in this school';
    end if;

    if v_status = 'valid' and (
      v_row.academic_year_name is not null
      or v_row.grade_name is not null
      or v_row.section_name is not null
    ) then
      if v_row.academic_year_name is null or v_row.grade_name is null then
        v_status := 'error';
        v_error := 'Class placement needs both academic year and grade';
      else
        v_year_id := public.resolve_school_academic_year_id(
          v_school_id,
          v_row.academic_year_name
        );
        if v_year_id is null then
          v_status := 'error';
          v_error := public.school_student_import_academic_year_error(
            v_school_id,
            v_row.academic_year_name
          );
        end if;

        if v_status = 'valid' then
          select g.id into v_grade_id
          from public.school_grades as g
          where g.school_id = v_school_id
            and g.status = 'active'
            and lower(g.name) = lower(v_row.grade_name)
          limit 1;
          if v_grade_id is null then
            v_status := 'error';
            v_error := format(
              'No grade matching "%s". Check the name in Academics.',
              v_row.grade_name
            );
          end if;
        end if;

        if v_status = 'valid' and v_row.section_name is not null then
          select sec.id into v_section_id
          from public.school_sections as sec
          where sec.school_id = v_school_id
            and sec.grade_id = v_grade_id
            and sec.status = 'active'
            and lower(sec.name) = lower(v_row.section_name)
          limit 1;
          if v_section_id is null then
            v_status := 'error';
            v_error := format(
              'No section "%s" for that grade.',
              v_row.section_name
            );
          end if;
        end if;
      end if;
    end if;

    update public.school_student_import_rows as r
    set validation_status = v_status,
        error_message = v_error
    where r.id = v_row.id;

    if v_status = 'valid' then
      v_valid := v_valid + 1;
    elsif v_status = 'duplicate' then
      v_dupes := v_dupes + 1;
    else
      v_errors := v_errors + 1;
    end if;

    if v_row.student_number is not null then
      v_seen := array_append(v_seen, v_row.student_number);
    end if;
  end loop;

  update public.school_student_import_batches as b
  set row_count = (
        select count(*)::integer from public.school_student_import_rows r
        where r.batch_id = p_batch_id
      ),
      valid_count = v_valid,
      error_count = v_errors,
      duplicate_count = v_dupes
  where b.id = p_batch_id;
end;
$$;

create or replace function public.delete_school_student_import_row(
  p_row_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_batch_id uuid;
  v_school_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select r.batch_id, r.school_id
  into v_batch_id, v_school_id
  from public.school_student_import_rows as r
  where r.id = p_row_id;

  if not found then
    raise exception 'Import row not found' using errcode = 'P0002';
  end if;
  if not public.is_school_manager(v_school_id) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  delete from public.school_student_import_rows where id = p_row_id;
  perform public.revalidate_school_student_import_batch(v_batch_id);
end;
$$;

create or replace function public.delete_school_student_import_batch(
  p_batch_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_school_id uuid;
  v_status text;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select b.school_id, b.status
  into v_school_id, v_status
  from public.school_student_import_batches as b
  where b.id = p_batch_id;

  if not found then
    raise exception 'Import batch not found' using errcode = 'P0002';
  end if;
  if not public.is_school_manager(v_school_id) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if v_status <> 'dry_run' then
    raise exception 'Only pending uploads can be removed' using errcode = '22023';
  end if;

  delete from public.school_student_import_batches where id = p_batch_id;
end;
$$;

create or replace function public.update_school_student_import_row(
  p_row_id uuid,
  p_payload jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_batch_id uuid;
  v_school_id uuid;
  v_gender text;
  v_g_primary_raw text;
  v_g_primary boolean := false;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select r.batch_id, r.school_id
  into v_batch_id, v_school_id
  from public.school_student_import_rows as r
  where r.id = p_row_id;

  if not found then
    raise exception 'Import row not found' using errcode = 'P0002';
  end if;
  if not public.is_school_manager(v_school_id) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  v_gender := lower(nullif(trim(p_payload ->> 'gender'), ''));
  v_g_primary_raw := lower(nullif(trim(p_payload ->> 'guardian_is_primary'), ''));
  if v_g_primary_raw in ('1', 'true', 'yes', 'y') then
    v_g_primary := true;
  end if;

  update public.school_student_import_rows as r
  set
    student_number = nullif(trim(p_payload ->> 'student_number'), ''),
    first_name = nullif(trim(p_payload ->> 'first_name'), ''),
    last_name = nullif(trim(p_payload ->> 'last_name'), ''),
    date_of_birth = case
      when nullif(trim(p_payload ->> 'date_of_birth'), '') is null then null
      else nullif(trim(p_payload ->> 'date_of_birth'), '')::date
    end,
    gender = v_gender,
    academic_year_name = public.normalize_academic_year_import_name(
      p_payload ->> 'academic_year_name'
    ),
    grade_name = nullif(trim(p_payload ->> 'grade_name'), ''),
    section_name = nullif(trim(p_payload ->> 'section_name'), ''),
    guardian_first_name = nullif(trim(p_payload ->> 'guardian_first_name'), ''),
    guardian_last_name = nullif(trim(p_payload ->> 'guardian_last_name'), ''),
    guardian_email = lower(nullif(trim(p_payload ->> 'guardian_email'), '')),
    guardian_phone = nullif(trim(p_payload ->> 'guardian_phone'), ''),
    guardian_relationship = lower(nullif(trim(p_payload ->> 'guardian_relationship'), '')),
    guardian_is_primary = v_g_primary
  where r.id = p_row_id;

  perform public.revalidate_school_student_import_batch(v_batch_id);
end;
$$;

revoke all on function public.revalidate_school_student_import_batch(uuid) from public;
grant execute on function public.revalidate_school_student_import_batch(uuid) to authenticated;
revoke all on function public.delete_school_student_import_row(uuid) from public;
grant execute on function public.delete_school_student_import_row(uuid) to authenticated;
revoke all on function public.delete_school_student_import_batch(uuid) from public;
grant execute on function public.delete_school_student_import_batch(uuid) to authenticated;
revoke all on function public.update_school_student_import_row(uuid, jsonb) from public;
grant execute on function public.update_school_student_import_row(uuid, jsonb) to authenticated;


-- Accept class_name in import row update payload (grade_name remains supported).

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
  v_class_name text := nullif(
    trim(coalesce(p_payload ->> 'class_name', p_payload ->> 'grade_name', '')),
    ''
  );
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
    grade_name = v_class_name,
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

revoke all on function public.update_school_student_import_row(uuid, jsonb) from public;
grant execute on function public.update_school_student_import_row(uuid, jsonb) to authenticated;
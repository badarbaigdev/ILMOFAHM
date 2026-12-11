-- School RBAC phase 3: staff password recovery visibility, guardian/enrolment RPC scope.

-- ---------------------------------------------------------------------------
-- Principals may read password recovery requests for their school
-- ---------------------------------------------------------------------------

drop policy if exists school_password_recovery_requests_select_manager
  on public.school_password_recovery_requests;

create policy school_password_recovery_requests_select_manager
on public.school_password_recovery_requests
for select to authenticated
using (
  public.is_school_manager(school_id)
  or public.is_platform_operator()
);

-- ---------------------------------------------------------------------------
-- Principal-initiated staff password recovery (platform still fulfills)
-- ---------------------------------------------------------------------------

create or replace function public.request_school_staff_password_recovery(
  p_membership_id uuid,
  p_reason text
)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_actor uuid := (select auth.uid());
  v_actor_role text;
  v_reason text := trim(coalesce(p_reason, ''));
  v_membership public.school_memberships%rowtype;
  v_email text;
  v_id uuid;
begin
  if v_actor is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_membership_id is null then
    raise exception 'membership_id is required' using errcode = '22023';
  end if;
  if length(v_reason) < 8 or length(v_reason) > 500 then
    raise exception 'Enter a recovery reason (8–500 characters)'
      using errcode = '22023';
  end if;

  select * into v_membership
  from public.school_memberships
  where id = p_membership_id;
  if not found then
    raise exception 'Membership not found' using errcode = 'P0002';
  end if;
  if not public.can_manage_school_staff(v_membership.school_id) then
    raise exception 'Not authorized to request staff password recovery'
      using errcode = '42501';
  end if;
  if v_membership.role = 'owner' then
    raise exception 'Cannot request recovery for the owner via this path'
      using errcode = '22023';
  end if;
  if v_membership.user_id = v_actor then
    raise exception 'Managers cannot request recovery for their own account here'
      using errcode = '22023';
  end if;
  if v_membership.status is distinct from 'active' then
    raise exception 'Membership must be active' using errcode = '22023';
  end if;

  select u.email into v_email
  from auth.users as u
  where u.id = v_membership.user_id;
  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Staff account has no valid email on file'
      using errcode = '22023';
  end if;

  select m.role into v_actor_role
  from public.school_memberships as m
  where m.school_id = v_membership.school_id
    and m.user_id = v_actor
    and m.status = 'active'
  limit 1;

  update public.school_password_recovery_requests as r
  set status = 'cancelled',
      updated_at = now(),
      review_note = coalesce(r.review_note, 'Superseded by a newer request')
  where r.membership_id = p_membership_id
    and r.status = 'pending';

  insert into public.school_password_recovery_requests (
    school_id,
    membership_id,
    requester_user_id,
    requester_email,
    requester_role,
    reason,
    status
  )
  values (
    v_membership.school_id,
    p_membership_id,
    v_membership.user_id,
    lower(v_email),
    v_membership.role,
    v_reason,
    'pending'
  )
  returning id into v_id;

  perform public.write_audit_event(
    null,
    v_actor,
    'school.password_recovery.requested',
    'school_password_recovery_request',
    v_id,
    jsonb_build_object(
      'school_id', v_membership.school_id,
      'target_user_id', v_membership.user_id,
      'target_role', v_membership.role,
      'initiated_by', 'school_manager'
    ),
    'success',
    v_actor_role,
    v_membership.school_id
  );

  return v_id;
end;
$$;

revoke all on function public.request_school_staff_password_recovery(uuid, text)
  from public, anon;
grant execute on function public.request_school_staff_password_recovery(uuid, text)
  to authenticated;

-- ---------------------------------------------------------------------------
-- Guardian unlink + enrolment withdraw: class-scoped teachers
-- ---------------------------------------------------------------------------

create or replace function public.unlink_school_student_guardian(p_link_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_role text;
  v_school_id uuid;
  v_student_id uuid;
  v_old jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select l.school_id,
         l.student_id,
         jsonb_build_object(
           'student_id', l.student_id,
           'guardian_id', l.guardian_id,
           'status', l.status,
           'is_primary', l.is_primary
         )
  into v_school_id, v_student_id, v_old
  from public.school_student_guardians as l
  where l.id = p_link_id
  for update;

  if not found then
    raise exception 'Guardian link not found' using errcode = 'P0002';
  end if;
  if not public.can_manage_school_student(v_school_id, v_student_id) then
    raise exception 'Not authorized to manage guardians' using errcode = '42501';
  end if;
  if (v_old->>'status') = 'revoked' then
    return;
  end if;

  select m.role into v_role
  from public.school_memberships as m
  where m.school_id = v_school_id
    and m.user_id = v_user_id
    and m.status = 'active'
  limit 1;

  update public.school_student_guardians
  set status = 'revoked',
      is_primary = false
  where id = p_link_id;

  perform public.write_audit_event(
    null,
    v_user_id,
    'school.student_guardian.unlinked',
    'school_student_guardian',
    p_link_id,
    jsonb_build_object('before', v_old, 'after_status', 'revoked'),
    'success',
    v_role,
    v_school_id
  );
end;
$$;

create or replace function public.withdraw_school_enrolment(p_enrolment_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_role text;
  v_school_id uuid;
  v_student_id uuid;
  v_section_id uuid;
  v_old jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select e.school_id,
         e.student_id,
         e.section_id,
         jsonb_build_object(
           'student_id', e.student_id,
           'academic_year_id', e.academic_year_id,
           'status', e.status
         )
  into v_school_id, v_student_id, v_section_id, v_old
  from public.school_enrolments as e
  where e.id = p_enrolment_id
  for update;

  if not found then
    raise exception 'Enrolment not found' using errcode = 'P0002';
  end if;

  if public.is_school_manager(v_school_id) then
    null;
  elsif v_section_id is not null
        and public.teacher_assigned_to_section(v_school_id, v_section_id)
        and public.can_manage_school_student(v_school_id, v_student_id) then
    null;
  else
    raise exception 'Not authorized to manage enrolments' using errcode = '42501';
  end if;

  if (v_old->>'status') = 'withdrawn' then
    return;
  end if;

  select m.role into v_role
  from public.school_memberships as m
  where m.school_id = v_school_id
    and m.user_id = v_user_id
    and m.status = 'active'
  limit 1;

  update public.school_enrolments
  set status = 'withdrawn'
  where id = p_enrolment_id;

  perform public.write_audit_event(
    null,
    v_user_id,
    'school.enrolment.withdrawn',
    'school_enrolment',
    p_enrolment_id,
    jsonb_build_object(
      'student_id', v_old->>'student_id',
      'academic_year_id', v_old->>'academic_year_id',
      'status', 'withdrawn'
    ),
    'success',
    v_role,
    v_school_id
  );
end;
$$;
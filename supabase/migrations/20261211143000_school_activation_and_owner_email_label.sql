-- Activation: service_role can read schools; RPC returns setup timestamp.
-- Owner login: {slug}.school@ or {slug}.academy@ from institution type.

drop function if exists public.format_school_owner_login_email(text);

create or replace function public.school_owner_login_email_label(p_institution_type text)
returns text
language sql
immutable
as $$
  select case lower(trim(coalesce(p_institution_type, 'school')))
    when 'academy' then 'academy'
    else 'school'
  end::text;
$$;

revoke all on function public.school_owner_login_email_label(text) from public;
grant execute on function public.school_owner_login_email_label(text) to authenticated;

create or replace function public.format_school_owner_login_email(
  p_slug text,
  p_institution_type text default 'school'
)
returns text
language plpgsql
immutable
as $$
declare
  v_slug text := lower(trim(coalesce(p_slug, '')));
  v_label text := public.school_owner_login_email_label(p_institution_type);
begin
  if v_slug = '' then
    raise exception 'slug is required' using errcode = '22023';
  end if;
  return v_slug || '.' || v_label || '@' || public.school_owner_login_email_domain();
end;
$$;

revoke all on function public.format_school_owner_login_email(text, text) from public;
grant execute on function public.format_school_owner_login_email(text, text) to authenticated;

grant select on table public.schools to service_role;


-- Service-role activation: attach membership for a known user_id when the
-- invitation token is valid and the Auth user's email matches the invite.
-- Used by the one-click "open school from approval link" path (no prior signup).

drop function if exists public.activate_school_invitation(text, uuid);

create or replace function public.activate_school_invitation(
  p_token text,
  p_user_id uuid
)
returns table (
  out_school_id uuid,
  out_membership_id uuid,
  out_role text,
  out_school_name text,
  out_school_status text,
  out_setup_completed_at timestamptz
)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_token text := nullif(trim(p_token), '');
  v_token_hash text;
  v_inv public.school_invitations%rowtype;
  v_user_email text;
  v_membership_id uuid;
  v_existing public.school_memberships%rowtype;
  v_school public.schools%rowtype;
begin
  if p_user_id is null then
    raise exception 'user_id is required' using errcode = '22023';
  end if;

  if v_token is null or length(v_token) < 32 then
    raise exception 'Invitation token is required' using errcode = '22023';
  end if;

  -- Execute grant is service_role only (see revoke/grant below).

  v_token_hash := encode(digest(v_token, 'sha256'), 'hex');

  select * into v_inv
  from public.school_invitations as inv
  where inv.token_hash = v_token_hash
  for update;

  if not found then
    raise exception 'Invalid invitation token' using errcode = 'P0002';
  end if;

  if v_inv.status = 'accepted' then
    -- Idempotent: allow re-entry if the same user already accepted.
    if v_inv.accepted_by is distinct from p_user_id then
      raise exception 'Invitation has already been used' using errcode = '22023';
    end if;

    select * into v_school
    from public.schools as s
    where s.id = v_inv.school_id;

    select m.id into v_membership_id
    from public.school_memberships as m
    where m.school_id = v_inv.school_id
      and m.user_id = p_user_id
      and m.status = 'active'
    limit 1;

    if v_membership_id is null then
      raise exception 'Invitation has already been used' using errcode = '22023';
    end if;

    out_school_id := v_inv.school_id;
    out_membership_id := v_membership_id;
    out_role := v_inv.role;
    out_school_name := v_school.name;
    out_school_status := v_school.status;
    out_setup_completed_at := v_school.setup_completed_at;
    return next;
    return;
  end if;

  if v_inv.status = 'revoked' then
    raise exception 'Invitation has been revoked' using errcode = '22023';
  end if;

  if v_inv.status = 'expired' or v_inv.expires_at <= now() then
    update public.school_invitations as inv
    set status = 'expired'
    where inv.id = v_inv.id
      and inv.status = 'pending';
    raise exception 'Invitation has expired' using errcode = '22023';
  end if;

  if v_inv.status is distinct from 'pending' then
    raise exception 'Invitation is not available' using errcode = '22023';
  end if;

  select * into v_school
  from public.schools as s
  where s.id = v_inv.school_id
  for update;

  if not found then
    raise exception 'School not found for invitation' using errcode = 'P0002';
  end if;

  if v_school.status in ('closed', 'suspended') then
    raise exception 'School is not available for activation' using errcode = '22023';
  end if;

  select lower(u.email)
  into v_user_email
  from auth.users as u
  where u.id = p_user_id;

  if v_user_email is null or v_user_email is distinct from lower(v_inv.email) then
    raise exception 'User email does not match this invitation'
      using errcode = '42501';
  end if;

  insert into public.profiles (id)
  values (p_user_id)
  on conflict (id) do nothing;

  select * into v_existing
  from public.school_memberships as m
  where m.school_id = v_inv.school_id
    and m.user_id = p_user_id
  for update;

  if found then
    if v_existing.status = 'active' then
      v_membership_id := v_existing.id;
      if v_existing.role is distinct from v_inv.role then
        update public.school_memberships as m
        set role = v_inv.role, updated_at = now()
        where m.id = v_existing.id;
      end if;
    elsif v_existing.status in ('suspended', 'revoked', 'invited') then
      update public.school_memberships as m
      set status = 'active', role = v_inv.role, updated_at = now()
      where m.id = v_existing.id
      returning m.id into v_membership_id;
    else
      raise exception 'Existing membership cannot accept this invitation'
        using errcode = '22023';
    end if;
  else
    insert into public.school_memberships (school_id, user_id, role, status)
    values (v_inv.school_id, p_user_id, v_inv.role, 'active')
    returning id into v_membership_id;
  end if;

  update public.school_invitations as inv
  set status = 'accepted',
      accepted_at = now(),
      accepted_by = p_user_id,
      updated_at = now()
  where inv.id = v_inv.id;

  perform public.write_audit_event(
    null,
    p_user_id,
    'school.invitation.activated',
    'school_membership',
    v_membership_id,
    jsonb_build_object(
      'invitation_id', v_inv.id,
      'role', v_inv.role,
      'school_id', v_inv.school_id,
      'via', 'approval_link'
    ),
    'success',
    v_inv.role,
    v_inv.school_id
  );

  out_school_id := v_inv.school_id;
  out_membership_id := v_membership_id;
  out_role := v_inv.role;
  out_school_name := v_school.name;
  out_school_status := v_school.status;
  out_setup_completed_at := v_school.setup_completed_at;
  return next;
end;
$$;

comment on function public.activate_school_invitation(text, uuid) is
  'Service-role only: consume school invitation for a matching Auth user (one-click approval-link entry).';

revoke all on function public.activate_school_invitation(text, uuid)
  from public, anon, authenticated;
grant execute on function public.activate_school_invitation(text, uuid)
  to service_role;


create or replace function public.provision_school_from_application(
  p_application_id uuid,
  p_campus_name text default 'Main campus',
  p_school_name text default null,
  p_school_slug text default null,
  p_owner_login_email text default null
)
returns table (
  application_id uuid,
  school_id uuid,
  campus_id uuid,
  invitation_id uuid,
  invitation_token text,
  already_provisioned boolean,
  healed boolean,
  school_slug text,
  owner_login_email text
)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_actor uuid := (select auth.uid());
  v_app public.school_applications%rowtype;
  v_school public.schools%rowtype;
  v_school_id uuid;
  v_campus_id uuid;
  v_invitation_id uuid;
  v_slug text;
  v_base_slug text;
  v_attempt integer := 0;
  v_campus_name text := coalesce(nullif(trim(p_campus_name), ''), 'Main campus');
  v_token text;
  v_token_hash text;
  v_healed boolean := false;
  v_created_invite boolean := false;
  v_school_display_name text;
  v_owner_email text;
begin
  if v_actor is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if not public.is_platform_operator() then
    raise exception 'Not authorized as platform operator'
      using errcode = '42501';
  end if;

  -- Serialize concurrent provision attempts for this application
  perform pg_advisory_xact_lock(
    ('x' || substr(md5(p_application_id::text), 1, 16))::bit(64)::bigint
  );

  select * into v_app
  from public.school_applications
  where id = p_application_id
  for update;

  if not found then
    raise exception 'Application not found' using errcode = 'P0002';
  end if;

  -- ------------------------------------------------------------------
  -- Idempotent / heal path
  -- ------------------------------------------------------------------
  if v_app.provisioned_school_id is not null then
    select * into v_school
    from public.schools as s
    where s.id = v_app.provisioned_school_id
    for update;

    if not found then
      raise exception 'Provisioned school row missing for application'
        using errcode = 'P0002';
    end if;

    select sc.id into v_campus_id
    from public.school_campuses as sc
    where sc.school_id = v_school.id
      and sc.is_default
    limit 1;

    if v_campus_id is null then
      insert into public.school_campuses (
        school_id, name, city, status, is_default
      )
      values (
        v_school.id, v_campus_name, v_app.city, 'active', true
      )
      returning id into v_campus_id;
      v_healed := true;
    end if;

    select si.id into v_invitation_id
    from public.school_invitations as si
    where si.school_id = v_school.id
      and si.role = 'owner'
      and si.status in ('pending', 'accepted')
    order by si.created_at asc
    limit 1;

    if v_invitation_id is null then
      v_token := encode(gen_random_bytes(32), 'hex');
      v_token_hash := encode(digest(v_token, 'sha256'), 'hex');
      insert into public.school_invitations (
        school_id, email, role, token_hash, status, invited_by, expires_at
      )
      values (
        v_school.id,
        public.format_school_owner_login_email(v_school.slug, v_school.institution_type),
        'owner',
        v_token_hash,
        'pending',
        v_actor,
        now() + interval '14 days'
      )
      returning id into v_invitation_id;
      v_healed := true;
      v_created_invite := true;
    end if;

    if v_school.status = 'provisioning' then
      update public.schools
      set status = 'pending_setup', updated_at = now()
      where id = v_school.id;
      v_healed := true;
    end if;

    if v_healed then
      perform public.write_audit_event(
        null,
        v_actor,
        'school.provisioning.healed',
        'school',
        v_school.id,
        jsonb_build_object(
          'application_id', v_app.id,
          'campus_id', v_campus_id,
          'invitation_id', v_invitation_id
        ),
        'success',
        'operator',
        v_school.id
      );
    end if;


    perform public.ensure_school_trial_subscription(
      v_school.id,
      coalesce(nullif(trim(v_app.requested_plan_id), ''), 'starter'),
      30
    );

    application_id := v_app.id;
    school_id := v_school.id;
    campus_id := v_campus_id;
    invitation_id := v_invitation_id;
    invitation_token := case when v_created_invite then v_token else null end;
    already_provisioned := true;
    healed := v_healed;
    school_slug := v_school.slug;
    owner_login_email := (
      select si.email
      from public.school_invitations as si
      where si.id = v_invitation_id
    );
    return next;
    return;
  end if;

  -- ------------------------------------------------------------------
  -- Fresh provision: application must already be approved
  -- ------------------------------------------------------------------
  if v_app.status is distinct from 'approved' then
    raise exception
      'Application must be approved before provisioning (status=%)',
      v_app.status
      using errcode = '22023';
  end if;

  v_school_display_name := coalesce(nullif(trim(p_school_name), ''), v_app.school_name);
  if length(trim(v_school_display_name)) = 0 then
    raise exception 'School name is required' using errcode = '22023';
  end if;

  if nullif(trim(p_school_slug), '') is not null then
    v_slug := public.normalize_school_provision_slug(p_school_slug);
    if exists (select 1 from public.schools as s where s.slug = v_slug) then
      raise exception 'School slug is already in use: %', v_slug using errcode = '23505';
    end if;
  else
    v_base_slug := public.slugify_school_name(v_school_display_name);
    v_slug := v_base_slug;
    while exists (select 1 from public.schools as s where s.slug = v_slug) loop
      v_attempt := v_attempt + 1;
      v_slug := left(v_base_slug, 40) || '-' || v_attempt::text;
      if v_attempt > 50 then
        raise exception 'Could not allocate a unique school slug'
          using errcode = '23505';
      end if;
    end loop;
  end if;

  v_owner_email := lower(trim(coalesce(
    nullif(trim(p_owner_login_email), ''),
    public.format_school_owner_login_email(v_slug, v_app.institution_type)
  )));
  if v_owner_email is distinct from lower(public.format_school_owner_login_email(v_slug, 'school'))
     and v_owner_email is distinct from lower(public.format_school_owner_login_email(v_slug, 'academy')) then
    raise exception 'Owner login must be % or %',
      public.format_school_owner_login_email(v_slug, 'school'),
      public.format_school_owner_login_email(v_slug, 'academy')
      using errcode = '22023';
  end if;

  insert into public.schools (
    name,
    slug,
    status,
    email,
    phone,
    city,
    country_code,
    institution_type,
    default_locale,
    timezone
  )
  values (
    v_school_display_name,
    v_slug,
    'provisioning',
    v_app.applicant_email,
    v_app.phone,
    v_app.city,
    v_app.country_code,
    v_app.institution_type,
    'en',
    'Asia/Karachi'
  )
  returning id into v_school_id;

  insert into public.school_campuses (
    school_id,
    name,
    city,
    status,
    is_default
  )
  values (
    v_school_id,
    v_campus_name,
    v_app.city,
    'active',
    true
  )
  returning id into v_campus_id;

  v_token := encode(gen_random_bytes(32), 'hex');
  v_token_hash := encode(digest(v_token, 'sha256'), 'hex');

  insert into public.school_invitations (
    school_id,
    email,
    role,
    token_hash,
    status,
    invited_by,
    expires_at
  )
  values (
    v_school_id,
    v_owner_email,
    'owner',
    v_token_hash,
    'pending',
    v_actor,
    now() + interval '14 days'
  )
  returning id into v_invitation_id;

  update public.schools
  set status = 'pending_setup', updated_at = now()
  where id = v_school_id;

  update public.school_applications
  set
    provisioned_school_id = v_school_id,
    provisioned_at = now(),
    updated_at = now()
  where id = p_application_id
  returning * into v_app;

  perform public.write_audit_event(
    null,
    v_actor,
    'school.provisioned',
    'school',
    v_school_id,
    jsonb_build_object(
      'application_id', v_app.id,
      'campus_id', v_campus_id,
      'invitation_id', v_invitation_id
    ),
    'success',
    'operator',
    v_school_id
  );


  perform public.ensure_school_trial_subscription(
    v_school_id,
    coalesce(nullif(trim(v_app.requested_plan_id), ''), 'starter'),
    30
  );

  application_id := v_app.id;
  school_id := v_school_id;
  campus_id := v_campus_id;
  invitation_id := v_invitation_id;
  invitation_token := v_token;
  already_provisioned := false;
  healed := false;
  school_slug := v_slug;
  owner_login_email := v_owner_email;
  return next;
end;
$$;

comment on function public.provision_school_from_application(uuid, text, text, text, text) is
  'Idempotent provisioning with operator slug/name and {slug}.school@ilmofahm.com owner login.';

revoke all on function public.provision_school_from_application(uuid, text, text, text, text)
  from public, anon;
grant execute on function public.provision_school_from_application(uuid, text, text, text, text)
  to authenticated;


create or replace function public.approve_school_application(
  p_application_id uuid,
  p_review_notes text default null,
  p_campus_name text default 'Main campus',
  p_school_name text default null,
  p_school_slug text default null,
  p_owner_login_email text default null
)
returns table (
  application_id uuid,
  school_id uuid,
  campus_id uuid,
  invitation_id uuid,
  invitation_token text,
  already_provisioned boolean,
  school_slug text,
  owner_login_email text
)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_actor uuid := (select auth.uid());
  v_app public.school_applications%rowtype;
  v_from text;
  v_notes text := nullif(trim(p_review_notes), '');
  v_result record;
begin
  if v_actor is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if not public.is_platform_operator() then
    raise exception 'Not authorized as platform operator'
      using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(
    ('x' || substr(md5(p_application_id::text), 1, 16))::bit(64)::bigint
  );

  select * into v_app
  from public.school_applications
  where id = p_application_id
  for update;

  if not found then
    raise exception 'Application not found' using errcode = 'P0002';
  end if;

  v_from := v_app.status;

  if v_app.provisioned_school_id is not null then
    return query
    select
      p.application_id,
      p.school_id,
      p.campus_id,
      p.invitation_id,
      p.invitation_token,
      p.already_provisioned,
      p.school_slug,
      p.owner_login_email
    from public.provision_school_from_application(
      p_application_id,
      p_campus_name,
      p_school_name,
      p_school_slug,
      p_owner_login_email
    ) as p;
    return;
  end if;

  if v_from = 'approved' then
    return query
    select
      p.application_id,
      p.school_id,
      p.campus_id,
      p.invitation_id,
      p.invitation_token,
      p.already_provisioned,
      p.school_slug,
      p.owner_login_email
    from public.provision_school_from_application(
      p_application_id,
      p_campus_name,
      p_school_name,
      p_school_slug,
      p_owner_login_email
    ) as p;
    return;
  end if;

  if not public.school_application_transition_allowed(v_from, 'approved') then
    raise exception 'Status transition from % to approved is not allowed',
      v_from
      using errcode = '22023';
  end if;

  update public.school_applications
  set
    status = 'approved',
    review_notes = coalesce(v_notes, review_notes),
    rejection_reason = null,
    information_request = null,
    reviewer_user_id = v_actor,
    reviewed_at = now(),
    updated_at = now()
  where id = p_application_id
  returning * into v_app;

  perform public.write_audit_event(
    null,
    v_actor,
    'school.application.approved',
    'school_application',
    v_app.id,
    jsonb_build_object(
      'from_status', v_from,
      'to_status', 'approved'
    ),
    'success',
    'operator',
    null
  );

  select * into v_result
  from public.provision_school_from_application(
    p_application_id,
    p_campus_name,
    p_school_name,
    p_school_slug,
    p_owner_login_email
  );

  application_id := v_result.application_id;
  school_id := v_result.school_id;
  campus_id := v_result.campus_id;
  invitation_id := v_result.invitation_id;
  invitation_token := v_result.invitation_token;
  already_provisioned := v_result.already_provisioned;
  school_slug := v_result.school_slug;
  owner_login_email := v_result.owner_login_email;
  return next;
end;
$$;

comment on function public.approve_school_application(uuid, text, text, text, text, text) is
  'Operator approval then provisioning with optional school name, slug, and owner login email.';

revoke all on function public.approve_school_application(uuid, text, text, text, text, text)
  from public, anon;
grant execute on function public.approve_school_application(uuid, text, text, text, text, text)
  to authenticated;

create or replace function public.reissue_school_owner_invitation(p_school_id uuid)
returns table (
  invitation_id uuid,
  school_id uuid,
  email text,
  invitation_token text,
  expires_at timestamptz
)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_actor uuid := (select auth.uid());
  v_school record;
  v_email text;
  v_token text;
  v_token_hash text;
  v_expires timestamptz := now() + interval '14 days';
  v_invitation_id uuid;
begin
  if v_actor is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if not public.is_platform_operator() then
    raise exception 'Not authorized to reissue school invitations'
      using errcode = '42501';
  end if;
  if p_school_id is null then
    raise exception 'school_id is required' using errcode = '22023';
  end if;

  select s.id, s.name, s.status, s.slug, s.institution_type
  into v_school
  from public.schools as s
  where s.id = p_school_id
  for update;

  if not found then
    raise exception 'School not found' using errcode = 'P0002';
  end if;

  if v_school.status not in ('pending_setup', 'active', 'provisioning') then
    raise exception 'School is not available for owner invitation'
      using errcode = '22023';
  end if;

  select si.email
  into v_email
  from public.school_invitations as si
  where si.school_id = p_school_id
    and si.role = 'owner'
    and si.status = 'pending'
  order by si.created_at desc
  limit 1;

  if v_email is null and v_school.slug is not null then
    v_email := public.format_school_owner_login_email(v_school.slug, v_school.institution_type);
  end if;

  if v_email is null then
    select a.applicant_email
    into v_email
    from public.school_applications as a
    where a.provisioned_school_id = p_school_id
    order by a.updated_at desc nulls last
    limit 1;
  end if;

  if v_email is null then
    raise exception 'No owner email found for this school'
      using errcode = 'P0002';
  end if;

  update public.school_invitations as si
  set status = 'revoked',
      updated_at = now()
  where si.school_id = p_school_id
    and si.role = 'owner'
    and si.status = 'pending';

  v_token := encode(gen_random_bytes(32), 'hex');
  v_token_hash := encode(digest(v_token, 'sha256'), 'hex');

  insert into public.school_invitations (
    school_id, email, role, token_hash, status, invited_by, expires_at
  )
  values (
    p_school_id, lower(v_email), 'owner', v_token_hash, 'pending', v_actor, v_expires
  )
  returning id into v_invitation_id;

  perform public.write_audit_event(
    null,
    v_actor,
    'school.owner_invitation.reissued',
    'school_invitation',
    v_invitation_id,
    jsonb_build_object('school_id', p_school_id, 'email', lower(v_email)),
    'success',
    'operator',
    p_school_id
  );

  invitation_id := v_invitation_id;
  school_id := p_school_id;
  email := lower(v_email);
  invitation_token := v_token;
  expires_at := v_expires;
  return next;
end;
$$;


-- School provision: operator-chosen slug/name and {slug}.school@ilmofahm.com owner login.

create or replace function public.school_owner_login_email_domain()
returns text
language sql
immutable
as $$
  select 'ilmofahm.com'::text;
$$;

revoke all on function public.school_owner_login_email_domain() from public;
grant execute on function public.school_owner_login_email_domain() to authenticated;

create or replace function public.format_school_owner_login_email(p_slug text)
returns text
language plpgsql
immutable
as $$
declare
  v_slug text := lower(trim(coalesce(p_slug, '')));
begin
  if v_slug = '' then
    raise exception 'slug is required' using errcode = '22023';
  end if;
  return v_slug || '.school@' || public.school_owner_login_email_domain();
end;
$$;

revoke all on function public.format_school_owner_login_email(text) from public;
grant execute on function public.format_school_owner_login_email(text) to authenticated;

create or replace function public.normalize_school_provision_slug(p_slug text)
returns text
language plpgsql
immutable
as $$
declare
  v_slug text := lower(trim(coalesce(p_slug, '')));
  v_reserved text[] := array[
    'www', 'admin', 'api', 'auth', 'app', 'cdn', 'static', 'assets', 'mail',
    'smtp', 'staging', 'develop', 'preview', 'platform', 'school', 'schools',
    'operator', 'operators', 'marketing', 'support', 'status', 'blog'
  ];
begin
  if v_slug = '' then
    raise exception 'School slug is required' using errcode = '22023';
  end if;
  if v_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' then
    raise exception 'School slug must use lowercase letters, numbers, and hyphens'
      using errcode = '22023';
  end if;
  if v_slug = any (v_reserved) then
    raise exception 'School slug is reserved: %', v_slug using errcode = '22023';
  end if;
  return v_slug;
end;
$$;

revoke all on function public.normalize_school_provision_slug(text) from public;
grant execute on function public.normalize_school_provision_slug(text) to authenticated;

create or replace function public.inspect_school_owner_login_email(p_email text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_auth boolean := false;
  v_invite boolean := false;
  v_operator boolean := false;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if not public.is_platform_operator() then
    raise exception 'Not authorized as platform operator' using errcode = '42501';
  end if;
  if v_email = '' or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Valid email is required' using errcode = '22023';
  end if;

  select exists (
    select 1 from auth.users as u where lower(u.email) = v_email
  ) into v_auth;

  select exists (
    select 1
    from public.school_invitations as si
    where lower(si.email) = v_email
      and si.status = 'pending'
  ) into v_invite;

  select exists (
    select 1
    from public.platform_operators as po
    join auth.users as u on u.id = po.user_id
    where lower(u.email) = v_email
      and po.status = 'active'
  ) into v_operator;

  return jsonb_build_object(
    'email', v_email,
    'auth_user_exists', v_auth,
    'pending_invitation_exists', v_invite,
    'active_platform_operator_exists', v_operator
  );
end;
$$;

revoke all on function public.inspect_school_owner_login_email(text) from public, anon;
grant execute on function public.inspect_school_owner_login_email(text) to authenticated;

drop function if exists public.provision_school_from_application(uuid, text);
drop function if exists public.approve_school_application(uuid, text, text);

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
        public.format_school_owner_login_email(v_school.slug),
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

  v_owner_email := public.format_school_owner_login_email(v_slug);
  if nullif(trim(p_owner_login_email), '') is not null
     and lower(trim(p_owner_login_email)) is distinct from v_owner_email then
    raise exception 'Owner login must be %', v_owner_email using errcode = '22023';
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

  select s.id, s.name, s.status, s.slug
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
    v_email := public.format_school_owner_login_email(v_school.slug);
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

revoke all on function public.reissue_school_owner_invitation(uuid) from public, anon;
grant execute on function public.reissue_school_owner_invitation(uuid) to authenticated;

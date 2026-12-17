-- Approve and provision a school from a marketing inbound lead (operator workflow).

create or replace function public.register_institution_from_marketing_lead(
  p_lead_id uuid,
  p_school_name text,
  p_school_slug text,
  p_owner_login_email text,
  p_campus_name text default 'Main campus',
  p_institution_type text default 'school',
  p_review_notes text default null
)
returns table (
  lead_id uuid,
  application_id uuid,
  school_id uuid,
  invitation_token text,
  school_slug text,
  owner_login_email text,
  already_provisioned boolean
)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_lead public.marketing_inbound_leads%rowtype;
  v_app_id uuid;
  v_school_id uuid;
  v_institution text := lower(trim(coalesce(p_institution_type, 'school')));
  v_school_name text := nullif(trim(coalesce(p_school_name, '')), '');
  v_payload jsonb;
  v_notes text;
  v_approve record;
begin
  if not public.is_platform_operator() then
    raise exception 'Platform operator required'
      using errcode = '42501';
  end if;

  if v_institution not in ('school', 'academy', 'both') then
    raise exception 'Invalid institution type'
      using errcode = '22023';
  end if;

  select * into v_lead
  from public.marketing_inbound_leads
  where id = p_lead_id
  for update;

  if not found then
    raise exception 'Lead not found'
      using errcode = 'P0002';
  end if;

  v_payload := coalesce(v_lead.payload, '{}'::jsonb);
  v_app_id := nullif(v_payload ->> 'school_application_id', '')::uuid;
  v_school_id := nullif(v_payload ->> 'provisioned_school_id', '')::uuid;

  if v_school_id is not null then
    return query
    select
      v_lead.id,
      v_app_id,
      v_school_id,
      null::text,
      nullif(v_payload ->> 'school_slug', ''),
      nullif(v_payload ->> 'owner_login_email', ''),
      true;
    return;
  end if;

  if v_school_name is null then
    v_school_name := nullif(trim(coalesce(v_lead.school_name, '')), '');
  end if;

  if v_school_name is null then
    raise exception 'School name is required to register an institution'
      using errcode = '22023';
  end if;

  if v_app_id is null then
    begin
      insert into public.school_applications (
        school_name,
        applicant_name,
        applicant_email,
        phone,
        city,
        country_code,
        institution_type,
        message,
        status
      )
      values (
        v_school_name,
        coalesce(nullif(trim(v_lead.contact_name), ''), 'Applicant'),
        lower(trim(v_lead.contact_email)),
        nullif(trim(coalesce(v_lead.contact_phone, '')), ''),
        nullif(trim(coalesce(v_lead.city, '')), ''),
        'PK',
        v_institution,
        coalesce(
          nullif(trim(coalesce(v_lead.message, '')), ''),
          format('Created from marketing inbound lead %s (%s).', v_lead.kind, v_lead.id)
        ),
        'pending'
      )
      returning id into v_app_id;
    exception
      when unique_violation then
        select a.id into v_app_id
        from public.school_applications as a
        where a.applicant_email = lower(trim(v_lead.contact_email))
          and lower(trim(a.school_name)) = lower(trim(v_school_name))
          and a.status in ('pending', 'under_review', 'information_requested')
        limit 1;

        if v_app_id is null then
          raise;
        end if;
    end;

    v_payload := v_payload || jsonb_build_object('school_application_id', v_app_id);
  end if;

  select *
  into v_approve
  from public.approve_school_application(
    v_app_id,
    coalesce(nullif(trim(p_review_notes), ''), format('Registered from marketing lead %s.', v_lead.kind)),
    coalesce(nullif(trim(p_campus_name), ''), 'Main campus'),
    v_school_name,
    nullif(trim(p_school_slug), ''),
    nullif(trim(p_owner_login_email), '')
  ) as p
  limit 1;

  v_school_id := v_approve.school_id;
  v_notes := coalesce(nullif(trim(coalesce(v_lead.operator_notes, '')), ''), '');
  if v_notes <> '' then
    v_notes := v_notes || E'\n';
  end if;
  v_notes := v_notes || format('Institution registered %s.', to_char(now() at time zone 'utc', 'YYYY-MM-DD'));

  v_payload := v_payload
    || jsonb_build_object(
      'school_application_id', v_app_id,
      'provisioned_school_id', v_school_id,
      'school_slug', v_approve.school_slug,
      'owner_login_email', v_approve.owner_login_email
    );

  update public.marketing_inbound_leads
  set
    status = case when status = 'new' then 'in_progress' else status end,
    operator_notes = v_notes,
    payload = v_payload,
    updated_at = now()
  where id = v_lead.id;

  perform public.write_audit_event(
    null,
    auth.uid(),
    'marketing.lead.institution_registered',
    'marketing_inbound_lead',
    v_lead.id,
    jsonb_build_object(
      'application_id', v_app_id,
      'school_id', v_school_id,
      'kind', v_lead.kind
    ),
    'success',
    'operator'
  );

  return query
  select
    v_lead.id,
    v_app_id,
    v_school_id,
    v_approve.invitation_token,
    v_approve.school_slug,
    v_approve.owner_login_email,
    coalesce(v_approve.already_provisioned, false);
end;
$$;

revoke all on function public.register_institution_from_marketing_lead(
  uuid, text, text, text, text, text, text
) from public;
grant execute on function public.register_institution_from_marketing_lead(
  uuid, text, text, text, text, text, text
) to authenticated;
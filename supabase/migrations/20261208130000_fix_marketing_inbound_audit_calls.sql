-- Repair marketing inbound RPCs if 20261208120000 was applied with an extra
-- write_audit_event argument (which caused submit/status updates to fail).

create or replace function public.submit_marketing_inbound_lead(
  p_kind text,
  p_contact_name text,
  p_contact_email text,
  p_contact_phone text default null,
  p_school_name text default null,
  p_city text default null,
  p_subject text default null,
  p_message text default null,
  p_payload jsonb default '{}'::jsonb,
  p_source_path text default null,
  p_honeypot text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_kind text := lower(trim(coalesce(p_kind, '')));
  v_email text := lower(trim(coalesce(p_contact_email, '')));
  v_id uuid;
  v_payload jsonb := coalesce(p_payload, '{}'::jsonb);
begin
  if nullif(trim(coalesce(p_honeypot, '')), '') is not null then
    raise exception 'Submission rejected'
      using errcode = '42501';
  end if;

  if v_kind not in ('demo_booking', 'free_trial', 'contact', 'demo_request') then
    raise exception 'Invalid lead kind'
      using errcode = '22023';
  end if;

  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Valid email is required'
      using errcode = '22023';
  end if;

  if length(v_email) > 254 then
    raise exception 'Email is too long'
      using errcode = '22023';
  end if;

  insert into public.marketing_inbound_leads (
    kind,
    status,
    contact_name,
    contact_email,
    contact_phone,
    school_name,
    city,
    subject,
    message,
    payload,
    source_path
  )
  values (
    v_kind,
    'new',
    nullif(trim(coalesce(p_contact_name, '')), ''),
    v_email,
    nullif(trim(coalesce(p_contact_phone, '')), ''),
    nullif(trim(coalesce(p_school_name, '')), ''),
    nullif(trim(coalesce(p_city, '')), ''),
    nullif(trim(coalesce(p_subject, '')), ''),
    nullif(trim(coalesce(p_message, '')), ''),
    v_payload,
    nullif(trim(coalesce(p_source_path, '')), '')
  )
  returning id into v_id;

  perform public.write_audit_event(
    null,
    null,
    'marketing.lead.submitted',
    'marketing_inbound_lead',
    v_id,
    jsonb_build_object('kind', v_kind, 'source_path', nullif(trim(coalesce(p_source_path, '')), '')),
    'success',
    null
  );

  return v_id;
end;
$$;

create or replace function public.set_marketing_inbound_lead_status(
  p_lead_id uuid,
  p_status text,
  p_operator_notes text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text := lower(trim(coalesce(p_status, '')));
begin
  if not public.is_platform_operator() then
    raise exception 'Platform operator required'
      using errcode = '42501';
  end if;

  if v_status not in ('new', 'in_progress', 'closed', 'spam') then
    raise exception 'Invalid status'
      using errcode = '22023';
  end if;

  update public.marketing_inbound_leads as l
  set
    status = v_status,
    operator_notes = coalesce(
      nullif(trim(coalesce(p_operator_notes, '')), ''),
      l.operator_notes
    ),
    updated_at = now()
  where l.id = p_lead_id;

  if not found then
    raise exception 'Lead not found'
      using errcode = 'P0002';
  end if;

  perform public.write_audit_event(
    null,
    auth.uid(),
    'marketing.lead.status_changed',
    'marketing_inbound_lead',
    p_lead_id,
    jsonb_build_object('status', v_status),
    'success',
    'operator'
  );
end;
$$;
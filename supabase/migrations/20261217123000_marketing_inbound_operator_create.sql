-- Platform operators can record marketing inbound leads manually (phone, WhatsApp, etc.).

create or replace function public.create_marketing_inbound_lead_operator(
  p_kind text,
  p_contact_name text,
  p_contact_email text,
  p_contact_phone text default null,
  p_school_name text default null,
  p_city text default null,
  p_subject text default null,
  p_message text default null,
  p_payload jsonb default '{}'::jsonb,
  p_source_path text default 'platform/admin'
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
  if not public.is_platform_operator() then
    raise exception 'Platform operator required'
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
    auth.uid(),
    'marketing.lead.created',
    'marketing_inbound_lead',
    v_id,
    jsonb_build_object('kind', v_kind, 'source_path', coalesce(nullif(trim(p_source_path), ''), 'platform/admin')),
    'success',
    'operator'
  );

  return v_id;
end;
$$;

revoke all on function public.create_marketing_inbound_lead_operator(
  text, text, text, text, text, text, text, text, jsonb, text
) from public;
grant execute on function public.create_marketing_inbound_lead_operator(
  text, text, text, text, text, text, text, text, jsonb, text
) to authenticated;
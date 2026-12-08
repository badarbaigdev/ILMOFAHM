-- Public marketing form submissions (demo, trial, contact, calendar booking).
-- Inserts only through controlled RPC; platform operators read/update via RLS.

create table public.marketing_inbound_leads (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  status text not null default 'new',
  contact_name text,
  contact_email text not null,
  contact_phone text,
  school_name text,
  city text,
  subject text,
  message text,
  payload jsonb not null default '{}'::jsonb,
  source_path text,
  operator_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint marketing_inbound_leads_kind_valid check (
    kind in ('demo_booking', 'free_trial', 'contact', 'demo_request')
  ),
  constraint marketing_inbound_leads_status_valid check (
    status in ('new', 'in_progress', 'closed', 'spam')
  ),
  constraint marketing_inbound_leads_email_nonempty check (
    length(trim(contact_email)) > 0
  )
);

comment on table public.marketing_inbound_leads is
  'Inbound marketing site leads. No direct anon/authenticated table writes.';

create index marketing_inbound_leads_kind_created_idx
  on public.marketing_inbound_leads (kind, created_at desc);

create index marketing_inbound_leads_status_created_idx
  on public.marketing_inbound_leads (status, created_at desc);

create trigger marketing_inbound_leads_set_updated_at
before update on public.marketing_inbound_leads
for each row
execute function public.set_updated_at();

alter table public.marketing_inbound_leads enable row level security;
alter table public.marketing_inbound_leads force row level security;

revoke all on table public.marketing_inbound_leads from anon, authenticated;
grant select on table public.marketing_inbound_leads to authenticated;

create policy marketing_inbound_leads_select_operator
on public.marketing_inbound_leads
for select
to authenticated
using (public.is_platform_operator());

create policy marketing_inbound_leads_update_operator
on public.marketing_inbound_leads
for update
to authenticated
using (public.is_platform_operator())
with check (public.is_platform_operator());

-- ---------------------------------------------------------------------------
-- Public submit (security definer)
-- ---------------------------------------------------------------------------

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

comment on function public.submit_marketing_inbound_lead is
  'Creates a marketing inbound lead. Callable by anon for public forms; rejects honeypot fills.';

revoke all on function public.submit_marketing_inbound_lead(
  text, text, text, text, text, text, text, text, jsonb, text, text
) from public;
grant execute on function public.submit_marketing_inbound_lead(
  text, text, text, text, text, text, text, text, jsonb, text, text
) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Operator status update
-- ---------------------------------------------------------------------------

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

revoke all on function public.set_marketing_inbound_lead_status(uuid, text, text) from public;
grant execute on function public.set_marketing_inbound_lead_status(uuid, text, text) to authenticated;
-- Singleton platform marketing / design studio settings (email layout, contact, etc.)

create table public.platform_marketing_studio_settings (
  id smallint primary key,
  document_contact jsonb not null default '{}'::jsonb,
  document_typography jsonb not null default '{}'::jsonb,
  email_config jsonb not null default '{}'::jsonb,
  handout_config jsonb not null default '{}'::jsonb,
  business_card_config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint platform_marketing_studio_settings_singleton check (id = 1)
);

insert into public.platform_marketing_studio_settings (id)
values (1)
on conflict (id) do nothing;

create trigger platform_marketing_studio_settings_set_updated_at
before update on public.platform_marketing_studio_settings
for each row
execute function public.set_updated_at();

alter table public.platform_marketing_studio_settings enable row level security;
alter table public.platform_marketing_studio_settings force row level security;

revoke all on table public.platform_marketing_studio_settings from anon, authenticated;
grant select on table public.platform_marketing_studio_settings to authenticated;

create policy platform_marketing_studio_settings_operator_select
on public.platform_marketing_studio_settings
for select
to authenticated
using (public.is_platform_operator());

create or replace function public.update_platform_marketing_studio_settings(
  p_document_contact jsonb default null,
  p_document_typography jsonb default null,
  p_email_config jsonb default null,
  p_handout_config jsonb default null,
  p_business_card_config jsonb default null
)
returns public.platform_marketing_studio_settings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_row public.platform_marketing_studio_settings;
begin
  if v_actor is null or not public.is_platform_operator() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  update public.platform_marketing_studio_settings as s
  set
    document_contact = coalesce(p_document_contact, s.document_contact),
    document_typography = coalesce(p_document_typography, s.document_typography),
    email_config = coalesce(p_email_config, s.email_config),
    handout_config = coalesce(p_handout_config, s.handout_config),
    business_card_config = coalesce(p_business_card_config, s.business_card_config)
  where s.id = 1
  returning * into v_row;

  perform public.write_audit_event(
    null,
    v_actor,
    'platform.marketing_studio.settings_updated',
    'platform_marketing_studio_settings',
    null,
    jsonb_build_object(
      'id', v_row.id,
      'updated_at', v_row.updated_at
    ),
    'success',
    'operator',
    null
  );

  return v_row;
end;
$$;

grant execute on function public.update_platform_marketing_studio_settings(
  jsonb, jsonb, jsonb, jsonb, jsonb
) to authenticated;
-- School design studio (Premium+): persisted layout toggles and template copy.

alter table public.schools
  add column if not exists design_studio_settings jsonb not null default '{}'::jsonb;

comment on column public.schools.design_studio_settings is
  'Saved Design studio includes and per-template copy (certificates, pamphlets, ID card layouts).';

create or replace function public.update_school_design_studio_settings(
  p_school_id uuid,
  p_settings jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_payload jsonb := coalesce(p_settings, '{}'::jsonb);
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_school_id is null then
    raise exception 'school_id is required' using errcode = '22023';
  end if;

  if not public.is_school_manager(p_school_id) then
    raise exception 'Not authorized to update design studio settings for this school' using errcode = '42501';
  end if;

  if jsonb_typeof(v_payload) <> 'object' then
    raise exception 'Settings must be a JSON object' using errcode = '22023';
  end if;

  if length(v_payload::text) > 120000 then
    raise exception 'Settings payload is too large' using errcode = '22023';
  end if;

  update public.schools as s
  set
    design_studio_settings = v_payload,
    updated_at = now()
  where s.id = p_school_id;

  if not found then
    raise exception 'School not found' using errcode = '22023';
  end if;

  return v_payload;
end;
$$;

revoke all on function public.update_school_design_studio_settings(uuid, jsonb) from public;
grant execute on function public.update_school_design_studio_settings(uuid, jsonb) to authenticated;

-- Design studio is Premium and above (Standard loses module flag).
update public.subscription_plans
set
  entitlements = jsonb_set(
    coalesce(entitlements, '{}'::jsonb),
    '{modules}',
    coalesce(entitlements->'modules', '{}'::jsonb) || '{"design_studio": false}'::jsonb
  ),
  updated_at = now()
where id = 'standard';

update public.subscription_plans
set
  entitlements = jsonb_set(
    coalesce(entitlements, '{}'::jsonb),
    '{modules}',
    coalesce(entitlements->'modules', '{}'::jsonb) || '{"design_studio": true}'::jsonb
  ),
  updated_at = now()
where id in ('premium', 'business', 'custom', 'demo');
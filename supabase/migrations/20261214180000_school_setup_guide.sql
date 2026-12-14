-- Per-admin UX state for the 7-step school setup guide (step completion is derived from school data).

create table if not exists public.school_admin_setup_guide (
  school_id uuid not null references public.schools (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  first_presented_at timestamptz,
  last_dismissed_at timestamptz,
  completed_acknowledged_at timestamptz,
  steps_snapshot jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (school_id, user_id)
);

create index if not exists school_admin_setup_guide_user_idx
  on public.school_admin_setup_guide (user_id, school_id);

alter table public.school_admin_setup_guide enable row level security;

revoke all on table public.school_admin_setup_guide from public, anon;
grant select, insert, update on table public.school_admin_setup_guide to authenticated;

create policy school_admin_setup_guide_select_own
on public.school_admin_setup_guide
for select
to authenticated
using (
  user_id = (select auth.uid())
  and public.is_school_manager(school_id)
);

create policy school_admin_setup_guide_insert_own
on public.school_admin_setup_guide
for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and public.is_school_manager(school_id)
);

create policy school_admin_setup_guide_update_own
on public.school_admin_setup_guide
for update
to authenticated
using (
  user_id = (select auth.uid())
  and public.is_school_manager(school_id)
)
with check (
  user_id = (select auth.uid())
  and public.is_school_manager(school_id)
);

comment on table public.school_admin_setup_guide is
  'School manager setup guide UX state. Step completion is computed from school records, not button clicks.';

create or replace function public.upsert_school_setup_guide_state(
  p_school_id uuid,
  p_present boolean default false,
  p_dismiss boolean default false,
  p_acknowledge_complete boolean default false,
  p_steps_snapshot jsonb default null
)
returns public.school_admin_setup_guide
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_row public.school_admin_setup_guide;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if not public.is_school_manager(p_school_id) then
    raise exception 'Not authorized to update setup guide' using errcode = '42501';
  end if;

  insert into public.school_admin_setup_guide as g (
    school_id, user_id, first_presented_at, last_dismissed_at,
    completed_acknowledged_at, steps_snapshot, updated_at
  )
  values (
    p_school_id,
    v_user_id,
    case when p_present then now() else null end,
    case when p_dismiss then now() else null end,
    case when p_acknowledge_complete then now() else null end,
    coalesce(p_steps_snapshot, '{}'::jsonb),
    now()
  )
  on conflict (school_id, user_id) do update
  set
    first_presented_at = case
      when p_present then coalesce(g.first_presented_at, now())
      else g.first_presented_at
    end,
    last_dismissed_at = case
      when p_dismiss then now()
      else g.last_dismissed_at
    end,
    completed_acknowledged_at = case
      when p_acknowledge_complete then now()
      else g.completed_acknowledged_at
    end,
    steps_snapshot = case
      when p_steps_snapshot is not null then p_steps_snapshot
      else g.steps_snapshot
    end,
    updated_at = now()
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.upsert_school_setup_guide_state(
  uuid, boolean, boolean, boolean, jsonb
) from public, anon;
grant execute on function public.upsert_school_setup_guide_state(
  uuid, boolean, boolean, boolean, jsonb
) to authenticated;
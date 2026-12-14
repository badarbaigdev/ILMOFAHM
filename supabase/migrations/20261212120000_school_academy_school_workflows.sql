-- Academy school tenants use the same K–12 console (students, classes, fees).

create or replace function public.school_supports_school_workflows(p_school_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.schools as s
    where s.id = p_school_id
      and s.institution_type in ('school', 'both', 'academy')
  );
$$;

comment on function public.school_supports_school_workflows(uuid) is
  'True when the school may use students, grades/sections, teachers, fees, and related RPCs.';
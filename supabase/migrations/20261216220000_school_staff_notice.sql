-- Broadcast notices to teachers (meeting, general) via activity log.

alter table public.school_activity_log
  drop constraint if exists school_activity_log_event_type_check;

alter table public.school_activity_log
  add constraint school_activity_log_event_type_check
  check (event_type in ('attendance_submitted', 'attendance_reminder', 'staff_notice'));

create policy school_activity_log_select_teacher_staff_notice
on public.school_activity_log
for select
to authenticated
using (
  event_type = 'staff_notice'
  and exists (
    select 1
    from public.school_memberships as m
    where m.school_id = school_activity_log.school_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and m.role = 'teacher'
  )
);

create or replace function public.request_school_staff_notice(
  p_school_id uuid,
  p_notice_kind text,
  p_message text,
  p_meeting_at timestamptz default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_actor_name text;
  v_tz text;
  v_summary text;
  v_log_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if not public.is_school_manager(p_school_id) then
    raise exception 'Not authorized to send staff notices' using errcode = '42501';
  end if;
  if p_notice_kind not in ('meeting', 'general') then
    raise exception 'Invalid notice kind' using errcode = '22023';
  end if;
  if char_length(trim(p_message)) < 1 then
    raise exception 'Message is required' using errcode = '22023';
  end if;

  select coalesce(nullif(trim(p.full_name), ''), u.email::text, 'School admin')
  into v_actor_name
  from auth.users as u
  left join public.profiles as p on p.id = u.id
  where u.id = v_user_id;

  select s.timezone into v_tz
  from public.schools as s
  where s.id = p_school_id;

  if p_notice_kind = 'meeting' then
    if p_meeting_at is null then
      raise exception 'Meeting time is required' using errcode = '22023';
    end if;
    v_summary := format(
      'Staff meeting at %s — %s (from %s)',
      to_char(
        p_meeting_at at time zone coalesce(nullif(v_tz, ''), 'Asia/Karachi'),
        'Dy, DD Mon YYYY · HH12:MI AM'
      ),
      left(trim(p_message), 200),
      v_actor_name
    );
  else
    v_summary := format('Notice for teachers — %s (from %s)', left(trim(p_message), 300), v_actor_name);
  end if;

  v_log_id := public.append_school_activity_log(
    p_school_id,
    v_user_id,
    'staff_notice',
    left(v_summary, 500),
    jsonb_build_object(
      'notice_kind', p_notice_kind,
      'meeting_at', p_meeting_at,
      'message', left(trim(p_message), 400)
    )
  );

  return v_log_id;
end;
$$;

revoke all on function public.request_school_staff_notice(uuid, text, text, timestamptz) from public, anon;
grant execute on function public.request_school_staff_notice(uuid, text, text, timestamptz) to authenticated;

-- append_school_activity_log: allow staff_notice (called only via security definer RPCs).
create or replace function public.append_school_activity_log(
  p_school_id uuid,
  p_actor_user_id uuid,
  p_event_type text,
  p_summary text,
  p_metadata jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_log_id uuid;
begin
  if p_event_type not in ('attendance_submitted', 'attendance_reminder', 'staff_notice') then
    raise exception 'Invalid event type' using errcode = '22023';
  end if;

  insert into public.school_activity_log (school_id, actor_user_id, event_type, summary, metadata)
  values (p_school_id, p_actor_user_id, p_event_type, p_summary, coalesce(p_metadata, '{}'::jsonb))
  returning id into v_log_id;

  return v_log_id;
end;
$$;
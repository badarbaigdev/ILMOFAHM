-- Platform operators may read all audit_events (including platform-wide rows with no school_id).

drop policy if exists audit_events_select_platform_operator on public.audit_events;

create policy audit_events_select_platform_operator
on public.audit_events
for select
to authenticated
using (public.is_platform_operator());
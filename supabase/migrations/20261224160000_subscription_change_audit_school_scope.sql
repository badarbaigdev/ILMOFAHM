-- School-scoped subscription change audits must use audit_events.school_id,
-- not organization_id (school UUIDs are not organizations).

create or replace function public.review_school_subscription_change_request(
  p_request_id uuid,
  p_decision text,
  p_review_notes text default null
)
returns public.school_subscription_change_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := (select auth.uid());
  v_decision text := lower(trim(p_decision));
  v_notes text := nullif(trim(p_review_notes), '');
  v_row public.school_subscription_change_requests%rowtype;
begin
  if v_actor is null or not public.is_platform_operator() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_request_id is null then
    raise exception 'request_id is required' using errcode = '22023';
  end if;
  if v_decision not in ('approve', 'reject') then
    raise exception 'decision must be approve or reject' using errcode = '22023';
  end if;

  select * into v_row
  from public.school_subscription_change_requests
  where id = p_request_id for update;

  if not found then
    raise exception 'Request not found' using errcode = 'P0002';
  end if;
  if v_row.status <> 'pending' then
    raise exception 'Only pending requests can be reviewed' using errcode = '22023';
  end if;

  if v_decision = 'reject' then
    update public.school_subscription_change_requests
    set status = 'rejected', review_notes = v_notes,
        reviewed_by = v_actor, reviewed_at = now(), updated_at = now()
    where id = p_request_id returning * into v_row;

    perform public.write_audit_event(
      null,
      v_actor,
      'platform.subscription.change_rejected',
      'school_subscription_change_request',
      v_row.id,
      jsonb_build_object(
        'school_id', v_row.school_id,
        'request_type', v_row.request_type
      ),
      'success',
      'operator',
      v_row.school_id
    );

    return v_row;
  end if;

  if v_row.request_type = 'cancel' then
    perform public.set_school_subscription_status(
      v_row.subscription_id, 'cancelled',
      coalesce(v_notes, 'Cancelled via approved school request')
    );
  elsif v_row.target_plan_id = v_row.from_plan_id then
    perform public.assign_school_subscription(
      v_row.school_id, v_row.target_plan_id, 'active',
      null, null, null,
      coalesce(v_notes, 'Renewal after trial approved')
    );
  else
    perform public.assign_school_subscription(
      v_row.school_id, v_row.target_plan_id, 'active',
      null, null, null,
      coalesce(v_notes, 'Applied via approved school request')
    );
    if v_row.target_plan_id = 'custom'
      and v_row.requested_entitlements is not null
      and jsonb_typeof(v_row.requested_entitlements) = 'object' then
      update public.school_subscriptions as s
      set entitlement_overrides = v_row.requested_entitlements,
          updated_at = now()
      where s.school_id = v_row.school_id and s.is_current;
    end if;
  end if;

  update public.school_subscription_change_requests
  set status = 'approved', review_notes = v_notes,
      reviewed_by = v_actor, reviewed_at = now(), updated_at = now()
  where id = p_request_id returning * into v_row;

  perform public.write_audit_event(
    null,
    v_actor,
    'platform.subscription.change_approved',
    'school_subscription_change_request',
    v_row.id,
    jsonb_build_object(
      'school_id', v_row.school_id,
      'request_type', v_row.request_type,
      'target_plan_id', v_row.target_plan_id
    ),
    'success',
    'operator',
    v_row.school_id
  );

  return v_row;
end;
$$;
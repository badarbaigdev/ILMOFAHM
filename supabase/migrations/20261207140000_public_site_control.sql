-- Public Site Control: school visibility, reviews, notifications, headlines, sections, settings.
-- Platform operators mutate via RPCs; anonymous visitors read via SECURITY DEFINER getters only.

-- ---------------------------------------------------------------------------
-- public_school_display (1:1 with schools; separate tenant status from public visibility)
-- ---------------------------------------------------------------------------

create table public.public_school_display (
  school_id uuid primary key
    references public.schools (id)
    on delete cascade,
  is_public_visible boolean not null default false,
  show_logo boolean not null default true,
  include_in_showcase boolean not null default false,
  showcase_sort_order integer not null default 0,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null,
  constraint public_school_display_showcase_order_nonneg
    check (showcase_sort_order >= 0)
);

comment on table public.public_school_display is
  'Super Admin controls for public website school visibility and showcase ordering.';

create index public_school_display_showcase_idx
  on public.public_school_display (include_in_showcase, showcase_sort_order)
  where include_in_showcase and is_public_visible;

create trigger public_school_display_set_updated_at
before update on public.public_school_display
for each row
execute function public.set_updated_at();

insert into public.public_school_display (school_id)
select s.id
from public.schools as s
on conflict (school_id) do nothing;

-- ---------------------------------------------------------------------------
-- public_school_reviews
-- ---------------------------------------------------------------------------

create table public.public_school_reviews (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null
    references public.schools (id)
    on delete cascade,
  reviewer_display_name text,
  reviewer_email text,
  body text not null,
  rating integer not null,
  moderation_status text not null default 'pending',
  is_publicly_visible boolean not null default false,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewer_user_id uuid references public.profiles (id) on delete set null,
  moderator_user_id uuid references public.profiles (id) on delete set null,
  moderator_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint public_school_reviews_body_not_blank check (length(trim(body)) > 0),
  constraint public_school_reviews_rating_range check (rating between 1 and 5),
  constraint public_school_reviews_moderation_valid check (
    moderation_status in ('pending', 'approved', 'rejected')
  ),
  constraint public_school_reviews_email_format check (
    reviewer_email is null
    or (
      reviewer_email = lower(trim(reviewer_email))
      and reviewer_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    )
  )
);

comment on table public.public_school_reviews is
  'School reviews for the public website. moderation_status and is_publicly_visible are independent.';

create index public_school_reviews_school_idx
  on public.public_school_reviews (school_id, submitted_at desc);

create index public_school_reviews_moderation_idx
  on public.public_school_reviews (moderation_status, is_publicly_visible);

create trigger public_school_reviews_set_updated_at
before update on public.public_school_reviews
for each row
execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- public_site_notifications
-- ---------------------------------------------------------------------------

create table public.public_site_notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  image_url text,
  category text not null default 'general',
  publication_status text not null default 'draft',
  is_active boolean not null default false,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  display_priority integer not null default 0,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint public_site_notifications_title_not_blank
    check (length(trim(title)) > 0),
  constraint public_site_notifications_desc_not_blank
    check (length(trim(description)) > 0),
  constraint public_site_notifications_status_valid check (
    publication_status in ('draft', 'published', 'archived')
  ),
  constraint public_site_notifications_image_url_format check (
    image_url is null
    or image_url ~* '^https://[^\s]+$'
  ),
  constraint public_site_notifications_ends_after_starts check (
    ends_at is null
    or ends_at > starts_at
  )
);

create index public_site_notifications_live_idx
  on public.public_site_notifications (display_priority desc, sort_order)
  where publication_status = 'published' and is_active;

create trigger public_site_notifications_set_updated_at
before update on public.public_site_notifications
for each row
execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- public_site_headlines
-- ---------------------------------------------------------------------------

create table public.public_site_headlines (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  short_description text not null,
  full_description text,
  banner_image_url text,
  publication_status text not null default 'draft',
  is_active boolean not null default false,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  display_priority integer not null default 0,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint public_site_headlines_title_not_blank check (length(trim(title)) > 0),
  constraint public_site_headlines_short_not_blank
    check (length(trim(short_description)) > 0),
  constraint public_site_headlines_status_valid check (
    publication_status in ('draft', 'published', 'archived')
  ),
  constraint public_site_headlines_banner_format check (
    banner_image_url is null
    or banner_image_url ~* '^https://[^\s]+$'
  ),
  constraint public_site_headlines_ends_after_starts check (
    ends_at is null
    or ends_at > starts_at
  )
);

create index public_site_headlines_live_idx
  on public.public_site_headlines (display_priority desc, sort_order)
  where publication_status = 'published' and is_active;

create trigger public_site_headlines_set_updated_at
before update on public.public_site_headlines
for each row
execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- public_site_sections + singleton settings
-- ---------------------------------------------------------------------------

create table public.public_site_sections (
  section_key text primary key,
  title text not null,
  description text not null,
  is_enabled boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now(),
  constraint public_site_sections_key_format check (
    section_key ~ '^[a-z][a-z0-9_]*$'
  )
);

create trigger public_site_sections_set_updated_at
before update on public.public_site_sections
for each row
execute function public.set_updated_at();

insert into public.public_site_sections (
  section_key, title, description, is_enabled, sort_order
)
values
  (
    'hero',
    'Hero',
    'Primary headline and call-to-action at the top of the homepage.',
    true,
    10
  ),
  (
    'feature_overview',
    'Feature overview',
    'High-level product capability summary cards.',
    true,
    20
  ),
  (
    'capabilities',
    'Capabilities list',
    'Detailed capability listing with availability labels.',
    true,
    30
  ),
  (
    'benefits',
    'Benefits',
    'Why institutions choose the platform.',
    true,
    40
  ),
  (
    'school_showcase',
    'School showcase slider',
    'Horizontal slider of schools enabled for public display.',
    true,
    50
  ),
  (
    'school_logos',
    'School logos',
    'Logo strip or cards for publicly visible schools.',
    true,
    55
  ),
  (
    'reviews',
    'Reviews and ratings',
    'Approved, published reviews from schools on the platform.',
    true,
    60
  ),
  (
    'notifications',
    'Public notifications',
    'Timed alerts and announcements for visitors.',
    true,
    70
  ),
  (
    'headlines',
    'Headlines and announcements',
    'Rotating banner headlines on the homepage.',
    true,
    80
  ),
  (
    'pricing_preview',
    'Pricing preview',
    'Example plan cards linking to the pricing page.',
    true,
    90
  ),
  (
    'faq',
    'FAQ',
    'Frequently asked questions.',
    true,
    100
  ),
  (
    'closing_cta',
    'Closing call to action',
    'Final registration prompt at the bottom of the homepage.',
    true,
    110
  )
on conflict (section_key) do nothing;

create table public.public_site_settings (
  id smallint primary key default 1,
  showcase_enabled boolean not null default true,
  reviews_enabled boolean not null default true,
  notifications_enabled boolean not null default true,
  headlines_enabled boolean not null default true,
  max_schools_showcase integer not null default 12,
  max_reviews_home integer not null default 6,
  slider_autoplay boolean not null default true,
  slider_interval_ms integer not null default 6000,
  updated_at timestamptz not null default now(),
  constraint public_site_settings_singleton check (id = 1),
  constraint public_site_settings_max_schools_positive
    check (max_schools_showcase between 1 and 100),
  constraint public_site_settings_max_reviews_positive
    check (max_reviews_home between 0 and 50),
  constraint public_site_settings_slider_interval_positive
    check (slider_interval_ms between 2000 and 60000)
);

insert into public.public_site_settings (id) values (1)
on conflict (id) do nothing;

create trigger public_site_settings_set_updated_at
before update on public.public_site_settings
for each row
execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Rating helper (eligible reviews only)
-- ---------------------------------------------------------------------------

create or replace function public.public_school_rating_stats(p_school_id uuid)
returns table (
  average_rating numeric,
  published_review_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    round(avg(r.rating::numeric), 2),
    count(*)::bigint
  from public.public_school_reviews as r
  where r.school_id = p_school_id
    and r.moderation_status = 'approved'
    and r.is_publicly_visible;
$$;

revoke all on function public.public_school_rating_stats(uuid) from public;
grant execute on function public.public_school_rating_stats(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.public_school_display enable row level security;
alter table public.public_school_display force row level security;

alter table public.public_school_reviews enable row level security;
alter table public.public_school_reviews force row level security;

alter table public.public_site_notifications enable row level security;
alter table public.public_site_notifications force row level security;

alter table public.public_site_headlines enable row level security;
alter table public.public_site_headlines force row level security;

alter table public.public_site_sections enable row level security;
alter table public.public_site_sections force row level security;

alter table public.public_site_settings enable row level security;
alter table public.public_site_settings force row level security;

revoke all on table public.public_school_display from anon, authenticated;
revoke all on table public.public_school_reviews from anon, authenticated;
revoke all on table public.public_site_notifications from anon, authenticated;
revoke all on table public.public_site_headlines from anon, authenticated;
revoke all on table public.public_site_sections from anon, authenticated;
revoke all on table public.public_site_settings from anon, authenticated;

grant select, insert, update, delete on table public.public_school_display to authenticated;
grant select, insert, update, delete on table public.public_school_reviews to authenticated;
grant select, insert, update, delete on table public.public_site_notifications to authenticated;
grant select, insert, update, delete on table public.public_site_headlines to authenticated;
grant select, update on table public.public_site_sections to authenticated;
grant select, update on table public.public_site_settings to authenticated;

create policy public_school_display_operator_all
on public.public_school_display
for all
to authenticated
using (public.is_platform_operator())
with check (public.is_platform_operator());

create policy public_school_reviews_operator_all
on public.public_school_reviews
for all
to authenticated
using (public.is_platform_operator())
with check (public.is_platform_operator());

create policy public_site_notifications_operator_all
on public.public_site_notifications
for all
to authenticated
using (public.is_platform_operator())
with check (public.is_platform_operator());

create policy public_site_headlines_operator_all
on public.public_site_headlines
for all
to authenticated
using (public.is_platform_operator())
with check (public.is_platform_operator());

create policy public_site_sections_operator_all
on public.public_site_sections
for all
to authenticated
using (public.is_platform_operator())
with check (public.is_platform_operator());

create policy public_site_settings_operator_all
on public.public_site_settings
for all
to authenticated
using (public.is_platform_operator())
with check (public.is_platform_operator());

-- New schools get display row automatically
create or replace function public.ensure_public_school_display_row()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.public_school_display (school_id)
  values (new.id)
  on conflict (school_id) do nothing;
  return new;
end;
$$;

create trigger schools_ensure_public_display_row
after insert on public.schools
for each row
execute function public.ensure_public_school_display_row();

-- ---------------------------------------------------------------------------
-- Operator RPCs
-- ---------------------------------------------------------------------------

create or replace function public.update_public_school_display(
  p_school_id uuid,
  p_is_public_visible boolean default null,
  p_show_logo boolean default null,
  p_include_in_showcase boolean default null,
  p_showcase_sort_order integer default null
)
returns public.public_school_display
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_row public.public_school_display;
begin
  if v_actor is null or not public.is_platform_operator() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  update public.public_school_display as d
  set
    is_public_visible = coalesce(p_is_public_visible, d.is_public_visible),
    show_logo = coalesce(p_show_logo, d.show_logo),
    include_in_showcase = coalesce(p_include_in_showcase, d.include_in_showcase),
    showcase_sort_order = coalesce(p_showcase_sort_order, d.showcase_sort_order),
    updated_by = v_actor
  where d.school_id = p_school_id
  returning * into v_row;

  if not found then
    raise exception 'School display row not found' using errcode = 'P0002';
  end if;

  perform public.write_audit_event(
    null,
    v_actor,
    'platform.public_site.school_display_updated',
    'public_school_display',
    p_school_id,
    jsonb_build_object(
      'is_public_visible', v_row.is_public_visible,
      'show_logo', v_row.show_logo,
      'include_in_showcase', v_row.include_in_showcase,
      'showcase_sort_order', v_row.showcase_sort_order
    ),
    'success',
    'operator',
    p_school_id
  );

  return v_row;
end;
$$;

revoke all on function public.update_public_school_display(
  uuid, boolean, boolean, boolean, integer
) from public;
grant execute on function public.update_public_school_display(
  uuid, boolean, boolean, boolean, integer
) to authenticated;

create or replace function public.bulk_update_public_school_display(
  p_school_ids uuid[],
  p_is_public_visible boolean default null,
  p_include_in_showcase boolean default null
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_count integer;
begin
  if v_actor is null or not public.is_platform_operator() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  if p_school_ids is null or cardinality(p_school_ids) = 0 then
    return 0;
  end if;

  update public.public_school_display as d
  set
    is_public_visible = coalesce(p_is_public_visible, d.is_public_visible),
    include_in_showcase = coalesce(p_include_in_showcase, d.include_in_showcase),
    updated_by = v_actor
  where d.school_id = any (p_school_ids);

  get diagnostics v_count = row_count;

  perform public.write_audit_event(
    null,
    v_actor,
    'platform.public_site.school_display_bulk_updated',
    'public_school_display',
    null,
    jsonb_build_object(
      'school_count', v_count,
      'is_public_visible', p_is_public_visible,
      'include_in_showcase', p_include_in_showcase
    ),
    'success',
    'operator',
    null
  );

  return v_count;
end;
$$;

revoke all on function public.bulk_update_public_school_display(uuid[], boolean, boolean)
  from public;
grant execute on function public.bulk_update_public_school_display(uuid[], boolean, boolean)
  to authenticated;

create or replace function public.moderate_public_school_review(
  p_review_id uuid,
  p_moderation_status text,
  p_is_publicly_visible boolean default null,
  p_moderator_notes text default null,
  p_body text default null
)
returns public.public_school_reviews
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_row public.public_school_reviews;
  v_status text := lower(trim(p_moderation_status));
begin
  if v_actor is null or not public.is_platform_operator() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  if v_status not in ('pending', 'approved', 'rejected') then
    raise exception 'Invalid moderation status' using errcode = '22023';
  end if;

  update public.public_school_reviews as r
  set
    moderation_status = v_status,
    is_publicly_visible = coalesce(
      p_is_publicly_visible,
      case when v_status = 'approved' then r.is_publicly_visible else false end
    ),
    moderator_notes = nullif(trim(p_moderator_notes), ''),
    body = coalesce(nullif(trim(p_body), ''), r.body),
    reviewed_at = now(),
    moderator_user_id = v_actor
  where r.id = p_review_id
  returning * into v_row;

  if not found then
    raise exception 'Review not found' using errcode = 'P0002';
  end if;

  if v_status = 'rejected' then
    update public.public_school_reviews
    set is_publicly_visible = false
    where id = p_review_id;
    select * into v_row from public.public_school_reviews where id = p_review_id;
  end if;

  perform public.write_audit_event(
    null,
    v_actor,
    'platform.public_site.review_moderated',
    'public_school_review',
    p_review_id,
    jsonb_build_object(
      'school_id', v_row.school_id,
      'moderation_status', v_row.moderation_status,
      'is_publicly_visible', v_row.is_publicly_visible
    ),
    'success',
    'operator',
    v_row.school_id
  );

  return v_row;
end;
$$;

revoke all on function public.moderate_public_school_review(
  uuid, text, boolean, text, text
) from public;
grant execute on function public.moderate_public_school_review(
  uuid, text, boolean, text, text
) to authenticated;

-- ---------------------------------------------------------------------------
-- Public read API (anon-safe)
-- ---------------------------------------------------------------------------

create or replace function public.get_public_site_payload(
  p_include_drafts boolean default false
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_settings public.public_site_settings;
  v_sections jsonb;
  v_schools jsonb;
  v_showcase_schools jsonb;
  v_reviews jsonb;
  v_notifications jsonb;
  v_headlines jsonb;
  v_now timestamptz := now();
  v_reviews_enabled boolean;
  v_showcase_enabled boolean;
  v_reviews_section_enabled boolean;
  v_showcase_section_enabled boolean;
begin
  if p_include_drafts then
    if auth.uid() is null or not public.is_platform_operator() then
      raise exception 'Not authorized for draft preview' using errcode = '42501';
    end if;
  end if;

  select * into strict v_settings from public.public_site_settings where id = 1;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'key', s.section_key,
        'title', s.title,
        'description', s.description,
        'isEnabled', s.is_enabled,
        'sortOrder', s.sort_order
      )
      order by s.sort_order, s.section_key
    ),
    '[]'::jsonb
  )
  into v_sections
  from public.public_site_sections as s;

  select coalesce(s.is_enabled, false)
  into v_reviews_section_enabled
  from public.public_site_sections as s
  where s.section_key = 'reviews';

  select coalesce(s.is_enabled, false)
  into v_showcase_section_enabled
  from public.public_site_sections as s
  where s.section_key = 'school_showcase';

  v_showcase_enabled :=
    v_settings.showcase_enabled
    and (p_include_drafts or v_showcase_section_enabled);
  v_reviews_enabled :=
    v_settings.reviews_enabled
    and (p_include_drafts or v_reviews_section_enabled);

  select coalesce(
    jsonb_agg(row_data order by (row_data ->> 'showcaseSortOrder')::int, row_data ->> 'name'),
    '[]'::jsonb
  )
  into v_schools
  from (
    select jsonb_build_object(
      'id', sch.id,
      'name', sch.name,
      'slug', sch.slug,
      'city', sch.city,
      'region', sch.region,
      'status', sch.status,
      'logoUrl', case when d.show_logo then sch.brand_logo_url else null end,
      'averageRating', stats.average_rating,
      'reviewCount', stats.published_review_count,
      'includeInShowcase', d.include_in_showcase,
      'showcaseSortOrder', d.showcase_sort_order
    ) as row_data
    from public.public_school_display as d
    join public.schools as sch on sch.id = d.school_id
    left join lateral public.public_school_rating_stats(sch.id) as stats on true
    where d.is_public_visible
      and (
        p_include_drafts
        or sch.status in ('active', 'pending_setup')
      )
  ) as school_rows;

  if v_showcase_enabled then
    select coalesce(
      jsonb_agg(elem order by (elem ->> 'showcaseSortOrder')::int, elem ->> 'name'),
      '[]'::jsonb
    )
    into v_showcase_schools
    from (
      select elem
      from jsonb_array_elements(v_schools) as elem
      where (elem ->> 'includeInShowcase')::boolean
      limit v_settings.max_schools_showcase
    ) as showcase_rows;
  else
    v_showcase_schools := '[]'::jsonb;
  end if;

  if not v_reviews_enabled then
    v_reviews := '[]'::jsonb;
  else
    select coalesce(jsonb_agg(row_data), '[]'::jsonb)
    into v_reviews
    from (
      select jsonb_build_object(
        'id', r.id,
        'schoolId', r.school_id,
        'schoolName', sch.name,
        'rating', r.rating,
        'body', r.body,
        'reviewerDisplayName', coalesce(r.reviewer_display_name, 'Community member'),
        'submittedAt', r.submitted_at
      ) as row_data
      from public.public_school_reviews as r
      join public.schools as sch on sch.id = r.school_id
      join public.public_school_display as d on d.school_id = sch.id
      where
        p_include_drafts
        or (
          r.moderation_status = 'approved'
          and r.is_publicly_visible
          and d.is_public_visible
        )
      order by r.submitted_at desc
      limit v_settings.max_reviews_home
    ) as review_rows;
  end if;

  if not v_settings.notifications_enabled and not p_include_drafts then
    v_notifications := '[]'::jsonb;
  else
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', n.id,
          'title', n.title,
          'description', n.description,
          'imageUrl', n.image_url,
          'category', n.category,
          'startsAt', n.starts_at,
          'endsAt', n.ends_at,
          'priority', n.display_priority
        )
        order by n.display_priority desc, n.sort_order, n.starts_at desc
      ),
      '[]'::jsonb
    )
    into v_notifications
    from public.public_site_notifications as n
    where p_include_drafts
      or (
        n.publication_status = 'published'
        and n.is_active
        and n.starts_at <= v_now
        and (n.ends_at is null or n.ends_at > v_now)
        and v_settings.notifications_enabled
      );
  end if;

  if not v_settings.headlines_enabled and not p_include_drafts then
    v_headlines := '[]'::jsonb;
  else
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', h.id,
          'title', h.title,
          'shortDescription', h.short_description,
          'fullDescription', h.full_description,
          'bannerImageUrl', h.banner_image_url,
          'startsAt', h.starts_at,
          'endsAt', h.ends_at,
          'priority', h.display_priority
        )
        order by h.display_priority desc, h.sort_order, h.starts_at desc
      ),
      '[]'::jsonb
    )
    into v_headlines
    from public.public_site_headlines as h
    where p_include_drafts
      or (
        h.publication_status = 'published'
        and h.is_active
        and h.starts_at <= v_now
        and (h.ends_at is null or h.ends_at > v_now)
        and v_settings.headlines_enabled
      );
  end if;

  return jsonb_build_object(
    'settings', jsonb_build_object(
      'showcaseEnabled', v_settings.showcase_enabled,
      'reviewsEnabled', v_settings.reviews_enabled,
      'notificationsEnabled', v_settings.notifications_enabled,
      'headlinesEnabled', v_settings.headlines_enabled,
      'maxSchoolsShowcase', v_settings.max_schools_showcase,
      'maxReviewsHome', v_settings.max_reviews_home,
      'sliderAutoplay', v_settings.slider_autoplay,
      'sliderIntervalMs', v_settings.slider_interval_ms
    ),
    'sections', v_sections,
    'schools', v_schools,
    'showcaseSchools', v_showcase_schools,
    'reviews', v_reviews,
    'notifications', v_notifications,
    'headlines', v_headlines,
    'generatedAt', v_now
  );
end;
$$;

revoke all on function public.get_public_site_payload(boolean) from public;
grant execute on function public.get_public_site_payload(boolean) to anon, authenticated;

create or replace function public.upsert_public_site_notification(
  p_id uuid default null,
  p_title text default null,
  p_description text default null,
  p_image_url text default null,
  p_category text default 'general',
  p_publication_status text default null,
  p_is_active boolean default null,
  p_starts_at timestamptz default null,
  p_ends_at timestamptz default null,
  p_display_priority integer default null,
  p_sort_order integer default null
)
returns public.public_site_notifications
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_row public.public_site_notifications;
begin
  if v_actor is null or not public.is_platform_operator() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  if p_id is null then
    insert into public.public_site_notifications (
      title,
      description,
      image_url,
      category,
      publication_status,
      is_active,
      starts_at,
      ends_at,
      display_priority,
      sort_order
    )
    values (
      coalesce(nullif(trim(p_title), ''), 'Untitled notification'),
      coalesce(nullif(trim(p_description), ''), '—'),
      nullif(trim(p_image_url), ''),
      coalesce(nullif(trim(p_category), ''), 'general'),
      coalesce(nullif(trim(p_publication_status), ''), 'draft'),
      coalesce(p_is_active, false),
      coalesce(p_starts_at, now()),
      p_ends_at,
      coalesce(p_display_priority, 0),
      coalesce(p_sort_order, 0)
    )
    returning * into v_row;
  else
    update public.public_site_notifications as n
    set
      title = coalesce(nullif(trim(p_title), ''), n.title),
      description = coalesce(nullif(trim(p_description), ''), n.description),
      image_url = coalesce(nullif(trim(p_image_url), ''), n.image_url),
      category = coalesce(nullif(trim(p_category), ''), n.category),
      publication_status = coalesce(nullif(trim(p_publication_status), ''), n.publication_status),
      is_active = coalesce(p_is_active, n.is_active),
      starts_at = coalesce(p_starts_at, n.starts_at),
      ends_at = coalesce(p_ends_at, n.ends_at),
      display_priority = coalesce(p_display_priority, n.display_priority),
      sort_order = coalesce(p_sort_order, n.sort_order)
    where n.id = p_id
    returning * into v_row;
  end if;

  perform public.write_audit_event(
    null,
    v_actor,
    'platform.public_site.notification_upserted',
    'public_site_notification',
    v_row.id,
    jsonb_build_object('publication_status', v_row.publication_status, 'is_active', v_row.is_active),
    'success',
    'operator',
    null
  );

  return v_row;
end;
$$;

grant execute on function public.upsert_public_site_notification(
  uuid, text, text, text, text, text, boolean, timestamptz, timestamptz, integer, integer
) to authenticated;

create or replace function public.delete_public_site_notification(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null or not public.is_platform_operator() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  delete from public.public_site_notifications where id = p_id;

  perform public.write_audit_event(
    null,
    v_actor,
    'platform.public_site.notification_deleted',
    'public_site_notification',
    p_id,
    '{}'::jsonb,
    'success',
    'operator',
    null
  );
end;
$$;

grant execute on function public.delete_public_site_notification(uuid) to authenticated;

create or replace function public.upsert_public_site_headline(
  p_id uuid default null,
  p_title text default null,
  p_short_description text default null,
  p_full_description text default null,
  p_banner_image_url text default null,
  p_publication_status text default null,
  p_is_active boolean default null,
  p_starts_at timestamptz default null,
  p_ends_at timestamptz default null,
  p_display_priority integer default null,
  p_sort_order integer default null
)
returns public.public_site_headlines
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_row public.public_site_headlines;
begin
  if v_actor is null or not public.is_platform_operator() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  if p_id is null then
    insert into public.public_site_headlines (
      title,
      short_description,
      full_description,
      banner_image_url,
      publication_status,
      is_active,
      starts_at,
      ends_at,
      display_priority,
      sort_order
    )
    values (
      coalesce(nullif(trim(p_title), ''), 'Untitled headline'),
      coalesce(nullif(trim(p_short_description), ''), '—'),
      nullif(trim(p_full_description), ''),
      nullif(trim(p_banner_image_url), ''),
      coalesce(nullif(trim(p_publication_status), ''), 'draft'),
      coalesce(p_is_active, false),
      coalesce(p_starts_at, now()),
      p_ends_at,
      coalesce(p_display_priority, 0),
      coalesce(p_sort_order, 0)
    )
    returning * into v_row;
  else
    update public.public_site_headlines as h
    set
      title = coalesce(nullif(trim(p_title), ''), h.title),
      short_description = coalesce(nullif(trim(p_short_description), ''), h.short_description),
      full_description = coalesce(nullif(trim(p_full_description), ''), h.full_description),
      banner_image_url = coalesce(nullif(trim(p_banner_image_url), ''), h.banner_image_url),
      publication_status = coalesce(nullif(trim(p_publication_status), ''), h.publication_status),
      is_active = coalesce(p_is_active, h.is_active),
      starts_at = coalesce(p_starts_at, h.starts_at),
      ends_at = coalesce(p_ends_at, h.ends_at),
      display_priority = coalesce(p_display_priority, h.display_priority),
      sort_order = coalesce(p_sort_order, h.sort_order)
    where h.id = p_id
    returning * into v_row;
  end if;

  perform public.write_audit_event(
    null,
    v_actor,
    'platform.public_site.headline_upserted',
    'public_site_headline',
    v_row.id,
    jsonb_build_object('publication_status', v_row.publication_status, 'is_active', v_row.is_active),
    'success',
    'operator',
    null
  );

  return v_row;
end;
$$;

grant execute on function public.upsert_public_site_headline(
  uuid, text, text, text, text, text, boolean, timestamptz, timestamptz, integer, integer
) to authenticated;

create or replace function public.delete_public_site_headline(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null or not public.is_platform_operator() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  delete from public.public_site_headlines where id = p_id;

  perform public.write_audit_event(
    null,
    v_actor,
    'platform.public_site.headline_deleted',
    'public_site_headline',
    p_id,
    '{}'::jsonb,
    'success',
    'operator',
    null
  );
end;
$$;

grant execute on function public.delete_public_site_headline(uuid) to authenticated;

create or replace function public.update_public_site_section(
  p_section_key text,
  p_is_enabled boolean default null,
  p_sort_order integer default null,
  p_title text default null,
  p_description text default null
)
returns public.public_site_sections
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_row public.public_site_sections;
begin
  if v_actor is null or not public.is_platform_operator() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  update public.public_site_sections as s
  set
    is_enabled = coalesce(p_is_enabled, s.is_enabled),
    sort_order = coalesce(p_sort_order, s.sort_order),
    title = coalesce(nullif(trim(p_title), ''), s.title),
    description = coalesce(nullif(trim(p_description), ''), s.description)
  where s.section_key = p_section_key
  returning * into v_row;

  if not found then
    raise exception 'Section not found' using errcode = 'P0002';
  end if;

  perform public.write_audit_event(
    null,
    v_actor,
    'platform.public_site.section_updated',
    'public_site_section',
    null,
    jsonb_build_object('section_key', v_row.section_key, 'is_enabled', v_row.is_enabled),
    'success',
    'operator',
    null
  );

  return v_row;
end;
$$;

grant execute on function public.update_public_site_section(
  text, boolean, integer, text, text
) to authenticated;

create or replace function public.update_public_site_settings(
  p_showcase_enabled boolean default null,
  p_reviews_enabled boolean default null,
  p_notifications_enabled boolean default null,
  p_headlines_enabled boolean default null,
  p_max_schools_showcase integer default null,
  p_max_reviews_home integer default null,
  p_slider_autoplay boolean default null,
  p_slider_interval_ms integer default null
)
returns public.public_site_settings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_row public.public_site_settings;
begin
  if v_actor is null or not public.is_platform_operator() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  update public.public_site_settings as s
  set
    showcase_enabled = coalesce(p_showcase_enabled, s.showcase_enabled),
    reviews_enabled = coalesce(p_reviews_enabled, s.reviews_enabled),
    notifications_enabled = coalesce(p_notifications_enabled, s.notifications_enabled),
    headlines_enabled = coalesce(p_headlines_enabled, s.headlines_enabled),
    max_schools_showcase = coalesce(p_max_schools_showcase, s.max_schools_showcase),
    max_reviews_home = coalesce(p_max_reviews_home, s.max_reviews_home),
    slider_autoplay = coalesce(p_slider_autoplay, s.slider_autoplay),
    slider_interval_ms = coalesce(p_slider_interval_ms, s.slider_interval_ms)
  where s.id = 1
  returning * into v_row;

  perform public.write_audit_event(
    null,
    v_actor,
    'platform.public_site.settings_updated',
    'public_site_settings',
    null,
    to_jsonb(v_row) - 'updated_at',
    'success',
    'operator',
    null
  );

  return v_row;
end;
$$;

grant execute on function public.update_public_site_settings(
  boolean, boolean, boolean, boolean, integer, integer, boolean, integer
) to authenticated;

create or replace function public.submit_public_school_review(
  p_school_id uuid,
  p_body text,
  p_rating integer,
  p_reviewer_display_name text default null,
  p_reviewer_email text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.public_school_reviews;
begin
  if not exists (
    select 1
    from public.public_school_display as d
    where d.school_id = p_school_id
      and d.is_public_visible
  ) then
    raise exception 'School is not available for reviews' using errcode = '42501';
  end if;

  insert into public.public_school_reviews (
    school_id,
    body,
    rating,
    reviewer_display_name,
    reviewer_email,
    moderation_status,
    is_publicly_visible
  )
  values (
    p_school_id,
    trim(p_body),
    p_rating,
    nullif(trim(p_reviewer_display_name), ''),
    nullif(lower(trim(p_reviewer_email)), ''),
    'pending',
    false
  )
  returning * into v_row;

  return v_row.id;
end;
$$;

revoke all on function public.submit_public_school_review(
  uuid, text, integer, text, text
) from public;
grant execute on function public.submit_public_school_review(
  uuid, text, integer, text, text
) to anon, authenticated;
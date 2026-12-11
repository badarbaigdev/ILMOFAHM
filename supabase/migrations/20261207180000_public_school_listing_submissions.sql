-- School-submitted public listings: name, logo, address, admin review → operator approval → public site.

alter table public.public_school_display
  add column if not exists listing_status text not null default 'not_submitted',
  add column if not exists submitted_name text,
  add column if not exists submitted_logo_url text,
  add column if not exists submitted_cover_image_url text,
  add column if not exists submitted_address_line1 text,
  add column if not exists submitted_city text,
  add column if not exists submitted_region text,
  add column if not exists submitted_postcode text,
  add column if not exists submitted_website_url text,
  add column if not exists submitted_institution_label text,
  add column if not exists submitted_admin_review text,
  add column if not exists submitted_at timestamptz,
  add column if not exists submitted_by uuid references public.profiles (id) on delete set null,
  add column if not exists published_name text,
  add column if not exists published_logo_url text,
  add column if not exists published_cover_image_url text,
  add column if not exists published_address_line1 text,
  add column if not exists published_city text,
  add column if not exists published_region text,
  add column if not exists published_postcode text,
  add column if not exists published_website_url text,
  add column if not exists published_institution_label text,
  add column if not exists published_admin_review text,
  add column if not exists listing_reviewed_at timestamptz,
  add column if not exists listing_reviewed_by uuid references public.profiles (id) on delete set null,
  add column if not exists listing_review_notes text;

alter table public.public_school_display
  drop constraint if exists public_school_display_listing_status_valid;

alter table public.public_school_display
  add constraint public_school_display_listing_status_valid check (
    listing_status in ('not_submitted', 'pending_review', 'approved', 'rejected')
  );

comment on column public.public_school_display.listing_status is
  'School submission lifecycle for the public directory. Independent from is_public_visible.';

create index public_school_display_listing_pending_idx
  on public.public_school_display (listing_status, submitted_at desc)
  where listing_status = 'pending_review';

-- ---------------------------------------------------------------------------
-- School manager: read listing row for their school
-- ---------------------------------------------------------------------------

create or replace function public.get_school_public_listing(p_school_id uuid)
returns public.public_school_display
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_row public.public_school_display;
begin
  if auth.uid() is null then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  if not (
    public.is_school_manager(p_school_id)
    or public.is_platform_operator()
  ) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  select * into v_row
  from public.public_school_display
  where school_id = p_school_id;

  if not found then
    raise exception 'Listing row not found' using errcode = 'P0002';
  end if;

  return v_row;
end;
$$;

revoke all on function public.get_school_public_listing(uuid) from public;
grant execute on function public.get_school_public_listing(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- School manager: submit / resubmit listing for platform review
-- ---------------------------------------------------------------------------

create or replace function public.submit_school_public_listing(
  p_school_id uuid,
  p_name text default null,
  p_logo_url text default null,
  p_cover_image_url text default null,
  p_address_line1 text default null,
  p_city text default null,
  p_region text default null,
  p_postcode text default null,
  p_website_url text default null,
  p_institution_label text default null,
  p_admin_review text default null
)
returns public.public_school_display
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_school public.schools;
  v_row public.public_school_display;
  v_name text;
  v_review text;
begin
  if v_actor is null or not public.is_school_manager(p_school_id) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  select * into strict v_school
  from public.schools
  where id = p_school_id;

  v_name := coalesce(
    nullif(trim(p_name), ''),
    v_school.brand_display_name,
    v_school.name
  );
  v_review := nullif(trim(p_admin_review), '');

  if v_review is null then
    raise exception 'Admin review is required' using errcode = '22023';
  end if;

  update public.public_school_display as d
  set
    listing_status = 'pending_review',
    submitted_name = v_name,
    submitted_logo_url = coalesce(
      nullif(trim(p_logo_url), ''),
      v_school.brand_logo_url
    ),
    submitted_cover_image_url = nullif(trim(p_cover_image_url), ''),
    submitted_address_line1 = coalesce(
      nullif(trim(p_address_line1), ''),
      v_school.address_line1
    ),
    submitted_city = coalesce(nullif(trim(p_city), ''), v_school.city),
    submitted_region = coalesce(nullif(trim(p_region), ''), v_school.region),
    submitted_postcode = nullif(trim(p_postcode), ''),
    submitted_website_url = coalesce(
      nullif(trim(p_website_url), ''),
      v_school.website_url
    ),
    submitted_institution_label = coalesce(
      nullif(trim(p_institution_label), ''),
      case v_school.institution_type
        when 'both' then 'Mixed'
        when 'academy' then 'Academy'
        else 'School'
      end
    ),
    submitted_admin_review = v_review,
    submitted_at = now(),
    submitted_by = v_actor,
    is_public_visible = false,
    updated_by = v_actor
  where d.school_id = p_school_id
  returning * into v_row;

  perform public.write_audit_event(
    null,
    v_actor,
    'school.public_listing.submitted',
    'public_school_display',
    p_school_id,
    jsonb_build_object('listing_status', 'pending_review'),
    'success',
    null,
    p_school_id
  );

  return v_row;
end;
$$;

revoke all on function public.submit_school_public_listing(
  uuid, text, text, text, text, text, text, text, text, text, text
) from public;
grant execute on function public.submit_school_public_listing(
  uuid, text, text, text, text, text, text, text, text, text, text
) to authenticated;

-- ---------------------------------------------------------------------------
-- Platform operator: approve or reject listing submission
-- ---------------------------------------------------------------------------

create or replace function public.review_school_public_listing(
  p_school_id uuid,
  p_decision text,
  p_review_notes text default null,
  p_publish boolean default true,
  p_include_in_showcase boolean default true
)
returns public.public_school_display
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_row public.public_school_display;
  v_decision text := lower(trim(p_decision));
  v_notes text := nullif(trim(p_review_notes), '');
begin
  if v_actor is null or not public.is_platform_operator() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;

  if v_decision not in ('approve', 'reject') then
    raise exception 'Invalid decision' using errcode = '22023';
  end if;

  select * into strict v_row
  from public.public_school_display
  where school_id = p_school_id;

  if v_row.listing_status <> 'pending_review' then
    raise exception 'Listing is not awaiting review' using errcode = '22023';
  end if;

  if v_decision = 'approve' then
    update public.public_school_display as d
    set
      listing_status = 'approved',
      published_name = d.submitted_name,
      published_logo_url = d.submitted_logo_url,
      published_cover_image_url = coalesce(
        d.submitted_cover_image_url,
        d.submitted_logo_url
      ),
      published_address_line1 = d.submitted_address_line1,
      published_city = d.submitted_city,
      published_region = d.submitted_region,
      published_postcode = d.submitted_postcode,
      published_website_url = d.submitted_website_url,
      published_institution_label = d.submitted_institution_label,
      published_admin_review = d.submitted_admin_review,
      is_public_visible = coalesce(p_publish, true),
      include_in_showcase = coalesce(p_include_in_showcase, true),
      listing_reviewed_at = now(),
      listing_reviewed_by = v_actor,
      listing_review_notes = v_notes,
      updated_by = v_actor
    where d.school_id = p_school_id
    returning * into v_row;

    delete from public.public_school_reviews as r
    where r.school_id = p_school_id
      and r.reviewer_display_name = 'School administration';

    insert into public.public_school_reviews (
      school_id,
      reviewer_display_name,
      body,
      rating,
      moderation_status,
      is_publicly_visible,
      reviewed_at,
      moderator_user_id,
      reviewer_user_id
    )
    values (
      p_school_id,
      'School administration',
      v_row.published_admin_review,
      5,
      'approved',
      true,
      now(),
      v_actor,
      v_row.submitted_by
    );
  else
    update public.public_school_display as d
    set
      listing_status = 'rejected',
      is_public_visible = false,
      listing_reviewed_at = now(),
      listing_reviewed_by = v_actor,
      listing_review_notes = v_notes,
      updated_by = v_actor
    where d.school_id = p_school_id
    returning * into v_row;
  end if;

  perform public.write_audit_event(
    null,
    v_actor,
    'platform.public_site.listing_reviewed',
    'public_school_display',
    p_school_id,
    jsonb_build_object(
      'decision', v_decision,
      'is_public_visible', v_row.is_public_visible
    ),
    'success',
    'operator',
    p_school_id
  );

  return v_row;
end;
$$;

revoke all on function public.review_school_public_listing(
  uuid, text, text, boolean, boolean
) from public;
grant execute on function public.review_school_public_listing(
  uuid, text, text, boolean, boolean
) to authenticated;

-- ---------------------------------------------------------------------------
-- Public payload: use approved published snapshot on directory cards
-- ---------------------------------------------------------------------------

create or replace function public.public_school_listing_card_json(
  p_school_id uuid,
  p_display public.public_school_display,
  p_show_logo boolean,
  p_include_drafts boolean
)
returns jsonb
language plpgsql
stable
set search_path = public
as $$
declare
  v_average_rating numeric;
  v_review_count bigint;
  v_use_published boolean;
begin
  v_use_published :=
    p_display.listing_status = 'approved'
    and p_display.is_public_visible;

  if not v_use_published and not p_include_drafts then
    return null;
  end if;

  select stats.average_rating, stats.published_review_count
  into v_average_rating, v_review_count
  from public.public_school_rating_stats(p_school_id) as stats;

  if v_use_published then
    return jsonb_build_object(
      'id', p_school_id,
      'name', p_display.published_name,
      'slug', (select slug from public.schools where id = p_school_id),
      'coverImageUrl', p_display.published_cover_image_url,
      'logoUrl', case when p_show_logo then p_display.published_logo_url else null end,
      'addressLine', p_display.published_address_line1,
      'city', p_display.published_city,
      'region', p_display.published_region,
      'postcode', p_display.published_postcode,
      'institutionLabel', p_display.published_institution_label,
      'websiteUrl', p_display.published_website_url,
      'adminReview', p_display.published_admin_review,
      'averageRating', v_average_rating,
      'reviewCount', v_review_count,
      'includeInShowcase', p_display.include_in_showcase,
      'showcaseSortOrder', p_display.showcase_sort_order
    );
  end if;

  return jsonb_build_object(
    'id', p_school_id,
    'name', coalesce(p_display.submitted_name, p_display.published_name),
    'slug', (select slug from public.schools where id = p_school_id),
    'coverImageUrl', coalesce(
      p_display.submitted_cover_image_url,
      p_display.submitted_logo_url
    ),
    'logoUrl', case when p_show_logo then p_display.submitted_logo_url else null end,
    'addressLine', p_display.submitted_address_line1,
    'city', p_display.submitted_city,
    'region', p_display.submitted_region,
    'postcode', p_display.submitted_postcode,
    'institutionLabel', p_display.submitted_institution_label,
    'websiteUrl', p_display.submitted_website_url,
    'adminReview', p_display.submitted_admin_review,
    'averageRating', v_average_rating,
    'reviewCount', v_review_count,
    'includeInShowcase', p_display.include_in_showcase,
    'showcaseSortOrder', p_display.showcase_sort_order
  );
end;
$$;

revoke all on function public.public_school_listing_card_json(uuid, public.public_school_display, boolean, boolean)
  from public;
grant execute on function public.public_school_listing_card_json(uuid, public.public_school_display, boolean, boolean)
  to anon, authenticated;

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
    jsonb_agg(card order by (card ->> 'showcaseSortOrder')::int, card ->> 'name'),
    '[]'::jsonb
  )
  into v_schools
  from (
    select public.public_school_listing_card_json(
      d.school_id,
      d,
      d.show_logo,
      p_include_drafts
    ) as card
    from public.public_school_display as d
    join public.schools as sch on sch.id = d.school_id
    where
      p_include_drafts
      or (
        d.listing_status = 'approved'
        and d.is_public_visible
        and sch.status in ('active', 'pending_setup')
      )
  ) as rows
  where card is not null;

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
        'schoolName', coalesce(d.published_name, sch.name),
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
          and d.listing_status = 'approved'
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
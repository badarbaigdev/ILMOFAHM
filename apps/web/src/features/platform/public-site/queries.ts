import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { loadPublicSitePayload } from "@/features/marketing/public-site/load-payload";
import type {
  HeadlineAdminRow,
  NotificationAdminRow,
  PublicSiteOverviewStats,
  ReviewAdminRow,
  SchoolDisplayAdminRow,
} from "@/features/platform/public-site/types";

export async function fetchPublicSiteOverview(
  supabase: SupabaseClient,
): Promise<PublicSiteOverviewStats> {
  const [
    { count: totalSchools },
    { count: publicVisibleSchools },
    reviewsRes,
    notificationsRes,
    headlinesRes,
    sectionsRes,
  ] = await Promise.all([
    supabase.from("schools").select("id", { count: "exact", head: true }),
    supabase
      .from("public_school_display")
      .select("school_id", { count: "exact", head: true })
      .eq("listing_status", "approved")
      .eq("is_public_visible", true),
    supabase
      .from("public_school_reviews")
      .select("id, moderation_status, is_publicly_visible"),
    supabase
      .from("public_site_notifications")
      .select("id, publication_status, is_active, starts_at, ends_at"),
    supabase
      .from("public_site_headlines")
      .select("id, publication_status, is_active, starts_at, ends_at"),
    supabase.from("public_site_sections").select("section_key, is_enabled"),
  ]);

  const now = Date.now();
  const reviews = reviewsRes.data ?? [];
  const notifications = notificationsRes.data ?? [];
  const headlines = headlinesRes.data ?? [];
  const sections = sectionsRes.data ?? [];

  const isLive = (row: {
    publication_status: string;
    is_active: boolean;
    starts_at: string;
    ends_at: string | null;
  }) =>
    row.publication_status === "published" &&
    row.is_active &&
    new Date(row.starts_at).getTime() <= now &&
    (row.ends_at === null || new Date(row.ends_at).getTime() > now);

  const total = totalSchools ?? 0;
  const visible = publicVisibleSchools ?? 0;

  return {
    totalSchools: total,
    publicVisibleSchools: visible,
    hiddenSchools: Math.max(0, total - visible),
    totalReviews: reviews.length,
    approvedReviews: reviews.filter((r) => r.moderation_status === "approved")
      .length,
    pendingReviews: reviews.filter((r) => r.moderation_status === "pending")
      .length,
    publishedReviews: reviews.filter(
      (r) =>
        r.moderation_status === "approved" && r.is_publicly_visible === true,
    ).length,
    activeNotifications: notifications.filter(isLive).length,
    activeHeadlines: headlines.filter(isLive).length,
    enabledSections: sections.filter((s) => s.is_enabled).length,
    disabledSections: sections.filter((s) => !s.is_enabled).length,
  };
}

export async function listSchoolDisplayRows(
  supabase: SupabaseClient,
): Promise<SchoolDisplayAdminRow[]> {
  const { data: schools, error } = await supabase
    .from("schools")
    .select("id, name, slug, status, city, region, brand_logo_url, created_at")
    .order("name", { ascending: true });

  if (error) {
    throw new Error(error.message || "Could not list schools.");
  }

  const ids = (schools ?? []).map((s) => s.id as string);
  if (ids.length === 0) {
    return [];
  }

  const { data: displays, error: displayError } = await supabase
    .from("public_school_display")
    .select(
      "school_id, is_public_visible, show_logo, include_in_showcase, showcase_sort_order, updated_at, listing_status, submitted_at, submitted_admin_review, listing_review_notes",
    )
    .in("school_id", ids);

  if (displayError) {
    throw new Error(displayError.message || "Could not load display settings.");
  }

  const displayBySchool = new Map(
    (displays ?? []).map((d) => [d.school_id as string, d]),
  );

  const stats = await Promise.all(
    ids.map(async (schoolId) => {
      const { data } = await supabase.rpc("public_school_rating_stats", {
        p_school_id: schoolId,
      });
      const row = Array.isArray(data) ? data[0] : data;
      return {
        schoolId,
        averageRating:
          row?.average_rating != null ? Number(row.average_rating) : null,
        publishedReviewCount: Number(row?.published_review_count ?? 0),
      };
    }),
  );

  const statsBySchool = new Map(stats.map((s) => [s.schoolId, s]));

  return (schools ?? []).map((school) => {
    const schoolId = school.id as string;
    const display = displayBySchool.get(schoolId);
    const rating = statsBySchool.get(schoolId);
    return {
      schoolId,
      name: school.name as string,
      slug: (school.slug as string | null) ?? null,
      status: school.status as string,
      city: (school.city as string | null) ?? null,
      region: (school.region as string | null) ?? null,
      logoUrl: (school.brand_logo_url as string | null) ?? null,
      listingStatus: (display?.listing_status as string) ?? "not_submitted",
      submittedAt: (display?.submitted_at as string | null) ?? null,
      submittedAdminReview:
        (display?.submitted_admin_review as string | null) ?? null,
      listingReviewNotes:
        (display?.listing_review_notes as string | null) ?? null,
      isPublicVisible: Boolean(display?.is_public_visible),
      showLogo: display?.show_logo !== false,
      includeInShowcase: Boolean(display?.include_in_showcase),
      showcaseSortOrder: Number(display?.showcase_sort_order ?? 0),
      averageRating: rating?.averageRating ?? null,
      publishedReviewCount: rating?.publishedReviewCount ?? 0,
      updatedAt:
        (display?.updated_at as string) ?? (school.created_at as string),
    };
  });
}

export async function listReviewAdminRows(
  supabase: SupabaseClient,
): Promise<ReviewAdminRow[]> {
  const { data: reviews, error } = await supabase
    .from("public_school_reviews")
    .select(
      "id, school_id, reviewer_display_name, body, rating, moderation_status, is_publicly_visible, submitted_at, reviewed_at",
    )
    .order("submitted_at", { ascending: false });

  if (error) {
    throw new Error(error.message || "Could not list reviews.");
  }

  const schoolIds = [
    ...new Set((reviews ?? []).map((r) => r.school_id as string)),
  ];
  const { data: schools } = await supabase
    .from("schools")
    .select("id, name")
    .in(
      "id",
      schoolIds.length > 0
        ? schoolIds
        : ["00000000-0000-0000-0000-000000000000"],
    );

  const nameById = new Map(
    (schools ?? []).map((s) => [s.id as string, s.name as string]),
  );

  return (reviews ?? []).map((row) => ({
    id: row.id as string,
    schoolId: row.school_id as string,
    schoolName: nameById.get(row.school_id as string) ?? "School",
    reviewerDisplayName: (row.reviewer_display_name as string | null) ?? null,
    body: row.body as string,
    rating: row.rating as number,
    moderationStatus: row.moderation_status as string,
    isPubliclyVisible: Boolean(row.is_publicly_visible),
    submittedAt: row.submitted_at as string,
    reviewedAt: (row.reviewed_at as string | null) ?? null,
  }));
}

export async function listNotificationAdminRows(
  supabase: SupabaseClient,
): Promise<NotificationAdminRow[]> {
  const { data, error } = await supabase
    .from("public_site_notifications")
    .select(
      "id, title, description, image_url, category, publication_status, is_active, starts_at, ends_at, display_priority, sort_order",
    )
    .order("display_priority", { ascending: false })
    .order("sort_order", { ascending: true });

  if (error) {
    throw new Error(error.message || "Could not list notifications.");
  }

  return (data ?? []).map((row) => ({
    id: row.id as string,
    title: row.title as string,
    description: row.description as string,
    imageUrl: (row.image_url as string | null) ?? null,
    category: row.category as string,
    publicationStatus: row.publication_status as string,
    isActive: Boolean(row.is_active),
    startsAt: row.starts_at as string,
    endsAt: (row.ends_at as string | null) ?? null,
    displayPriority: row.display_priority as number,
    sortOrder: row.sort_order as number,
  }));
}

export async function listHeadlineAdminRows(
  supabase: SupabaseClient,
): Promise<HeadlineAdminRow[]> {
  const { data, error } = await supabase
    .from("public_site_headlines")
    .select(
      "id, title, short_description, full_description, banner_image_url, publication_status, is_active, starts_at, ends_at, display_priority, sort_order",
    )
    .order("display_priority", { ascending: false })
    .order("sort_order", { ascending: true });

  if (error) {
    throw new Error(error.message || "Could not list headlines.");
  }

  return (data ?? []).map((row) => ({
    id: row.id as string,
    title: row.title as string,
    shortDescription: row.short_description as string,
    fullDescription: (row.full_description as string | null) ?? null,
    bannerImageUrl: (row.banner_image_url as string | null) ?? null,
    publicationStatus: row.publication_status as string,
    isActive: Boolean(row.is_active),
    startsAt: row.starts_at as string,
    endsAt: (row.ends_at as string | null) ?? null,
    displayPriority: row.display_priority as number,
    sortOrder: row.sort_order as number,
  }));
}

export async function loadPublicSiteAdminPayload(
  supabase: SupabaseClient,
  options?: { preview?: boolean },
) {
  return loadPublicSitePayload(supabase, {
    includeDrafts: options?.preview ?? false,
  });
}

export async function getPublicSiteSettingsRow(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("public_site_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error || !data) {
    throw new Error(error?.message || "Could not load public site settings.");
  }

  return data;
}

export async function listPublicSiteSections(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("public_site_sections")
    .select("section_key, title, description, is_enabled, sort_order")
    .order("sort_order", { ascending: true });

  if (error) {
    throw new Error(error.message || "Could not load sections.");
  }

  return (data ?? []).map((row) => ({
    key: row.section_key as string,
    title: row.title as string,
    description: row.description as string,
    isEnabled: Boolean(row.is_enabled),
    sortOrder: row.sort_order as number,
  }));
}

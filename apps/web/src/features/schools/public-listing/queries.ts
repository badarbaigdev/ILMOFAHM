import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { SchoolPublicListingFormDefaults } from "@/features/schools/public-listing/panel";
import type { SchoolRecord } from "@/features/schools/context";

function institutionLabel(institutionType: string) {
  if (institutionType === "both") {
    return "Mixed";
  }
  if (institutionType === "academy") {
    return "Academy";
  }
  return "School";
}

export async function loadSchoolPublicListingDefaults(
  supabase: SupabaseClient,
  school: SchoolRecord,
): Promise<SchoolPublicListingFormDefaults | null> {
  const { data, error } = await supabase.rpc("get_school_public_listing", {
    p_school_id: school.id,
  });

  if (error) {
    return null;
  }

  const row = (Array.isArray(data) ? data[0] : data) as Record<
    string,
    unknown
  > | null;

  if (!row) {
    return null;
  }

  const type = school.institutionType ?? "school";

  return {
    schoolId: school.id,
    name:
      (row.submitted_name as string | null) ??
      (row.published_name as string | null) ??
      school.brandDisplayName ??
      school.name,
    logoUrl:
      (row.submitted_logo_url as string | null) ??
      (row.published_logo_url as string | null) ??
      school.brandLogoUrl ??
      null,
    coverImageUrl:
      (row.submitted_cover_image_url as string | null) ??
      (row.published_cover_image_url as string | null) ??
      null,
    addressLine1:
      (row.submitted_address_line1 as string | null) ??
      (row.published_address_line1 as string | null) ??
      school.addressLine1 ??
      null,
    city:
      (row.submitted_city as string | null) ??
      (row.published_city as string | null) ??
      school.city ??
      null,
    region:
      (row.submitted_region as string | null) ??
      (row.published_region as string | null) ??
      school.region ??
      null,
    postcode:
      (row.submitted_postcode as string | null) ??
      (row.published_postcode as string | null) ??
      null,
    websiteUrl:
      (row.submitted_website_url as string | null) ??
      (row.published_website_url as string | null) ??
      school.websiteUrl ??
      null,
    institutionLabel:
      (row.submitted_institution_label as string | null) ??
      (row.published_institution_label as string | null) ??
      institutionLabel(type),
    adminReview:
      (row.submitted_admin_review as string | null) ??
      (row.published_admin_review as string | null) ??
      null,
    listingStatus: (row.listing_status as string) ?? "not_submitted",
    listingReviewNotes: (row.listing_review_notes as string | null) ?? null,
  };
}

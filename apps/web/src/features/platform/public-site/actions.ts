"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { authorizePlatform } from "@/features/platform/operator/authorize-platform";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type PublicSiteActionState = {
  error: string | null;
  success: string | null;
};

const REVALIDATE_PATHS = [
  "/",
  "/platform/public-site",
  "/platform/public-site/schools",
  "/platform/public-site/reviews",
  "/platform/public-site/notifications",
  "/platform/public-site/headlines",
  "/platform/public-site/sections",
  "/platform/public-site/settings",
  "/platform/public-site/preview",
] as const;

function revalidatePublicSite() {
  for (const path of REVALIDATE_PATHS) {
    revalidatePath(path);
  }
}

async function requireManager() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/auth/sign-in?next=/platform/public-site");
  }
  await authorizePlatform("platform.public_site.manage", supabase, {
    userId: user.id,
  });
  return { supabase, user };
}

function boolField(formData: FormData, key: string): boolean | null {
  if (!formData.has(key)) {
    return null;
  }
  const value = String(formData.get(key) ?? "");
  if (value === "") {
    return null;
  }
  return value === "true" || value === "on" || value === "1";
}

export async function reviewSchoolListingAction(
  _prev: PublicSiteActionState,
  formData: FormData,
): Promise<PublicSiteActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  const decision = String(formData.get("decision") ?? "").trim();

  if (!schoolId || !decision) {
    return { error: "School and decision are required.", success: null };
  }

  const { supabase } = await requireManager();
  const { error } = await supabase.rpc("review_school_public_listing", {
    p_school_id: schoolId,
    p_decision: decision,
    p_review_notes: String(formData.get("review_notes") ?? "").trim() || null,
    p_publish: decision === "approve",
    p_include_in_showcase: true,
  });

  if (error) {
    return {
      error: error.message || "Could not review the listing.",
      success: null,
    };
  }

  revalidatePublicSite();
  return {
    error: null,
    success:
      decision === "approve"
        ? "Listing approved and published."
        : "Listing rejected.",
  };
}

export async function updateSchoolDisplayAction(
  _prev: PublicSiteActionState,
  formData: FormData,
): Promise<PublicSiteActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  if (!schoolId) {
    return { error: "School is required.", success: null };
  }

  const { supabase } = await requireManager();
  const { error } = await supabase.rpc("update_public_school_display", {
    p_school_id: schoolId,
    p_is_public_visible: boolField(formData, "is_public_visible"),
    p_show_logo: boolField(formData, "show_logo"),
    p_include_in_showcase: boolField(formData, "include_in_showcase"),
    p_showcase_sort_order: formData.has("showcase_sort_order")
      ? Number(formData.get("showcase_sort_order"))
      : null,
  });

  if (error) {
    return {
      error: error.message || "Could not update school display.",
      success: null,
    };
  }

  revalidatePublicSite();
  return { error: null, success: "School display updated." };
}

export async function bulkSchoolDisplayAction(
  _prev: PublicSiteActionState,
  formData: FormData,
): Promise<PublicSiteActionState> {
  const ids = String(formData.get("school_ids") ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  if (ids.length === 0) {
    return { error: "Select at least one school.", success: null };
  }

  const { supabase } = await requireManager();
  const { error } = await supabase.rpc("bulk_update_public_school_display", {
    p_school_ids: ids,
    p_is_public_visible: boolField(formData, "is_public_visible"),
    p_include_in_showcase: boolField(formData, "include_in_showcase"),
  });

  if (error) {
    return {
      error: error.message || "Could not apply bulk update.",
      success: null,
    };
  }

  revalidatePublicSite();
  return { error: null, success: `Updated ${ids.length} school(s).` };
}

export async function moderateReviewAction(
  _prev: PublicSiteActionState,
  formData: FormData,
): Promise<PublicSiteActionState> {
  const reviewId = String(formData.get("review_id") ?? "").trim();
  const status = String(formData.get("moderation_status") ?? "").trim();

  if (!reviewId || !status) {
    return { error: "Review and status are required.", success: null };
  }

  const { supabase } = await requireManager();
  const { error } = await supabase.rpc("moderate_public_school_review", {
    p_review_id: reviewId,
    p_moderation_status: status,
    p_is_publicly_visible: boolField(formData, "is_publicly_visible"),
    p_moderator_notes:
      String(formData.get("moderator_notes") ?? "").trim() || null,
    p_body: String(formData.get("body") ?? "").trim() || null,
  });

  if (error) {
    return {
      error: error.message || "Could not moderate review.",
      success: null,
    };
  }

  revalidatePublicSite();
  return { error: null, success: "Review updated." };
}

export async function saveNotificationAction(
  _prev: PublicSiteActionState,
  formData: FormData,
): Promise<PublicSiteActionState> {
  const { supabase } = await requireManager();
  const id = String(formData.get("id") ?? "").trim() || null;

  const { error } = await supabase.rpc("upsert_public_site_notification", {
    p_id: id,
    p_title: String(formData.get("title") ?? ""),
    p_description: String(formData.get("description") ?? ""),
    p_image_url: String(formData.get("image_url") ?? "").trim() || null,
    p_category: String(formData.get("category") ?? "general"),
    p_publication_status: String(formData.get("publication_status") ?? "draft"),
    p_is_active: boolField(formData, "is_active") ?? false,
    p_starts_at: String(formData.get("starts_at") ?? "").trim() || null,
    p_ends_at: String(formData.get("ends_at") ?? "").trim() || null,
    p_display_priority: Number(formData.get("display_priority") ?? 0),
    p_sort_order: Number(formData.get("sort_order") ?? 0),
  });

  if (error) {
    return {
      error: error.message || "Could not save notification.",
      success: null,
    };
  }

  revalidatePublicSite();
  return { error: null, success: "Notification saved." };
}

export async function deleteNotificationAction(
  _prev: PublicSiteActionState,
  formData: FormData,
): Promise<PublicSiteActionState> {
  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    return { error: "Notification id is required.", success: null };
  }

  const { supabase } = await requireManager();
  const { error } = await supabase.rpc("delete_public_site_notification", {
    p_id: id,
  });

  if (error) {
    return {
      error: error.message || "Could not delete notification.",
      success: null,
    };
  }

  revalidatePublicSite();
  return { error: null, success: "Notification deleted." };
}

export async function saveHeadlineAction(
  _prev: PublicSiteActionState,
  formData: FormData,
): Promise<PublicSiteActionState> {
  const { supabase } = await requireManager();
  const id = String(formData.get("id") ?? "").trim() || null;

  const { error } = await supabase.rpc("upsert_public_site_headline", {
    p_id: id,
    p_title: String(formData.get("title") ?? ""),
    p_short_description: String(formData.get("short_description") ?? ""),
    p_full_description:
      String(formData.get("full_description") ?? "").trim() || null,
    p_banner_image_url:
      String(formData.get("banner_image_url") ?? "").trim() || null,
    p_publication_status: String(formData.get("publication_status") ?? "draft"),
    p_is_active: boolField(formData, "is_active") ?? false,
    p_starts_at: String(formData.get("starts_at") ?? "").trim() || null,
    p_ends_at: String(formData.get("ends_at") ?? "").trim() || null,
    p_display_priority: Number(formData.get("display_priority") ?? 0),
    p_sort_order: Number(formData.get("sort_order") ?? 0),
  });

  if (error) {
    return {
      error: error.message || "Could not save headline.",
      success: null,
    };
  }

  revalidatePublicSite();
  return { error: null, success: "Headline saved." };
}

export async function deleteHeadlineAction(
  _prev: PublicSiteActionState,
  formData: FormData,
): Promise<PublicSiteActionState> {
  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    return { error: "Headline id is required.", success: null };
  }

  const { supabase } = await requireManager();
  const { error } = await supabase.rpc("delete_public_site_headline", {
    p_id: id,
  });

  if (error) {
    return {
      error: error.message || "Could not delete headline.",
      success: null,
    };
  }

  revalidatePublicSite();
  return { error: null, success: "Headline deleted." };
}

export async function updateSectionAction(
  _prev: PublicSiteActionState,
  formData: FormData,
): Promise<PublicSiteActionState> {
  const sectionKey = String(formData.get("section_key") ?? "").trim();
  if (!sectionKey) {
    return { error: "Section is required.", success: null };
  }

  const { supabase } = await requireManager();
  const { error } = await supabase.rpc("update_public_site_section", {
    p_section_key: sectionKey,
    p_is_enabled: boolField(formData, "is_enabled"),
    p_sort_order: formData.has("sort_order")
      ? Number(formData.get("sort_order"))
      : null,
    p_title: String(formData.get("title") ?? "").trim() || null,
    p_description: String(formData.get("description") ?? "").trim() || null,
  });

  if (error) {
    return {
      error: error.message || "Could not update section.",
      success: null,
    };
  }

  revalidatePublicSite();
  return { error: null, success: "Section updated." };
}

export async function updateSettingsAction(
  _prev: PublicSiteActionState,
  formData: FormData,
): Promise<PublicSiteActionState> {
  const { supabase } = await requireManager();
  const { error } = await supabase.rpc("update_public_site_settings", {
    p_showcase_enabled: boolField(formData, "showcase_enabled"),
    p_reviews_enabled: boolField(formData, "reviews_enabled"),
    p_notifications_enabled: boolField(formData, "notifications_enabled"),
    p_headlines_enabled: boolField(formData, "headlines_enabled"),
    p_max_schools_showcase: formData.has("max_schools_showcase")
      ? Number(formData.get("max_schools_showcase"))
      : null,
    p_max_reviews_home: formData.has("max_reviews_home")
      ? Number(formData.get("max_reviews_home"))
      : null,
    p_slider_autoplay: boolField(formData, "slider_autoplay"),
    p_slider_interval_ms: formData.has("slider_interval_ms")
      ? Number(formData.get("slider_interval_ms"))
      : null,
  });

  if (error) {
    return {
      error: error.message || "Could not save settings.",
      success: null,
    };
  }

  revalidatePublicSite();
  return { error: null, success: "Display settings saved." };
}

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createServerSupabaseClient } from "@/lib/supabase/server";

export type PublicListingActionState = {
  error: string | null;
  success: string | null;
};

export async function submitSchoolPublicListingAction(
  _prev: PublicListingActionState,
  formData: FormData,
): Promise<PublicListingActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  if (!schoolId) {
    return { error: "School context is required.", success: null };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/auth/sign-in");
  }

  const { error } = await supabase.rpc("submit_school_public_listing", {
    p_school_id: schoolId,
    p_name: String(formData.get("name") ?? "").trim() || null,
    p_logo_url: String(formData.get("logo_url") ?? "").trim() || null,
    p_cover_image_url:
      String(formData.get("cover_image_url") ?? "").trim() || null,
    p_address_line1: String(formData.get("address_line1") ?? "").trim() || null,
    p_city: String(formData.get("city") ?? "").trim() || null,
    p_region: String(formData.get("region") ?? "").trim() || null,
    p_postcode: String(formData.get("postcode") ?? "").trim() || null,
    p_website_url: String(formData.get("website_url") ?? "").trim() || null,
    p_institution_label:
      String(formData.get("institution_label") ?? "").trim() || null,
    p_admin_review: String(formData.get("admin_review") ?? "").trim() || null,
  });

  if (error) {
    return {
      error: error.message.includes("Not authorized")
        ? "Only school administrators can submit a public listing."
        : error.message || "Could not submit your public listing.",
      success: null,
    };
  }

  revalidatePath("/school/settings");
  revalidatePath("/platform/public-site/schools");
  revalidatePath("/");
  return {
    error: null,
    success:
      "Submitted for platform review. You will appear on the public site after approval.",
  };
}

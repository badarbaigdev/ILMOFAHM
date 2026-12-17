"use server";

import { revalidatePath } from "next/cache";

import { marketingLeadDetailBasePath } from "@/features/marketing-inbound/routes";
import type { MarketingLeadKind } from "@/features/marketing-inbound/types";
import { authorizePlatform } from "@/features/platform/operator/authorize-platform";
import { isAuthorizationError } from "@/features/platform/authorization";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type RegisterInstitutionFromLeadState = {
  error: string | null;
  success: string | null;
  invitationToken: string | null;
  schoolId: string | null;
  applicationId: string | null;
  schoolSlug: string | null;
  ownerLoginEmail: string | null;
  alreadyProvisioned: boolean;
};

export const initialRegisterInstitutionFromLeadState: RegisterInstitutionFromLeadState = {
  error: null,
  success: null,
  invitationToken: null,
  schoolId: null,
  applicationId: null,
  schoolSlug: null,
  ownerLoginEmail: null,
  alreadyProvisioned: false,
};

function mapRpcError(message: string | undefined): string {
  const msg = message ?? "";
  if (msg.includes("Not authorized") || msg.includes("Platform operator")) {
    return "You do not have platform operator access.";
  }
  if (msg.includes("School name is required")) {
    return "Enter a school name before registering the institution.";
  }
  if (msg.includes("Lead not found")) {
    return "This lead could not be found.";
  }
  return msg || "Could not register the institution.";
}

export async function registerInstitutionFromMarketingLeadAction(
  _prev: RegisterInstitutionFromLeadState,
  formData: FormData,
): Promise<RegisterInstitutionFromLeadState> {
  const leadId = String(formData.get("leadId") ?? "").trim();
  const leadKind = String(formData.get("leadKind") ?? "").trim() as MarketingLeadKind;
  const campusName = String(formData.get("campus_name") ?? "").trim();
  const schoolName = String(formData.get("school_name") ?? "").trim();
  const schoolSlug = String(formData.get("school_slug") ?? "").trim();
  const ownerLoginEmail = String(formData.get("owner_login_email") ?? "").trim();
  const institutionType = String(formData.get("institution_type") ?? "school").trim();
  const reviewNotes = String(formData.get("review_notes") ?? "").trim();

  if (!leadId) {
    return { ...initialRegisterInstitutionFromLeadState, error: "Lead id is required." };
  }

  const supabase = await createServerSupabaseClient();
  try {
    await authorizePlatform("platform.applications.manage", supabase);
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { ...initialRegisterInstitutionFromLeadState, error: error.message };
    }
    throw error;
  }

  const { data, error } = await supabase.rpc("register_institution_from_marketing_lead", {
    p_lead_id: leadId,
    p_school_name: schoolName,
    p_school_slug: schoolSlug,
    p_owner_login_email: ownerLoginEmail,
    p_campus_name: campusName || "Main campus",
    p_institution_type: institutionType,
    p_review_notes: reviewNotes || null,
  });

  if (error) {
    return { ...initialRegisterInstitutionFromLeadState, error: mapRpcError(error.message) };
  }

  const row = Array.isArray(data) ? data[0] : data;
  const schoolId = row?.school_id ? String(row.school_id) : null;
  const applicationId = row?.application_id ? String(row.application_id) : null;
  const invitationToken = row?.invitation_token ? String(row.invitation_token) : null;
  const schoolSlugResult = row?.school_slug ? String(row.school_slug) : schoolSlug;
  const ownerLoginEmailResult = row?.owner_login_email ? String(row.owner_login_email) : ownerLoginEmail;
  const alreadyProvisioned = Boolean(row?.already_provisioned);

  revalidatePath("/platform/requests");
  revalidatePath("/platform/schools");
  if (applicationId) {
    revalidatePath(`/platform/requests/${applicationId}`);
  }
  if (leadKind) {
    revalidatePath(marketingLeadDetailBasePath(leadKind));
    revalidatePath(`${marketingLeadDetailBasePath(leadKind)}/${leadId}`);
  }

  return {
    error: null,
    success: alreadyProvisioned
      ? "This institution was already registered from this lead."
      : "School registered. Owner invitation created — share the activation link below.",
    invitationToken,
    schoolId,
    applicationId,
    schoolSlug: schoolSlugResult,
    ownerLoginEmail: ownerLoginEmailResult,
    alreadyProvisioned,
  };
}

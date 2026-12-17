"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { MarketingLeadKind, MarketingLeadStatus } from "@/features/marketing-inbound/types";
import { marketingLeadDetailBasePath } from "@/features/marketing-inbound/routes";
import { isAuthorizationError } from "@/features/platform/authorization";
import { authorizePlatform } from "@/features/platform/operator/authorize-platform";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function revalidateMarketingLeadPaths(kind: MarketingLeadKind, leadId: string) {
  revalidatePath("/platform/marketing/contact");
  revalidatePath("/platform/marketing/free-trials");
  revalidatePath("/platform/marketing/demo-bookings");
  revalidatePath(`${marketingLeadDetailBasePath(kind)}/${leadId}`);
}

export async function updateMarketingLeadStatusAction(formData: FormData): Promise<void> {
  const leadId = String(formData.get("leadId") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim() as MarketingLeadStatus;
  const notes = String(formData.get("operatorNotes") ?? "").trim();

  if (!leadId) {
    return;
  }

  const supabase = await createServerSupabaseClient();
  await authorizePlatform("platform.marketing.manage", supabase);

  const { data: existing } = await supabase.from("marketing_inbound_leads").select("kind").eq("id", leadId).maybeSingle();
  const kind = existing?.kind as MarketingLeadKind | undefined;

  const { error } = await supabase.rpc("set_marketing_inbound_lead_status", {
    p_lead_id: leadId,
    p_status: status,
    p_operator_notes: notes || null,
  });

  if (error) {
    return;
  }

  if (kind) {
    revalidateMarketingLeadPaths(kind, leadId);
  } else {
    revalidatePath("/platform/marketing");
  }
}

export type CreateMarketingLeadOperatorState = {
  error: string | null;
  fieldErrors: Record<string, string>;
};

export const initialCreateMarketingLeadOperatorState: CreateMarketingLeadOperatorState = {
  error: null,
  fieldErrors: {},
};

export async function createMarketingLeadOperatorAction(
  _prev: CreateMarketingLeadOperatorState,
  formData: FormData,
): Promise<CreateMarketingLeadOperatorState> {
  const kind = String(formData.get("kind") ?? "").trim() as MarketingLeadKind;
  const contactName = String(formData.get("contactName") ?? "").trim();
  const contactEmail = String(formData.get("contactEmail") ?? "").trim();
  const contactPhone = String(formData.get("contactPhone") ?? "").trim();
  const schoolName = String(formData.get("schoolName") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const subject = String(formData.get("subject") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  const sourcePath = String(formData.get("sourcePath") ?? "platform/admin").trim() || "platform/admin";

  const fieldErrors: Record<string, string> = {};
  if (!contactEmail) {
    fieldErrors.contactEmail = "Email is required.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { error: "Fix the highlighted fields.", fieldErrors };
  }

  const supabase = await createServerSupabaseClient();
  try {
    await authorizePlatform("platform.marketing.manage", supabase);
  } catch (error) {
    if (isAuthorizationError(error)) {
      return { error: error.message, fieldErrors: {} };
    }
    throw error;
  }

  const { data: leadId, error } = await supabase.rpc("create_marketing_inbound_lead_operator", {
    p_kind: kind,
    p_contact_name: contactName || null,
    p_contact_email: contactEmail,
    p_contact_phone: contactPhone || null,
    p_school_name: schoolName || null,
    p_city: city || null,
    p_subject: subject || null,
    p_message: message || null,
    p_payload: {},
    p_source_path: sourcePath,
  });

  if (error || !leadId) {
    return {
      error: error?.message ?? "Could not create lead.",
      fieldErrors: {},
    };
  }

  revalidateMarketingLeadPaths(kind, String(leadId));
  redirect(`${marketingLeadDetailBasePath(kind)}/${leadId}`);
}

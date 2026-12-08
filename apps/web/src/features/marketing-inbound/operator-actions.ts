"use server";

import { revalidatePath } from "next/cache";

import type { MarketingLeadStatus } from "@/features/marketing-inbound/types";
import { authorizePlatform } from "@/features/platform/operator/authorize-platform";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function updateMarketingLeadStatusAction(
  formData: FormData,
): Promise<void> {
  const leadId = String(formData.get("leadId") ?? "").trim();
  const status = String(
    formData.get("status") ?? "",
  ).trim() as MarketingLeadStatus;
  const notes = String(formData.get("operatorNotes") ?? "").trim();

  if (!leadId) {
    return;
  }

  const supabase = await createServerSupabaseClient();
  await authorizePlatform("platform.marketing.manage", supabase);

  const { error } = await supabase.rpc("set_marketing_inbound_lead_status", {
    p_lead_id: leadId,
    p_status: status,
    p_operator_notes: notes || null,
  });

  if (error) {
    return;
  }

  revalidatePath("/platform/marketing");
}

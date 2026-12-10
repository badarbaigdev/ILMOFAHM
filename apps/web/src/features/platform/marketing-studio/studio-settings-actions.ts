"use server";

import { revalidatePath } from "next/cache";

import { authorizePlatform } from "@/features/platform/operator/authorize-platform";
import type { MarketingStudioSettingsSnapshot } from "@/features/platform/marketing-studio/studio-settings-store";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type SaveMarketingStudioSettingsState = {
  error: string | null;
  success: string | null;
};

export async function saveMarketingStudioSettingsFormAction(
  _prev: SaveMarketingStudioSettingsState,
  formData: FormData,
): Promise<SaveMarketingStudioSettingsState> {
  const raw = String(formData.get("snapshot") ?? "").trim();
  if (!raw) {
    return { error: "Nothing to save.", success: null };
  }
  let snapshot: MarketingStudioSettingsSnapshot;
  try {
    snapshot = JSON.parse(raw) as MarketingStudioSettingsSnapshot;
  } catch {
    return { error: "Could not read settings payload.", success: null };
  }

  return saveMarketingStudioSettingsAction(snapshot);
}

async function saveMarketingStudioSettingsAction(
  snapshot: MarketingStudioSettingsSnapshot,
): Promise<SaveMarketingStudioSettingsState> {
  const supabase = await createServerSupabaseClient();
  try {
    await authorizePlatform("platform.marketing.manage", supabase);
  } catch {
    return {
      error: "You do not have permission to save design studio settings.",
      success: null,
    };
  }

  const { error } = await supabase.rpc(
    "update_platform_marketing_studio_settings",
    {
      p_document_contact: snapshot.document.contact,
      p_document_typography: snapshot.document.typography,
      p_email_config: snapshot.email,
      p_handout_config: snapshot.handout,
      p_business_card_config: snapshot.businessCard,
    },
  );

  if (error) {
    return {
      error:
        error.message?.includes("Not authorized") ||
        error.code === "42501"
          ? "You do not have permission to save design studio settings."
          : "Could not save design studio settings. Try again.",
      success: null,
    };
  }

  revalidatePath("/platform/design-studio");
  revalidatePath("/platform/requests");
  revalidatePath("/platform/marketing");

  return {
    error: null,
    success:
      "Design studio settings saved. All operator email previews now use this layout.",
  };
}
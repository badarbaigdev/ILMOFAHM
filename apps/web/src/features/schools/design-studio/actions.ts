"use server";

import { revalidatePath } from "next/cache";

import { requireSchoolManager, isSchoolAuthorizationError } from "@/features/schools/authorization";
import { assertSchoolPlanModule } from "@/features/schools/billing/plan-enforcement";
import { createServerSupabaseClient } from "@/lib/supabase/server";

import { parseSchoolDesignStudioSettings, schoolDesignStudioSettingsToJson } from "./parse-settings";

export type SchoolDesignStudioActionState = {
  error: string | null;
  success: string | null;
};

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function saveSchoolDesignStudioSettingsAction(
  _prev: SchoolDesignStudioActionState,
  formData: FormData,
): Promise<SchoolDesignStudioActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  const rawJson = String(formData.get("settings_json") ?? "");

  if (!isUuid(schoolId)) {
    return { error: "School is required.", success: null };
  }

  let parsed: ReturnType<typeof parseSchoolDesignStudioSettings>;
  try {
    const raw = JSON.parse(rawJson) as unknown;
    parsed = parseSchoolDesignStudioSettings(raw);
  } catch {
    return { error: "Could not read design studio settings. Refresh and try again.", success: null };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Sign in to save design studio settings.", success: null };
  }

  try {
    await requireSchoolManager(supabase, user.id, schoolId);
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null };
    }
    throw error;
  }

  const gate = await assertSchoolPlanModule(supabase, schoolId, "design_studio");
  if (!gate.ok) {
    return { error: gate.error, success: null };
  }

  const payload = schoolDesignStudioSettingsToJson(parsed);
  const { error } = await supabase.rpc("update_school_design_studio_settings", {
    p_school_id: schoolId,
    p_settings: payload,
  });

  if (error) {
    if (error.message?.includes("Not authorized")) {
      return { error: "You are not allowed to update design studio settings for this school.", success: null };
    }
    return { error: "Could not save design studio settings. Try again.", success: null };
  }

  revalidatePath("/school/design-studio");
  revalidatePath(`/school/design-studio?school=${schoolId}`);
  return { error: null, success: "Design studio settings saved. Print previews and ID layouts will use these defaults." };
}

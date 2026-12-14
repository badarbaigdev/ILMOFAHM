"use server";

import { revalidatePath } from "next/cache";

import { loadSetupGuideProgress } from "@/features/schools/setup-guide/evaluate";
import { isSetupGuideComplete } from "@/features/schools/setup-guide/steps";
import { loadSchoolContext } from "@/features/schools/context";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type SetupGuideActionState = {
  error: string | null;
  ok: boolean;
};

const okState: SetupGuideActionState = { error: null, ok: true };

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function revalidateSchoolPaths(schoolId: string) {
  revalidatePath("/school");
  revalidatePath(`/school?school=${schoolId}`);
}

async function requireManagerSchool(schoolId: string) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("Not signed in.");
  }
  const loaded = await loadSchoolContext(supabase, user.id, schoolId);
  if (!loaded.active?.canManage) {
    throw new Error("Not authorized.");
  }
  return { supabase, user, school: loaded.active.school };
}

export async function syncSchoolSetupGuideSnapshotAction(
  schoolId: string,
): Promise<SetupGuideActionState> {
  if (!isUuid(schoolId)) {
    return { error: "School is required.", ok: false };
  }
  try {
    const { supabase, user, school } = await requireManagerSchool(schoolId);
    const progress = await loadSetupGuideProgress(supabase, schoolId, school);
    const { error } = await supabase.rpc("upsert_school_setup_guide_state", {
      p_school_id: schoolId,
      p_present: true,
      p_dismiss: false,
      p_acknowledge_complete: false,
      p_steps_snapshot: progress,
    });
    if (error) {
      return { error: error.message, ok: false };
    }
    void user;
    revalidateSchoolPaths(schoolId);
    return okState;
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "Could not save setup progress.",
      ok: false,
    };
  }
}

export async function dismissSchoolSetupGuideAction(
  schoolId: string,
): Promise<SetupGuideActionState> {
  if (!isUuid(schoolId)) {
    return { error: "School is required.", ok: false };
  }
  try {
    const { supabase, school } = await requireManagerSchool(schoolId);
    const progress = await loadSetupGuideProgress(supabase, schoolId, school);
    const { error } = await supabase.rpc("upsert_school_setup_guide_state", {
      p_school_id: schoolId,
      p_present: false,
      p_dismiss: true,
      p_acknowledge_complete: false,
      p_steps_snapshot: progress,
    });
    if (error) {
      return { error: error.message, ok: false };
    }
    revalidateSchoolPaths(schoolId);
    return okState;
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "Could not dismiss setup guide.",
      ok: false,
    };
  }
}

export async function acknowledgeSchoolSetupGuideCompleteAction(
  schoolId: string,
): Promise<SetupGuideActionState> {
  if (!isUuid(schoolId)) {
    return { error: "School is required.", ok: false };
  }
  try {
    const { supabase, school } = await requireManagerSchool(schoolId);
    const progress = await loadSetupGuideProgress(supabase, schoolId, school);
    if (!isSetupGuideComplete(progress)) {
      return { error: "Setup is not complete yet.", ok: false };
    }
    const { error } = await supabase.rpc("upsert_school_setup_guide_state", {
      p_school_id: schoolId,
      p_present: false,
      p_dismiss: false,
      p_acknowledge_complete: true,
      p_steps_snapshot: progress,
    });
    if (error) {
      return { error: error.message, ok: false };
    }
    revalidateSchoolPaths(schoolId);
    return okState;
  } catch (e) {
    return {
      error:
        e instanceof Error ? e.message : "Could not acknowledge completion.",
      ok: false,
    };
  }
}

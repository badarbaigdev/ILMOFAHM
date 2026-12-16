"use server";

import { revalidatePath } from "next/cache";

import { authorizeSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import { getServerEnv } from "@/lib/env";
import { supabaseHostedProjectRef } from "@/lib/supabase/project-ref";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type TeacherAssignmentsActionState = {
  error: string | null;
  success: string | null;
};

export async function setTeacherSectionAssignmentsAction(
  _prev: TeacherAssignmentsActionState,
  formData: FormData,
): Promise<TeacherAssignmentsActionState> {
  const schoolId = String(formData.get("schoolId") ?? "").trim();
  const teacherUserId = String(formData.get("teacherUserId") ?? "").trim();
  const sectionIdsRaw = String(formData.get("sectionIds") ?? "").trim();
  const sectionIds =
    sectionIdsRaw.length === 0
      ? []
      : sectionIdsRaw
          .split(",")
          .map((id) => id.trim())
          .filter(Boolean);

  if (!schoolId || !teacherUserId) {
    return { error: "School and teacher are required.", success: null };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Sign in to manage class assignments.", success: null };
  }

  try {
    await authorizeSchool(supabase, user.id, schoolId, "class_assignment.manage");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null };
    }
    return { error: "Could not verify permission.", success: null };
  }

  const { error } = await supabase.rpc("set_teacher_section_assignments", {
    p_school_id: schoolId,
    p_teacher_user_id: teacherUserId,
    p_section_ids: sectionIds,
  });

  if (error) {
    const message = error.message ?? "";
    if (error.code === "PGRST202" || /could not find the function/i.test(message) || /set_teacher_section_assignments/i.test(message)) {
      const appRef = supabaseHostedProjectRef(getServerEnv().supabaseUrl);
      const hint =
        appRef != null
          ? `Your app uses Supabase project “${appRef}”. Run ./scripts/check-supabase-project-alignment.sh — if the CLI is linked to a different project, migrations never reached this database. Fix: supabase link --project-ref ${appRef} then supabase db push --remote (needs migration 20261209140000_school_teacher_section_rbac).`
          : "Apply migration 20261209140000_school_teacher_section_rbac on the project in NEXT_PUBLIC_SUPABASE_URL (supabase db push --remote).";
      return {
        error: `Class assignments RPC is missing on this database. ${hint}`,
        success: null,
      };
    }
    return {
      error: message || "Could not save class assignments.",
      success: null,
    };
  }

  revalidatePath("/school/members");
  revalidatePath(`/school/members?school=${schoolId}`);
  revalidatePath("/school");
  revalidatePath(`/school?school=${schoolId}`);
  revalidatePath("/school/academic");
  revalidatePath(`/school/academic?school=${schoolId}`);
  revalidatePath("/school/attendance");
  revalidatePath(`/school/attendance?school=${schoolId}`);
  return {
    error: null,
    success: "Class assignments updated.",
  };
}

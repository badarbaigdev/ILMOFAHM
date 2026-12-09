"use server";

import { revalidatePath } from "next/cache";

import {
  authorizeSchool,
  isSchoolAuthorizationError,
} from "@/features/schools/authorization";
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
    await authorizeSchool(
      supabase,
      user.id,
      schoolId,
      "class_assignment.manage",
    );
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
    return {
      error: error.message || "Could not save class assignments.",
      success: null,
    };
  }

  revalidatePath("/school/members");
  revalidatePath("/school");
  return {
    error: null,
    success: "Class assignments updated.",
  };
}

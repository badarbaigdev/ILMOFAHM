"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  authorizeSchool,
  isSchoolAuthorizationError,
} from "@/features/schools/authorization";
import {
  validateApplyLeaveInput,
  validateDecideLeaveInput,
} from "@/features/schools/leave/validate";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type SchoolLeaveActionState = {
  error: string | null;
  success: string | null;
};

function revalidateLeave(schoolId: string) {
  revalidatePath("/school/leave");
  revalidatePath(`/school/leave?school=${schoolId}`);
  revalidatePath("/school");
  revalidatePath(`/school?school=${schoolId}`);
}

async function requireUser(schoolId: string) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(
      `/auth/sign-in?next=${encodeURIComponent(`/school/leave?school=${schoolId}`)}`,
    );
  }
  return { supabase, user };
}

export async function applySchoolStaffLeaveAction(
  _prev: SchoolLeaveActionState,
  formData: FormData,
): Promise<SchoolLeaveActionState> {
  const validated = validateApplyLeaveInput({
    schoolId: String(formData.get("school_id") ?? ""),
    startDate: String(formData.get("start_date") ?? ""),
    endDate: String(formData.get("end_date") ?? ""),
    reason: String(formData.get("reason") ?? ""),
  });
  if (!validated.ok) {
    return { error: validated.error, success: null };
  }

  const { schoolId, startDate, endDate, reason } = validated.value;
  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchool(supabase, user.id, schoolId, "leave.apply");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null };
    }
    throw error;
  }

  const { error } = await supabase.rpc("apply_school_staff_leave", {
    p_school_id: schoolId,
    p_start_date: startDate,
    p_end_date: endDate,
    p_reason: reason,
  });
  if (error) {
    return {
      error: error.message || "Could not submit leave request.",
      success: null,
    };
  }

  revalidateLeave(schoolId);
  return {
    error: null,
    success: "Leave request submitted to school administrators.",
  };
}

export async function decideSchoolStaffLeaveAction(
  _prev: SchoolLeaveActionState,
  formData: FormData,
): Promise<SchoolLeaveActionState> {
  const validated = validateDecideLeaveInput({
    schoolId: String(formData.get("school_id") ?? ""),
    requestId: String(formData.get("request_id") ?? ""),
    decision: String(formData.get("decision") ?? ""),
    reviewNote: String(formData.get("review_note") ?? ""),
  });
  if (!validated.ok) {
    return { error: validated.error, success: null };
  }

  const { schoolId, requestId, decision, reviewNote } = validated.value;
  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchool(supabase, user.id, schoolId, "leave.review");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null };
    }
    throw error;
  }

  const { error } = await supabase.rpc("decide_school_staff_leave", {
    p_request_id: requestId,
    p_decision: decision,
    p_review_note: reviewNote,
  });
  if (error) {
    return {
      error: error.message || "Could not update leave request.",
      success: null,
    };
  }

  revalidateLeave(schoolId);
  return {
    error: null,
    success:
      decision === "approved"
        ? "Leave request approved."
        : "Leave request rejected.",
  };
}

export async function cancelSchoolStaffLeaveAction(
  _prev: SchoolLeaveActionState,
  formData: FormData,
): Promise<SchoolLeaveActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  const requestId = String(formData.get("request_id") ?? "").trim();
  if (!schoolId || !requestId) {
    return { error: "Request is required.", success: null };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchool(supabase, user.id, schoolId, "leave.apply");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null };
    }
    throw error;
  }

  const { error } = await supabase.rpc("cancel_school_staff_leave", {
    p_request_id: requestId,
  });
  if (error) {
    return {
      error: error.message || "Could not cancel leave request.",
      success: null,
    };
  }

  revalidateLeave(schoolId);
  return { error: null, success: "Leave request cancelled." };
}

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { authorizeSchool, isSchoolAuthorizationError, requireSchoolManager } from "@/features/schools/authorization";
import { countAttendanceStatuses, type AttendanceStatusCounts } from "@/features/schools/attendance/summary";
import {
  type AttendanceMarkInput,
  validateAttendanceMarksInput,
  validateCorrectAttendanceInput,
  validateOpenAttendanceInput,
} from "@/features/schools/attendance/validate";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";

export type SchoolAttendanceActionState = {
  error: string | null;
  success: string | null;
  /** Client navigation after open session (useActionState cannot follow server redirect reliably). */
  redirectTo?: string | null;
  confirmation?: {
    title: string;
    detail: string;
    byStatus?: AttendanceStatusCounts;
  } | null;
};

type ParsedAttendanceMarks = { ok: true; marks: AttendanceMarkInput[] } | { ok: false; error: string } | { ok: true; marks: null };

function parseAttendanceMarksFormData(formData: FormData): ParsedAttendanceMarks {
  const studentIds = formData.getAll("student_id").map(String);
  const statuses = formData.getAll("status").map(String);
  const notes = formData.getAll("note").map(String);
  if (studentIds.length === 0) {
    return { ok: true, marks: null };
  }
  if (studentIds.length !== statuses.length || studentIds.length !== notes.length) {
    return { error: "Attendance roster is incomplete.", ok: false };
  }
  const validated = validateAttendanceMarksInput(
    studentIds.map((studentId, index) => ({
      studentId,
      status: statuses[index] ?? "",
      note: notes[index] ?? "",
    })),
  );
  if (!validated.ok) {
    return { ok: false, error: validated.error };
  }
  return { ok: true, marks: validated.value };
}

async function persistSchoolAttendanceMarks(
  supabase: SupabaseClient,
  sessionId: string,
  marks: AttendanceMarkInput[],
): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc("save_school_attendance_marks", {
    p_session_id: sessionId,
    p_marks: marks.map((mark) => ({
      student_id: mark.studentId,
      status: mark.status,
      note: mark.note,
    })),
  });
  if (error) {
    return { error: error.message || "Could not save attendance." };
  }
  return { error: null };
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function revalidateAttendance(schoolId: string) {
  revalidatePath("/school/attendance");
  revalidatePath(`/school/attendance?school=${schoolId}`);
  revalidatePath("/school/logs");
  revalidatePath(`/school/logs?school=${schoolId}`);
  revalidatePath("/school");
}

async function requireUser(schoolId: string) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/auth/sign-in?next=${encodeURIComponent(`/school/attendance?school=${schoolId}`)}`);
  }
  return { supabase, user };
}

export async function openSchoolAttendanceSessionAction(
  _prev: SchoolAttendanceActionState,
  formData: FormData,
): Promise<SchoolAttendanceActionState> {
  const validated = validateOpenAttendanceInput({
    schoolId: String(formData.get("school_id") ?? ""),
    sectionId: String(formData.get("section_id") ?? ""),
    attendanceDate: String(formData.get("attendance_date") ?? ""),
  });
  if (!validated.ok) {
    return { error: validated.error, success: null, redirectTo: null };
  }

  const { schoolId, sectionId, attendanceDate } = validated.value;
  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchool(supabase, user.id, schoolId, "attendance.manage");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null, redirectTo: null };
    }
    throw error;
  }

  const { error } = await supabase.rpc("open_school_attendance_session", {
    p_school_id: schoolId,
    p_section_id: sectionId,
    p_attendance_date: attendanceDate,
  });
  if (error) {
    return {
      error: error.message || "Could not open attendance session.",
      success: null,
      redirectTo: null,
    };
  }

  revalidatePath("/school/attendance", "page");
  return {
    error: null,
    success: null,
    redirectTo: `/school/attendance?school=${encodeURIComponent(schoolId)}&section=${encodeURIComponent(sectionId)}&date=${encodeURIComponent(attendanceDate)}`,
  };
}

export async function saveSchoolAttendanceMarksAction(_prev: SchoolAttendanceActionState, formData: FormData): Promise<SchoolAttendanceActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  const sessionId = String(formData.get("session_id") ?? "").trim();
  if (!isUuid(schoolId) || !isUuid(sessionId)) {
    return { error: "Session is required.", success: null };
  }

  const parsed = parseAttendanceMarksFormData(formData);
  if (!parsed.ok) {
    return { error: parsed.error, success: null };
  }
  if (!parsed.marks || parsed.marks.length === 0) {
    return { error: "Attendance roster is incomplete.", success: null };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchool(supabase, user.id, schoolId, "attendance.manage");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null };
    }
    throw error;
  }

  const saveResult = await persistSchoolAttendanceMarks(supabase, sessionId, parsed.marks);
  if (saveResult.error) {
    return { error: saveResult.error, success: null };
  }

  revalidateAttendance(schoolId);
  return { error: null, success: "Attendance saved as draft." };
}

export async function submitSchoolAttendanceSessionAction(
  _prev: SchoolAttendanceActionState,
  formData: FormData,
): Promise<SchoolAttendanceActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  const sessionId = String(formData.get("session_id") ?? "").trim();
  if (!isUuid(schoolId) || !isUuid(sessionId)) {
    return { error: "Session is required.", success: null };
  }

  const parsed = parseAttendanceMarksFormData(formData);

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchool(supabase, user.id, schoolId, "attendance.manage");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null };
    }
    throw error;
  }

  if (!parsed.ok) {
    return { error: parsed.error, success: null, confirmation: null };
  }
  if (!parsed.marks || parsed.marks.length === 0) {
    return {
      error: "Mark attendance for at least one student before submitting.",
      success: null,
      confirmation: null,
    };
  }

  const byStatus = countAttendanceStatuses(parsed.marks);
  const saveResult = await persistSchoolAttendanceMarks(supabase, sessionId, parsed.marks);
  if (saveResult.error) {
    return { error: saveResult.error, success: null, confirmation: null };
  }

  const { data: rows, error } = await supabase.rpc("submit_school_attendance_session", {
    p_session_id: sessionId,
  });
  if (error) {
    return {
      error: error.message || "Could not submit attendance.",
      success: null,
      confirmation: null,
    };
  }

  revalidateAttendance(schoolId);
  const summaryRow = Array.isArray(rows) ? rows[0] : null;
  const detail =
    (summaryRow as { activity_summary?: string } | null)?.activity_summary ?? "Attendance was submitted. A note was added under Activity.";
  return {
    error: null,
    success: null,
    confirmation: {
      title: "Attendance submitted",
      detail,
      byStatus,
    },
  };
}

export async function requestSchoolAttendanceReminderAction(
  _prev: SchoolAttendanceActionState,
  formData: FormData,
): Promise<SchoolAttendanceActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  const sectionId = String(formData.get("section_id") ?? "").trim();
  const attendanceDate = String(formData.get("attendance_date") ?? "").trim();
  if (!isUuid(schoolId) || !isUuid(sectionId) || !/^\d{4}-\d{2}-\d{2}$/.test(attendanceDate)) {
    return {
      error: "Class and date are required.",
      success: null,
      confirmation: null,
    };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await requireSchoolManager(supabase, user.id, schoolId);
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return {
        error: "You don't have permission to send attendance reminders.",
        success: null,
        confirmation: null,
      };
    }
    throw error;
  }

  const { error } = await supabase.rpc("request_school_attendance_marking_reminder", {
    p_school_id: schoolId,
    p_section_id: sectionId,
    p_attendance_date: attendanceDate,
  });
  if (error) {
    return {
      error: error.message || "Could not send reminder.",
      success: null,
      confirmation: null,
    };
  }

  revalidateAttendance(schoolId);
  return {
    error: null,
    success: "Teachers were notified to mark attendance.",
    confirmation: null,
  };
}

export async function correctSchoolAttendanceMarkAction(
  _prev: SchoolAttendanceActionState,
  formData: FormData,
): Promise<SchoolAttendanceActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  if (!isUuid(schoolId)) {
    return { error: "School is required.", success: null };
  }

  const validated = validateCorrectAttendanceInput({
    markId: String(formData.get("mark_id") ?? ""),
    status: String(formData.get("status") ?? ""),
    reason: String(formData.get("reason") ?? ""),
  });
  if (!validated.ok) {
    return { error: validated.error, success: null };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchool(supabase, user.id, schoolId, "attendance.manage");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null };
    }
    throw error;
  }

  // Corrections are manager-only at the RPC; app still requires manage.
  const { error } = await supabase.rpc("correct_school_attendance_mark", {
    p_mark_id: validated.value.markId,
    p_status: validated.value.status,
    p_reason: validated.value.reason,
  });
  if (error) {
    return {
      error: error.message || "Could not correct attendance.",
      success: null,
    };
  }

  revalidateAttendance(schoolId);
  return { error: null, success: "Attendance mark corrected." };
}

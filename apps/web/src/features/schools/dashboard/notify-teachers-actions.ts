"use server";

import { revalidatePath } from "next/cache";

import { authorizeSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import { listSchoolAttendanceSessionsForDate } from "@/features/schools/attendance/queries";
import { listSchoolSections } from "@/features/schools/academic/queries";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

async function requireUser(schoolId: string) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/auth/sign-in?next=${encodeURIComponent(`/school?school=${schoolId}`)}`);
  }
  return { supabase, user };
}

export type NotifyTeachersActionState = {
  error: string | null;
  success: string | null;
};

type NoticeKind = "meeting" | "attendance" | "general";

function parseKind(raw: string): NoticeKind | null {
  if (raw === "meeting" || raw === "attendance" || raw === "general") return raw;
  return null;
}

export async function notifyTeachersAction(_prev: NotifyTeachersActionState, formData: FormData): Promise<NotifyTeachersActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  const kind = parseKind(String(formData.get("notice_kind") ?? "").trim());
  const attendanceDate = String(formData.get("attendance_date") ?? "").trim();

  if (!isUuid(schoolId) || !kind || !/^\d{4}-\d{2}-\d{2}$/.test(attendanceDate)) {
    return { error: "Invalid request.", success: null };
  }

  const { supabase, user } = await requireUser(schoolId);
  try {
    await authorizeSchool(supabase, user.id, schoolId, "school.log.read");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: "Only school admins can notify teachers.", success: null };
    }
    throw error;
  }

  if (kind === "attendance") {
    const sections = await listSchoolSections(supabase, schoolId).catch(() => []);
    const sessions = await listSchoolAttendanceSessionsForDate(supabase, schoolId, attendanceDate).catch(() => []);
    const submitted = new Set(sessions.filter((s) => s.status === "submitted").map((s) => s.sectionId));
    const draftOrOpen = sections.filter((s) => s.status === "active" && !submitted.has(s.id));

    if (draftOrOpen.length === 0) {
      return { error: "All registers are already submitted for this date.", success: null };
    }

    let sent = 0;
    let lastError: string | null = null;
    for (const section of draftOrOpen) {
      const { error } = await supabase.rpc("request_school_attendance_marking_reminder", {
        p_school_id: schoolId,
        p_section_id: section.id,
        p_attendance_date: attendanceDate,
      });
      if (error) {
        lastError = error.message;
      } else {
        sent += 1;
      }
    }

    if (sent === 0) {
      return { error: lastError ?? "Could not send reminders.", success: null };
    }

    revalidatePath("/school");
    revalidatePath("/school/attendance");
    revalidatePath("/school/logs");
    return {
      error: null,
      success:
        sent === draftOrOpen.length
          ? `Reminders sent for ${sent} class${sent === 1 ? "" : "es"}.`
          : `Sent ${sent} of ${draftOrOpen.length} reminders.`,
    };
  }

  if (kind === "meeting") {
    const meetingAt = String(formData.get("meeting_at") ?? "").trim();
    const details = String(formData.get("meeting_details") ?? "").trim();
    if (!meetingAt) {
      return { error: "Meeting time is required.", success: null };
    }
    const { error } = await supabase.rpc("request_school_staff_notice", {
      p_school_id: schoolId,
      p_notice_kind: "meeting",
      p_message: details || "Staff meeting",
      p_meeting_at: new Date(meetingAt).toISOString(),
    });
    if (error) {
      if (error.code === "PGRST202") {
        return {
          error: "Staff notices are not on this database yet. Run the latest Supabase migrations (staff_notice).",
          success: null,
        };
      }
      return { error: error.message || "Could not send notice.", success: null };
    }
    revalidatePath("/school");
    revalidatePath("/school/logs");
    return { error: null, success: "Meeting notice sent to teachers." };
  }

  const message = String(formData.get("general_message") ?? "").trim();
  if (message.length < 3) {
    return { error: "Message must be at least 3 characters.", success: null };
  }

  const { error } = await supabase.rpc("request_school_staff_notice", {
    p_school_id: schoolId,
    p_notice_kind: "general",
    p_message: message,
    p_meeting_at: null,
  });
  if (error) {
    if (error.code === "PGRST202") {
      return {
        error: "Staff notices are not on this database yet. Run the latest Supabase migrations (staff_notice).",
        success: null,
      };
    }
    return { error: error.message || "Could not send notice.", success: null };
  }

  revalidatePath("/school");
  revalidatePath("/school/logs");
  return { error: null, success: "Notice sent to teachers." };
}

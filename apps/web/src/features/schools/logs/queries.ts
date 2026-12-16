import type { SupabaseClient } from "@supabase/supabase-js";

export type SchoolActivityLogRow = {
  id: string;
  schoolId: string;
  actorUserId: string | null;
  eventType: "attendance_submitted" | "attendance_reminder" | "staff_notice";
  summary: string;
  metadata: Record<string, unknown>;
  createdAt: string;
};

const LOG_SELECT = "id, school_id, actor_user_id, event_type, summary, metadata, created_at";

function mapLogRow(raw: {
  id: string;
  school_id: string;
  actor_user_id: string | null;
  event_type: string;
  summary: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
}): SchoolActivityLogRow {
  const eventType = raw.event_type;
  if (eventType !== "attendance_submitted" && eventType !== "attendance_reminder" && eventType !== "staff_notice") {
    throw new Error(`Unexpected school activity event type: ${eventType}`);
  }
  return {
    id: raw.id,
    schoolId: raw.school_id,
    actorUserId: raw.actor_user_id,
    eventType,
    summary: raw.summary,
    metadata: raw.metadata ?? {},
    createdAt: raw.created_at,
  };
}

export async function listSchoolActivityLogs(
  supabase: SupabaseClient,
  schoolId: string,
  options?: { limit?: number },
): Promise<SchoolActivityLogRow[]> {
  const limit = options?.limit ?? 100;
  const { data, error } = await supabase
    .from("school_activity_log")
    .select(LOG_SELECT)
    .eq("school_id", schoolId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw error;
  }

  return (data ?? []).map((row) => mapLogRow(row as Parameters<typeof mapLogRow>[0]));
}

export async function listSchoolAttendanceRemindersForTeacher(
  supabase: SupabaseClient,
  schoolId: string,
  teacherUserId: string,
  attendanceDate: string,
): Promise<SchoolActivityLogRow[]> {
  const { data, error } = await supabase
    .from("school_activity_log")
    .select(LOG_SELECT)
    .eq("school_id", schoolId)
    .in("event_type", ["attendance_reminder", "staff_notice"])
    .gte("created_at", `${attendanceDate}T00:00:00.000Z`)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    throw error;
  }

  return (data ?? [])
    .map((row) => mapLogRow(row as Parameters<typeof mapLogRow>[0]))
    .filter((row) => {
      const meta = row.metadata;
      const ids = meta.teacher_user_ids;
      if (!Array.isArray(ids) || ids.length === 0) {
        return true;
      }
      return ids.some((id) => String(id) === teacherUserId);
    });
}

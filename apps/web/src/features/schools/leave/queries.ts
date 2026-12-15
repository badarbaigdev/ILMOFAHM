import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

export type SchoolStaffLeaveRow = {
  id: string;
  schoolId: string;
  applicantMembershipId: string;
  applicantName: string;
  applicantRole: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
};

type LeaveRequestDbRow = {
  id: string;
  school_id: string;
  applicant_membership_id: string;
  start_date: string;
  end_date: string;
  reason: string;
  status: string;
  review_note: string | null;
  reviewed_at: string | null;
  created_at: string;
};

async function loadApplicantNames(
  supabase: SupabaseClient,
  membershipIds: string[],
): Promise<Map<string, { name: string; role: string }>> {
  if (membershipIds.length === 0) {
    return new Map();
  }
  const { data, error } = await supabase
    .from("school_memberships")
    .select("id, role, profiles(full_name)")
    .in("id", membershipIds);
  if (error) {
    throw error;
  }
  const map = new Map<string, { name: string; role: string }>();
  for (const row of data ?? []) {
    const profile = Array.isArray(row.profiles)
      ? row.profiles[0]
      : row.profiles;
    const name =
      typeof profile?.full_name === "string" && profile.full_name.trim()
        ? profile.full_name.trim()
        : "Staff member";
    map.set(String(row.id), { name, role: String(row.role) });
  }
  return map;
}

function mapLeaveRow(
  row: LeaveRequestDbRow,
  applicants: Map<string, { name: string; role: string }>,
): SchoolStaffLeaveRow {
  const applicant = applicants.get(row.applicant_membership_id);
  return {
    id: row.id,
    schoolId: row.school_id,
    applicantMembershipId: row.applicant_membership_id,
    applicantName: applicant?.name ?? "Staff member",
    applicantRole: applicant?.role ?? "staff",
    startDate: row.start_date,
    endDate: row.end_date,
    reason: row.reason,
    status: row.status,
    reviewNote: row.review_note,
    reviewedAt: row.reviewed_at,
    createdAt: row.created_at,
  };
}

export async function listSchoolStaffLeaveRequests(
  supabase: SupabaseClient,
  schoolId: string,
): Promise<SchoolStaffLeaveRow[]> {
  const { data, error } = await supabase
    .from("school_staff_leave_requests")
    .select(
      "id, school_id, applicant_membership_id, start_date, end_date, reason, status, review_note, reviewed_at, created_at",
    )
    .eq("school_id", schoolId)
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  const rows = (data ?? []) as LeaveRequestDbRow[];
  const applicants = await loadApplicantNames(supabase, [
    ...new Set(rows.map((r) => r.applicant_membership_id)),
  ]);
  return rows.map((row) => mapLeaveRow(row, applicants));
}

export async function listApprovedStaffLeaveOverlapping(
  supabase: SupabaseClient,
  schoolId: string,
  dateIso: string,
): Promise<SchoolStaffLeaveRow[]> {
  const { data, error } = await supabase
    .from("school_staff_leave_requests")
    .select(
      "id, school_id, applicant_membership_id, start_date, end_date, reason, status, review_note, reviewed_at, created_at",
    )
    .eq("school_id", schoolId)
    .eq("status", "approved")
    .lte("start_date", dateIso)
    .gte("end_date", dateIso);

  if (error) {
    throw error;
  }

  const rows = (data ?? []) as LeaveRequestDbRow[];
  const applicants = await loadApplicantNames(supabase, [
    ...new Set(rows.map((r) => r.applicant_membership_id)),
  ]);
  return rows.map((row) => mapLeaveRow(row, applicants));
}

import Link from "next/link";

import { canSchool } from "@/features/schools/authorization";
import { schoolBrandLogoUrl, schoolBrandName } from "@/features/schools/branding";
import { SchoolGuardiansPanel } from "@/features/schools/guardians/guardians-panel";
import { listSchoolGuardians, listSchoolStudentGuardians } from "@/features/schools/guardians/queries";
import { SchoolInventoryPanel } from "@/features/schools/inventory/inventory-panel";
import { listSchoolInventoryItems, listSchoolInventoryMovements } from "@/features/schools/inventory/queries";
import { SchoolActivityLogPanel } from "@/features/schools/logs/activity-log-panel";
import { listSchoolActivityLogs } from "@/features/schools/logs/queries";
import { listPendingSchoolInvitations, listSchoolMembers } from "@/features/schools/members/queries";
import { SchoolTeachersPanel } from "@/features/schools/teachers/teachers-panel";
import { listSchoolTeachers } from "@/features/schools/teachers/queries";
import { SchoolSectionError } from "@/features/schools/ui/school-section-error";
import { listSchoolStudents } from "@/features/schools/students/queries";
import { SchoolFeesPanel } from "@/features/schools/fees/fees-panel";
import { listSchoolFeeCharges, listSchoolFeeHeads, listSchoolFeePayments, summarizeFeeCharges } from "@/features/schools/fees/queries";
import { SchoolLeavePanel } from "@/features/schools/leave/leave-panel";
import { listSchoolStaffLeaveRequests } from "@/features/schools/leave/queries";
import type { SchoolRecord } from "@/features/schools/context";
import { listSchoolGrades, listSchoolSections, listSchoolSubjects } from "@/features/schools/academic/queries";
import { listSchoolRooms, listSchoolTimetableEntries } from "@/features/schools/timetable/queries";
import { SchoolTimetablePanel } from "@/features/schools/timetable/timetable-panel";
import { loadSchoolStaffQuotaSnapshot } from "@/features/schools/billing/plan-limits.server";
import { getRequestSupabase } from "@/lib/supabase/request-session";

export async function TeachersListWorkspace({ school, userId }: { school: SchoolRecord; userId: string }) {
  try {
    const supabase = await getRequestSupabase();
    const schoolId = school.id;
    const [directoryTeachers, members, invitations] = await Promise.all([
      listSchoolTeachers(supabase, schoolId),
      listSchoolMembers(supabase, schoolId),
      listPendingSchoolInvitations(supabase, schoolId),
    ]);
    const canInvite =
      (await canSchool(supabase, userId, schoolId, "membership.invite")) || (await canSchool(supabase, userId, schoolId, "teacher.manage"));
    const staffQuota = canInvite ? await loadSchoolStaffQuotaSnapshot(supabase, schoolId).catch(() => null) : null;
    const teacherMembers = members.filter((m) => m.role === "teacher" && m.status === "active");
    const teacherInvitations = invitations.filter((i) => i.role === "teacher");
    return (
      <div className="mt-8">
        <SchoolTeachersPanel
          schoolId={schoolId}
          schoolName={school.name}
          teacherMembers={teacherMembers}
          teacherInvitations={teacherInvitations}
          directoryTeachers={directoryTeachers}
          canInvite={canInvite}
          staffQuota={staffQuota?.snapshot ?? null}
        />
      </div>
    );
  } catch {
    return <SchoolSectionError title="Teachers could not load" />;
  }
}

export async function GuardiansListWorkspace({ schoolId, userId }: { schoolId: string; userId: string }) {
  try {
    const supabase = await getRequestSupabase();
    const [guardians, links, students] = await Promise.all([
      listSchoolGuardians(supabase, schoolId),
      listSchoolStudentGuardians(supabase, schoolId),
      listSchoolStudents(supabase, schoolId),
    ]);
    const canManage = await canSchool(supabase, userId, schoolId, "guardian.manage");
    return (
      <div className="mt-8">
        <SchoolGuardiansPanel schoolId={schoolId} guardians={guardians} links={links} students={students} canManage={canManage} />
      </div>
    );
  } catch {
    return <SchoolSectionError title="Guardians could not load" />;
  }
}

export async function ActivityLogWorkspace({ schoolId }: { schoolId: string }) {
  try {
    const supabase = await getRequestSupabase();
    const entries = await listSchoolActivityLogs(supabase, schoolId);
    return (
      <section aria-labelledby="logs-heading" className="mt-8">
        <h2 id="logs-heading" className="sr-only">
          Activity entries
        </h2>
        <SchoolActivityLogPanel entries={entries} />
      </section>
    );
  } catch {
    return <SchoolSectionError title="Activity feed could not load" />;
  }
}

export async function InventoryWorkspace({ school, userId }: { school: SchoolRecord; userId: string }) {
  try {
    const supabase = await getRequestSupabase();
    const [items, movements] = await Promise.all([listSchoolInventoryItems(supabase, school.id), listSchoolInventoryMovements(supabase, school.id)]);
    const canManage = await canSchool(supabase, userId, school.id, "inventory.manage");
    return (
      <SchoolInventoryPanel
        schoolId={school.id}
        schoolName={schoolBrandName(school)}
        schoolLogoUrl={schoolBrandLogoUrl(school)}
        items={items}
        movements={movements}
        canManage={canManage}
      />
    );
  } catch {
    return <SchoolSectionError title="Inventory could not load" />;
  }
}

export async function FeesWorkspace({ school, userId }: { school: SchoolRecord; userId: string }) {
  try {
    const supabase = await getRequestSupabase();
    const [heads, charges, payments, students] = await Promise.all([
      listSchoolFeeHeads(supabase, school.id),
      listSchoolFeeCharges(supabase, school.id),
      listSchoolFeePayments(supabase, school.id),
      listSchoolStudents(supabase, school.id),
    ]);
    const canManage = await canSchool(supabase, userId, school.id, "fee.manage");
    const summary = summarizeFeeCharges(charges);
    const brandName = schoolBrandName(school);
    const logoUrl = schoolBrandLogoUrl(school);
    const contact = [school.phone, school.email].filter(Boolean).join(" · ");
    return (
      <SchoolFeesPanel
        schoolId={school.id}
        schoolName={brandName}
        schoolLogoUrl={logoUrl}
        schoolContact={contact || null}
        heads={heads}
        charges={charges}
        payments={payments}
        students={students}
        summary={summary}
        canManage={canManage}
      />
    );
  } catch {
    return <SchoolSectionError title="Fee records could not load" />;
  }
}

export async function LeaveWorkspace({
  schoolId,
  userId,
  role,
  canApply,
  canReview,
}: {
  schoolId: string;
  userId: string;
  role: string;
  canApply: boolean;
  canReview: boolean;
}) {
  try {
    const supabase = await getRequestSupabase();
    const requests = await listSchoolStaffLeaveRequests(supabase, schoolId);
    let currentMembershipId: string | null = null;
    if (role === "teacher" || role === "staff") {
      const { data } = await supabase
        .from("school_memberships")
        .select("id")
        .eq("school_id", schoolId)
        .eq("user_id", userId)
        .eq("status", "active")
        .maybeSingle();
      currentMembershipId = data?.id ?? null;
    }
    return (
      <div className="mt-8">
        <SchoolLeavePanel
          schoolId={schoolId}
          requests={requests}
          currentMembershipId={currentMembershipId}
          canApply={canApply}
          canReview={canReview}
        />
      </div>
    );
  } catch {
    return <SchoolSectionError title="Leave requests could not load" />;
  }
}

export async function TimetableWorkspace({
  school,
  userId,
  initialSectionId,
  initialTeacherId,
}: {
  school: SchoolRecord;
  userId: string;
  initialSectionId: string;
  initialTeacherId: string;
}) {
  try {
    const supabase = await getRequestSupabase();
    const [grades, sections, subjects, teachers, rooms, entries] = await Promise.all([
      listSchoolGrades(supabase, school.id),
      listSchoolSections(supabase, school.id),
      listSchoolSubjects(supabase, school.id),
      listSchoolTeachers(supabase, school.id),
      listSchoolRooms(supabase, school.id),
      listSchoolTimetableEntries(supabase, school.id),
    ]);
    const canManage = await canSchool(supabase, userId, school.id, "academic.manage");
    return (
      <SchoolTimetablePanel
        schoolId={school.id}
        schoolName={schoolBrandName(school)}
        schoolLogoUrl={schoolBrandLogoUrl(school)}
        grades={grades}
        sections={sections}
        subjects={subjects}
        teachers={teachers}
        rooms={rooms}
        entries={entries}
        canManage={canManage}
        initialSectionId={initialSectionId}
        initialTeacherId={initialTeacherId}
      />
    );
  } catch {
    return <SchoolSectionError title="Timetable could not load" />;
  }
}

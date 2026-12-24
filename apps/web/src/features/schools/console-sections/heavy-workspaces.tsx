import type { SupabaseClient } from "@supabase/supabase-js";

import { SubTabs } from "@/components/ui/sub-tabs";
import { SchoolAcademicPanel, type AcademicPanelSection } from "@/features/schools/academic/academic-panel";
import {
  listSchoolAcademicTerms,
  listSchoolAcademicYears,
  listSchoolGrades,
  listSchoolSections,
  listSchoolSubjects,
} from "@/features/schools/academic/queries";
import { isLahoreStandardStructureComplete } from "@/features/schools/academic/starter-defaults";
import { canSchool, isSchoolManagerRole, requireSchoolMembership, type SchoolRole } from "@/features/schools/authorization";
import { schoolBrandLogoUrl, schoolBrandName } from "@/features/schools/branding";
import { SchoolGettingStartedBanner } from "@/features/schools/dashboard/getting-started-banner";
import { SchoolExamsPanel } from "@/features/schools/exams/exams-panel";
import type { AttendanceSummary } from "@/features/schools/exams/report-card";
import { listSchoolExamMarks, listSchoolExamPapers, listSchoolExaminations, listSchoolGradingBands } from "@/features/schools/exams/queries";
import { supportsSchoolWorkflows } from "@/features/institution/mode";
import type { SchoolRecord } from "@/features/schools/context";
import { loadSchoolPlanLimits, loadSchoolPlanUsage, loadSchoolStaffQuotaSnapshot } from "@/features/schools/billing/plan-limits.server";
import { SchoolMembersPanel } from "@/features/schools/members/members-panel";
import { listPendingSchoolInvitations, listSchoolMembers } from "@/features/schools/members/queries";
import { listSchoolPasswordRecoveryRequests, listSchoolStaffAuditEvents } from "@/features/schools/members/staff-ops-queries";
import { SchoolPasswordRecoveryPanel, SchoolStaffActivityPanel } from "@/features/schools/members/staff-ops-panels";
import { SchoolStudentImportPanel } from "@/features/schools/students/import/import-panel";
import { listSchoolStudentImportBatches, listSchoolStudentImportRows } from "@/features/schools/students/import/queries";
import { SchoolStudentsPanel } from "@/features/schools/students/students-panel";
import { listSchoolEnrolments, listSchoolStudents } from "@/features/schools/students/queries";
import { listTeacherSectionAssignments } from "@/features/schools/teacher-assignments/queries";
import { SchoolSectionError } from "@/features/schools/ui/school-section-error";
import { SchoolMembersExtrasSkeleton } from "@/features/schools/ui/school-page-skeletons";
import { SchoolBillingPanel } from "@/features/schools/billing/billing-panel";
import { buildSchoolBillingPlanCards } from "@/features/schools/billing/public-plan-cards";
import { loadSchoolBillingPageData } from "@/features/schools/billing/queries";
import { schoolRoleHasPermission } from "@/features/schools/permissions";
import { getRequestSupabase } from "@/lib/supabase/request-session";

const STUDENT_SECTIONS = [
  { id: "directory", label: "Directory" },
  { id: "enrolments", label: "Enrolments" },
  { id: "import", label: "Bulk import" },
] as const;

type StudentSectionId = (typeof STUDENT_SECTIONS)[number]["id"];

const ACADEMIC_SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "grades", label: "Grades" },
  { id: "years", label: "Years" },
  { id: "subjects", label: "Subjects" },
  { id: "links", label: "Workflows" },
] as const satisfies ReadonlyArray<{ id: AcademicPanelSection; label: string }>;

async function loadAttendanceSummaries(supabase: SupabaseClient, schoolId: string): Promise<Record<string, AttendanceSummary>> {
  const { data, error } = await supabase.from("school_attendance_marks").select("student_id, status").eq("school_id", schoolId);
  if (error || !data) return {};
  const map: Record<string, AttendanceSummary> = {};
  for (const row of data) {
    const id = String(row.student_id);
    const current = map[id] ?? { present: 0, absent: 0, late: 0, total: 0 };
    current.total += 1;
    if (row.status === "present" || row.status === "half_day") {
      current.present += 1;
    } else if (row.status === "absent") {
      current.absent += 1;
    } else if (row.status === "late") {
      current.late += 1;
      current.present += 1;
    }
    map[id] = current;
  }
  return map;
}

export async function StudentsWorkspace({
  school,
  userId,
  importBatchId,
  sectionParam,
}: {
  school: SchoolRecord;
  userId: string;
  importBatchId: string;
  sectionParam: string;
}) {
  try {
    const supabase = await getRequestSupabase();
    const canManage = await canSchool(supabase, userId, school.id, "student.manage");
    const canBulkSetupClasses = await canSchool(supabase, userId, school.id, "academic.manage");

    const [students, enrolments, years, grades, sections, importBatches] = await Promise.all([
      listSchoolStudents(supabase, school.id),
      listSchoolEnrolments(supabase, school.id),
      listSchoolAcademicYears(supabase, school.id),
      listSchoolGrades(supabase, school.id),
      listSchoolSections(supabase, school.id),
      listSchoolStudentImportBatches(supabase, school.id),
    ]);

    const activeBatch = importBatchId ? (importBatches.find((batch) => batch.id === importBatchId) ?? null) : null;
    let activeRows: Awaited<ReturnType<typeof listSchoolStudentImportRows>> = [];
    if (activeBatch) {
      activeRows = await listSchoolStudentImportRows(supabase, activeBatch.id);
    }

    const resolvedSection: StudentSectionId = STUDENT_SECTIONS.some((s) => s.id === sectionParam)
      ? (sectionParam as StudentSectionId)
      : activeBatch
        ? "import"
        : "directory";

    const schoolQuery = `school=${encodeURIComponent(school.id)}`;
    const enrolledCount = enrolments.filter((e) => e.status === "enrolled").length;

    return (
      <>
        {canManage ? (
          <div className="mt-6">
            <SchoolGettingStartedBanner
              schoolId={school.id}
              hasAcademicYear={years.length > 0}
              hasGrade={isLahoreStandardStructureComplete(grades, sections)}
              hasSection={isLahoreStandardStructureComplete(grades, sections)}
              showQuickSetup={canBulkSetupClasses}
            />
          </div>
        ) : null}

        <SubTabs
          variant="prominent"
          label="Student sections"
          activeId={resolvedSection}
          items={[
            {
              id: "directory",
              label: "Directory",
              href: `/school/students?${schoolQuery}&section=directory`,
              count: students.length,
            },
            {
              id: "enrolments",
              label: "Enrolments",
              href: `/school/students?${schoolQuery}&section=enrolments`,
              count: enrolledCount,
            },
            {
              id: "import",
              label: "Bulk import",
              href: `/school/students?${schoolQuery}&section=import`,
              ...(importBatches.length > 0 ? { count: importBatches.length } : {}),
            },
          ]}
        />

        <div className="mt-8">
          {resolvedSection === "import" ? (
            <SchoolStudentImportPanel
              schoolId={school.id}
              batches={importBatches}
              activeBatch={activeBatch}
              activeRows={activeRows}
              canManage={canManage}
            />
          ) : (
            <SchoolStudentsPanel
              schoolId={school.id}
              students={students}
              enrolments={enrolments}
              years={years}
              grades={grades}
              sections={sections}
              canManage={canManage}
              activeSection={resolvedSection}
            />
          )}
        </div>
      </>
    );
  } catch {
    return <SchoolSectionError title="Students could not load" />;
  }
}

export async function MembersMainWorkspace({
  schoolId,
  schoolName,
  userId,
  canInvite,
  canManageStatus,
  canManageRole,
  canManageClassAssignments,
}: {
  schoolId: string;
  schoolName: string;
  userId: string;
  canInvite: boolean;
  canManageStatus: boolean;
  canManageRole: boolean;
  canManageClassAssignments: boolean;
}) {
  try {
    const supabase = await getRequestSupabase();
    const [members, invitations, staffQuota] = await Promise.all([
      listSchoolMembers(supabase, schoolId),
      listPendingSchoolInvitations(supabase, schoolId),
      canInvite ? loadSchoolStaffQuotaSnapshot(supabase, schoolId).catch(() => null) : Promise.resolve(null),
    ]);

    let grades: Awaited<ReturnType<typeof listSchoolGrades>> = [];
    let sections: Awaited<ReturnType<typeof listSchoolSections>> = [];
    let teacherAssignments: Awaited<ReturnType<typeof listTeacherSectionAssignments>> = [];
    let sectionsLoadFailed = false;
    if (canManageClassAssignments) {
      try {
        grades = await listSchoolGrades(supabase, schoolId);
      } catch {
        grades = [];
      }
      try {
        sections = await listSchoolSections(supabase, schoolId);
      } catch {
        sections = [];
        sectionsLoadFailed = true;
      }
      try {
        teacherAssignments = await listTeacherSectionAssignments(supabase, schoolId);
      } catch {
        teacherAssignments = [];
      }
    }

    return (
      <div className="mt-8">
        <SchoolMembersPanel
          schoolId={schoolId}
          schoolName={schoolName}
          canInvite={canInvite}
          canManageStatus={canManageStatus}
          canManageRole={canManageRole}
          canManageClassAssignments={canManageClassAssignments}
          currentUserId={userId}
          members={members}
          invitations={invitations}
          staffQuota={staffQuota?.snapshot ?? null}
          grades={grades}
          sections={sections}
          sectionsLoadFailed={sectionsLoadFailed}
          teacherAssignments={teacherAssignments}
        />
      </div>
    );
  } catch {
    return <SchoolSectionError title="Members could not load" />;
  }
}

export async function MembersStaffOpsWorkspace({ schoolId }: { schoolId: string }) {
  try {
    const supabase = await getRequestSupabase();
    const [staffAuditEvents, passwordRecoveryRequests] = await Promise.all([
      listSchoolStaffAuditEvents(supabase, schoolId),
      listSchoolPasswordRecoveryRequests(supabase, schoolId),
    ]);

    return (
      <div className="mt-12 space-y-10">
        <section>
          <h2 className="font-display text-2xl tracking-tight text-ink">Password recovery requests</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Requests submitted by principals for platform-operated password resets. Status updates appear here; passwords are never shown in the
            school portal.
          </p>
          <div className="mt-4">
            <SchoolPasswordRecoveryPanel requests={passwordRecoveryRequests} />
          </div>
        </section>
        <section>
          <h2 className="font-display text-2xl tracking-tight text-ink">Staff activity</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Recent membership, class assignment, and password recovery audit events for this school.
          </p>
          <div className="mt-4">
            <SchoolStaffActivityPanel events={staffAuditEvents} />
          </div>
        </section>
      </div>
    );
  } catch {
    return <SchoolSectionError title="Staff operations could not load" />;
  }
}

export function MembersStaffOpsFallback() {
  return <SchoolMembersExtrasSkeleton />;
}

export async function AcademicWorkspace({
  school,
  userId,
  membershipRole,
  sectionParam,
}: {
  school: SchoolRecord;
  userId: string;
  membershipRole: SchoolRole;
  sectionParam: string;
}) {
  try {
    const supabase = await getRequestSupabase();
    const canManageAcademic = await canSchool(supabase, userId, school.id, "academic.manage");
    const canManageStructure = await canSchool(supabase, userId, school.id, "academic.structure.manage");
    const supportsSchoolStructure = supportsSchoolWorkflows(school.institutionType);

    const [years, terms, initialGrades, initialSections, subjects, initialEnrolments] = await Promise.all([
      listSchoolAcademicYears(supabase, school.id),
      listSchoolAcademicTerms(supabase, school.id),
      supportsSchoolStructure ? listSchoolGrades(supabase, school.id) : Promise.resolve([]),
      supportsSchoolStructure ? listSchoolSections(supabase, school.id) : Promise.resolve([]),
      supportsSchoolStructure ? listSchoolSubjects(supabase, school.id) : Promise.resolve([]),
      listSchoolEnrolments(supabase, school.id).catch(() => []),
    ]);
    let grades = initialGrades;
    let sections = initialSections;
    let enrolments = initialEnrolments;

    if (membershipRole === "teacher" && supportsSchoolStructure) {
      const assignments = await listTeacherSectionAssignments(supabase, school.id, userId).catch(() => []);
      const allowedSectionIds = new Set(assignments.map((a) => a.sectionId));
      sections = sections.filter((section) => allowedSectionIds.has(section.id));
      const allowedGradeIds = new Set(sections.map((section) => section.gradeId).filter(Boolean));
      grades = grades.filter((grade) => allowedGradeIds.has(grade.id));
      enrolments = enrolments.filter((enrolment) => enrolment.sectionId != null && allowedSectionIds.has(enrolment.sectionId));
    }

    const sectionLinks = supportsSchoolStructure ? ACADEMIC_SECTIONS : ACADEMIC_SECTIONS.filter((s) => s.id !== "grades" && s.id !== "subjects");

    const sectionFromUrl = sectionLinks.some((s) => s.id === sectionParam) ? (sectionParam as AcademicPanelSection) : null;
    const needsStructure =
      supportsSchoolStructure &&
      (years.length === 0 || grades.filter((g) => g.status === "active").length === 0 || sections.filter((s) => s.status === "active").length === 0);
    const activeSection = sectionFromUrl ?? (needsStructure ? (years.length === 0 ? "years" : "grades") : "overview");
    const hasAcademicYear = years.length > 0;
    const standardReady = isLahoreStandardStructureComplete(grades, sections);

    const schoolQuery = `school=${encodeURIComponent(school.id)}`;

    return (
      <>
        {(canManageAcademic || canManageStructure) && supportsSchoolStructure ? (
          <div className="mt-6">
            <SchoolGettingStartedBanner
              schoolId={school.id}
              hasAcademicYear={hasAcademicYear}
              hasGrade={standardReady}
              hasSection={standardReady}
              showQuickSetup={canManageAcademic}
            />
          </div>
        ) : null}

        <SubTabs
          variant="prominent"
          label="Classes sections"
          activeId={activeSection}
          items={sectionLinks.map((section) => ({
            id: section.id,
            label: section.label,
            href: `/school/academic?${schoolQuery}&section=${section.id}`,
            count:
              section.id === "grades"
                ? grades.filter((g) => g.status === "active").length
                : section.id === "years"
                  ? years.length
                  : section.id === "subjects"
                    ? subjects.filter((s) => s.status === "active").length
                    : undefined,
          }))}
        />

        <div className="mt-8">
          <SchoolAcademicPanel
            schoolId={school.id}
            years={years}
            terms={terms}
            grades={grades}
            sections={sections}
            subjects={subjects}
            enrolments={enrolments}
            canManageAcademic={canManageAcademic}
            canManageStructure={canManageStructure}
            supportsSchoolStructure={supportsSchoolStructure}
            activeSection={activeSection}
          />
        </div>
      </>
    );
  } catch {
    return <SchoolSectionError title="Classes could not load" />;
  }
}

export async function ExamsWorkspace({ school, userId }: { school: SchoolRecord; userId: string }) {
  try {
    const supabase = await getRequestSupabase();
    const [years, terms, grades, sections, subjects, students, enrolments, examinations, papers, marks, gradingBands, attendanceByStudent] =
      await Promise.all([
        listSchoolAcademicYears(supabase, school.id),
        listSchoolAcademicTerms(supabase, school.id),
        listSchoolGrades(supabase, school.id),
        listSchoolSections(supabase, school.id),
        listSchoolSubjects(supabase, school.id),
        listSchoolStudents(supabase, school.id),
        listSchoolEnrolments(supabase, school.id),
        listSchoolExaminations(supabase, school.id),
        listSchoolExamPapers(supabase, school.id),
        listSchoolExamMarks(supabase, school.id),
        listSchoolGradingBands(supabase, school.id),
        loadAttendanceSummaries(supabase, school.id),
      ]);

    const canManageMarks = await canSchool(supabase, userId, school.id, "exam.manage");
    let canAdminister = false;
    try {
      const membership = await requireSchoolMembership(supabase, userId, school.id);
      canAdminister = isSchoolManagerRole(membership.role) && canManageMarks;
    } catch {
      canAdminister = false;
    }

    const address = [school.addressLine1, school.city, school.region].filter(Boolean).join(", ");

    return (
      <SchoolExamsPanel
        schoolId={school.id}
        schoolName={schoolBrandName(school)}
        schoolLogoUrl={schoolBrandLogoUrl(school)}
        schoolEmail={school.email}
        schoolPhone={school.phone}
        schoolAddress={address || null}
        years={years}
        terms={terms}
        grades={grades}
        sections={sections}
        subjects={subjects}
        students={students}
        enrolments={enrolments}
        examinations={examinations}
        papers={papers}
        marks={marks}
        gradingBands={gradingBands}
        attendanceByStudent={attendanceByStudent}
        canManageMarks={canManageMarks}
        canAdminister={canAdminister}
      />
    );
  } catch {
    return <SchoolSectionError title="Examinations could not load" />;
  }
}

export async function BillingWorkspace({ school, membershipRole }: { school: SchoolRecord; membershipRole: SchoolRole }) {
  try {
    const supabase = await getRequestSupabase();
    const canManage = schoolRoleHasPermission(membershipRole, "school.settings.manage");
    const billing = await loadSchoolBillingPageData(supabase, school.id, {
      ensureSubscription: canManage,
    });

    const planUsageBundle = canManage
      ? await Promise.all([loadSchoolPlanLimits(supabase, school.id), loadSchoolPlanUsage(supabase, school.id)]).catch(() => null)
      : null;

    return (
      <>
        {billing.warnings.length > 0 ? (
          <ul className="mt-4 space-y-2 rounded-xl border border-amber-200/80 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            {billing.warnings.map((warning) => (
              <li key={warning} role="status">
                {warning}
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-8">
          <SchoolBillingPanel
            schoolId={school.id}
            schoolName={schoolBrandName(school)}
            canManage={canManage}
            current={billing.current}
            plans={billing.plans}
            requests={billing.requests}
            activeStudentCount={billing.activeStudentCount}
            planCards={buildSchoolBillingPlanCards(billing.plans)}
            planLimits={planUsageBundle?.[0] ?? null}
            planUsage={planUsageBundle?.[1] ?? null}
          />
        </div>
      </>
    );
  } catch {
    return <SchoolSectionError title="Billing could not load" />;
  }
}

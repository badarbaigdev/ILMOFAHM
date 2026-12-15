import Link from "next/link";
import { redirect } from "next/navigation";

import { SchoolProspectHome } from "@/features/school-applications/school-prospect-home";
import {
  listSchoolAttendanceMarksForDate,
  listSchoolAttendanceSessions,
  listSchoolAttendanceSessionsForDate,
} from "@/features/schools/attendance/queries";
import { supportsSchoolWorkflows } from "@/features/institution/mode";
import { summarizeSchoolAttendanceDay } from "@/features/schools/attendance/summary";
import {
  listSchoolAcademicYears,
  listSchoolGrades,
  listSchoolSections,
} from "@/features/schools/academic/queries";
import { isLahoreStandardStructureComplete } from "@/features/schools/academic/starter-defaults";
import { bootSchoolPageOrError } from "@/features/schools/boot-page";
import { SchoolGettingStartedBanner } from "@/features/schools/dashboard/getting-started-banner";
import { loadSetupGuideProgress } from "@/features/schools/setup-guide/evaluate";
import { SchoolSetupGuideResumeBanner } from "@/features/schools/setup-guide/resume-banner";
import { isSetupGuideComplete } from "@/features/schools/setup-guide/steps";
import {
  loadAbsentStudentsParentContacts,
  loadDashboardNotices,
  loadDashboardUpcomingEvents,
  loadFacultyOnLeave,
} from "@/features/schools/dashboard/dashboard-insights";
import type { AbsentStudentParentContactRow } from "@/features/schools/dashboard/dashboard-insights";
import { DashboardWelcomeBanner } from "@/features/schools/dashboard/dashboard-welcome";
import { RoleSchoolDashboard } from "@/features/schools/dashboard/role-school-dashboard";
import { getRequestProfileLabel } from "@/lib/supabase/request-session";
import {
  resolveSchoolPlanVariant,
  type SchoolPlanVariant,
} from "@/features/billing/plan-catalog";
import {
  ensureSchoolBillingSubscription,
  getCurrentSchoolSubscription,
} from "@/features/schools/billing/queries";
import { schoolRoleHasPermission } from "@/features/schools/permissions";
import { listTeacherSectionAssignments } from "@/features/schools/teacher-assignments/queries";
import { listSchoolFeeCharges } from "@/features/schools/fees/queries";
import { summarizeFeeCharges } from "@/features/schools/fees/summary";
import { listSchoolTeachers } from "@/features/schools/teachers/queries";
import {
  listSchoolEnrolments,
  listSchoolStudents,
} from "@/features/schools/students/queries";

type PageProps = {
  searchParams: Promise<{ school?: string; setPassword?: string }>;
};

/**
 * School portal home. Managers with pending setup are sent to /school/setup.
 */
export default async function SchoolPortalPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";

  const signInNext = requestedSchoolId
    ? `/school?school=${encodeURIComponent(requestedSchoolId)}`
    : "/school";

  const boot = await bootSchoolPageOrError(requestedSchoolId, signInNext);
  if (!boot) {
    return (
      <main
        id="main-content"
        tabIndex={-1}
        className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5"
      >
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          School portal
        </h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load your school memberships.
        </p>
      </main>
    );
  }
  const { supabase, user, loaded } = boot;
  const promptPassword =
    params.setPassword === "1" ||
    Boolean(user.user_metadata?.must_set_password);

  if (!loaded.active) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle();
    const applicantName =
      (profile?.full_name as string | undefined)?.trim() ||
      (typeof user.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name.trim()
        : "") ||
      null;
    const applicantEmail = (user.email ?? "").trim().toLowerCase();
    if (!applicantEmail) {
      return (
        <main
          id="main-content"
          tabIndex={-1}
          className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5"
        >
          <p role="alert" className="text-sm text-red-700">
            Your account has no email address. Sign out and sign in with an
            email-based account to register a school.
          </p>
        </main>
      );
    }
    return (
      <SchoolProspectHome
        applicantEmail={applicantEmail}
        applicantName={applicantName}
      />
    );
  }

  const { active, memberships } = loaded;

  if (active.needsSetup && active.canManage) {
    redirect(`/school/setup?school=${active.school.id}`);
  }

  const schoolId = active.school.id;
  const today = new Date().toISOString().slice(0, 10);

  const role = active.membership.role;
  let studentCount = 0;
  let teacherCount = 0;
  let enrolmentCount = 0;
  let feeSummary = { collected: "0", due: "0", overdue: "0" };
  let attendanceOpen = 0;
  let studentStatus: Record<string, number> = {};
  let teacherAssignments: Awaited<
    ReturnType<typeof listTeacherSectionAssignments>
  > = [];
  let attendanceDay = summarizeSchoolAttendanceDay({
    date: today,
    sessions: [],
    marks: [],
  });

  const loadStudents = schoolRoleHasPermission(role, "student.read");
  const loadFees = schoolRoleHasPermission(role, "fee.read");
  const loadAttendance = schoolRoleHasPermission(role, "attendance.read");
  const loadTeachers = schoolRoleHasPermission(role, "teacher.read");

  try {
    const [
      students,
      teachers,
      enrolments,
      charges,
      sessions,
      daySessions,
      dayMarks,
      assignments,
    ] = await Promise.all([
      loadStudents
        ? listSchoolStudents(supabase, schoolId)
        : Promise.resolve([]),
      loadTeachers
        ? listSchoolTeachers(supabase, schoolId)
        : Promise.resolve([]),
      loadStudents
        ? listSchoolEnrolments(supabase, schoolId)
        : Promise.resolve([]),
      loadFees
        ? listSchoolFeeCharges(supabase, schoolId).catch(() => [])
        : Promise.resolve([]),
      loadAttendance
        ? listSchoolAttendanceSessions(supabase, schoolId).catch(() => [])
        : Promise.resolve([]),
      loadAttendance
        ? listSchoolAttendanceSessionsForDate(supabase, schoolId, today).catch(
            () => [],
          )
        : Promise.resolve([]),
      loadAttendance
        ? listSchoolAttendanceMarksForDate(supabase, schoolId, today).catch(
            () => [],
          )
        : Promise.resolve([]),
      role === "teacher"
        ? listTeacherSectionAssignments(supabase, schoolId, user.id)
        : Promise.resolve([]),
    ]);
    studentCount = students.length;
    teacherCount = teachers.filter((t) => t.status === "active").length;
    enrolmentCount = enrolments.filter((e) => e.status === "enrolled").length;
    feeSummary = summarizeFeeCharges(charges);
    attendanceOpen = sessions.filter((s) => s.status === "draft").length;
    studentStatus = students.reduce<Record<string, number>>((acc, s) => {
      acc[s.status] = (acc[s.status] ?? 0) + 1;
      return acc;
    }, {});
    attendanceDay = summarizeSchoolAttendanceDay({
      date: today,
      sessions: daySessions,
      marks: dayMarks,
    });
    teacherAssignments = assignments;
  } catch {
    // Dashboard still renders with zeros when a module query fails.
  }

  const formatMoney = (amount: string) => {
    const n = Number(amount);
    if (!Number.isFinite(n)) return amount;
    return `₨ ${n.toLocaleString("en-PK", { maximumFractionDigits: 0 })}`;
  };

  const todayLabel = new Date(`${today}T12:00:00`).toLocaleDateString(
    undefined,
    { weekday: "short", month: "short", day: "numeric" },
  );

  const displayName =
    (await getRequestProfileLabel(user.id)) ||
    user.email?.split("@")[0] ||
    "there";

  let ownerPlanVariant: SchoolPlanVariant | null = null;
  if (role === "owner") {
    try {
      await ensureSchoolBillingSubscription(supabase, schoolId).catch(() => {});
      const subscription = await getCurrentSchoolSubscription(
        supabase,
        schoolId,
      );
      if (subscription) {
        ownerPlanVariant = resolveSchoolPlanVariant({
          planId: subscription.planId,
          planName: subscription.planName,
        });
      }
    } catch {
      ownerPlanVariant = null;
    }
  }

  let facultyOnLeave: Awaited<ReturnType<typeof loadFacultyOnLeave>> = [];
  let upcomingEvents: Awaited<ReturnType<typeof loadDashboardUpcomingEvents>> =
    [];
  let dashboardNotices: Awaited<ReturnType<typeof loadDashboardNotices>> = [];
  let absentParentContacts: AbsentStudentParentContactRow[] = [];
  try {
    [facultyOnLeave, upcomingEvents, dashboardNotices] = await Promise.all([
      loadFacultyOnLeave(supabase, schoolId),
      loadDashboardUpcomingEvents(supabase, schoolId, today),
      loadDashboardNotices(supabase, schoolId),
    ]);
  } catch {}

  if (
    active.canManage &&
    loadAttendance &&
    schoolRoleHasPermission(role, "guardian.read")
  ) {
    absentParentContacts = await loadAbsentStudentsParentContacts(
      supabase,
      schoolId,
      today,
    );
  }

  let setupGuideProgress: Awaited<
    ReturnType<typeof loadSetupGuideProgress>
  > | null = null;
  if (
    active.canManage &&
    supportsSchoolWorkflows(active.school.institutionType)
  ) {
    try {
      setupGuideProgress = await loadSetupGuideProgress(
        supabase,
        schoolId,
        active.school,
      );
    } catch {
      setupGuideProgress = null;
    }
  }

  let hasAcademicYear = true;
  let hasGrade = true;
  let hasSection = true;
  if (
    active.canManage &&
    supportsSchoolWorkflows(active.school.institutionType)
  ) {
    try {
      const [years, grades, sections] = await Promise.all([
        listSchoolAcademicYears(supabase, schoolId),
        listSchoolGrades(supabase, schoolId),
        listSchoolSections(supabase, schoolId),
      ]);
      hasAcademicYear = years.length > 0;
      const standardReady = isLahoreStandardStructureComplete(grades, sections);
      hasGrade = standardReady;
      hasSection = standardReady;
    } catch {
      hasAcademicYear = false;
      hasGrade = false;
      hasSection = false;
    }
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5"
    >
      {promptPassword ? (
        <p
          role="status"
          className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950"
        >
          You entered via an invitation link.{" "}
          <Link
            href="/auth/update-password"
            className="font-medium underline-offset-2 hover:underline"
          >
            Set a password
          </Link>{" "}
          so you can sign in again later.
        </p>
      ) : null}
      <DashboardWelcomeBanner
        displayName={displayName}
        roleLabel={role}
        schoolName={active.school.name}
        ownerPlanVariant={ownerPlanVariant}
      />
      {setupGuideProgress && !isSetupGuideComplete(setupGuideProgress) ? (
        <SchoolSetupGuideResumeBanner
          schoolId={schoolId}
          progress={setupGuideProgress}
        />
      ) : null}
      {active.canManage ? (
        <SchoolGettingStartedBanner
          schoolId={schoolId}
          hasAcademicYear={hasAcademicYear}
          hasGrade={hasGrade}
          hasSection={hasSection}
          showQuickSetup={schoolRoleHasPermission(
            active.membership.role,
            "academic.manage",
          )}
        />
      ) : null}
      <RoleSchoolDashboard
        role={role}
        schoolId={schoolId}
        schoolName={active.school.name}
        schoolStatus={active.school.status}
        todayLabel={todayLabel}
        today={today}
        studentCount={studentCount}
        enrolmentCount={enrolmentCount}
        teacherCount={teacherCount}
        feeDue={feeSummary.due}
        feeCollected={feeSummary.collected}
        feeOverdue={feeSummary.overdue}
        attendanceOpen={attendanceOpen}
        attendanceDay={attendanceDay}
        studentStatus={studentStatus}
        teacherAssignments={teacherAssignments}
        formatMoney={formatMoney}
        facultyOnLeave={facultyOnLeave}
        upcomingEvents={upcomingEvents}
        notices={dashboardNotices}
        absentParentContacts={absentParentContacts}
      />

      {memberships.length > 1 ? (
        <section className="mt-4 rounded-2xl border border-line bg-paper-elevated p-5">
          <h2 className="text-sm font-semibold text-ink">Your schools</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {memberships.map((m) => (
              <li key={m.schoolId}>
                <Link
                  href={`/school?school=${m.schoolId}`}
                  className={
                    m.schoolId === schoolId
                      ? "inline-flex rounded-lg bg-teal/10 px-3 py-1.5 text-sm font-medium text-teal no-underline"
                      : "inline-flex rounded-lg border border-line px-3 py-1.5 text-sm text-ink no-underline hover:bg-paper"
                  }
                >
                  {m.school.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}

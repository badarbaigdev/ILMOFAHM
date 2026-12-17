import { Suspense } from "react";

import { authorizeSchool, canSchool, isSchoolAuthorizationError, isSchoolManagerRole } from "@/features/schools/authorization";
import { AttendanceDateFilter } from "@/features/schools/attendance/attendance-date-filter";
import { AttendancePageHeader } from "@/features/schools/attendance/attendance-page-header";
import { AttendanceSummarySkeleton, AttendanceWorkspaceSkeleton } from "@/features/schools/attendance/attendance-skeletons";
import { AttendanceSummarySection } from "@/features/schools/attendance/sections/attendance-summary-section";
import { AttendanceWorkspaceSection } from "@/features/schools/attendance/sections/attendance-workspace-section";
import { schoolBrandLogoUrl, schoolBrandName } from "@/features/schools/branding";
import { bootSchoolPageOrError } from "@/features/schools/boot-page";

type PageProps = {
  searchParams: Promise<{
    school?: string;
    section?: string;
    date?: string;
  }>;
};

export default async function SchoolAttendancePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";
  const selectedSectionId = params.section?.trim() ?? "";
  const selectedDate = params.date?.trim() || new Date().toISOString().slice(0, 10);

  const signInNext = requestedSchoolId ? `/school/attendance?school=${encodeURIComponent(requestedSchoolId)}` : "/school/attendance";

  const boot = await bootSchoolPageOrError(requestedSchoolId, signInNext);
  if (!boot) {
    return (
      <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Attendance</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load attendance.
        </p>
      </main>
    );
  }
  const { supabase, user, loaded } = boot;

  if (!loaded.active) {
    return (
      <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Attendance</h1>
        <p className="mt-4 text-sm text-muted">You need an active school membership to view attendance.</p>
      </main>
    );
  }

  const { active } = loaded;

  try {
    await authorizeSchool(supabase, user.id, active.school.id, "attendance.read");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return (
        <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Attendance</h1>
          <p role="alert" className="mt-4 text-sm text-red-700">
            You don&apos;t have access to Attendance for this school.
          </p>
        </main>
      );
    }
    throw error;
  }

  const canManage = await canSchool(supabase, user.id, active.school.id, "attendance.manage");
  const canCorrect = active.membership.role === "owner" || active.membership.role === "admin";
  const canNotifyTeachers = isSchoolManagerRole(active.membership.role);
  const schoolName = schoolBrandName(active.school);
  const schoolLogoUrl = schoolBrandLogoUrl(active.school);

  return (
    <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <AttendancePageHeader
          schoolId={active.school.id}
          schoolName={schoolName}
          schoolLogoUrl={schoolLogoUrl}
          selectedDate={selectedDate}
          selectedSectionId={selectedSectionId}
        />
        <AttendanceDateFilter schoolId={active.school.id} selectedDate={selectedDate} selectedSectionId={selectedSectionId} />
      </header>

      <Suspense fallback={<AttendanceSummarySkeleton />}>
        <AttendanceSummarySection schoolId={active.school.id} selectedDate={selectedDate} />
      </Suspense>

      <Suspense fallback={<AttendanceWorkspaceSkeleton />}>
        <AttendanceWorkspaceSection
          school={active.school}
          userId={user.id}
          role={active.membership.role}
          selectedDate={selectedDate}
          selectedSectionId={selectedSectionId}
          canManage={canManage}
          canCorrect={canCorrect}
          canNotifyTeachers={canNotifyTeachers}
        />
      </Suspense>
    </main>
  );
}

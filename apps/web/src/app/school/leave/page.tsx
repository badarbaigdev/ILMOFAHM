import { Suspense } from "react";

import { SchoolConsoleBreadcrumbs } from "@/components/shell/school-console-breadcrumbs";
import { authorizeSchool, canSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import { bootSchoolPageOrError } from "@/features/schools/boot-page";
import { LeaveWorkspace } from "@/features/schools/console-sections/list-workspaces";
import { SchoolDataTableSkeleton, SCHOOL_MAIN_CLASS } from "@/features/schools/ui/school-page-skeletons";

type PageProps = { searchParams: Promise<{ school?: string }> };

export default async function SchoolLeavePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";
  const signInNext = requestedSchoolId ? `/school/leave?school=${encodeURIComponent(requestedSchoolId)}` : "/school/leave";
  const boot = await bootSchoolPageOrError(requestedSchoolId, signInNext);
  if (!boot) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Leave</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load leave.
        </p>
      </main>
    );
  }
  const { supabase, user, loaded } = boot;
  if (!loaded.active) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Leave</h1>
        <p className="mt-4 text-sm text-muted">You need an active school membership to view leave.</p>
      </main>
    );
  }
  const { active } = loaded;
  try {
    await authorizeSchool(supabase, user.id, active.school.id, "leave.read");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return (
        <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Leave</h1>
          <p role="alert" className="mt-4 text-sm text-red-700">
            You don&apos;t have access to Leave for this school.
          </p>
        </main>
      );
    }
    throw error;
  }

  const canApply = await canSchool(supabase, user.id, active.school.id, "leave.apply");
  const canReview = await canSchool(supabase, user.id, active.school.id, "leave.review");

  return (
    <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
      <SchoolConsoleBreadcrumbs schoolId={active.school.id} schoolName={active.school.name} segments={[{ label: "Leave" }]} />
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink">Leave</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">Request time off here. Someone at your school reviews and approves each request.</p>
      <Suspense fallback={<SchoolDataTableSkeleton rows={6} />}>
        <LeaveWorkspace schoolId={active.school.id} userId={user.id} role={active.membership.role} canApply={canApply} canReview={canReview} />
      </Suspense>
    </main>
  );
}

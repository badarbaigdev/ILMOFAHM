import { Suspense } from "react";

import { SchoolConsoleBreadcrumbs } from "@/components/shell/school-console-breadcrumbs";
import { authorizeSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import { bootSchoolPageOrError } from "@/features/schools/boot-page";
import { TeachersListWorkspace } from "@/features/schools/console-sections/list-workspaces";
import { SchoolDataTableSkeleton, SCHOOL_MAIN_CLASS } from "@/features/schools/ui/school-page-skeletons";

type PageProps = {
  searchParams: Promise<{ school?: string }>;
};

export default async function SchoolTeachersPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";
  const signInNext = requestedSchoolId ? `/school/teachers?school=${encodeURIComponent(requestedSchoolId)}` : "/school/teachers";

  const boot = await bootSchoolPageOrError(requestedSchoolId, signInNext);
  if (!boot) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold text-ink">Teachers</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load teachers.
        </p>
      </main>
    );
  }
  const { supabase, user, loaded } = boot;

  if (!loaded.active) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold text-ink">Teachers</h1>
        <p className="mt-4 text-sm text-muted">You need an active school membership to view teachers.</p>
      </main>
    );
  }

  const { active } = loaded;

  try {
    await authorizeSchool(supabase, user.id, active.school.id, "teacher.read");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return (
        <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
          <h1 className="text-2xl font-semibold text-ink">Teachers</h1>
          <p role="alert" className="mt-4 text-sm text-red-700">
            You don&apos;t have access to Teachers for this school.
          </p>
        </main>
      );
    }
    throw error;
  }

  return (
    <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
      <SchoolConsoleBreadcrumbs schoolId={active.school.id} schoolName={active.school.name} segments={[{ label: "Teacher list" }]} />
      <div className="mt-3">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Teacher list</h1>
        <p className="mt-1 text-sm text-muted">
          Teaching staff directory for {active.school.name}. Login access is still managed under Staff &amp; roles.
        </p>
      </div>

      <Suspense fallback={<SchoolDataTableSkeleton rows={8} />}>
        <TeachersListWorkspace schoolId={active.school.id} userId={user.id} />
      </Suspense>
    </main>
  );
}

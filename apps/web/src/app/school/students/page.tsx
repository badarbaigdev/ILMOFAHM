import { Suspense } from "react";

import { SchoolConsoleBreadcrumbs } from "@/components/shell/school-console-breadcrumbs";
import { authorizeSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import { bootSchoolPageOrError } from "@/features/schools/boot-page";
import { StudentsWorkspace } from "@/features/schools/console-sections/heavy-workspaces";
import { SchoolStudentsWorkspaceSkeleton, SCHOOL_MAIN_CLASS } from "@/features/schools/ui/school-page-skeletons";

type PageProps = {
  searchParams: Promise<{ school?: string; import?: string; section?: string }>;
};

export default async function SchoolStudentsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";
  const importBatchId = params.import?.trim() ?? "";
  const sectionParam = params.section?.trim() ?? "";
  const signInNext = requestedSchoolId ? `/school/students?school=${encodeURIComponent(requestedSchoolId)}` : "/school/students";

  const boot = await bootSchoolPageOrError(requestedSchoolId, signInNext);

  if (!boot) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Students</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load students.
        </p>
      </main>
    );
  }

  const { supabase, user, loaded } = boot;

  if (!loaded.active) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Students</h1>
        <p className="mt-4 text-sm text-muted">You need an active school membership to view students.</p>
      </main>
    );
  }

  const { active } = loaded;

  try {
    await authorizeSchool(supabase, user.id, active.school.id, "student.read");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return (
        <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Students</h1>
          <p role="alert" className="mt-4 text-sm text-red-700">
            You don&apos;t have access to Students for this school.
          </p>
        </main>
      );
    }
    throw error;
  }

  return (
    <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
      <SchoolConsoleBreadcrumbs schoolId={active.school.id} schoolName={active.school.name} segments={[{ label: "Students" }]} />
      <div className="mt-3">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Students</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">Student directory, enrolments, and bulk import for {active.school.name}.</p>
      </div>

      <Suspense fallback={<SchoolStudentsWorkspaceSkeleton />}>
        <StudentsWorkspace school={active.school} userId={user.id} importBatchId={importBatchId} sectionParam={sectionParam} />
      </Suspense>
    </main>
  );
}

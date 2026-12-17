import { Suspense } from "react";

import { SchoolConsoleBreadcrumbs } from "@/components/shell/school-console-breadcrumbs";
import { authorizeSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import { bootSchoolPageOrError } from "@/features/schools/boot-page";
import { GuardiansListWorkspace } from "@/features/schools/console-sections/list-workspaces";
import { SchoolDataTableSkeleton, SCHOOL_MAIN_CLASS } from "@/features/schools/ui/school-page-skeletons";

type PageProps = { searchParams: Promise<{ school?: string }> };

export default async function SchoolGuardiansPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";
  const signInNext = requestedSchoolId ? `/school/guardians?school=${encodeURIComponent(requestedSchoolId)}` : "/school/guardians";
  const boot = await bootSchoolPageOrError(requestedSchoolId, signInNext);
  if (!boot) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="font-display text-3xl tracking-tight text-ink">Guardians</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load guardians.
        </p>
      </main>
    );
  }
  const { supabase, user, loaded } = boot;
  if (!loaded.active) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="font-display text-3xl tracking-tight text-ink">Guardians</h1>
        <p className="mt-4 text-sm text-muted">You need an active school membership to view guardians.</p>
      </main>
    );
  }
  const { active } = loaded;
  try {
    await authorizeSchool(supabase, user.id, active.school.id, "guardian.read");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return (
        <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
          <h1 className="font-display text-3xl tracking-tight text-ink">Guardians</h1>
          <p role="alert" className="mt-4 text-sm text-red-700">
            You don&apos;t have access to Guardians for this school.
          </p>
        </main>
      );
    }
    throw error;
  }

  return (
    <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
      <SchoolConsoleBreadcrumbs schoolId={active.school.id} schoolName={active.school.name} segments={[{ label: "Guardians" }]} />
      <div className="mt-3">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Guardians</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">Contacts and student relationships for {active.school.name}.</p>
      </div>
      <Suspense fallback={<SchoolDataTableSkeleton rows={8} />}>
        <GuardiansListWorkspace schoolId={active.school.id} userId={user.id} />
      </Suspense>
    </main>
  );
}

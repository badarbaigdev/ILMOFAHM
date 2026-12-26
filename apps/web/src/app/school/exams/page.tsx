import { Suspense } from "react";

import { authorizeSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import { schoolPlanFeatureBlocked } from "@/features/schools/billing/plan-page-access";
import { bootSchoolPageOrError } from "@/features/schools/boot-page";
import { ExamsWorkspace } from "@/features/schools/console-sections/heavy-workspaces";
import { SchoolPanelSkeleton, SCHOOL_MAIN_CLASS } from "@/features/schools/ui/school-page-skeletons";

type PageProps = {
  searchParams: Promise<{ school?: string }>;
};

export default async function SchoolExamsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";
  const signInNext = requestedSchoolId ? `/school/exams?school=${encodeURIComponent(requestedSchoolId)}` : "/school/exams";

  const boot = await bootSchoolPageOrError(requestedSchoolId, signInNext);
  if (!boot) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold text-ink">Examinations</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load examinations.
        </p>
      </main>
    );
  }
  const { supabase, user, loaded } = boot;

  if (!loaded.active) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold text-ink">Examinations</h1>
        <p className="mt-4 text-sm text-muted">You need an active school membership to view examinations.</p>
      </main>
    );
  }

  const { active } = loaded;

  try {
    await authorizeSchool(supabase, user.id, active.school.id, "exam.read");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return (
        <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
          <h1 className="text-2xl font-semibold text-ink">Examinations</h1>
          <p role="alert" className="mt-4 text-sm text-red-700">
            You don&apos;t have access to Exams for this school.
          </p>
        </main>
      );
    }
    throw error;
  }

  const planBlocked = await schoolPlanFeatureBlocked(supabase, active.school.id, "exams");
  if (planBlocked) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold text-ink">Examinations</h1>
        <p role="status" className="mt-4 text-sm text-muted">
          {planBlocked}
        </p>
      </main>
    );
  }

  return (
    <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
      <Suspense fallback={<SchoolPanelSkeleton />}>
        <ExamsWorkspace school={active.school} userId={user.id} />
      </Suspense>
    </main>
  );
}

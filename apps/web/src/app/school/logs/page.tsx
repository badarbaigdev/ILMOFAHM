import Link from "next/link";
import { Suspense } from "react";

import { authorizeSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import { schoolPlanFeatureBlocked } from "@/features/schools/billing/plan-page-access";
import { bootSchoolPageOrError } from "@/features/schools/boot-page";
import { ActivityLogWorkspace } from "@/features/schools/console-sections/list-workspaces";
import { SchoolDataTableSkeleton, SCHOOL_MAIN_CLASS } from "@/features/schools/ui/school-page-skeletons";

type PageProps = { searchParams: Promise<{ school?: string }> };

export default async function SchoolLogsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";
  const signInNext = requestedSchoolId ? `/school/logs?school=${encodeURIComponent(requestedSchoolId)}` : "/school/logs";
  const boot = await bootSchoolPageOrError(requestedSchoolId, signInNext);
  if (!boot) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Activity</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load logs.
        </p>
      </main>
    );
  }
  const { supabase, user, loaded } = boot;
  if (!loaded.active) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Activity</h1>
        <p className="mt-4 text-sm text-muted">You need an active school membership to view logs.</p>
        <p className="mt-6 text-sm">
          <Link href="/auth/accept-school-invite" className="text-ink underline-offset-2 hover:underline">
            Accept a school invite
          </Link>
        </p>
      </main>
    );
  }
  const { active } = loaded;
  try {
    await authorizeSchool(supabase, user.id, active.school.id, "school.log.read");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return (
        <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Activity</h1>
          <p role="alert" className="mt-4 text-sm text-red-700">
            You don&apos;t have access to Activity for this school.
          </p>
        </main>
      );
    }
    throw error;
  }

  const planBlocked = await schoolPlanFeatureBlocked(supabase, active.school.id, "activity_logs");
  if (planBlocked) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Activity</h1>
        <p role="status" className="mt-4 text-sm text-muted">
          {planBlocked}
        </p>
      </main>
    );
  }

  return (
    <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
      <header>
        <p className="text-[0.65rem] font-semibold tracking-[0.2em] text-teal uppercase">School</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">Activity</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          A running list of what happened at your school — attendance handed in, reminders sent, and other updates.
        </p>
      </header>
      <Suspense fallback={<SchoolDataTableSkeleton rows={10} />}>
        <ActivityLogWorkspace schoolId={active.school.id} />
      </Suspense>
    </main>
  );
}

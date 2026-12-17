import { Suspense } from "react";

import { authorizeSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import { bootSchoolPageOrError } from "@/features/schools/boot-page";
import { TimetableWorkspace } from "@/features/schools/console-sections/list-workspaces";
import { SchoolPanelSkeleton, SCHOOL_MAIN_CLASS } from "@/features/schools/ui/school-page-skeletons";

type PageProps = {
  searchParams: Promise<{ school?: string; section?: string; teacher?: string }>;
};

export default async function SchoolTimetablePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";
  const initialSectionId = params.section?.trim() ?? "";
  const initialTeacherId = params.teacher?.trim() ?? "";
  const signInNext = requestedSchoolId ? `/school/timetable?school=${encodeURIComponent(requestedSchoolId)}` : "/school/timetable";
  const boot = await bootSchoolPageOrError(requestedSchoolId, signInNext);
  if (!boot) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold text-ink">Timetable</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load timetable.
        </p>
      </main>
    );
  }
  const { supabase, user, loaded } = boot;
  if (!loaded.active) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold text-ink">Timetable</h1>
        <p className="mt-4 text-sm text-muted">You need an active school membership to view timetables.</p>
      </main>
    );
  }
  const { active } = loaded;
  try {
    await authorizeSchool(supabase, user.id, active.school.id, "academic.read");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return (
        <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
          <h1 className="text-2xl font-semibold text-ink">Timetable</h1>
          <p role="alert" className="mt-4 text-sm text-red-700">
            You don&apos;t have access to Timetable for this school.
          </p>
        </main>
      );
    }
    throw error;
  }

  return (
    <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
      <Suspense fallback={<SchoolPanelSkeleton />}>
        <TimetableWorkspace school={active.school} userId={user.id} initialSectionId={initialSectionId} initialTeacherId={initialTeacherId} />
      </Suspense>
    </main>
  );
}

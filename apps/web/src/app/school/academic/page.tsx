import Link from "next/link";
import { Suspense } from "react";

import { SchoolConsoleBreadcrumbs } from "@/components/shell/school-console-breadcrumbs";
import { authorizeSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import { bootSchoolPageOrError } from "@/features/schools/boot-page";
import { AcademicWorkspace } from "@/features/schools/console-sections/heavy-workspaces";
import { SchoolBannerSkeleton, SchoolPanelSkeleton, SchoolSubTabsSkeleton, SCHOOL_MAIN_CLASS } from "@/features/schools/ui/school-page-skeletons";

type PageProps = {
  searchParams: Promise<{ school?: string; section?: string }>;
};

function AcademicWorkspaceFallback() {
  return (
    <>
      <SchoolBannerSkeleton />
      <SchoolSubTabsSkeleton tabs={5} />
      <SchoolPanelSkeleton />
    </>
  );
}

export default async function SchoolAcademicPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";
  const sectionParam = params.section?.trim() ?? "overview";
  const signInNext = requestedSchoolId ? `/school/academic?school=${encodeURIComponent(requestedSchoolId)}` : "/school/academic";

  const boot = await bootSchoolPageOrError(requestedSchoolId, signInNext);
  if (!boot) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Classes</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load academic structure.
        </p>
      </main>
    );
  }
  const { supabase, user, loaded } = boot;

  if (!loaded.active) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Classes</h1>
        <p className="mt-4 text-sm text-muted">You need an active school membership to view academic structure.</p>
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
    await authorizeSchool(supabase, user.id, active.school.id, "academic.read");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return (
        <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Classes</h1>
          <p role="alert" className="mt-4 text-sm text-red-700">
            You don&apos;t have access to Classes for this school.
          </p>
        </main>
      );
    }
    throw error;
  }

  return (
    <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
      <SchoolConsoleBreadcrumbs schoolId={active.school.id} schoolName={active.school.name} segments={[{ label: "Classes" }]} />
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Classes</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">Years, grades, sections, and subjects for {active.school.name}.</p>
        </div>
      </div>

      <Suspense fallback={<AcademicWorkspaceFallback />}>
        <AcademicWorkspace school={active.school} userId={user.id} membershipRole={active.membership.role} sectionParam={sectionParam} />
      </Suspense>
    </main>
  );
}

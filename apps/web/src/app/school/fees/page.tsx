import Link from "next/link";
import { Suspense } from "react";

import { authorizeSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import { bootSchoolPageOrError } from "@/features/schools/boot-page";
import { FeesWorkspace } from "@/features/schools/console-sections/list-workspaces";
import { schoolBrandName } from "@/features/schools/branding";
import { SchoolPanelSkeleton, SCHOOL_MAIN_CLASS } from "@/features/schools/ui/school-page-skeletons";

type PageProps = { searchParams: Promise<{ school?: string }> };

export default async function SchoolFeesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";
  const signInNext = requestedSchoolId ? `/school/fees?school=${encodeURIComponent(requestedSchoolId)}` : "/school/fees";
  const boot = await bootSchoolPageOrError(requestedSchoolId, signInNext);
  if (!boot) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold text-ink">Fees</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load fees.
        </p>
      </main>
    );
  }
  const { supabase, user, loaded } = boot;
  if (!loaded.active) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold text-ink">Fees</h1>
        <p className="mt-4 text-sm text-muted">You need an active school membership to view fees.</p>
      </main>
    );
  }
  const { active } = loaded;
  try {
    await authorizeSchool(supabase, user.id, active.school.id, "fee.read");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return (
        <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
          <h1 className="text-2xl font-semibold text-ink">Fees</h1>
          <p role="alert" className="mt-4 text-sm text-red-700">
            You don&apos;t have access to Fees for this school.
          </p>
        </main>
      );
    }
    throw error;
  }

  const brandName = schoolBrandName(active.school);

  return (
    <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
      <p className="text-sm text-muted">
        <Link href={`/school?school=${active.school.id}`} className="text-ink underline-offset-2 hover:underline">
          ← {brandName}
        </Link>
      </p>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-ink">Fees collection</h1>
      <p className="mt-1 text-sm text-muted">Fee bills and payment receipts for {brandName}. Platform SaaS billing stays separate.</p>
      <Suspense fallback={<SchoolPanelSkeleton />}>
        <FeesWorkspace school={active.school} userId={user.id} />
      </Suspense>
    </main>
  );
}

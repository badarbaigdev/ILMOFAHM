import { Suspense } from "react";

import { authorizeSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import { bootSchoolPageOrError } from "@/features/schools/boot-page";
import { BillingWorkspace } from "@/features/schools/console-sections/heavy-workspaces";
import { schoolBrandName } from "@/features/schools/branding";
import { SchoolPanelSkeleton, SCHOOL_MAIN_CLASS } from "@/features/schools/ui/school-page-skeletons";

type PageProps = {
  searchParams: Promise<{ school?: string }>;
};

export default async function SchoolBillingPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";
  const signInNext = requestedSchoolId ? `/school/billing?school=${encodeURIComponent(requestedSchoolId)}` : "/school/billing";

  const boot = await bootSchoolPageOrError(requestedSchoolId, signInNext);
  if (!boot) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Plan &amp; billing</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          You do not have access to this school.
        </p>
      </main>
    );
  }
  const { supabase, user, loaded } = boot;
  const active = loaded.active;
  if (!active) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Plan &amp; billing</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          No school context is available.
        </p>
      </main>
    );
  }

  try {
    await authorizeSchool(supabase, user.id, active.school.id, "school.settings.manage");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return (
        <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Plan &amp; billing</h1>
          <p role="alert" className="mt-4 text-sm text-red-700">
            Plan and billing is available to school owners and administrators only.
          </p>
        </main>
      );
    }
    throw error;
  }

  return (
    <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Plan &amp; billing</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Your ILMOFAHM SaaS plan for {schoolBrandName(active.school)}. Student fee collection inside the school is separate.
      </p>
      <Suspense fallback={<SchoolPanelSkeleton />}>
        <BillingWorkspace school={active.school} membershipRole={active.membership.role} />
      </Suspense>
    </main>
  );
}

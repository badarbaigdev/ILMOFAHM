import { redirect } from "next/navigation";

import { schoolRoleHasPermission } from "@/features/schools/permissions";
import { loadSchoolContext } from "@/features/schools/context";
import { SchoolBillingPanel } from "@/features/schools/billing/billing-panel";
import {
  getCurrentSchoolSubscription,
  listActivePublicPlans,
  listSchoolPlanChangeRequests,
} from "@/features/schools/billing/queries";
import { schoolBrandName } from "@/features/schools/branding";
import { getRequestSchoolSlug } from "@/lib/tenancy/request";
import { createServerSupabaseClient } from "@/lib/supabase/server";

type PageProps = {
  searchParams: Promise<{ school?: string }>;
};

export default async function SchoolBillingPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";
  const hostSchoolSlug = await getRequestSchoolSlug();
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const next = requestedSchoolId
      ? `/school/billing?school=${encodeURIComponent(requestedSchoolId)}`
      : "/school/billing";
    redirect(`/auth/sign-in?next=${encodeURIComponent(next)}`);
  }

  let loaded;
  try {
    loaded = await loadSchoolContext(
      supabase,
      user.id,
      requestedSchoolId,
      hostSchoolSlug ?? undefined,
    );
  } catch {
    return (
      <main
        id="main-content"
        tabIndex={-1}
        className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5"
      >
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Plan &amp; billing
        </h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          You do not have access to this school.
        </p>
      </main>
    );
  }

  const { active } = loaded;
  if (!active) {
    return (
      <main
        id="main-content"
        tabIndex={-1}
        className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5"
      >
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Plan &amp; billing
        </h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          No school context is available.
        </p>
      </main>
    );
  }

  const canManage = schoolRoleHasPermission(
    active.membership.role,
    "school.settings.manage",
  );

  let current = null;
  let plans: Awaited<ReturnType<typeof listActivePublicPlans>> = [];
  let requests: Awaited<ReturnType<typeof listSchoolPlanChangeRequests>> = [];
  try {
    [current, plans, requests] = await Promise.all([
      getCurrentSchoolSubscription(supabase, active.school.id),
      listActivePublicPlans(supabase),
      listSchoolPlanChangeRequests(supabase, active.school.id),
    ]);
  } catch {
    return (
      <main
        id="main-content"
        tabIndex={-1}
        className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5"
      >
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Plan &amp; billing
        </h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load plan information. Try again shortly.
        </p>
      </main>
    );
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5"
    >
      <h1 className="text-2xl font-semibold tracking-tight text-ink">
        Plan &amp; billing
      </h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Your ILMOFAHM SaaS plan for {schoolBrandName(active.school)}. Student
        fee collection inside the school is separate.
      </p>
      <div className="mt-8">
        <SchoolBillingPanel
          schoolId={active.school.id}
          schoolName={schoolBrandName(active.school)}
          canManage={canManage}
          current={current}
          plans={plans}
          requests={requests}
        />
      </div>
    </main>
  );
}

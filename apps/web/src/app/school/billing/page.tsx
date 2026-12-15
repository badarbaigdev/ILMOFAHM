import { redirect } from "next/navigation";

import { schoolRoleHasPermission } from "@/features/schools/permissions";
import { bootSchoolPageOrError } from "@/features/schools/boot-page";
import { SchoolBillingPanel } from "@/features/schools/billing/billing-panel";
import { loadSchoolBillingPageData } from "@/features/schools/billing/queries";
import { schoolBrandName } from "@/features/schools/branding";

type PageProps = {
  searchParams: Promise<{ school?: string }>;
};

export default async function SchoolBillingPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";
  const signInNext = requestedSchoolId
    ? `/school/billing?school=${encodeURIComponent(requestedSchoolId)}`
    : "/school/billing";

  const boot = await bootSchoolPageOrError(requestedSchoolId, signInNext);
  if (!boot) {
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
  const { supabase, loaded } = boot;
  const active = loaded.active;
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

  const billing = await loadSchoolBillingPageData(supabase, active.school.id, {
    ensureSubscription: canManage,
  });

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
      {billing.warnings.length > 0 ? (
        <ul className="mt-4 space-y-2 rounded-xl border border-amber-200/80 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {billing.warnings.map((warning) => (
            <li key={warning} role="status">
              {warning}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-8">
        <SchoolBillingPanel
          schoolId={active.school.id}
          schoolName={schoolBrandName(active.school)}
          canManage={canManage}
          current={billing.current}
          plans={billing.plans}
          requests={billing.requests}
        />
      </div>
    </main>
  );
}

import { Suspense } from "react";

import { authorizeSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import { schoolPlanFeatureBlocked } from "@/features/schools/billing/plan-page-access";
import { bootSchoolPageOrError } from "@/features/schools/boot-page";
import { InventoryWorkspace } from "@/features/schools/console-sections/list-workspaces";
import { SchoolPanelSkeleton, SCHOOL_MAIN_CLASS } from "@/features/schools/ui/school-page-skeletons";

type PageProps = { searchParams: Promise<{ school?: string }> };

export default async function SchoolInventoryPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";
  const signInNext = requestedSchoolId ? `/school/inventory?school=${encodeURIComponent(requestedSchoolId)}` : "/school/inventory";
  const boot = await bootSchoolPageOrError(requestedSchoolId, signInNext);
  if (!boot) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold text-ink">Inventory</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load inventory.
        </p>
      </main>
    );
  }
  const { supabase, user, loaded } = boot;
  if (!loaded.active) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold text-ink">Inventory</h1>
        <p className="mt-4 text-sm text-muted">You need an active school membership to view inventory.</p>
      </main>
    );
  }
  const { active } = loaded;
  try {
    await authorizeSchool(supabase, user.id, active.school.id, "inventory.read");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return (
        <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
          <h1 className="text-2xl font-semibold text-ink">Inventory</h1>
          <p role="alert" className="mt-4 text-sm text-red-700">
            You don&apos;t have access to Inventory for this school.
          </p>
        </main>
      );
    }
    throw error;
  }

  const planBlocked = await schoolPlanFeatureBlocked(supabase, active.school.id, "inventory");
  if (planBlocked) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold text-ink">Inventory</h1>
        <p role="status" className="mt-4 text-sm text-muted">
          {planBlocked}
        </p>
      </main>
    );
  }

  return (
    <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
      <Suspense fallback={<SchoolPanelSkeleton />}>
        <InventoryWorkspace school={active.school} userId={user.id} />
      </Suspense>
    </main>
  );
}

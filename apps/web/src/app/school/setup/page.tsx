import Link from "next/link";
import { redirect } from "next/navigation";

import { PageSectionNav } from "@/components/shell/PageSectionNav";
import { authorizeSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import { bootSchoolPageOrError } from "@/features/schools/boot-page";
import { listSchoolHolidays, type SchoolHolidayRecord } from "@/features/schools/context";
import { loadSchoolPlanLimits } from "@/features/schools/billing/plan-limits.server";
import { planHasModule } from "@/features/schools/billing/plan-limits";
import { schoolSetupSectionsForPlan } from "@/features/schools/billing/plan-settings-sections";
import {
  CompleteSchoolSetupPanel,
  SchoolBrandingPanel,
  SchoolCampusesPanel,
  SchoolLocalePanel,
  SchoolProfilePanel,
} from "@/features/schools/setup/setup-panels";

type PageProps = {
  searchParams: Promise<{ school?: string; setPassword?: string }>;
};

export default async function SchoolSetupPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";
  const signInNext = requestedSchoolId ? `/school/setup?school=${encodeURIComponent(requestedSchoolId)}` : "/school/setup";

  const boot = await bootSchoolPageOrError(requestedSchoolId, signInNext);
  if (!boot) {
    return (
      <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
        <h1 className="font-display text-3xl tracking-tight text-ink">School setup</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load school setup.
        </p>
      </main>
    );
  }
  const { supabase, user, loaded } = boot;
  const promptPassword = params.setPassword === "1" || Boolean(user.user_metadata?.must_set_password);

  if (!loaded.active) {
    return (
      <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
        <h1 className="font-display text-3xl tracking-tight text-ink">School setup</h1>
        <p className="mt-4 text-sm text-muted">You need an active school membership before setup. Accept a school invitation first.</p>
        <p className="mt-6 text-sm">
          <Link href="/auth/accept-school-invite" className="text-ink underline-offset-2 hover:underline">
            Accept school invite
          </Link>
        </p>
      </main>
    );
  }

  const { active } = loaded;

  try {
    await authorizeSchool(supabase, user.id, active.school.id, "school.setup.manage");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      redirect(`/school?school=${active.school.id}`);
    }
    throw error;
  }

  if (!active.needsSetup) {
    redirect(`/school?school=${active.school.id}`);
  }

  let holidays: SchoolHolidayRecord[] = [];
  try {
    holidays = await listSchoolHolidays(supabase, active.school.id);
  } catch {
    holidays = [];
  }

  const hasActiveCampus = active.campuses.some((c) => c.status === "active");
  const planLimits = await loadSchoolPlanLimits(supabase, active.school.id).catch(() => null);
  const setupSections = schoolSetupSectionsForPlan(planLimits);
  const showBranding = planLimits ? planHasModule(planLimits, "settings_branding") : true;
  const showLocale = planLimits ? planHasModule(planLimits, "settings_localization") : true;
  const showCampuses = planLimits ? planHasModule(planLimits, "settings_campuses") : true;
  const requiresActiveCampus = showCampuses;

  return (
    <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
      <p className="text-[0.65rem] font-semibold tracking-[0.2em] text-teal uppercase">School portal</p>
      <h1 className="mt-2 font-display text-4xl tracking-tight text-ink">Setup · {active.school.name}</h1>
      <p className="mt-3 text-muted">Finish profile, branding, locale, and campuses, then mark setup complete to activate this school.</p>
      <p className="mt-2 text-sm text-muted">
        Status: {active.school.status.replaceAll("_", " ")} · Role: {active.membership.role}
      </p>
      {promptPassword ? (
        <p role="status" className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          You entered via an approval link.{" "}
          <Link href="/auth/update-password" className="font-medium underline-offset-2 hover:underline">
            Set a password
          </Link>{" "}
          so you can sign in again later.
        </p>
      ) : null}
      <div className="mt-4 text-sm">
        <Link href={`/school?school=${active.school.id}`} className="text-ink underline-offset-2 hover:underline">
          Back to school home
        </Link>
      </div>

      <PageSectionNav sections={setupSections.map((s) => ({ id: s.id, label: s.label }))} />

      <SchoolProfilePanel school={active.school} canManage={active.canManage} />
      {showBranding ? <SchoolBrandingPanel school={active.school} canManage={active.canManage} /> : null}
      {showLocale ? <SchoolLocalePanel school={active.school} holidays={holidays} canManage={active.canManage} /> : null}
      {showCampuses ? <SchoolCampusesPanel schoolId={active.school.id} campuses={active.campuses} canManage={active.canManage} /> : null}
      <CompleteSchoolSetupPanel
        schoolId={active.school.id}
        canManage={active.canManage}
        needsSetup={active.needsSetup}
        hasActiveCampus={hasActiveCampus}
        requiresActiveCampus={requiresActiveCampus}
      />
    </main>
  );
}

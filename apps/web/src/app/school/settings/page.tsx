import { redirect } from "next/navigation";

import { PageSectionNav } from "@/components/shell/PageSectionNav";
import { SchoolConsoleBreadcrumbs } from "@/components/shell/school-console-breadcrumbs";
import { authorizeSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import { bootSchoolPageOrError } from "@/features/schools/boot-page";
import { schoolUserMessages } from "@/features/schools/ui/user-messages";
import { listSchoolHolidays, type SchoolHolidayRecord } from "@/features/schools/context";
import { SchoolBrandingPanel, SchoolCampusesPanel, SchoolLocalePanel, SchoolProfilePanel } from "@/features/schools/setup/setup-panels";
import { loadSchoolPublicListingDefaults } from "@/features/schools/public-listing/queries";
import { loadSchoolPlanLimits } from "@/features/schools/billing/plan-limits.server";
import { resolveSchoolSettingsSection, schoolSettingsSectionsForPlan } from "@/features/schools/billing/plan-settings-sections";
import { SchoolPublicListingPanel } from "@/features/schools/public-listing/panel";

type PageProps = {
  searchParams: Promise<{ school?: string; section?: string }>;
};

export default async function SchoolSettingsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";
  const sectionParam = params.section?.trim() ?? "profile";
  const signInNext = requestedSchoolId ? `/school/settings?school=${encodeURIComponent(requestedSchoolId)}` : "/school/settings";

  const boot = await bootSchoolPageOrError(requestedSchoolId, signInNext);
  if (!boot) {
    return (
      <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
        <h1 className="font-display text-3xl tracking-tight text-ink">School settings</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load school settings.
        </p>
      </main>
    );
  }
  const { supabase, user, loaded } = boot;

  if (!loaded.active) {
    redirect("/school");
  }

  const { active } = loaded;

  try {
    await authorizeSchool(supabase, user.id, active.school.id, "school.settings.manage");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return (
        <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
          <h1 className="font-display text-3xl tracking-tight text-ink">School settings</h1>
          <p role="alert" className="mt-4 text-sm text-red-700">
            {error.message}
          </p>
        </main>
      );
    }
    throw error;
  }

  if (active.needsSetup && active.canManage) {
    redirect(`/school/setup?school=${active.school.id}`);
  }

  const planLimits = await loadSchoolPlanLimits(supabase, active.school.id).catch(() => null);
  const settingsSections = schoolSettingsSectionsForPlan(planLimits);
  const activeSection = resolveSchoolSettingsSection(sectionParam, planLimits);
  const activeMeta = settingsSections.find((s) => s.id === activeSection) ?? settingsSections[0];

  let holidays: SchoolHolidayRecord[] = [];
  try {
    holidays = await listSchoolHolidays(supabase, active.school.id);
  } catch {
    holidays = [];
  }

  const schoolQuery = `school=${encodeURIComponent(active.school.id)}`;

  let publicListingDefaults = null;
  if (activeSection === "public-listing" && active.canManage) {
    publicListingDefaults = await loadSchoolPublicListingDefaults(supabase, active.school);
  }

  return (
    <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
      <SchoolConsoleBreadcrumbs schoolId={active.school.id} schoolName={active.school.name} segments={[{ label: "Settings" }]} />
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink">Settings</h1>
      <p className="mt-2 text-sm text-muted">Update school profile, branding, locale, and campuses after setup.</p>

      <PageSectionNav
        label="Settings sections"
        variant="pill"
        activeId={activeSection}
        sections={settingsSections.map((s) => ({
          id: s.id,
          label: s.label,
        }))}
        hrefFor={(id) => `/school/settings?${schoolQuery}&section=${id}`}
      />

      <div className="mt-8">
        <h2 className="text-lg font-semibold text-ink">{activeMeta.label}</h2>
        {activeSection === "profile" ? <SchoolProfilePanel school={active.school} canManage={active.canManage} /> : null}
        {activeSection === "branding" ? <SchoolBrandingPanel school={active.school} canManage={active.canManage} /> : null}
        {activeSection === "locale" ? <SchoolLocalePanel school={active.school} holidays={holidays} canManage={active.canManage} /> : null}
        {activeSection === "campuses" ? (
          <SchoolCampusesPanel schoolId={active.school.id} campuses={active.campuses} canManage={active.canManage} />
        ) : null}
        {activeSection === "public-listing" ? (
          active.canManage ? (
            publicListingDefaults ? (
              <SchoolPublicListingPanel defaults={publicListingDefaults} />
            ) : (
              <p className="mt-4 text-sm text-muted">{schoolUserMessages.publicListingUnavailable}</p>
            )
          ) : (
            <p className="mt-4 text-sm text-muted">Publishing your school on the public website isn&apos;t available on your account.</p>
          )
        ) : null}
      </div>
    </main>
  );
}

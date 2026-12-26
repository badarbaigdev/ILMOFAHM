import Link from "next/link";

import { authorizeSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import { schoolPlanFeatureBlocked } from "@/features/schools/billing/plan-page-access";
import { bootSchoolPageOrError } from "@/features/schools/boot-page";
import { SchoolDesignStudioPanel } from "@/features/schools/design-studio/school-design-studio-panel";
import { loadSchoolDesignStudioSettings, schoolBrandForDesignStudio } from "@/features/schools/design-studio/queries";
import { SCHOOL_MAIN_CLASS } from "@/features/schools/ui/school-page-skeletons";

type PageProps = {
  searchParams: Promise<{ school?: string }>;
};

export default async function SchoolDesignStudioPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";
  const signInNext = requestedSchoolId ? `/school/design-studio?school=${encodeURIComponent(requestedSchoolId)}` : "/school/design-studio";

  const boot = await bootSchoolPageOrError(requestedSchoolId, signInNext);
  if (!boot) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold text-ink">Design studio</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load design studio.
        </p>
      </main>
    );
  }

  const { supabase, user, loaded } = boot;

  if (!loaded.active) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold text-ink">Design studio</h1>
        <p className="mt-4 text-sm text-muted">You need an active school membership to use design studio.</p>
      </main>
    );
  }

  const { active } = loaded;

  try {
    await authorizeSchool(supabase, user.id, active.school.id, "school.settings.manage");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return (
        <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
          <h1 className="text-2xl font-semibold text-ink">Design studio</h1>
          <p role="alert" className="mt-4 text-sm text-red-700">
            {error.message}
          </p>
        </main>
      );
    }
    throw error;
  }

  const planBlocked = await schoolPlanFeatureBlocked(supabase, active.school.id, "design_studio");
  if (planBlocked) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="text-2xl font-semibold text-ink">Design studio</h1>
        <p role="status" className="mt-4 text-sm text-muted">
          {planBlocked}
        </p>
        <p className="mt-4 text-sm">
          <Link href={`/school/billing?school=${active.school.id}`} className="text-ink underline-offset-2 hover:underline">
            Plan &amp; billing
          </Link>
        </p>
      </main>
    );
  }

  const settings = await loadSchoolDesignStudioSettings(supabase, active.school.id);
  const brand = schoolBrandForDesignStudio(active.school);

  return (
    <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
      <p className="text-[0.65rem] font-semibold tracking-[0.2em] text-teal uppercase">School</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">Design studio</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Customize certificates, achievement cards, advertisements, pamphlets, and student or teacher ID cards. Choose which branding blocks
        appear—logo, names, contact details, photos, and more—then print from the live preview.
      </p>
      <p className="mt-2 text-xs text-muted">Basic plans use the system ID layout only. Premium and above can save these defaults for your school.</p>

      <SchoolDesignStudioPanel schoolId={active.school.id} initialSettings={settings} brand={brand} canManage={active.canManage} />
    </main>
  );
}

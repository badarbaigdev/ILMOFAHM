import "server-only";

import { Suspense } from "react";

import { supportsSchoolWorkflows } from "@/features/institution/mode";
import { loadSetupGuideProgress } from "@/features/schools/setup-guide/evaluate";
import { loadSchoolSetupGuidePrefs } from "@/features/schools/setup-guide/queries";
import { SchoolSetupGuideHost } from "@/features/schools/setup-guide/setup-guide-host";
import type { SchoolContext } from "@/features/schools/context";
import { getRequestSupabase, getRequestUser } from "@/lib/supabase/request-session";

export async function SchoolSetupGuideLoader({ active }: { active: SchoolContext }) {
  if (!active.canManage || !supportsSchoolWorkflows(active.school.institutionType)) {
    return null;
  }

  const user = await getRequestUser();
  if (!user) {
    return null;
  }

  const supabase = await getRequestSupabase();

  try {
    const [progress, prefs] = await Promise.all([
      loadSetupGuideProgress(supabase, active.school.id, active.school),
      loadSchoolSetupGuidePrefs(supabase, active.school.id, user.id),
    ]);

    return (
      <Suspense fallback={null}>
        <SchoolSetupGuideHost schoolId={active.school.id} progress={progress} prefs={prefs} />
      </Suspense>
    );
  } catch {
    return (
      <p className="sr-only" role="status">
        Setup guide could not be loaded.
      </p>
    );
  }
}

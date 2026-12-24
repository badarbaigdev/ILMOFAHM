import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { ConsoleShell } from "@/components/shell/ConsoleShell";
import { isSchoolManagerRole, type SchoolRole } from "@/features/schools/authorization";
import { loadRequestSchoolContext } from "@/features/schools/cached-context";
import { loadSchoolPlanLimits } from "@/features/schools/billing/plan-limits.server";
import { loadSchoolSubscriptionAccess, type SchoolSubscriptionAccess } from "@/features/schools/billing/subscription-access.server";
import { SchoolTrialExpiredGateShell } from "@/features/schools/billing/school-trial-expired-gate-shell";
import { schoolConsoleNavForProspect, schoolConsoleNavForRole } from "@/features/schools/school-console-nav";
import { isProspectSchoolPath } from "@/features/schools/prospect";
import { signOutAction } from "@/features/auth/actions";
import { schoolBrandLogoUrl, schoolBrandName } from "@/features/schools/branding";
import { SchoolSupportBanner } from "@/features/platform/schools/support-banner";
import { SchoolSetupGuideLoader } from "@/features/schools/setup-guide/setup-guide-loader";
import { listOpenSupportSessionsForOperator } from "@/features/platform/schools/support";
import { getRequestProfileLabel, getRequestSupabase, getRequestUser } from "@/lib/supabase/request-session";
import { getRequestSchoolScopeId, getRequestSchoolSlug } from "@/lib/tenancy/request";

export default async function SchoolLayout({ children }: { children: React.ReactNode }) {
  let userLabel = "School user";
  let userRole = "Member";
  let navRole: SchoolRole = "staff";
  let isProspect = false;
  let brandLabel = "School console";
  let brandLogoUrl: string | null = null;
  let supportBanner: {
    schoolId: string;
    schoolName: string;
    expiresAt: string;
    reason: string;
  } | null = null;
  let activeSchoolForGuide: Awaited<ReturnType<typeof loadRequestSchoolContext>>["active"] = null;
  let planLimits: Awaited<ReturnType<typeof loadSchoolPlanLimits>> | null = null;
  let subscriptionAccess: SchoolSubscriptionAccess | null = null;
  let activeSchoolId: string | null = null;
  let trialGateForManager = false;

  try {
    const user = await getRequestUser();
    if (user) {
      userLabel = (await getRequestProfileLabel(user.id)) || user.email || "School user";

      const supabase = await getRequestSupabase();
      const scopeId = await getRequestSchoolScopeId();
      const slug = (await getRequestSchoolSlug()) ?? "";

      let loaded = await loadRequestSchoolContext(scopeId, slug);

      const sessions = await listOpenSupportSessionsForOperator(supabase, user.id).catch(() => []);
      const open = sessions[0];
      if (open && (!loaded.active || loaded.active.school.id !== open.schoolId)) {
        loaded = await loadRequestSchoolContext(open.schoolId, slug);
      }

      if (loaded.active?.membership.role) {
        userRole = String(loaded.active.membership.role);
        navRole = loaded.active.membership.role;
        isProspect = false;
      } else if (!open) {
        isProspect = true;
        userRole = "Applicant";
        brandLabel = "School onboarding";
      }

      if (loaded.active && !isProspect) {
        activeSchoolForGuide = loaded.active;
        activeSchoolId = loaded.active.school.id;
        const managerForTrial = isSchoolManagerRole(loaded.active.membership.role);
        trialGateForManager = managerForTrial;
        const subscriptionLoaded = await loadSchoolSubscriptionAccess(supabase, loaded.active.school.id, {
          startTrialClock: managerForTrial,
        }).catch(() => null);
        subscriptionAccess = subscriptionLoaded?.access ?? null;
        planLimits = await loadSchoolPlanLimits(supabase, loaded.active.school.id).catch(() => null);
      }

      const school = loaded.active?.school;
      if (school) {
        brandLabel = schoolBrandName({
          name: school.name,
          brandDisplayName: school.brandDisplayName,
        });
        brandLogoUrl = schoolBrandLogoUrl({
          brandLogoUrl: school.brandLogoUrl,
        });
      }

      if (loaded.active?.supportSession) {
        supportBanner = {
          schoolId: loaded.active.school.id,
          schoolName: loaded.active.school.name,
          expiresAt: loaded.active.supportSession.expiresAt,
          reason: loaded.active.supportSession.reason,
        };
        userRole = "Platform support";
        navRole = "admin";
      } else if (open && school) {
        supportBanner = {
          schoolId: open.schoolId,
          schoolName: school.name,
          expiresAt: open.expiresAt,
          reason: open.reason,
        };
        userRole = "Platform support";
        navRole = "admin";
      }
    }
  } catch {
    // Layout still renders; page-level auth will redirect.
  }

  const headerStore = await headers();
  const pathname = headerStore.get("x-pathname")?.trim() || headerStore.get("x-invoke-path")?.trim() || "";
  if (isProspect && pathname && !isProspectSchoolPath(pathname)) {
    redirect("/school");
  }

  const navGroups = isProspect ? schoolConsoleNavForProspect() : schoolConsoleNavForRole(navRole, planLimits);

  return (
    <ConsoleShell
      variant="school"
      navGroups={navGroups}
      userLabel={userLabel}
      userRole={userRole}
      signOutAction={signOutAction}
      brandLabel={brandLabel}
      brandLogoUrl={brandLogoUrl}
      accountHref="/school/account"
      schoolScopeId={supportBanner?.schoolId}
    >
      {supportBanner ? (
        <SchoolSupportBanner
          schoolId={supportBanner.schoolId}
          schoolName={supportBanner.schoolName}
          expiresAt={supportBanner.expiresAt}
          reason={supportBanner.reason}
        />
      ) : null}
      {activeSchoolId && subscriptionAccess && !supportBanner ? (
        <SchoolTrialExpiredGateShell schoolId={activeSchoolId} access={subscriptionAccess} showBlockingModal={trialGateForManager}>
          {children}
        </SchoolTrialExpiredGateShell>
      ) : (
        children
      )}
      {activeSchoolForGuide ? (
        <Suspense fallback={null}>
          <SchoolSetupGuideLoader active={activeSchoolForGuide} />
        </Suspense>
      ) : null}
    </ConsoleShell>
  );
}

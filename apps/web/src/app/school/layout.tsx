import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { ConsoleShell } from "@/components/shell/ConsoleShell";
import type { SchoolRole } from "@/features/schools/authorization";
import {
  schoolConsoleNavForProspect,
  schoolConsoleNavForRole,
} from "@/features/schools/school-console-nav";
import { isProspectSchoolPath } from "@/features/schools/prospect";
import { signOutAction } from "@/features/auth/actions";
import {
  schoolBrandLogoUrl,
  schoolBrandName,
} from "@/features/schools/branding";
import { SchoolSupportBanner } from "@/features/platform/schools/support-banner";
import { loadSchoolContext } from "@/features/schools/context";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export default async function SchoolLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .maybeSingle();
      userLabel =
        (profile?.full_name as string | undefined)?.trim() ||
        user.email ||
        "School user";

      const headerStore = await headers();
      const schoolIdFromQuery =
        headerStore.get("x-school-query-id")?.trim() || undefined;

      const loaded = await loadSchoolContext(
        supabase,
        user.id,
        schoolIdFromQuery,
        undefined,
      ).catch(() => ({ memberships: [], active: null }));

      const { memberships, active } = loaded;

      if (active) {
        isProspect = false;
        navRole = active.membership.role;
        if (active.supportSession) {
          userRole = "Platform support";
          supportBanner = {
            schoolId: active.school.id,
            schoolName: active.school.name,
            expiresAt: active.supportSession.expiresAt,
            reason: active.supportSession.reason,
          };
        } else {
          userRole = String(active.membership.role);
        }
        brandLabel = schoolBrandName({
          name: active.school.name,
          brandDisplayName: active.school.brandDisplayName,
        });
        brandLogoUrl = schoolBrandLogoUrl({
          brandLogoUrl: active.school.brandLogoUrl,
        });
      } else if (memberships.length === 0) {
        isProspect = true;
        userRole = "Applicant";
        brandLabel = "School onboarding";
      } else {
        const first = memberships[0]!;
        isProspect = false;
        navRole = first.role;
        userRole = String(first.role);
        brandLabel = schoolBrandName({
          name: first.school.name,
          brandDisplayName: first.school.brandDisplayName,
        });
        brandLogoUrl = schoolBrandLogoUrl({
          brandLogoUrl: first.school.brandLogoUrl,
        });
      }
    }
  } catch {
    // Layout still renders; page-level auth will redirect.
  }

  const headerStore = await headers();
  const pathname =
    headerStore.get("x-pathname")?.trim() ||
    headerStore.get("x-invoke-path")?.trim() ||
    "";
  if (isProspect && pathname && !isProspectSchoolPath(pathname)) {
    redirect("/school");
  }

  const navGroups = isProspect
    ? schoolConsoleNavForProspect()
    : schoolConsoleNavForRole(navRole);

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
      {children}
    </ConsoleShell>
  );
}

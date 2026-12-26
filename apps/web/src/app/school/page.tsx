import Link from "next/link";
import { redirect } from "next/navigation";

import { SchoolProspectHome } from "@/features/school-applications/school-prospect-home";
import { supportsSchoolWorkflows } from "@/features/institution/mode";
import { isSchoolManagerRole } from "@/features/schools/authorization";
import { bootSchoolPageOrError } from "@/features/schools/boot-page";
import type { DashboardStreamContext } from "@/features/schools/dashboard/dashboard-stream-context";
import { RoleDashboardStreaming } from "@/features/schools/dashboard/role-dashboard-streaming";
import { SchoolDashboardShell } from "@/features/schools/dashboard/school-dashboard-shell";
import { schoolRoleHasPermission } from "@/features/schools/permissions";
import { loadSchoolSubscriptionAccess } from "@/features/schools/billing/subscription-access.server";
import { SchoolTrialCountdownBanner } from "@/features/schools/billing/school-trial-countdown-banner";
import { getRequestSupabase } from "@/lib/supabase/request-session";

type PageProps = {
  searchParams: Promise<{ school?: string; setPassword?: string }>;
};

/**
 * School portal home. Managers with pending setup are sent to /school/setup.
 * Data sections stream in behind Suspense boundaries (see RoleDashboardStreaming).
 */
export default async function SchoolPortalPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";

  const signInNext = requestedSchoolId ? `/school?school=${encodeURIComponent(requestedSchoolId)}` : "/school";

  const boot = await bootSchoolPageOrError(requestedSchoolId, signInNext);
  if (!boot) {
    return (
      <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">School portal</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load your school memberships.
        </p>
      </main>
    );
  }
  const { user, loaded } = boot;
  const promptPassword = params.setPassword === "1" || Boolean(user.user_metadata?.must_set_password);

  if (!loaded.active) {
    const { supabase } = boot;
    const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
    const applicantName =
      (profile?.full_name as string | undefined)?.trim() ||
      (typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name.trim() : "") ||
      null;
    const applicantEmail = (user.email ?? "").trim().toLowerCase();
    if (!applicantEmail) {
      return (
        <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
          <p role="alert" className="text-sm text-red-700">
            Your account has no email address. Sign out and sign in with an email-based account to register a school.
          </p>
        </main>
      );
    }
    return <SchoolProspectHome applicantEmail={applicantEmail} applicantName={applicantName} />;
  }

  const { active, memberships } = loaded;

  if (active.needsSetup && active.canManage) {
    redirect(`/school/setup?school=${active.school.id}`);
  }

  const schoolId = active.school.id;
  const today = new Date().toISOString().slice(0, 10);
  const todayLabel = new Date(`${today}T12:00:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  const role = active.membership.role;

  let trialAccess = null;
  if (active.canManage) {
    try {
      const supabase = await getRequestSupabase();
      const loaded = await loadSchoolSubscriptionAccess(supabase, schoolId, { startTrialClock: true });
      trialAccess = loaded.access;
    } catch {
      trialAccess = null;
    }
  }

  const dashboardCtx: DashboardStreamContext = {
    schoolId,
    userId: user.id,
    role,
    schoolName: active.school.name,
    schoolStatus: active.school.status,
    institutionType: active.school.institutionType,
    today,
    todayLabel,
    canNotifyTeachers: isSchoolManagerRole(role),
    showFinance: schoolRoleHasPermission(role, "fee.read"),
    canManage: active.canManage,
    loadStudents: schoolRoleHasPermission(role, "student.read"),
    loadFees: schoolRoleHasPermission(role, "fee.read"),
    loadAttendance: schoolRoleHasPermission(role, "attendance.read"),
    loadTeachers: schoolRoleHasPermission(role, "teacher.read"),
    loadAbsentPanel: active.canManage && schoolRoleHasPermission(role, "attendance.read") && schoolRoleHasPermission(role, "guardian.read"),
    loadSetupGuide: active.canManage && supportsSchoolWorkflows(active.school.institutionType),
    loadAcademicBanner: active.canManage && supportsSchoolWorkflows(active.school.institutionType),
  };

  return (
    <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
      {promptPassword ? (
        <p role="status" className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          You entered via an invitation link.{" "}
          <Link href="/auth/update-password" className="font-medium underline-offset-2 hover:underline">
            Set a password
          </Link>{" "}
          so you can sign in again later.
        </p>
      ) : null}
      {trialAccess ? <SchoolTrialCountdownBanner schoolId={schoolId} access={trialAccess} /> : null}
      <SchoolDashboardShell>
        <RoleDashboardStreaming ctx={dashboardCtx} school={active.school} />
      </SchoolDashboardShell>

      {memberships.length > 1 ? (
        <section className="mt-4 rounded-2xl border border-line bg-paper-elevated p-5">
          <h2 className="text-sm font-semibold text-ink">Your schools</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {memberships.map((m) => (
              <li key={m.schoolId}>
                <Link
                  href={`/school?school=${m.schoolId}`}
                  className={
                    m.schoolId === schoolId
                      ? "inline-flex rounded-lg bg-teal/10 px-3 py-1.5 text-sm font-medium text-teal no-underline"
                      : "inline-flex rounded-lg border border-line px-3 py-1.5 text-sm text-ink no-underline hover:bg-paper"
                  }
                >
                  {m.school.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}

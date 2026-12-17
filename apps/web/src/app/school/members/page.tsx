import Link from "next/link";
import { Suspense } from "react";

import { authorizeSchool, canSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import { bootSchoolPageOrError } from "@/features/schools/boot-page";
import { MembersMainWorkspace, MembersStaffOpsFallback, MembersStaffOpsWorkspace } from "@/features/schools/console-sections/heavy-workspaces";
import { SchoolDataTableSkeleton, SCHOOL_MAIN_CLASS } from "@/features/schools/ui/school-page-skeletons";

type PageProps = {
  searchParams: Promise<{ school?: string }>;
};

export default async function SchoolMembersPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";
  const signInNext = requestedSchoolId ? `/school/members?school=${encodeURIComponent(requestedSchoolId)}` : "/school/members";

  const boot = await bootSchoolPageOrError(requestedSchoolId, signInNext);
  if (!boot) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="font-display text-3xl tracking-tight text-ink">Members</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load school memberships.
        </p>
      </main>
    );
  }
  const { supabase, user, loaded } = boot;

  if (!loaded.active) {
    return (
      <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
        <h1 className="font-display text-3xl tracking-tight text-ink">Members</h1>
        <p className="mt-4 text-sm text-muted">You need an active school membership to manage people.</p>
        <p className="mt-6 text-sm">
          <Link href="/auth/accept-school-invite" className="text-ink underline-offset-2 hover:underline">
            Accept a school invite
          </Link>
        </p>
      </main>
    );
  }

  const { active } = loaded;

  try {
    await authorizeSchool(supabase, user.id, active.school.id, "membership.read");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return (
        <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
          <h1 className="font-display text-3xl tracking-tight text-ink">Members</h1>
          <p role="alert" className="mt-4 text-sm text-red-700">
            {error.message}
          </p>
          <p className="mt-6 text-sm">
            <Link href={`/school?school=${active.school.id}`} className="text-ink underline-offset-2 hover:underline">
              Back to school home
            </Link>
          </p>
        </main>
      );
    }
    throw error;
  }

  const [canInvite, canManageStatus, canManageRole, canManageClassAssignments] = await Promise.all([
    canSchool(supabase, user.id, active.school.id, "membership.invite"),
    canSchool(supabase, user.id, active.school.id, "membership.manage_status"),
    canSchool(supabase, user.id, active.school.id, "membership.manage_role"),
    canSchool(supabase, user.id, active.school.id, "class_assignment.manage"),
  ]);

  return (
    <main id="main-content" tabIndex={-1} className={SCHOOL_MAIN_CLASS}>
      <p className="text-[0.65rem] font-semibold tracking-[0.2em] text-teal uppercase">School portal</p>
      <h1 className="mt-2 font-display text-4xl tracking-tight text-ink">Members · {active.school.name}</h1>
      <p className="mt-3 text-muted">
        Invite staff, change roles, and suspend or revoke access. Authorization is enforced on the server for every action.
      </p>
      <p className="mt-4 text-sm">
        <Link href={`/school?school=${active.school.id}`} className="text-ink underline-offset-2 hover:underline">
          Back to school home
        </Link>
      </p>

      <Suspense fallback={<SchoolDataTableSkeleton rows={8} />}>
        <MembersMainWorkspace
          schoolId={active.school.id}
          schoolName={active.school.name}
          userId={user.id}
          canInvite={canInvite}
          canManageStatus={canManageStatus}
          canManageRole={canManageRole}
          canManageClassAssignments={canManageClassAssignments}
        />
      </Suspense>

      {canManageStatus ? (
        <Suspense fallback={<MembersStaffOpsFallback />}>
          <MembersStaffOpsWorkspace schoolId={active.school.id} />
        </Suspense>
      ) : null}
    </main>
  );
}

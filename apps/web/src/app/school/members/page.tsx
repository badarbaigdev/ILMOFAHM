import Link from "next/link";
import { redirect } from "next/navigation";

import {
  authorizeSchool,
  canSchool,
  isSchoolAuthorizationError,
} from "@/features/schools/authorization";
import { loadSchoolContext } from "@/features/schools/context";
import { listSchoolSections } from "@/features/schools/academic/queries";
import { SchoolMembersPanel } from "@/features/schools/members/members-panel";
import {
  listPendingSchoolInvitations,
  listSchoolMembers,
} from "@/features/schools/members/queries";
import {
  listSchoolPasswordRecoveryRequests,
  listSchoolStaffAuditEvents,
} from "@/features/schools/members/staff-ops-queries";
import {
  SchoolPasswordRecoveryPanel,
  SchoolStaffActivityPanel,
} from "@/features/schools/members/staff-ops-panels";
import { listTeacherSectionAssignments } from "@/features/schools/teacher-assignments/queries";
import { getRequestSchoolSlug } from "@/lib/tenancy/request";
import { createServerSupabaseClient } from "@/lib/supabase/server";

type PageProps = {
  searchParams: Promise<{ school?: string }>;
};

export default async function SchoolMembersPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";
  const hostSchoolSlug = await getRequestSchoolSlug();
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const next = requestedSchoolId
      ? `/school/members?school=${encodeURIComponent(requestedSchoolId)}`
      : "/school/members";
    redirect(`/auth/sign-in?next=${encodeURIComponent(next)}`);
  }

  let loaded;
  try {
    loaded = await loadSchoolContext(
      supabase,
      user.id,
      requestedSchoolId,
      hostSchoolSlug ?? undefined,
    );
  } catch {
    return (
      <main
        id="main-content"
        tabIndex={-1}
        className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5"
      >
        <h1 className="font-display text-3xl tracking-tight text-ink">
          Members
        </h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load school memberships.
        </p>
      </main>
    );
  }

  if (!loaded.active) {
    return (
      <main
        id="main-content"
        tabIndex={-1}
        className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5"
      >
        <h1 className="font-display text-3xl tracking-tight text-ink">
          Members
        </h1>
        <p className="mt-4 text-sm text-muted">
          You need an active school membership to manage people.
        </p>
        <p className="mt-6 text-sm">
          <Link
            href="/auth/accept-school-invite"
            className="text-ink underline-offset-2 hover:underline"
          >
            Accept a school invite
          </Link>
        </p>
      </main>
    );
  }

  const { active } = loaded;

  try {
    await authorizeSchool(
      supabase,
      user.id,
      active.school.id,
      "membership.read",
    );
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return (
        <main
          id="main-content"
          tabIndex={-1}
          className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5"
        >
          <h1 className="font-display text-3xl tracking-tight text-ink">
            Members
          </h1>
          <p role="alert" className="mt-4 text-sm text-red-700">
            {error.message}
          </p>
          <p className="mt-6 text-sm">
            <Link
              href={`/school?school=${active.school.id}`}
              className="text-ink underline-offset-2 hover:underline"
            >
              Back to school home
            </Link>
          </p>
        </main>
      );
    }
    throw error;
  }

  let members;
  let invitations;
  try {
    [members, invitations] = await Promise.all([
      listSchoolMembers(supabase, active.school.id),
      listPendingSchoolInvitations(supabase, active.school.id),
    ]);
  } catch {
    return (
      <main
        id="main-content"
        tabIndex={-1}
        className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5"
      >
        <h1 className="font-display text-3xl tracking-tight text-ink">
          Members
        </h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load members or invitations.
        </p>
      </main>
    );
  }

  const [canInvite, canManageStatus, canManageRole, canManageClassAssignments] =
    await Promise.all([
      canSchool(supabase, user.id, active.school.id, "membership.invite"),
      canSchool(
        supabase,
        user.id,
        active.school.id,
        "membership.manage_status",
      ),
      canSchool(supabase, user.id, active.school.id, "membership.manage_role"),
      canSchool(supabase, user.id, active.school.id, "class_assignment.manage"),
    ]);

  let sections: Awaited<ReturnType<typeof listSchoolSections>> = [];
  let teacherAssignments: Awaited<
    ReturnType<typeof listTeacherSectionAssignments>
  > = [];
  if (canManageClassAssignments) {
    try {
      [sections, teacherAssignments] = await Promise.all([
        listSchoolSections(supabase, active.school.id),
        listTeacherSectionAssignments(supabase, active.school.id),
      ]);
    } catch {
      // Panel still renders without assignment editor data.
    }
  }

  let staffAuditEvents: Awaited<ReturnType<typeof listSchoolStaffAuditEvents>> =
    [];
  let passwordRecoveryRequests: Awaited<
    ReturnType<typeof listSchoolPasswordRecoveryRequests>
  > = [];
  if (canManageStatus) {
    try {
      [staffAuditEvents, passwordRecoveryRequests] = await Promise.all([
        listSchoolStaffAuditEvents(supabase, active.school.id),
        listSchoolPasswordRecoveryRequests(supabase, active.school.id),
      ]);
    } catch {
      // Manager panels omitted when staff ops data fails to load.
    }
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5"
    >
      <p className="text-[0.65rem] font-semibold tracking-[0.2em] text-teal uppercase">
        School portal
      </p>
      <h1 className="mt-2 font-display text-4xl tracking-tight text-ink">
        Members · {active.school.name}
      </h1>
      <p className="mt-3 text-muted">
        Invite staff, change roles, and suspend or revoke access. Authorization
        is enforced on the server for every action.
      </p>
      <p className="mt-4 text-sm">
        <Link
          href={`/school?school=${active.school.id}`}
          className="text-ink underline-offset-2 hover:underline"
        >
          Back to school home
        </Link>
      </p>

      <div className="mt-8">
        <SchoolMembersPanel
          schoolId={active.school.id}
          schoolName={active.school.name}
          canInvite={canInvite}
          canManageStatus={canManageStatus}
          canManageRole={canManageRole}
          canManageClassAssignments={canManageClassAssignments}
          currentUserId={user.id}
          members={members}
          invitations={invitations}
          sections={sections}
          teacherAssignments={teacherAssignments}
        />
      </div>

      {canManageStatus ? (
        <div className="mt-12 space-y-10">
          <section>
            <h2 className="font-display text-2xl tracking-tight text-ink">
              Password recovery requests
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-muted">
              Requests submitted by principals for platform-operated password
              resets. Status updates appear here; passwords are never shown in
              the school portal.
            </p>
            <div className="mt-4">
              <SchoolPasswordRecoveryPanel
                requests={passwordRecoveryRequests}
              />
            </div>
          </section>
          <section>
            <h2 className="font-display text-2xl tracking-tight text-ink">
              Staff activity
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-muted">
              Recent membership, class assignment, and password recovery audit
              events for this school.
            </p>
            <div className="mt-4">
              <SchoolStaffActivityPanel events={staffAuditEvents} />
            </div>
          </section>
        </div>
      ) : null}
    </main>
  );
}

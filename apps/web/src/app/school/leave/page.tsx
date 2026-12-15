import { SchoolConsoleBreadcrumbs } from "@/components/shell/school-console-breadcrumbs";
import {
  authorizeSchool,
  canSchool,
  isSchoolAuthorizationError,
} from "@/features/schools/authorization";
import { bootSchoolPageOrError } from "@/features/schools/boot-page";
import { SchoolLeavePanel } from "@/features/schools/leave/leave-panel";
import { listSchoolStaffLeaveRequests } from "@/features/schools/leave/queries";
import { schoolUserMessages } from "@/features/schools/ui/user-messages";

type PageProps = {
  searchParams: Promise<{ school?: string }>;
};

export default async function SchoolLeavePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";
  const signInNext = requestedSchoolId
    ? `/school/leave?school=${encodeURIComponent(requestedSchoolId)}`
    : "/school/leave";

  const boot = await bootSchoolPageOrError(requestedSchoolId, signInNext);
  if (!boot) {
    return (
      <main
        id="main-content"
        tabIndex={-1}
        className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5"
      >
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Leave
        </h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load leave.
        </p>
      </main>
    );
  }

  const { supabase, user, loaded } = boot;
  if (!loaded.active) {
    return (
      <main
        id="main-content"
        tabIndex={-1}
        className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5"
      >
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Leave
        </h1>
        <p className="mt-4 text-sm text-muted">
          You need an active school membership to view leave.
        </p>
      </main>
    );
  }

  const { active } = loaded;

  try {
    await authorizeSchool(supabase, user.id, active.school.id, "leave.read");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return (
        <main
          id="main-content"
          tabIndex={-1}
          className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5"
        >
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Leave
          </h1>
          <p role="alert" className="mt-4 text-sm text-red-700">
            You do not have permission to view leave for this school.
          </p>
        </main>
      );
    }
    throw error;
  }

  const canApply = await canSchool(
    supabase,
    user.id,
    active.school.id,
    "leave.apply",
  );
  const canReview = await canSchool(
    supabase,
    user.id,
    active.school.id,
    "leave.review",
  );

  let requests;
  try {
    requests = await listSchoolStaffLeaveRequests(supabase, active.school.id);
  } catch {
    return (
      <main
        id="main-content"
        tabIndex={-1}
        className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5"
      >
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Leave
        </h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          {schoolUserMessages.leaveLoadFailed}
        </p>
      </main>
    );
  }

  let currentMembershipId: string | null = null;
  if (
    active.membership.role === "teacher" ||
    active.membership.role === "staff"
  ) {
    const { data } = await supabase
      .from("school_memberships")
      .select("id")
      .eq("school_id", active.school.id)
      .eq("user_id", user.id)
      .eq("status", "active")
      .maybeSingle();
    currentMembershipId = data?.id ?? null;
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5"
    >
      <SchoolConsoleBreadcrumbs
        schoolId={active.school.id}
        schoolName={active.school.name}
        segments={[{ label: "Leave" }]}
      />
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Leave</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Teachers and staff can request leave; school administrators approve or
        reject requests.
      </p>
      <div className="mt-8">
        <SchoolLeavePanel
          schoolId={active.school.id}
          requests={requests}
          currentMembershipId={currentMembershipId}
          canApply={canApply}
          canReview={canReview}
        />
      </div>
    </main>
  );
}

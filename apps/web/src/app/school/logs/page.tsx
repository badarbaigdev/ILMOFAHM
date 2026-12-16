import Link from "next/link";

import { authorizeSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import { bootSchoolPageOrError } from "@/features/schools/boot-page";
import { SchoolActivityLogPanel } from "@/features/schools/logs/activity-log-panel";
import { listSchoolActivityLogs } from "@/features/schools/logs/queries";

type PageProps = {
  searchParams: Promise<{ school?: string }>;
};

export default async function SchoolLogsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requestedSchoolId = params.school?.trim() ?? "";
  const signInNext = requestedSchoolId ? `/school/logs?school=${encodeURIComponent(requestedSchoolId)}` : "/school/logs";

  const boot = await bootSchoolPageOrError(requestedSchoolId, signInNext);
  if (!boot) {
    return (
      <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Activity</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load logs.
        </p>
      </main>
    );
  }
  const { supabase, user, loaded } = boot;

  if (!loaded.active) {
    return (
      <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Activity</h1>
        <p className="mt-4 text-sm text-muted">You need an active school membership to view logs.</p>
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
    await authorizeSchool(supabase, user.id, active.school.id, "school.log.read");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return (
        <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Activity</h1>
          <p role="alert" className="mt-4 text-sm text-red-700">
            You don&apos;t have access to Activity for this school.
          </p>
        </main>
      );
    }
    throw error;
  }

  let entries: Awaited<ReturnType<typeof listSchoolActivityLogs>> = [];
  try {
    entries = await listSchoolActivityLogs(supabase, active.school.id);
  } catch {
    return (
      <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Activity</h1>
        <p role="alert" className="mt-4 text-sm text-red-700">
          Could not load school activity.
        </p>
      </main>
    );
  }

  return (
    <main id="main-content" tabIndex={-1} className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5">
      <header>
        <p className="text-[0.65rem] font-semibold tracking-[0.2em] text-teal uppercase">School</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">Activity</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          A running list of what happened at your school — attendance handed in, reminders sent, and other updates.
        </p>
      </header>

      <section aria-labelledby="logs-heading" className="mt-8">
        <h2 id="logs-heading" className="sr-only">
          Activity entries
        </h2>
        <SchoolActivityLogPanel entries={entries} />
      </section>
    </main>
  );
}

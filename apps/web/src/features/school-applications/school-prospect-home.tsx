import Link from "next/link";

import { RegisterSchoolForm } from "@/components/marketing/RegisterSchoolForm";

type SchoolProspectHomeProps = {
  applicantEmail: string;
  applicantName: string | null;
};

/**
 * School portal home for signed-in users without an active membership.
 * Uses the same server action as the public register-school page.
 */
export function SchoolProspectHome({
  applicantEmail,
  applicantName,
}: SchoolProspectHomeProps) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5"
    >
      <p className="text-[0.65rem] font-semibold tracking-[0.2em] text-teal uppercase">
        School onboarding
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
        Register your institution
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
        Submit your school for platform review. After approval we provision your
        workspace and send an activation link.
      </p>

      <div className="mt-8 max-w-3xl rounded-lg border border-line bg-paper-elevated p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-ink">School application</h2>
        <p className="mt-1 text-sm text-muted">
          The same request as the public registration page — operators review it
          in the platform console.
        </p>
        <div className="mt-6">
          <RegisterSchoolForm
            panel
            lockedApplicantEmail={applicantEmail}
            defaultApplicantName={applicantName ?? undefined}
          />
        </div>
      </div>

      <p className="mt-6 text-sm text-muted">
        Already approved and have an activation link?{" "}
        <Link
          href="/auth/accept-school-invite"
          className="font-medium text-ink underline-offset-2 hover:underline"
        >
          Open your school invite
        </Link>
        .
      </p>
    </main>
  );
}

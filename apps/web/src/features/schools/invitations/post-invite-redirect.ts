import {
  isSchoolManagerRole,
  type SchoolRole,
} from "@/features/schools/authorization";

export type PostInviteRedirectInput = {
  schoolId: string;
  role: string;
  schoolStatus: string;
  setupCompletedAt: string | null;
  mustSetPassword?: boolean;
};

/**
 * Where to send someone immediately after accepting or activating a school invite.
 * Managers with incomplete school setup go to the setup wizard; everyone else
 * lands on the role-aware school home.
 */
export function buildPostSchoolInviteRedirect({
  schoolId,
  role,
  schoolStatus,
  setupCompletedAt,
  mustSetPassword = false,
}: PostInviteRedirectInput): string {
  const params = new URLSearchParams({ school: schoolId });
  if (mustSetPassword) {
    params.set("setPassword", "1");
  }

  const schoolRole = role as SchoolRole;
  const needsSetup =
    schoolStatus === "pending_setup" || setupCompletedAt == null;

  if (isSchoolManagerRole(schoolRole) && needsSetup) {
    return `/school/setup?${params.toString()}`;
  }

  return `/school?${params.toString()}`;
}

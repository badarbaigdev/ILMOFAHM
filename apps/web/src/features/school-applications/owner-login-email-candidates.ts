import type { InstitutionType } from "@/features/institution/mode";
import {
  formatSchoolOwnerLoginEmail,
  type OwnerLoginEmailLabel,
} from "@/features/school-applications/provision-slug";

export const OWNER_LOGIN_EMAIL_LABELS: readonly OwnerLoginEmailLabel[] = [
  "school",
  "academy",
  "campus",
  "institute",
] as const;

export type OwnerLoginEmailCandidate = {
  label: OwnerLoginEmailLabel;
  email: string;
  title: string;
  description: string;
  recommended: boolean;
};

const CANDIDATE_COPY: Record<
  OwnerLoginEmailLabel,
  { title: string; description: string }
> = {
  school: {
    title: "School",
    description: "Default for K–12 and general school tenants.",
  },
  academy: {
    title: "Academy",
    description: "Training centres, academies, and coaching institutes.",
  },
  campus: {
    title: "Campus",
    description: "Campus-first branding or multi-campus groups.",
  },
  institute: {
    title: "Institute",
    description: "Colleges, institutes, and higher-ed style tenants.",
  },
};

export function recommendedOwnerLoginLabel(
  institutionType: InstitutionType,
): OwnerLoginEmailLabel {
  if (institutionType === "academy") return "academy";
  if (institutionType === "both") return "school";
  return "school";
}

/** System-generated principal / admin sign-in addresses for the chosen slug. */
export function listOwnerLoginEmailCandidates(
  slug: string,
  institutionType: InstitutionType,
): OwnerLoginEmailCandidate[] {
  const normalized = slug.trim().toLowerCase();
  const recommended = recommendedOwnerLoginLabel(institutionType);

  return OWNER_LOGIN_EMAIL_LABELS.map((label) => ({
    label,
    email: formatSchoolOwnerLoginEmail(normalized, label),
    title: CANDIDATE_COPY[label].title,
    description: CANDIDATE_COPY[label].description,
    recommended: label === recommended,
  }));
}

/** Shown in the approve dialog before the real activation token exists. */
export const OWNER_ACTIVATION_URL_PLACEHOLDER =
  "https://ilmofahm.com/auth/accept-school-invite?token=(issued after approval)";

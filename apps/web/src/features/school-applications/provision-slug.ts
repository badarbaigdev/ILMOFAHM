import type { InstitutionType } from "@/features/institution/mode";
import { slugifyOrganizationName } from "@/features/platform/onboarding/slug";
import { isValidSchoolSlug } from "@/lib/tenancy/host";

export const SCHOOL_OWNER_LOGIN_EMAIL_DOMAIN = "ilmofahm.com";

/** Local-part label before @ilmofahm.com (e.g. allied.academy@…). */
export type OwnerLoginEmailLabel = "school" | "academy";

export function ownerLoginEmailLabelForInstitution(
  institutionType: InstitutionType | string,
): OwnerLoginEmailLabel {
  return String(institutionType).toLowerCase() === "academy"
    ? "academy"
    : "school";
}

export function slugifySchoolProvisionName(name: string): string {
  return slugifyOrganizationName(name);
}

export function isValidSchoolProvisionSlug(slug: string): boolean {
  return isValidSchoolSlug(slug.trim().toLowerCase());
}

export function formatSchoolOwnerLoginEmail(
  slug: string,
  institutionTypeOrLabel:
    InstitutionType | OwnerLoginEmailLabel | string = "school",
): string {
  const normalized = slug.trim().toLowerCase();
  const label =
    institutionTypeOrLabel === "school" || institutionTypeOrLabel === "academy"
      ? institutionTypeOrLabel
      : ownerLoginEmailLabelForInstitution(institutionTypeOrLabel);
  return `${normalized}.${label}@${SCHOOL_OWNER_LOGIN_EMAIL_DOMAIN}`;
}

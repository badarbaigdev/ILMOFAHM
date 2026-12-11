import { slugifyOrganizationName } from "@/features/platform/onboarding/slug";
import { isValidSchoolSlug } from "@/lib/tenancy/host";

export const SCHOOL_OWNER_LOGIN_EMAIL_DOMAIN = "ilmofahm.com";

export function slugifySchoolProvisionName(name: string): string {
  return slugifyOrganizationName(name);
}

export function isValidSchoolProvisionSlug(slug: string): boolean {
  return isValidSchoolSlug(slug.trim().toLowerCase());
}

export function formatSchoolOwnerLoginEmail(slug: string): string {
  const normalized = slug.trim().toLowerCase();
  return `${normalized}.school@${SCHOOL_OWNER_LOGIN_EMAIL_DOMAIN}`;
}

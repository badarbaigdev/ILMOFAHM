import type { PlanModuleKey } from "@/features/billing/plan-catalog";

import { planHasModule, type ResolvedPlanLimits } from "./plan-limits";

export const SCHOOL_SETTINGS_SECTION_DEFS = [
  { id: "profile", label: "General", planModule: "settings_profile" as PlanModuleKey },
  { id: "branding", label: "Customize", planModule: "settings_branding" as PlanModuleKey },
  { id: "locale", label: "Localization", planModule: "settings_localization" as PlanModuleKey },
  { id: "campuses", label: "Campuses", planModule: "settings_campuses" as PlanModuleKey },
  { id: "public-listing", label: "Public listing", planModule: null },
] as const;

export type SchoolSettingsSectionId = (typeof SCHOOL_SETTINGS_SECTION_DEFS)[number]["id"];

export function schoolSettingsSectionsForPlan(limits: ResolvedPlanLimits | null) {
  return SCHOOL_SETTINGS_SECTION_DEFS.filter((section) => {
    if (!section.planModule) return true;
    if (!limits) return true;
    return planHasModule(limits, section.planModule);
  });
}

export function resolveSchoolSettingsSection(sectionParam: string, limits: ResolvedPlanLimits | null): SchoolSettingsSectionId {
  const allowed = schoolSettingsSectionsForPlan(limits);
  const match = allowed.find((s) => s.id === sectionParam);
  return (match?.id ?? allowed[0]?.id ?? "profile") as SchoolSettingsSectionId;
}

export const SCHOOL_SETUP_SECTION_DEFS = [
  { id: "school-profile-heading", label: "Profile", planModule: "settings_profile" as PlanModuleKey },
  { id: "school-branding-heading", label: "Branding", planModule: "settings_branding" as PlanModuleKey },
  { id: "school-locale-heading", label: "Locale", planModule: "settings_localization" as PlanModuleKey },
  { id: "school-campuses-heading", label: "Campuses", planModule: "settings_campuses" as PlanModuleKey },
  { id: "complete-setup-heading", label: "Complete", planModule: null },
] as const;

export function schoolSetupSectionsForPlan(limits: ResolvedPlanLimits | null) {
  return SCHOOL_SETUP_SECTION_DEFS.filter((section) => {
    if (!section.planModule) return true;
    if (!limits) return true;
    return planHasModule(limits, section.planModule);
  });
}

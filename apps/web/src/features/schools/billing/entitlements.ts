import { PLAN_CATALOG, type PlanModuleKey } from "@/features/billing/plan-catalog";

export const PLAN_MODULE_LABELS: Record<PlanModuleKey, string> = {
  students: "Students",
  teachers: "Teachers",
  guardians: "Guardians",
  members: "Staff & roles",
  classes: "Classes",
  timetable: "Timetable",
  attendance: "Attendance",
  exams: "Exams",
  fees: "Fees",
  inventory: "Inventory",
  branding: "School branding",
  multi_campus: "Multi-campus",
  offline_attendance_drafts: "Offline attendance drafts",
  priority_support: "Priority support",
  named_operator: "Named operator contact",
  design_studio: "Design studio (print & ID layouts)",
  bulk_management: "Bulk import & management",
  activity_logs: "Activity logs",
  settings_profile: "School profile settings",
  settings_branding: "Branding customization",
  settings_campuses: "Campus management",
  settings_localization: "Localization & calendar",
};

export const PLAN_MODULE_ORDER: PlanModuleKey[] = [
  "students",
  "teachers",
  "guardians",
  "members",
  "classes",
  "timetable",
  "attendance",
  "exams",
  "fees",
  "inventory",
  "branding",
  "multi_campus",
  "offline_attendance_drafts",
  "priority_support",
  "named_operator",
  "design_studio",
  "bulk_management",
  "activity_logs",
  "settings_profile",
  "settings_branding",
  "settings_campuses",
  "settings_localization",
];

export function defaultCustomModuleSelection(): Record<PlanModuleKey, boolean> {
  const custom = PLAN_CATALOG.find((p) => p.id === "custom");
  const modules = { ...(custom?.entitlements.modules ?? {}) };
  const out = {} as Record<PlanModuleKey, boolean>;
  for (const key of PLAN_MODULE_ORDER) {
    out[key] = Boolean(modules[key]);
  }
  return out;
}

export function parseCustomModulesFormData(formData: FormData): Record<PlanModuleKey, boolean> {
  const selected = new Set(formData.getAll("custom_module").map(String));
  const modules = {} as Record<PlanModuleKey, boolean>;
  for (const key of PLAN_MODULE_ORDER) {
    modules[key] = selected.has(key);
  }
  return modules;
}

export function mergePlanEntitlements(base: Record<string, unknown>, overrides: Record<string, unknown> | null | undefined): Record<string, unknown> {
  if (!overrides || Object.keys(overrides).length === 0) {
    return base;
  }
  const merged = { ...base };
  if (overrides.modules && typeof overrides.modules === "object" && !Array.isArray(overrides.modules)) {
    const baseModules =
      base.modules && typeof base.modules === "object" && !Array.isArray(base.modules) ? (base.modules as Record<string, boolean>) : {};
    merged.modules = {
      ...baseModules,
      ...(overrides.modules as Record<string, boolean>),
    };
  }
  for (const [key, value] of Object.entries(overrides)) {
    if (key !== "modules" && value !== undefined) {
      merged[key] = value;
    }
  }
  return merged;
}

export function formatModuleEntitlementLines(ent: Record<string, unknown>): string[] {
  const modules = ent.modules;
  if (!modules || typeof modules !== "object" || Array.isArray(modules)) {
    return [];
  }
  return PLAN_MODULE_ORDER.filter((key) => (modules as Record<string, boolean>)[key]).map((key) => PLAN_MODULE_LABELS[key]);
}

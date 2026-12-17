export function marketingLeadApplicationId(payload: Record<string, unknown>): string | null {
  const raw = payload.school_application_id;
  return typeof raw === "string" && raw.trim().length > 0 ? raw.trim() : null;
}

export function marketingLeadProvisionedSchoolId(payload: Record<string, unknown>): string | null {
  const raw = payload.provisioned_school_id;
  return typeof raw === "string" && raw.trim().length > 0 ? raw.trim() : null;
}

export function marketingLeadInstitutionType(payload: Record<string, unknown>): "school" | "academy" | "both" {
  const raw = String(payload.institutionType ?? payload.institution_type ?? "school").toLowerCase();
  if (raw === "academy" || raw === "both") {
    return raw;
  }
  return "school";
}

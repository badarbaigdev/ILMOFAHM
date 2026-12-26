"use server";

import { validateContactForm, type ContactFormValues } from "@/features/marketing/validate";
import { submitMarketingLead } from "@/features/marketing-inbound/actions";
import type { SubmitMarketingLeadState } from "@/features/marketing-inbound/types";
import { initialSubmitMarketingLeadState } from "@/features/marketing-inbound/types";
import { authorizeSchool, isSchoolAuthorizationError } from "@/features/schools/authorization";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function submitSchoolTrialSupportFromForm(_prev: SubmitMarketingLeadState, formData: FormData): Promise<SubmitMarketingLeadState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  if (!isUuid(schoolId)) {
    return { ...initialSubmitMarketingLeadState, error: "School is required." };
  }

  const values: ContactFormValues = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    subject: String(formData.get("subject") ?? ""),
    message: String(formData.get("message") ?? ""),
  };
  const errors = validateContactForm(values);
  if (Object.keys(errors).length > 0) {
    return {
      ...initialSubmitMarketingLeadState,
      fieldErrors: errors,
      error: "Please correct the highlighted fields.",
    };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ...initialSubmitMarketingLeadState, error: "Sign in is required." };
  }

  try {
    await authorizeSchool(supabase, user.id, schoolId, "school.settings.manage");
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { ...initialSubmitMarketingLeadState, error: error.message };
    }
    throw error;
  }

  const honeypot = String(formData.get("website") ?? "");
  return submitMarketingLead({
    kind: "contact",
    contactName: values.name,
    contactEmail: values.email,
    subject: values.subject || "Trial / billing support",
    message: `[School ${schoolId}]\n\n${values.message}`,
    sourcePath: "/school",
    honeypot,
  });
}

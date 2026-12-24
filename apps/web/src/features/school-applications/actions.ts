"use server";

import { headers } from "next/headers";

import { buildRegistrationRateLimitKey, checkRateLimit } from "@/features/school-applications/rate-limit";
import type { SubmitSchoolApplicationState } from "@/features/school-applications/types";
import { initialSubmitSchoolApplicationState } from "@/features/school-applications/types";
import { schoolApplicationFromFormData, validateSchoolApplicationInput } from "@/features/school-applications/validate";
import { isEnvValidationError } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { applySubmitDiagnostics, mapEnvSubmitError, mapSupabaseSubmitError, mapUnknownSubmitError } from "@/lib/supabase/submit-error";

export type { SubmitSchoolApplicationState };

function clientIpFromHeaders(headerStore: Headers): string | null {
  const forwarded = headerStore.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headerStore.get("x-real-ip");
}

/**
 * Public school registration. Creates a pending school_applications row.
 * Does not create a school tenant. Privileged columns are forced pending/null
 * by database triggers for non-operators.
 */
export async function submitSchoolApplicationAction(_prev: SubmitSchoolApplicationState, formData: FormData): Promise<SubmitSchoolApplicationState> {
  const raw = schoolApplicationFromFormData(formData);
  const validated = validateSchoolApplicationInput(raw);

  if (!validated.ok) {
    return {
      ...initialSubmitSchoolApplicationState,
      error: validated.error,
      fieldErrors: validated.fieldErrors,
    };
  }

  try {
    const headerStore = await headers();
    const rateKey = buildRegistrationRateLimitKey({
      ip: clientIpFromHeaders(headerStore),
      email: validated.value.applicantEmail,
    });
    const rate = checkRateLimit(rateKey);
    if (!rate.allowed) {
      return {
        ...initialSubmitSchoolApplicationState,
        error: `Too many submissions. Please wait about ${rate.retryAfterSeconds} seconds and try again.`,
        errorCode: "rate_limit",
        fieldErrors: {},
      };
    }

    const supabase = await createServerSupabaseClient();

    const { error } = await supabase.from("school_applications").insert({
      school_name: validated.value.schoolName,
      applicant_name: validated.value.applicantName,
      applicant_email: validated.value.applicantEmail,
      phone: validated.value.phone,
      city: validated.value.city,
      country_code: validated.value.countryCode,
      institution_type: validated.value.institutionType,
      requested_plan_id: validated.value.requestedPlanId,
      message: validated.value.message,
      status: "pending",
    });

    if (error) {
      const mapped = mapSupabaseSubmitError(error, "school_application_insert");
      return applySubmitDiagnostics(
        {
          ...initialSubmitSchoolApplicationState,
          error: mapped.userMessage,
          fieldErrors: {},
        },
        mapped,
      );
    }

    return {
      ...initialSubmitSchoolApplicationState,
      success: {
        contactName: validated.value.applicantName,
        schoolName: validated.value.schoolName,
        kind: "school_registration",
      },
      fieldErrors: {},
    };
  } catch (error) {
    if (isEnvValidationError(error)) {
      const mapped = mapEnvSubmitError(error.missing);
      return applySubmitDiagnostics(
        {
          ...initialSubmitSchoolApplicationState,
          error: mapped.userMessage,
          fieldErrors: {},
        },
        mapped,
      );
    }
    const mapped = mapUnknownSubmitError();
    return applySubmitDiagnostics(
      {
        ...initialSubmitSchoolApplicationState,
        error: mapped.userMessage,
        fieldErrors: {},
      },
      mapped,
    );
  }
}

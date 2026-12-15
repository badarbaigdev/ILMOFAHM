"use server";

import { revalidatePath } from "next/cache";

import {
  authorizeSchool,
  isSchoolAuthorizationError,
} from "@/features/schools/authorization";
import { validatePlanChangeRequestInput } from "@/features/schools/billing/validate";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type SchoolBillingActionState = {
  error: string | null;
  success: string | null;
};

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export async function requestSchoolPlanChangeAction(
  _prev: SchoolBillingActionState,
  formData: FormData,
): Promise<SchoolBillingActionState> {
  const validated = validatePlanChangeRequestInput({
    schoolId: String(formData.get("school_id") ?? ""),
    requestType: String(formData.get("request_type") ?? ""),
    targetPlanId: String(formData.get("target_plan_id") ?? ""),
    message: String(formData.get("message") ?? ""),
    currentPlanId: String(formData.get("current_plan_id") ?? ""),
    customModules: formData.getAll("custom_module").map(String),
  });
  if (!validated.ok) {
    return { error: validated.error, success: null };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Sign in is required.", success: null };
  }

  try {
    await authorizeSchool(
      supabase,
      user.id,
      validated.value.schoolId,
      "school.settings.manage",
    );
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null };
    }
    throw error;
  }

  const { error } = await supabase.rpc("request_school_subscription_change", {
    p_school_id: validated.value.schoolId,
    p_request_type: validated.value.requestType,
    p_target_plan_id: validated.value.targetPlanId,
    p_message: validated.value.message,
    p_requested_entitlements: validated.value.requestedEntitlements,
  });

  if (error) {
    if (error.message.includes("pending plan change")) {
      return {
        error:
          "You already have a pending plan request. Withdraw it or wait for review.",
        success: null,
      };
    }
    if (error.message.includes("Not authorized")) {
      return {
        error: "Only school owners and admins can request plan changes.",
        success: null,
      };
    }
    return {
      error: error.message || "Could not submit the plan change request.",
      success: null,
    };
  }

  revalidatePath("/school/billing");
  revalidatePath("/platform/subscriptions");
  return {
    error: null,
    success:
      "Request submitted. A platform operator will review it — your plan does not change until approved.",
  };
}

export async function withdrawSchoolPlanChangeAction(
  _prev: SchoolBillingActionState,
  formData: FormData,
): Promise<SchoolBillingActionState> {
  const schoolId = String(formData.get("school_id") ?? "").trim();
  const requestId = String(formData.get("request_id") ?? "").trim();
  if (!isUuid(schoolId) || !isUuid(requestId)) {
    return { error: "Request is required.", success: null };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Sign in is required.", success: null };
  }

  try {
    await authorizeSchool(
      supabase,
      user.id,
      schoolId,
      "school.settings.manage",
    );
  } catch (error) {
    if (isSchoolAuthorizationError(error)) {
      return { error: error.message, success: null };
    }
    throw error;
  }

  const { error } = await supabase.rpc(
    "withdraw_school_subscription_change_request",
    { p_request_id: requestId },
  );
  if (error) {
    return {
      error: error.message || "Could not withdraw the request.",
      success: null,
    };
  }

  revalidatePath("/school/billing");
  revalidatePath("/platform/subscriptions");
  return { error: null, success: "Request withdrawn." };
}

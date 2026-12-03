import { classifyPlanChange, isPlanId } from "../../billing/plan-catalog";

export type PlanChangeRequestInput = {
  schoolId: string;
  requestType: string;
  targetPlanId: string;
  message: string;
  currentPlanId: string;
};

export type PlanChangeValidationResult =
  | {
      ok: true;
      value: {
        schoolId: string;
        requestType: "upgrade" | "downgrade" | "cancel";
        targetPlanId: string | null;
        message: string | null;
      };
    }
  | { ok: false; error: string };

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validatePlanChangeRequestInput(
  raw: PlanChangeRequestInput,
): PlanChangeValidationResult {
  const schoolId = raw.schoolId.trim();
  const requestType = raw.requestType.trim().toLowerCase();
  const targetPlanId = raw.targetPlanId.trim();
  const message = raw.message.trim();
  const currentPlanId = raw.currentPlanId.trim();

  if (!UUID_RE.test(schoolId)) {
    return { ok: false, error: "School is required." };
  }

  if (!["upgrade", "downgrade", "cancel"].includes(requestType)) {
    return { ok: false, error: "Choose upgrade, downgrade, or cancel." };
  }

  if (message.length > 2000) {
    return { ok: false, error: "Message is too long." };
  }

  if (requestType === "cancel") {
    return {
      ok: true,
      value: {
        schoolId,
        requestType: "cancel",
        targetPlanId: null,
        message: message || null,
      },
    };
  }

  if (!targetPlanId) {
    return { ok: false, error: "Select a target plan." };
  }
  if (!isPlanId(targetPlanId) && targetPlanId.length < 2) {
    return { ok: false, error: "Select a valid target plan." };
  }
  if (targetPlanId === currentPlanId) {
    return {
      ok: false,
      error: "Choose a different plan than your current one.",
    };
  }

  const classified = classifyPlanChange(currentPlanId, targetPlanId);
  if (requestType === "upgrade" && classified !== "upgrade") {
    return {
      ok: false,
      error: "That plan is not an upgrade from your current plan.",
    };
  }
  if (requestType === "downgrade" && classified !== "downgrade") {
    return {
      ok: false,
      error: "That plan is not a downgrade from your current plan.",
    };
  }

  return {
    ok: true,
    value: {
      schoolId,
      requestType: requestType as "upgrade" | "downgrade",
      targetPlanId,
      message: message || null,
    },
  };
}

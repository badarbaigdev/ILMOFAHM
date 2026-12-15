export type ValidateResult<T> =
  { ok: true; value: T } | { ok: false; error: string };

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validateApplyLeaveInput(raw: {
  schoolId: string;
  startDate: string;
  endDate: string;
  reason: string;
}): ValidateResult<{
  schoolId: string;
  startDate: string;
  endDate: string;
  reason: string;
}> {
  const schoolId = raw.schoolId.trim();
  if (!UUID_RE.test(schoolId)) {
    return { ok: false, error: "School is required." };
  }
  const startDate = raw.startDate.trim();
  const endDate = raw.endDate.trim();
  if (!ISO_DATE.test(startDate) || !ISO_DATE.test(endDate)) {
    return { ok: false, error: "Enter valid start and end dates." };
  }
  if (endDate < startDate) {
    return { ok: false, error: "End date must be on or after the start date." };
  }
  const reason = raw.reason.trim();
  if (reason.length < 3) {
    return { ok: false, error: "Reason must be at least 3 characters." };
  }
  if (reason.length > 500) {
    return { ok: false, error: "Reason is too long." };
  }
  return { ok: true, value: { schoolId, startDate, endDate, reason } };
}

export function validateDecideLeaveInput(raw: {
  schoolId: string;
  requestId: string;
  decision: string;
  reviewNote: string;
}): ValidateResult<{
  schoolId: string;
  requestId: string;
  decision: "approved" | "rejected";
  reviewNote: string | null;
}> {
  const schoolId = raw.schoolId.trim();
  const requestId = raw.requestId.trim();
  if (!UUID_RE.test(schoolId) || !UUID_RE.test(requestId)) {
    return { ok: false, error: "Request is required." };
  }
  const decision = raw.decision.trim();
  if (decision !== "approved" && decision !== "rejected") {
    return { ok: false, error: "Choose approve or reject." };
  }
  const note = raw.reviewNote.trim();
  if (note.length > 500) {
    return { ok: false, error: "Review note is too long." };
  }
  return {
    ok: true,
    value: {
      schoolId,
      requestId,
      decision,
      reviewNote: note.length > 0 ? note : null,
    },
  };
}

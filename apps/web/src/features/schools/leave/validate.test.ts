import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { validateApplyLeaveInput } from "@/features/schools/leave/validate";

describe("validateApplyLeaveInput", () => {
  const schoolId = "11111111-1111-4111-8111-111111111111";

  it("accepts a valid range", () => {
    const result = validateApplyLeaveInput({
      schoolId,
      startDate: "2026-12-01",
      endDate: "2026-12-03",
      reason: "Family matter",
    });
    assert.equal(result.ok, true);
  });

  it("rejects end before start", () => {
    const result = validateApplyLeaveInput({
      schoolId,
      startDate: "2026-12-05",
      endDate: "2026-12-04",
      reason: "Oops",
    });
    assert.equal(result.ok, false);
  });
});

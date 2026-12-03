import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { validatePlanChangeRequestInput } from "./validate";

const SCHOOL = "11111111-1111-4111-8111-111111111111";

describe("validatePlanChangeRequestInput", () => {
  it("accepts a valid upgrade", () => {
    const result = validatePlanChangeRequestInput({
      schoolId: SCHOOL,
      requestType: "upgrade",
      targetPlanId: "premium",
      message: "Need more capacity",
      currentPlanId: "basic",
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.value.requestType, "upgrade");
      assert.equal(result.value.targetPlanId, "premium");
    }
  });

  it("rejects upgrade that is actually a downgrade", () => {
    const result = validatePlanChangeRequestInput({
      schoolId: SCHOOL,
      requestType: "upgrade",
      targetPlanId: "demo",
      message: "",
      currentPlanId: "basic",
    });
    assert.equal(result.ok, false);
  });

  it("accepts cancel without target plan", () => {
    const result = validatePlanChangeRequestInput({
      schoolId: SCHOOL,
      requestType: "cancel",
      targetPlanId: "",
      message: "Closing for summer",
      currentPlanId: "basic",
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.value.targetPlanId, null);
    }
  });
});

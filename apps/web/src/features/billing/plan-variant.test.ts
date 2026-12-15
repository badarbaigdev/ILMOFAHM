import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { resolveSchoolPlanVariant } from "@/features/billing/plan-catalog";

describe("resolveSchoolPlanVariant", () => {
  it("resolves known plan ids", () => {
    const plan = resolveSchoolPlanVariant({
      planId: "premium",
      planName: "Premium Plus",
    });
    assert.ok(plan);
    assert.equal(plan?.planId, "premium");
    assert.equal(plan?.planName, "Premium");
  });

  it("returns null for unknown plan ids", () => {
    assert.equal(
      resolveSchoolPlanVariant({ planId: "enterprise", planName: "X" }),
      null,
    );
  });
});

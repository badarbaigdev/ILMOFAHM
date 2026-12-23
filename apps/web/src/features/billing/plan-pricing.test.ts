import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  calculateCalculatorMonthlyPrice,
  calculateMonthlyPlanPrice,
  clampActiveStudentsForPlan,
  DEFAULT_PLAN_PRICING,
  isCalculatorPlanAvailable,
  normalizePlanPricingRow,
} from "./plan-pricing";

describe("plan-pricing", () => {
  it("calculates basic at 0 and max students", () => {
    const f = DEFAULT_PLAN_PRICING.basic;
    assert.equal(calculateMonthlyPlanPrice({ ...f, activeStudents: 0, maxStudents: f.maxStudents }), 1900);
    assert.equal(calculateMonthlyPlanPrice({ ...f, activeStudents: 200, maxStudents: f.maxStudents }), 5900);
    assert.equal(calculateMonthlyPlanPrice({ ...f, activeStudents: 500, maxStudents: f.maxStudents }), 5900);
  });

  it("calculates premium at cap", () => {
    const f = DEFAULT_PLAN_PRICING.premium;
    assert.equal(calculateMonthlyPlanPrice({ ...f, activeStudents: 1000, maxStudents: f.maxStudents }), 15300);
  });

  it("calculates business with minimum active students", () => {
    const f = DEFAULT_PLAN_PRICING.business;
    assert.equal(
      calculateMonthlyPlanPrice({
        ...f,
        activeStudents: 50,
        maxStudents: f.maxStudents,
        minStudents: f.minStudents,
      }),
      4800 + 10 * 1001,
    );
  });

  it("uses defaults for standard when row empty", () => {
    const norm = normalizePlanPricingRow("standard", {});
    assert.equal(norm.baseAmount, 2400);
    assert.equal(norm.perStudentAmount, 15);
    assert.equal(norm.maxStudents, 500);
  });

  it("calculator totals at 100 students without business floor", () => {
    assert.equal(calculateCalculatorMonthlyPrice({ ...DEFAULT_PLAN_PRICING.basic, activeStudents: 100 }), 3900);
    assert.equal(calculateCalculatorMonthlyPrice({ ...DEFAULT_PLAN_PRICING.standard, activeStudents: 100 }), 3900);
    assert.equal(calculateCalculatorMonthlyPrice({ ...DEFAULT_PLAN_PRICING.premium, activeStudents: 100 }), 4500);
    assert.equal(calculateCalculatorMonthlyPrice({ ...DEFAULT_PLAN_PRICING.business, activeStudents: 100 }), 5800);
  });

  it("marks calculator availability by published cap", () => {
    assert.equal(isCalculatorPlanAvailable(100, 200), true);
    assert.equal(isCalculatorPlanAvailable(201, 200), false);
    assert.equal(isCalculatorPlanAvailable(100, 5000), true);
  });

  it("clamps active students", () => {
    assert.equal(clampActiveStudentsForPlan(-1, 200), 0);
    assert.equal(clampActiveStudentsForPlan(250, 200), 200);
    assert.equal(clampActiveStudentsForPlan(900, 5000, 1001), 1001);
  });
});

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { PLAN_CATALOG, classifyPlanChange, formatStudentCap, getCatalogPlan, isPlanId } from "./plan-catalog";

describe("plan catalog", () => {
  it("defines demo through custom with expected entitlement caps", () => {
    assert.equal(PLAN_CATALOG.length, 6);
    assert.equal(getCatalogPlan("demo")?.entitlements.maxStudents, 50);
    assert.equal(getCatalogPlan("basic")?.entitlements.maxStudents, 500);
    assert.equal(getCatalogPlan("standard")?.entitlements.maxStudents, 500);
    assert.equal(getCatalogPlan("premium")?.entitlements.maxStudents, 2000);
    assert.equal(getCatalogPlan("business")?.entitlements.maxStudents, 2000);
    assert.equal(getCatalogPlan("custom")?.entitlements.maxStudents, null);
  });

  it("enables core modules on basic and multi-campus on premium+", () => {
    const basic = getCatalogPlan("basic");
    const premium = getCatalogPlan("premium");
    assert.ok(basic?.entitlements.modules.fees);
    assert.ok(basic?.entitlements.modules.exams);
    assert.equal(basic?.entitlements.modules.multi_campus, false);
    assert.equal(premium?.entitlements.modules.multi_campus, true);
    assert.equal(premium?.entitlements.modules.priority_support, true);
  });

  it("classifies upgrades and downgrades", () => {
    assert.equal(classifyPlanChange("demo", "basic"), "upgrade");
    assert.equal(classifyPlanChange("basic", "standard"), "upgrade");
    assert.equal(classifyPlanChange("standard", "premium"), "upgrade");
    assert.equal(classifyPlanChange("premium", "business"), "upgrade");
    assert.equal(classifyPlanChange("business", "basic"), "downgrade");
    assert.equal(classifyPlanChange("basic", "basic"), "lateral");
  });

  it("validates plan ids and formats caps", () => {
    assert.equal(isPlanId("basic"), true);
    assert.equal(isPlanId("starter"), false);
    assert.match(formatStudentCap(500), /500/);
    assert.equal(formatStudentCap(null), "Negotiated");
  });
});

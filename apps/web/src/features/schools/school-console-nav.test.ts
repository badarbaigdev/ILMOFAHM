import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseResolvedPlanLimits } from "@/features/schools/billing/plan-limits";

import { schoolConsoleNavForProspect, schoolConsoleNavForRole } from "./school-console-nav";

describe("schoolConsoleNavForProspect", () => {
  it("lists only dashboard and account (no disabled module links)", () => {
    const groups = schoolConsoleNavForProspect();
    const items = groups.flatMap((g) => g.items);
    assert.equal(items.length, 2);
    assert.deepEqual(items.map((i) => i.href).sort(), ["/school", "/school/account"].sort());
    assert.ok(items.every((i) => !i.disabled));
  });
});

describe("schoolConsoleNavForRole", () => {
  it("hides admin-only items from teachers", () => {
    const groups = schoolConsoleNavForRole("teacher");
    const hrefs = groups.flatMap((g) => g.items.map((i) => i.href));
    assert.ok(!hrefs.includes("/school/members"));
    assert.ok(!hrefs.includes("/school/logs"));
    assert.ok(!hrefs.includes("/school/settings"));
    assert.ok(hrefs.includes("/school/students"));
  });

  it("hides exams and inventory for basic plan limits", () => {
    const limits = parseResolvedPlanLimits("basic", {});
    const hrefs = schoolConsoleNavForRole("admin", limits).flatMap((g) => g.items.map((i) => i.href));
    assert.ok(!hrefs.includes("/school/exams"));
    assert.ok(!hrefs.includes("/school/inventory"));
    assert.ok(!hrefs.includes("/school/logs"));
    assert.ok(hrefs.includes("/school/attendance"));
    assert.ok(hrefs.includes("/school/fees"));
  });
});

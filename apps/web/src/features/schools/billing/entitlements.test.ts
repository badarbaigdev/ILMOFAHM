import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  mergePlanEntitlements,
  parseCustomModulesFormData,
} from "@/features/schools/billing/entitlements";

describe("mergePlanEntitlements", () => {
  it("merges module overrides", () => {
    const merged = mergePlanEntitlements(
      { modules: { students: true, fees: true } },
      { modules: { fees: false, exams: true } },
    );
    const modules = merged.modules as Record<string, boolean>;
    assert.equal(modules.students, true);
    assert.equal(modules.fees, false);
    assert.equal(modules.exams, true);
  });
});

describe("parseCustomModulesFormData", () => {
  it("reads checkbox values", () => {
    const fd = new FormData();
    fd.append("custom_module", "students");
    fd.append("custom_module", "attendance");
    const modules = parseCustomModulesFormData(fd);
    assert.equal(modules.students, true);
    assert.equal(modules.attendance, true);
    assert.equal(modules.fees, false);
  });
});

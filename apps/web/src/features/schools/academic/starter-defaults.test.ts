import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { defaultAcademicYearBounds } from "@/features/schools/academic/starter-defaults";

describe("defaultAcademicYearBounds", () => {
  it("uses Apr–Mar session starting in April for mid-year dates", () => {
    const bounds = defaultAcademicYearBounds(new Date("2026-08-15T12:00:00Z"));
    assert.equal(bounds.name, "2026-27");
    assert.equal(bounds.startsOn, "2026-04-01");
    assert.equal(bounds.endsOn, "2027-03-31");
  });

  it("rolls back to previous April when before April", () => {
    const bounds = defaultAcademicYearBounds(new Date("2026-02-10T12:00:00Z"));
    assert.equal(bounds.name, "2025-26");
    assert.equal(bounds.startsOn, "2025-04-01");
    assert.equal(bounds.endsOn, "2026-03-31");
  });
});

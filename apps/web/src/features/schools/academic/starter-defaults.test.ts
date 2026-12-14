import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  defaultAcademicYearBounds,
  isLahoreStandardStructureComplete,
  LAHORE_STANDARD_GRADES,
} from "@/features/schools/academic/starter-defaults";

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

describe("Lahore standard classes", () => {
  it("lists thirteen grades from Playgroup to Class 10", () => {
    assert.equal(LAHORE_STANDARD_GRADES.length, 13);
    assert.equal(LAHORE_STANDARD_GRADES[0]?.name, "Playgroup");
    assert.equal(LAHORE_STANDARD_GRADES.at(-1)?.name, "Class 10");
  });

  it("detects a complete standard structure", () => {
    const grades = LAHORE_STANDARD_GRADES.map((g, i) => ({
      id: `g-${i}`,
      name: g.name,
      status: "active",
    }));
    const sections = grades.map((g) => ({
      gradeId: g.id,
      name: "A",
      status: "active",
    }));
    assert.equal(isLahoreStandardStructureComplete(grades, sections), true);
    assert.equal(
      isLahoreStandardStructureComplete(grades.slice(0, 5), sections),
      false,
    );
  });
});

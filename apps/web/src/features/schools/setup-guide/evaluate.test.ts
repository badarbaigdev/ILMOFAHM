import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  isSchoolProfileStepComplete,
  isSetupGuideComplete,
  type SetupGuideStepProgress,
} from "./steps";
import { evaluateSetupGuideProgressFromCounts } from "./evaluate";

describe("setup guide step completion", () => {
  it("marks profile complete when setup wizard finished", () => {
    assert.equal(
      isSchoolProfileStepComplete({
        setupCompletedAt: "2026-01-01T00:00:00Z",
        email: null,
        phone: null,
        addressLine1: null,
        city: null,
        brandLogoUrl: null,
      } as Parameters<typeof isSchoolProfileStepComplete>[0]),
      true,
    );
  });

  it("requires contact, address, and logo before setup completion", () => {
    const base = {
      setupCompletedAt: null,
      email: "a@school.test",
      phone: "+92",
      addressLine1: "Street 1",
      city: "Lahore",
      brandLogoUrl: "https://cdn/logo.png",
    } as Parameters<typeof isSchoolProfileStepComplete>[0];
    assert.equal(isSchoolProfileStepComplete(base), true);
    assert.equal(
      isSchoolProfileStepComplete({ ...base, brandLogoUrl: null }),
      false,
    );
  });

  it("derives all seven steps from counts", () => {
    const progress = evaluateSetupGuideProgressFromCounts(
      {
        setupCompletedAt: "2026",
        email: "a@b.c",
        phone: "1",
        addressLine1: "x",
        city: "y",
        brandLogoUrl: "z",
      } as Parameters<typeof evaluateSetupGuideProgressFromCounts>[0],
      {
        academicYearCount: 1,
        gradeCount: 2,
        sectionCount: 3,
        activeTeacherCount: 1,
        teacherAssignmentCount: 1,
        studentCount: 5,
        enrolledCount: 5,
        submittedAttendanceCount: 1,
      },
    );
    assert.equal(isSetupGuideComplete(progress), true);
  });

  it("leaves teachers incomplete without section assignments", () => {
    const progress = evaluateSetupGuideProgressFromCounts(
      {
        setupCompletedAt: "2026",
      } as Parameters<typeof evaluateSetupGuideProgressFromCounts>[0],
      {
        academicYearCount: 1,
        gradeCount: 1,
        sectionCount: 1,
        activeTeacherCount: 2,
        teacherAssignmentCount: 0,
        studentCount: 1,
        enrolledCount: 1,
        submittedAttendanceCount: 0,
      },
    );
    assert.equal(progress.teachers, false);
    assert.equal(progress.attendance, false);
  });
});

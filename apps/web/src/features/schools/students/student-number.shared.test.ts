import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { suggestNextSchoolStudentNumber } from "./student-number.shared";

describe("suggestNextSchoolStudentNumber", () => {
  it("increments the highest STU-#### value", () => {
    const next = suggestNextSchoolStudentNumber(["STU-0001", "STU-0010", "STU-0003"]);
    assert.equal(next, "STU-0011");
  });

  it("starts at 0001 when no matching prefix exists", () => {
    const next = suggestNextSchoolStudentNumber(["ADM-99"]);
    assert.equal(next, "STU-0001");
  });
});

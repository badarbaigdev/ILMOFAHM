import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { escapeIlikePattern } from "@/features/schools/students/student-search.shared";

describe("escapeIlikePattern", () => {
  it("escapes ilike wildcards", () => {
    assert.equal(escapeIlikePattern("a_b%\\c"), "a\\_b\\%\\\\c");
  });
});

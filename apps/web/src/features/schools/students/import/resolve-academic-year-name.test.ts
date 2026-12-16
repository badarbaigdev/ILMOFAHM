import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { resolveImportAcademicYearName } from "./resolve-academic-year-name";

describe("resolveImportAcademicYearName", () => {
  it("keeps an exact match", () => {
    assert.equal(
      resolveImportAcademicYearName("2026-27", ["2026-27", "2025-26"]),
      "2026-27",
    );
  });

  it("fixes Excel-shortened year when unique", () => {
    assert.equal(resolveImportAcademicYearName("2026", ["2026-27"]), "2026-27");
  });

  it("does not guess when multiple years share the prefix", () => {
    assert.equal(
      resolveImportAcademicYearName("2026", ["2026-27", "2026-28"]),
      "2026",
    );
  });
});

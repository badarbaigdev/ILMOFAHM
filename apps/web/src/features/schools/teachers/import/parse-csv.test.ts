import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseTeacherImportCsv } from "@/features/schools/teachers/import/parse-csv";

describe("parseTeacherImportCsv", () => {
  it("parses valid rows", () => {
    const csv = [
      "staff_number,first_name,last_name,email",
      "TCH-1,Amina,Hussain,amina@example.com",
    ].join("\n");
    const result = parseTeacherImportCsv(csv);
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.rows.length, 1);
    assert.equal(result.rows[0]?.staffNumber, "TCH-1");
    assert.equal(result.rows[0]?.email, "amina@example.com");
  });

  it("rejects missing required headers", () => {
    const result = parseTeacherImportCsv("email,phone\na@b.com,1\n");
    assert.equal(result.ok, false);
  });
});

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseStudentImportCsv, splitCsvLine } from "./parse-csv";

describe("splitCsvLine", () => {
  it("splits plain and quoted fields", () => {
    assert.deepEqual(splitCsvLine('a,"b,c",d'), ["a", "b,c", "d"]);
    assert.deepEqual(splitCsvLine('"a""b",c'), ['a"b', "c"]);
  });
});

describe("parseStudentImportCsv", () => {
  it("parses a valid template-shaped file", () => {
    const csv = [
      "student_number,first_name,last_name,guardian_first_name,guardian_last_name,guardian_phone",
      "STU-001,Sara,Ali,Fatima,Ali,+92 300 1112233",
    ].join("\n");
    const result = parseStudentImportCsv(csv);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.rows.length, 1);
      assert.equal(result.rows[0]?.studentNumber, "STU-001");
      assert.equal(result.rows[0]?.guardianPhone, "+92 300 1112233");
    }
  });

  it("rejects missing required headers", () => {
    const result = parseStudentImportCsv("name,age\nSara,10");
    assert.equal(result.ok, false);
  });

  it("rejects semicolon-separated headers", () => {
    const csv = ["student_number;first_name;last_name;section_name", "STU-1;Ali;Khan;A"].join("\n");
    const result = parseStudentImportCsv(csv);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.match(result.error, /semicolon/i);
    }
  });

  it("rejects section without academic year and class", () => {
    const csv = ["student_number,first_name,last_name,section_name", "STU-1,Ali,Khan,A"].join("\n");
    const result = parseStudentImportCsv(csv);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.match(result.error, /class_name/);
    }
  });

  it("maps class_name column to class placement", () => {
    const csv = ["student_number,first_name,last_name,academic_year_name,class_name,section_name", 'STU-1,Ali,Khan,"2026-27",Class 1,A'].join("\n");
    const result = parseStudentImportCsv(csv);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.rows[0]?.gradeName, "Class 1");
      assert.equal(result.rows[0]?.academicYearName, "2026-27");
    }
  });

  it("accepts header aliases", () => {
    const result = parseStudentImportCsv("Student Number,First Name,Last Name\nA-1,Noor,Ahmed");
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.rows[0]?.firstName, "Noor");
    }
  });
});

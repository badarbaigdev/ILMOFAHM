import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildAbsentStudentParentContacts,
  buildClassAttendanceBySection,
  mergeUpcomingEvents,
  pickUpcomingExams,
  pickUpcomingHolidays,
} from "@/features/schools/dashboard/dashboard-insights.shared";

describe("dashboard insights", () => {
  it("filters holidays to upcoming dates", () => {
    const rows = pickUpcomingHolidays(
      [
        { id: "a", name: "Past", holidayDate: "2020-01-01" },
        { id: "b", name: "Eid", holidayDate: "2026-12-25" },
      ],
      "2026-12-14",
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0]?.title, "Eid");
  });

  it("merges exams and holidays by date", () => {
    const merged = mergeUpcomingEvents(
      pickUpcomingExams(
        [
          {
            id: "1",
            name: "Midterm",
            examType: "term",
            startsOn: "2026-12-20",
            endsOn: "2026-12-22",
          },
        ],
        "2026-12-14",
      ),
      pickUpcomingHolidays([{ id: "h", name: "Sports day", holidayDate: "2026-12-18" }], "2026-12-14"),
    );
    assert.equal(merged[0]?.title, "Sports day");
    assert.equal(merged[1]?.title, "Midterm");
  });

  it("builds absent student rows with primary guardian phone", () => {
    const rows = buildAbsentStudentParentContacts({
      marks: [
        {
          studentId: "student-1",
          sessionId: "sess-1",
          status: "absent",
        },
      ],
      sessions: [{ id: "sess-1", sectionId: "sec-1" }],
      students: [{ id: "student-1", firstName: "Ali", lastName: "Khan" }],
      sections: [{ id: "sec-1", name: "A", gradeId: "g1" }],
      grades: [{ id: "g1", name: "Grade 1" }],
      links: [
        {
          studentId: "student-1",
          guardianId: "guard-1",
          isPrimary: true,
          status: "active",
        },
      ],
      guardians: [
        {
          id: "guard-1",
          firstName: "Sara",
          lastName: "Khan",
          phone: "03001234567",
          status: "active",
        },
      ],
      requireSubmittedSessions: true,
      sessionStatusById: new Map([["sess-1", "submitted"]]),
    });
    assert.equal(rows.length, 1);
    assert.equal(rows[0]?.phone, "03001234567");
    assert.equal(rows[0]?.classLabel, "Grade 1 · A");
  });

  it("includes late marks when submitted", () => {
    const rows = buildAbsentStudentParentContacts({
      marks: [
        {
          studentId: "student-2",
          sessionId: "sess-1",
          status: "late",
        },
      ],
      sessions: [{ id: "sess-1", sectionId: "sec-1" }],
      students: [{ id: "student-2", firstName: "Noor", lastName: "Ali" }],
      sections: [{ id: "sec-1", name: "B", gradeId: "g1" }],
      grades: [{ id: "g1", name: "Grade 2" }],
      links: [],
      guardians: [],
      requireSubmittedSessions: true,
      sessionStatusById: new Map([["sess-1", "submitted"]]),
    });
    assert.equal(rows.length, 1);
    assert.equal(rows[0]?.attendanceStatus, "late");
  });

  it("aggregates class attendance bars from submitted sessions", () => {
    const bars = buildClassAttendanceBySection({
      marks: [
        { studentId: "s1", sessionId: "sess-1", status: "present" },
        { studentId: "s2", sessionId: "sess-1", status: "absent" },
        { studentId: "s3", sessionId: "sess-1", status: "late" },
      ],
      sessions: [{ id: "sess-1", sectionId: "sec-1" }],
      sections: [{ id: "sec-1", name: "A", gradeId: "g1" }],
      grades: [{ id: "g1", name: "Grade 1" }],
      requireSubmittedSessions: true,
      sessionStatusById: new Map([["sess-1", "submitted"]]),
    });
    assert.equal(bars.length, 1);
    assert.equal(bars[0]?.present, 1);
    assert.equal(bars[0]?.absent, 1);
    assert.equal(bars[0]?.late, 1);
    assert.equal(bars[0]?.classLabel, "Grade 1 · A");
  });

  it("skips absent marks in draft sessions when required", () => {
    const rows = buildAbsentStudentParentContacts({
      marks: [
        {
          studentId: "student-1",
          sessionId: "sess-1",
          status: "absent",
        },
      ],
      sessions: [{ id: "sess-1", sectionId: "sec-1" }],
      students: [{ id: "student-1", firstName: "Ali", lastName: "Khan" }],
      sections: [{ id: "sec-1", name: "A", gradeId: "g1" }],
      grades: [{ id: "g1", name: "Grade 1" }],
      links: [],
      guardians: [],
      requireSubmittedSessions: true,
      sessionStatusById: new Map([["sess-1", "draft"]]),
    });
    assert.equal(rows.length, 0);
  });
});

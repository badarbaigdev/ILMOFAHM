export type FacultyOnLeaveRow = {
  id: string;
  name: string;
  leaveFrom: string;
  leaveTo: string;
  reason: string | null;
};

export type DashboardEventRow = {
  id: string;
  title: string;
  dateIso: string;
  kind: "exam" | "holiday" | "event";
  subtitle: string;
};

export type DashboardNoticeRow = {
  id: string;
  title: string;
  body: string;
  postedAt: string;
};

export type AbsentStudentParentContactRow = {
  studentId: string;
  studentName: string;
  classLabel: string;
  attendanceStatus: string;
  guardianName: string | null;
  phone: string | null;
  extraPhones: string[];
};

export type ClassAttendanceBarRow = {
  sectionId: string;
  classLabel: string;
  present: number;
  absent: number;
  late: number;
  total: number;
};

type GuardianContact = {
  id: string;
  name: string;
  phone: string | null;
};

function guardianName(g: { firstName: string; lastName: string }): string {
  return `${g.firstName} ${g.lastName}`.trim();
}

/** Absent (and other non-present) students with guardian phones for parent outreach. */
export function buildAbsentStudentParentContacts(input: {
  marks: Array<{ studentId: string; sessionId: string; status: string }>;
  sessions: Array<{ id: string; sectionId: string }>;
  students: Array<{ id: string; firstName: string; lastName: string }>;
  sections: Array<{ id: string; name: string; gradeId: string }>;
  grades: Array<{ id: string; name: string }>;
  links: Array<{
    studentId: string;
    guardianId: string;
    isPrimary: boolean;
    status: string;
  }>;
  guardians: Array<{
    id: string;
    firstName: string;
    lastName: string;
    phone: string | null;
    status: string;
  }>;
  /** When set, only marks from submitted registers are included. */
  requireSubmittedSessions?: boolean;
  sessionStatusById?: Map<string, string>;
}): AbsentStudentParentContactRow[] {
  const absentStatuses = new Set(["absent", "late"]);
  const sessionById = new Map(input.sessions.map((s) => [s.id, s]));
  const studentById = new Map(input.students.map((s) => [s.id, s]));
  const sectionById = new Map(input.sections.map((s) => [s.id, s]));
  const gradeName = new Map(input.grades.map((g) => [g.id, g.name]));
  const guardianById = new Map(input.guardians.filter((g) => g.status === "active").map((g) => [g.id, g]));

  const linksByStudent = new Map<string, typeof input.links>();
  for (const link of input.links) {
    if (link.status !== "active") continue;
    const list = linksByStudent.get(link.studentId) ?? [];
    list.push(link);
    linksByStudent.set(link.studentId, list);
  }

  function classLabel(sectionId: string): string {
    const section = sectionById.get(sectionId);
    if (!section) return "Class";
    const grade = gradeName.get(section.gradeId);
    return grade ? `${grade} · ${section.name}` : section.name;
  }

  function contactsForStudent(studentId: string): GuardianContact[] {
    const links = linksByStudent.get(studentId) ?? [];
    const sorted = [...links].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
    const out: GuardianContact[] = [];
    for (const link of sorted) {
      const g = guardianById.get(link.guardianId);
      if (!g) continue;
      out.push({
        id: g.id,
        name: guardianName(g),
        phone: g.phone?.trim() || null,
      });
    }
    return out;
  }

  const rows: AbsentStudentParentContactRow[] = [];
  const seen = new Set<string>();

  for (const mark of input.marks) {
    if (!absentStatuses.has(mark.status)) continue;
    if (input.requireSubmittedSessions && input.sessionStatusById) {
      const status = input.sessionStatusById.get(mark.sessionId);
      if (status !== "submitted") continue;
    }
    const session = sessionById.get(mark.sessionId);
    const student = studentById.get(mark.studentId);
    if (!session || !student) continue;
    const key = `${mark.studentId}:${mark.sessionId}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const contacts = contactsForStudent(mark.studentId);
    const phones = contacts.map((c) => c.phone).filter((p): p is string => Boolean(p));
    const primary = contacts[0];

    rows.push({
      studentId: mark.studentId,
      studentName: `${student.firstName} ${student.lastName}`.trim(),
      classLabel: classLabel(session.sectionId),
      attendanceStatus: mark.status,
      guardianName: primary?.name ?? null,
      phone: phones[0] ?? null,
      extraPhones: phones.slice(1),
    });
  }

  return rows.sort((a, b) => {
    const byClass = a.classLabel.localeCompare(b.classLabel);
    if (byClass !== 0) return byClass;
    return a.studentName.localeCompare(b.studentName);
  });
}

/** Present / late / absent counts per class from submitted attendance registers. */
export function buildClassAttendanceBySection(input: {
  marks: Array<{ studentId: string; sessionId: string; status: string }>;
  sessions: Array<{ id: string; sectionId: string }>;
  sections: Array<{ id: string; name: string; gradeId: string }>;
  grades: Array<{ id: string; name: string }>;
  requireSubmittedSessions?: boolean;
  sessionStatusById?: Map<string, string>;
}): ClassAttendanceBarRow[] {
  const sessionById = new Map(input.sessions.map((s) => [s.id, s]));
  const sectionById = new Map(input.sections.map((s) => [s.id, s]));
  const gradeName = new Map(input.grades.map((g) => [g.id, g.name]));

  function labelForSection(sectionId: string): string {
    const section = sectionById.get(sectionId);
    if (!section) return "Class";
    const grade = gradeName.get(section.gradeId);
    return grade ? `${grade} · ${section.name}` : section.name;
  }

  const countsBySection = new Map<string, { present: number; absent: number; late: number }>();

  for (const mark of input.marks) {
    if (input.requireSubmittedSessions && input.sessionStatusById) {
      const status = input.sessionStatusById.get(mark.sessionId);
      if (status !== "submitted") continue;
    }
    const session = sessionById.get(mark.sessionId);
    if (!session) continue;

    const bucket = countsBySection.get(session.sectionId) ?? {
      present: 0,
      absent: 0,
      late: 0,
    };

    if (mark.status === "absent") {
      bucket.absent += 1;
    } else if (mark.status === "late") {
      bucket.late += 1;
    } else if (mark.status === "present" || mark.status === "half_day") {
      bucket.present += 1;
    } else {
      bucket.present += 1;
    }

    countsBySection.set(session.sectionId, bucket);
  }

  return [...countsBySection.entries()]
    .map(([sectionId, counts]) => {
      const total = counts.present + counts.absent + counts.late;
      return {
        sectionId,
        classLabel: labelForSection(sectionId),
        present: counts.present,
        absent: counts.absent,
        late: counts.late,
        total,
      };
    })
    .filter((row) => row.total > 0)
    .sort((a, b) => a.classLabel.localeCompare(b.classLabel));
}

const UPCOMING_LIMIT = 8;

export function formatDashboardDateLabel(isoDate: string): string {
  const date = new Date(`${isoDate.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function pickUpcomingHolidays(
  holidays: { id: string; name: string; holidayDate: string }[],
  todayIso: string,
  limit = UPCOMING_LIMIT,
): DashboardEventRow[] {
  return holidays
    .filter((h) => h.holidayDate >= todayIso)
    .slice(0, limit)
    .map((h) => ({
      id: `holiday-${h.id}`,
      title: h.name,
      dateIso: h.holidayDate,
      kind: "holiday" as const,
      subtitle: "School holiday",
    }));
}

export function pickUpcomingExams(
  exams: {
    id: string;
    name: string;
    examType: string;
    startsOn: string | null;
    endsOn: string | null;
  }[],
  todayIso: string,
  limit = UPCOMING_LIMIT,
): DashboardEventRow[] {
  return exams
    .filter((exam) => {
      const start = exam.startsOn?.slice(0, 10) ?? "";
      const end = exam.endsOn?.slice(0, 10) ?? start;
      return end >= todayIso || start >= todayIso;
    })
    .slice(0, limit)
    .map((exam) => {
      const start = exam.startsOn?.slice(0, 10) ?? todayIso;
      const end = exam.endsOn?.slice(0, 10);
      const range = end && end !== start ? `${formatDashboardDateLabel(start)} – ${formatDashboardDateLabel(end)}` : formatDashboardDateLabel(start);
      return {
        id: `exam-${exam.id}`,
        title: exam.name,
        dateIso: start,
        kind: "exam" as const,
        subtitle: `${exam.examType.replaceAll("_", " ")} · ${range}`,
      };
    });
}

export function mergeUpcomingEvents(exams: DashboardEventRow[], holidays: DashboardEventRow[], limit = UPCOMING_LIMIT): DashboardEventRow[] {
  return [...exams, ...holidays].sort((a, b) => a.dateIso.localeCompare(b.dateIso)).slice(0, limit);
}

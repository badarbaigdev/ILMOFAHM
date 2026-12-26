"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { DialogField, DialogSelect, FormDialog } from "@/components/ui/dialog";
import type { SchoolAcademicYearRow, SchoolGradeRow, SchoolSectionRow } from "@/features/schools/academic/queries";
import type { SchoolEnrolmentRow, SchoolStudentRow } from "@/features/schools/students/queries";

type EnrolDialogControl = {
  open: boolean;
  closeDialog: () => void;
  dirty: boolean;
  setDirty: (dirty: boolean) => void;
};

type Props = {
  schoolId: string;
  students: SchoolStudentRow[];
  enrolments: SchoolEnrolmentRow[];
  years: SchoolAcademicYearRow[];
  grades: SchoolGradeRow[];
  sections: SchoolSectionRow[];
  dialog: EnrolDialogControl;
  initialStudentId?: string | null;
  formAction: (payload: FormData) => void;
  busy: boolean;
  error: string | null;
};

function studentSearchText(student: SchoolStudentRow): string {
  return [student.studentNumber, student.firstName, student.lastName].join(" ").toLowerCase();
}

function activeEnrolmentForYear(enrolments: SchoolEnrolmentRow[], studentId: string, academicYearId: string) {
  return enrolments.find((e) => e.studentId === studentId && e.academicYearId === academicYearId && e.status === "enrolled") ?? null;
}

export function EnrolStudentDialog({
  schoolId,
  students,
  enrolments,
  years,
  grades,
  sections,
  dialog,
  initialStudentId = null,
  formAction,
  busy,
  error,
}: Props) {
  const activeStudents = useMemo(() => students.filter((s) => s.status === "active"), [students]);
  const enrolmentYears = useMemo(() => years.filter((y) => y.status === "active" || y.isCurrent), [years]);
  const activeGrades = useMemo(() => grades.filter((g) => g.status === "active").sort((a, b) => a.sortOrder - b.sortOrder), [grades]);
  const activeSections = useMemo(() => sections.filter((s) => s.status === "active"), [sections]);

  const gradeName = useMemo(() => new Map(grades.map((g) => [g.id, g.name])), [grades]);
  const sectionName = useMemo(() => new Map(sections.map((s) => [s.id, s.name])), [sections]);

  const defaultYearId = enrolmentYears.find((y) => y.isCurrent)?.id ?? enrolmentYears[0]?.id ?? "";

  const [academicYearId, setAcademicYearId] = useState(defaultYearId);
  const [studentId, setStudentId] = useState("");
  const [studentQuery, setStudentQuery] = useState("");
  const [gradeId, setGradeId] = useState("");
  const [sectionId, setSectionId] = useState("");

  const filteredStudents = useMemo(() => {
    const query = studentQuery.trim().toLowerCase();
    if (!query) return activeStudents;
    return activeStudents.filter((student) => studentSearchText(student).includes(query));
  }, [activeStudents, studentQuery]);

  const selectedStudent = useMemo(() => (studentId ? (activeStudents.find((s) => s.id === studentId) ?? null) : null), [activeStudents, studentId]);

  const sectionsForGrade = useMemo(
    () => activeSections.filter((s) => s.gradeId === gradeId).sort((a, b) => a.name.localeCompare(b.name)),
    [activeSections, gradeId],
  );

  useEffect(() => {
    if (!dialog.open) {
      setAcademicYearId(defaultYearId);
      setStudentId("");
      setStudentQuery("");
      setGradeId("");
      setSectionId("");
      return;
    }
    setAcademicYearId(defaultYearId);
    const prefillId = initialStudentId?.trim() ?? "";
    if (prefillId && activeStudents.some((s) => s.id === prefillId)) {
      const student = activeStudents.find((s) => s.id === prefillId);
      setStudentId(prefillId);
      setStudentQuery(student ? `${student.studentNumber} · ${student.firstName} ${student.lastName}` : "");
    }
  }, [dialog.open, defaultYearId, initialStudentId, activeStudents]);

  useEffect(() => {
    if (sectionsForGrade.length === 0) {
      setSectionId("");
      return;
    }
    if (!sectionsForGrade.some((s) => s.id === sectionId)) {
      setSectionId(sectionsForGrade[0]?.id ?? "");
    }
  }, [sectionsForGrade, sectionId]);

  const selectedYearEnrolment = studentId && academicYearId ? activeEnrolmentForYear(enrolments, studentId, academicYearId) : null;
  const alreadyEnrolledInYear = selectedYearEnrolment !== null;
  const enrolledInSelectedGrade = Boolean(selectedYearEnrolment && gradeId && selectedYearEnrolment.gradeId === gradeId);

  const canSubmit =
    Boolean(academicYearId && studentId && gradeId && activeStudents.length > 0) &&
    !alreadyEnrolledInYear &&
    (sectionsForGrade.length === 0 || Boolean(sectionId));

  function enrolmentHint(forStudentId: string): { enrolled: boolean; label: string | null } {
    if (!academicYearId) return { enrolled: false, label: null };
    const enr = activeEnrolmentForYear(enrolments, forStudentId, academicYearId);
    if (!enr) return { enrolled: false, label: null };
    const grade = gradeName.get(enr.gradeId) ?? "class";
    const section = enr.sectionId ? sectionName.get(enr.sectionId) : null;
    const place = section ? `${grade} (${section})` : grade;
    const inThisClass = gradeId && enr.gradeId === gradeId;
    return {
      enrolled: inThisClass || !gradeId,
      label: inThisClass ? `Enrolled in this class (${place})` : `Enrolled in ${place} this session`,
    };
  }

  return (
    <FormDialog
      open={dialog.open}
      onClose={dialog.closeDialog}
      title="Enrol student"
      description="Choose session, student, class, and section. Sections are limited to the class you pick."
      submitLabel="Enrol student"
      submitDisabled={!canSubmit}
      formAction={formAction}
      busy={busy}
      dirty={dialog.dirty}
      onDirtyChange={dialog.setDirty}
      error={error}
    >
      <input type="hidden" name="school_id" value={schoolId} />
      {sectionsForGrade.length === 0 ? <input type="hidden" name="section_id" value="" /> : null}

      <DialogSelect
        id="enrol-year"
        name="academic_year_id"
        label="Academic session"
        required
        disabled={enrolmentYears.length === 0}
        value={academicYearId}
        onChange={(value) => {
          setAcademicYearId(value);
          setStudentId("");
          setStudentQuery("");
          setGradeId("");
          setSectionId("");
        }}
        options={enrolmentYears.map((y) => ({
          value: y.id,
          label: `${y.name}${y.isCurrent ? " (current)" : ""}`,
        }))}
      />

      <input type="hidden" name="student_id" value={studentId} />

      <fieldset className="space-y-2" disabled={!academicYearId || activeStudents.length === 0}>
        <legend className="text-sm font-medium text-ink">
          Student<span className="text-red-700"> *</span>
        </legend>
        <p className="text-xs text-muted">Search active students. A green bar means they already have a placement this session.</p>

        {selectedStudent ? (
          <div className="rounded-md border border-line bg-paper px-3 py-2 text-sm">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-medium text-ink">
                  Selected: {selectedStudent.studentNumber} · {selectedStudent.firstName} {selectedStudent.lastName}
                </p>
                {enrolmentHint(selectedStudent.id).label ? (
                  <p className="mt-0.5 text-xs font-medium text-emerald-800">{enrolmentHint(selectedStudent.id).label}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => {
                  setStudentId("");
                  setStudentQuery("");
                }}
                className="shrink-0 text-xs font-medium text-teal underline-offset-2 hover:underline"
              >
                Change
              </button>
            </div>
          </div>
        ) : (
          <>
            <label htmlFor="enrol-student-search" className="sr-only">
              Search students
            </label>
            <input
              id="enrol-student-search"
              type="search"
              value={studentQuery}
              onChange={(event) => {
                setStudentQuery(event.target.value);
                dialog.setDirty(true);
              }}
              placeholder="Search by admission no. or name"
              autoComplete="off"
              className="w-full rounded-md border border-line bg-paper-elevated px-3 py-2 text-ink outline-none focus-visible:border-teal"
            />

            <ul
              className="max-h-40 space-y-1 overflow-y-auto rounded-md border border-line bg-paper-elevated p-1"
              role="listbox"
              aria-label="Students"
            >
              {filteredStudents.length === 0 ? (
                <li className="px-2 py-3 text-sm text-muted">No students match your search.</li>
              ) : (
                filteredStudents.map((student) => {
                  const hint = enrolmentHint(student.id);
                  const blocked = Boolean(activeEnrolmentForYear(enrolments, student.id, academicYearId));
                  return (
                    <li key={student.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={false}
                        disabled={blocked}
                        onClick={() => {
                          setStudentId(student.id);
                          dialog.setDirty(true);
                        }}
                        className={`flex w-full cursor-pointer items-start gap-2 rounded-md border-l-4 px-2 py-2 text-left text-sm ${
                          hint.enrolled && gradeId
                            ? "border-emerald-500 bg-emerald-50/80"
                            : hint.label
                              ? "border-emerald-300/80 bg-emerald-50/40"
                              : "border-transparent hover:bg-paper"
                        } ${blocked ? "cursor-not-allowed opacity-70" : ""}`}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="font-medium text-ink">
                            {student.studentNumber} · {student.firstName} {student.lastName}
                          </span>
                          {hint.label ? <span className="mt-0.5 block text-xs font-medium text-emerald-800">{hint.label}</span> : null}
                          {blocked && !hint.label ? <span className="mt-0.5 block text-xs text-muted">Already enrolled for this session</span> : null}
                        </span>
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </>
        )}
      </fieldset>

      <DialogSelect
        id="enrol-grade"
        name="grade_id"
        label="Class"
        required
        disabled={!academicYearId || activeGrades.length === 0 || alreadyEnrolledInYear}
        value={gradeId}
        onChange={(value) => {
          setGradeId(value);
          setSectionId("");
        }}
        options={activeGrades.map((g) => ({
          value: g.id,
          label: g.name,
        }))}
      />

      {sectionsForGrade.length > 0 ? (
        <DialogSelect
          id="enrol-section"
          name="section_id"
          label="Section"
          required
          disabled={!gradeId}
          value={sectionId}
          onChange={setSectionId}
          options={sectionsForGrade.map((s) => ({
            value: s.id,
            label: s.name,
          }))}
        />
      ) : (
        <p className="text-xs text-muted">This class has no sections; enrolment applies to the whole class.</p>
      )}

      <DialogField id="enrol-date" name="enrolled_on" label="Enrolled on" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} />

      {enrolledInSelectedGrade ? (
        <p role="status" className="text-sm text-emerald-800">
          This student is already placed in the selected class for this session.
        </p>
      ) : null}

      {!canSubmit && !alreadyEnrolledInYear && academicYearId && activeGrades.length === 0 ? (
        <p className="text-xs text-muted">
          Create an academic year and grade under{" "}
          <Link
            href={`/school/academic?school=${encodeURIComponent(schoolId)}&section=grades`}
            className="font-medium text-ink underline-offset-2 hover:underline"
          >
            Classes → Grades
          </Link>{" "}
          before enrolling, or use <strong className="font-medium text-ink">Create starter classes</strong> on the dashboard banner.
        </p>
      ) : null}
    </FormDialog>
  );
}

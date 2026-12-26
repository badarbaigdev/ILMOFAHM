"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";

import { ConfirmDialog, DialogField, FormDialog } from "@/components/ui/dialog";
import { useActionDialog } from "@/components/ui/use-action-dialog";
import type { SchoolAcademicYearRow, SchoolGradeRow, SchoolSectionRow } from "@/features/schools/academic/queries";
import {
  type SchoolStudentActionState,
  createSchoolEnrolmentAction,
  createSchoolStudentAction,
  setSchoolStudentStatusAction,
  withdrawSchoolEnrolmentAction,
} from "@/features/schools/students/actions";
import { StudentGenderField } from "@/features/schools/students/student-gender-field";
import { EnrolStudentDialog } from "@/features/schools/students/enrol-student-dialog";
import type { SchoolEnrolmentRow, SchoolStudentRow } from "@/features/schools/students/queries";
import { suggestNextSchoolStudentNumber } from "@/features/schools/students/student-number.shared";
import { PersonCell, RowActionsMenu, SchoolDataTable, StatusBadge, formatListDate } from "@/features/schools/ui/data-table";
import { SchoolReadOnlyHint } from "@/features/schools/ui/read-only-hint";

const initial: SchoolStudentActionState = { error: null, success: null };

export type StudentsPanelSection = "directory" | "enrolments";

type Props = {
  schoolId: string;
  students: SchoolStudentRow[];
  enrolments: SchoolEnrolmentRow[];
  years: SchoolAcademicYearRow[];
  grades: SchoolGradeRow[];
  sections: SchoolSectionRow[];
  canManage: boolean;
  activeSection: StudentsPanelSection;
};

type StudentListRow = SchoolStudentRow & {
  classLabel: string;
  rollHint: string | null;
  enrolmentStatus: string;
  activeEnrolmentId: string | null;
};

function EnrolmentStatusBadge({ status }: { status: string }) {
  if (status === "not_enrolled") {
    return <span className="inline-flex rounded-md bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700">Not enrolled</span>;
  }
  return <StatusBadge status={status} />;
}

export function SchoolStudentsPanel({ schoolId, students, enrolments, years, grades, sections, canManage, activeSection }: Props) {
  const router = useRouter();
  const [studentState, studentAction, studentPending] = useActionState(createSchoolStudentAction, initial);
  const [enrolState, enrolAction, enrolPending] = useActionState(createSchoolEnrolmentAction, initial);
  const [withdrawState, withdrawAction, withdrawPending] = useActionState(withdrawSchoolEnrolmentAction, initial);
  const [statusState, statusAction, statusPending] = useActionState(setSchoolStudentStatusAction, initial);

  const createDialog = useActionDialog(studentState);
  const enrolDialog = useActionDialog(enrolState);
  const withdrawDialog = useActionDialog(withdrawState);
  const statusDialog = useActionDialog(statusState);
  const [withdrawTarget, setWithdrawTarget] = useState<SchoolEnrolmentRow | null>(null);
  const [enrolPrefillStudentId, setEnrolPrefillStudentId] = useState<string | null>(null);
  const [statusTarget, setStatusTarget] = useState<{ studentId: string; label: string; status: "inactive" | "deleted" | "active" } | null>(null);
  const lastMutation = useRef<string | null>(null);

  function openEnrolDialog(studentId?: string) {
    setEnrolPrefillStudentId(studentId ?? null);
    enrolDialog.openDialog();
  }

  function closeEnrolDialog() {
    enrolDialog.closeDialog();
    setEnrolPrefillStudentId(null);
  }

  const yearName = new Map(years.map((y) => [y.id, y.name]));
  const gradeName = new Map(grades.map((g) => [g.id, g.name]));
  const sectionName = new Map(sections.map((s) => [s.id, s.name]));
  const studentLabel = new Map(students.map((s) => [s.id, `${s.studentNumber} · ${s.firstName} ${s.lastName}`]));
  const currentYearId = years.find((y) => y.isCurrent)?.id ?? null;

  const nextStudentNumber = useMemo(() => suggestNextSchoolStudentNumber(students.map((s) => s.studentNumber)), [students]);

  useEffect(() => {
    const marker = [studentState.success, enrolState.success, withdrawState.success, statusState.success].filter(Boolean).join("|");
    if (!marker || marker === lastMutation.current) return;
    lastMutation.current = marker;
    router.refresh();
  }, [studentState.success, enrolState.success, withdrawState.success, statusState.success, router]);

  useEffect(() => {
    if (statusState.success) {
      setStatusTarget(null);
    }
  }, [statusState.success]);

  function openStatusDialog(student: SchoolStudentRow, status: "inactive" | "deleted" | "active") {
    setStatusTarget({
      studentId: student.id,
      label: `${student.studentNumber} · ${student.firstName} ${student.lastName}`,
      status,
    });
    statusDialog.openDialog();
  }

  const listRows = useMemo((): StudentListRow[] => {
    const gradesById = new Map(grades.map((g) => [g.id, g.name]));
    const sectionsById = new Map(sections.map((s) => [s.id, s.name]));
    return students.map((student) => {
      const sessionEnrolment = currentYearId
        ? enrolments.find((e) => e.studentId === student.id && e.academicYearId === currentYearId)
        : (enrolments.find((e) => e.studentId === student.id && e.status === "enrolled") ??
          enrolments.find((e) => e.studentId === student.id) ??
          null);
      const displayEnrolment = sessionEnrolment?.status === "enrolled" ? sessionEnrolment : null;
      const grade = displayEnrolment ? gradesById.get(displayEnrolment.gradeId) : null;
      const section = displayEnrolment?.sectionId ? sectionsById.get(displayEnrolment.sectionId) : null;
      const classLabel = grade ? (section ? `${grade} (${section})` : grade) : "—";
      return {
        ...student,
        classLabel,
        rollHint: displayEnrolment ? `Enrolled ${displayEnrolment.enrolledOn}` : null,
        enrolmentStatus: sessionEnrolment?.status ?? "not_enrolled",
        activeEnrolmentId: displayEnrolment?.id ?? null,
      };
    });
  }, [students, enrolments, grades, sections, currentYearId]);

  function openWithdraw(enrolment: SchoolEnrolmentRow) {
    setWithdrawTarget(enrolment);
    withdrawDialog.openDialog();
  }

  const withdrawStudentName = withdrawTarget ? (studentLabel.get(withdrawTarget.studentId) ?? "this student") : "this student";

  return (
    <div>
      {activeSection === "directory" ? (
        <section aria-labelledby="students-list-heading">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="students-list-heading" className="text-sm font-semibold tracking-wide text-ink uppercase">
                Directory
              </h2>
              <p className="mt-1 text-sm text-muted">Search and manage student records.</p>
            </div>
            {canManage ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openEnrolDialog()}
                  className="rounded-md border border-line bg-paper-elevated px-4 py-2 text-sm font-medium text-ink"
                >
                  Enrol student
                </button>
                <button type="button" onClick={createDialog.openDialog} className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white">
                  + Add student
                </button>
              </div>
            ) : null}
          </div>

          <SchoolDataTable
            rows={listRows}
            rowKey={(row) => row.id}
            searchPlaceholder="Search students"
            searchText={(row) => [row.studentNumber, row.firstName, row.lastName, row.classLabel, row.gender ?? "", row.status].join(" ")}
            filterOptions={[
              { value: "active", label: "Active only" },
              { value: "inactive", label: "Deactivated" },
              { value: "deleted", label: "Deleted" },
            ]}
            filterValue={(row) => row.status}
            emptyMessage="No students yet."
            exportFileName="students"
            columns={[
              {
                id: "admission",
                header: "Admission no",
                cell: (row) => <span className="font-medium text-teal">{row.studentNumber}</span>,
              },
              {
                id: "name",
                header: "Name",
                cell: (row) => (
                  <PersonCell
                    name={`${row.firstName} ${row.lastName}`}
                    secondary={row.rollHint}
                    href={`/school/students/${row.id}?school=${schoolId}`}
                    photoUrl={row.photoUrl}
                  />
                ),
              },
              {
                id: "class",
                header: "Class",
                cell: (row) => row.classLabel,
              },
              {
                id: "dob",
                header: "Date of birth",
                cell: (row) => formatListDate(row.dateOfBirth),
              },
              {
                id: "gender",
                header: "Gender",
                cell: (row) => <span className="capitalize">{row.gender ?? "—"}</span>,
              },
              {
                id: "student_status",
                header: "Student",
                cell: (row) => <StatusBadge status={row.status} />,
              },
              {
                id: "enrolment_status",
                header: "Enrolment",
                cell: (row) => <EnrolmentStatusBadge status={row.enrolmentStatus} />,
              },
              {
                id: "action",
                header: "Action",
                cell: (row) => {
                  if (!canManage || row.status === "deleted" || row.status === "archived") {
                    return <span className="text-muted">—</span>;
                  }
                  const enrolment = row.activeEnrolmentId ? enrolments.find((e) => e.id === row.activeEnrolmentId) : null;
                  return (
                    <RowActionsMenu>
                      {row.status === "active" && !row.activeEnrolmentId ? (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => openEnrolDialog(row.id)}
                          className="block w-full px-3 py-2 text-left text-sm text-ink hover:bg-paper"
                        >
                          Enrol
                        </button>
                      ) : null}
                      {enrolment ? (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => openWithdraw(enrolment)}
                          className="block w-full px-3 py-2 text-left text-sm text-ink hover:bg-paper"
                        >
                          Withdraw enrolment
                        </button>
                      ) : null}
                      {row.status === "active" ? (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => openStatusDialog(row, "inactive")}
                          className="block w-full px-3 py-2 text-left text-sm text-ink hover:bg-paper"
                        >
                          Deactivate student
                        </button>
                      ) : null}
                      {row.status === "inactive" ? (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => openStatusDialog(row, "active")}
                          className="block w-full px-3 py-2 text-left text-sm text-ink hover:bg-paper"
                        >
                          Reactivate student
                        </button>
                      ) : null}
                      {row.status === "active" || row.status === "inactive" ? (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => openStatusDialog(row, "deleted")}
                          className="block w-full px-3 py-2 text-left text-sm text-red-700 hover:bg-paper"
                        >
                          Delete student
                        </button>
                      ) : null}
                    </RowActionsMenu>
                  );
                },
              },
            ]}
          />
        </section>
      ) : null}

      {activeSection === "enrolments" ? (
        <section aria-labelledby="enrolments-heading">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="enrolments-heading" className="text-sm font-semibold tracking-wide text-ink uppercase">
                Enrolments
              </h2>
              <p className="mt-1 text-sm text-muted">Place students in a grade and optional section for an academic year.</p>
            </div>
            {canManage ? (
              <button type="button" onClick={() => openEnrolDialog()} className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white">
                Enrol student
              </button>
            ) : null}
          </div>

          <SchoolDataTable
            rows={enrolments}
            rowKey={(row) => row.id}
            searchPlaceholder="Search enrolments"
            searchText={(row) =>
              [
                studentLabel.get(row.studentId) ?? "",
                yearName.get(row.academicYearId) ?? "",
                gradeName.get(row.gradeId) ?? "",
                row.sectionId ? (sectionName.get(row.sectionId) ?? "") : "",
                row.status,
              ].join(" ")
            }
            filterOptions={[
              { value: "enrolled", label: "Enrolled" },
              { value: "withdrawn", label: "Withdrawn" },
              { value: "transferred", label: "Transferred" },
            ]}
            filterValue={(row) => row.status}
            emptyMessage="No enrolments yet."
            exportFileName="enrolments"
            selectable={false}
            columns={[
              {
                id: "student",
                header: "Student",
                cell: (row) => {
                  const label = studentLabel.get(row.studentId) ?? "Student";
                  const [number, ...rest] = label.split(" · ");
                  const student = students.find((s) => s.id === row.studentId);
                  return (
                    <PersonCell
                      name={rest.join(" · ") || label}
                      secondary={number !== label ? number : null}
                      href={`/school/students/${row.studentId}?school=${schoolId}`}
                      photoUrl={student?.photoUrl}
                    />
                  );
                },
              },
              {
                id: "year",
                header: "Year",
                cell: (row) => yearName.get(row.academicYearId) ?? "—",
              },
              {
                id: "class",
                header: "Class",
                cell: (row) => {
                  const grade = gradeName.get(row.gradeId) ?? "Grade";
                  const section = row.sectionId ? sectionName.get(row.sectionId) : null;
                  return section ? `${grade} (${section})` : grade;
                },
              },
              {
                id: "enrolled",
                header: "Enrolled on",
                cell: (row) => formatListDate(row.enrolledOn),
              },
              {
                id: "status",
                header: "Status",
                cell: (row) => <StatusBadge status={row.status} />,
              },
              {
                id: "action",
                header: "Action",
                cell: (row) => {
                  if (!canManage || row.status !== "enrolled") {
                    return <span className="text-muted">—</span>;
                  }
                  return (
                    <RowActionsMenu>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => openWithdraw(row)}
                        className="block w-full px-3 py-2 text-left text-sm text-ink hover:bg-paper"
                      >
                        Withdraw
                      </button>
                    </RowActionsMenu>
                  );
                },
              },
            ]}
          />
        </section>
      ) : null}

      {!canManage ? (
        <div className="mt-8">
          <SchoolReadOnlyHint what="students" />
        </div>
      ) : null}

      <FormDialog
        open={createDialog.open}
        onClose={createDialog.closeDialog}
        title="Add student"
        description="Create a student record. Enrol them in a class afterwards."
        submitLabel="Create student"
        formAction={studentAction}
        busy={studentPending}
        dirty={createDialog.dirty}
        onDirtyChange={createDialog.setDirty}
        error={studentState.error}
      >
        <input type="hidden" name="school_id" value={schoolId} />
        <DialogField
          id="student-number"
          name="student_number"
          label="Student number"
          required
          readOnly
          value={nextStudentNumber}
          hint="Generated automatically and kept unique for this school."
        />
        <div className="grid grid-cols-2 gap-3">
          <DialogField id="student-first" name="first_name" label="First name" required />
          <DialogField id="student-last" name="last_name" label="Last name" required />
        </div>
        <DialogField id="student-dob" name="date_of_birth" label="Date of birth (optional)" type="date" />
        <StudentGenderField />
      </FormDialog>

      <EnrolStudentDialog
        schoolId={schoolId}
        students={students}
        enrolments={enrolments}
        years={years}
        grades={grades}
        sections={sections}
        dialog={{
          open: enrolDialog.open,
          dirty: enrolDialog.dirty,
          setDirty: enrolDialog.setDirty,
          closeDialog: closeEnrolDialog,
        }}
        initialStudentId={enrolPrefillStudentId}
        formAction={enrolAction}
        busy={enrolPending}
        error={enrolState.error}
      />

      <FormDialog
        open={withdrawDialog.open && withdrawTarget !== null}
        onClose={() => {
          withdrawDialog.closeDialog();
          setWithdrawTarget(null);
        }}
        title="Withdraw enrolment"
        description={`Withdraw ${withdrawStudentName} from their current class placement?`}
        submitLabel="Withdraw enrolment"
        formAction={withdrawAction}
        busy={withdrawPending}
        error={withdrawState.error}
        tone="danger"
      >
        <input type="hidden" name="school_id" value={schoolId} />
        <input type="hidden" name="enrolment_id" value={withdrawTarget?.id ?? ""} />
        <p className="text-sm text-muted">The student record stays on file. Only this year’s enrolment status changes to withdrawn.</p>
      </FormDialog>

      <ConfirmDialog
        open={statusDialog.open && statusTarget !== null}
        onClose={() => {
          statusDialog.closeDialog();
          setStatusTarget(null);
        }}
        title={
          statusTarget?.status === "deleted" ? "Delete student" : statusTarget?.status === "inactive" ? "Deactivate student" : "Reactivate student"
        }
        description={
          statusTarget?.status === "deleted"
            ? `Delete ${statusTarget.label}? The admission number and history stay in the system. Withdraw active enrolments first.`
            : statusTarget?.status === "inactive"
              ? `Deactivate ${statusTarget?.label ?? "this student"}? They will not appear in enrolment lists until reactivated.`
              : `Reactivate ${statusTarget?.label ?? "this student"}?`
        }
        confirmLabel={statusTarget?.status === "deleted" ? "Delete student" : statusTarget?.status === "inactive" ? "Deactivate" : "Reactivate"}
        tone={statusTarget?.status === "deleted" ? "danger" : undefined}
        busy={statusPending}
        error={statusState.error}
        onConfirm={async () => {
          if (!statusTarget) return;
          const fd = new FormData();
          fd.set("school_id", schoolId);
          fd.set("student_id", statusTarget.studentId);
          fd.set("status", statusTarget.status);
          statusAction(fd);
        }}
      />
    </div>
  );
}

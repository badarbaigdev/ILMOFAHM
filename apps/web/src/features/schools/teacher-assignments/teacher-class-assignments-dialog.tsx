"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useMemo, useState } from "react";

import { AppDialog, FormDialog } from "@/components/ui/dialog";
import { useActionDialog } from "@/components/ui/use-action-dialog";
import type { SchoolGradeRow, SchoolSectionRow } from "@/features/schools/academic/queries";
import { setTeacherSectionAssignmentsAction, type TeacherAssignmentsActionState } from "@/features/schools/teacher-assignments/actions";
import type { TeacherSectionAssignmentRow } from "@/features/schools/teacher-assignments/queries";

const initialState: TeacherAssignmentsActionState = {
  error: null,
  success: null,
};

export function TeacherClassAssignmentsDialog({
  schoolId,
  teacherUserId,
  teacherName,
  grades,
  sections,
  sectionsLoadFailed,
  assignments,
}: {
  schoolId: string;
  teacherUserId: string;
  teacherName: string;
  grades: SchoolGradeRow[];
  sections: SchoolSectionRow[];
  sectionsLoadFailed?: boolean;
  assignments: TeacherSectionAssignmentRow[];
}) {
  const router = useRouter();
  const assignedSet = useMemo(
    () => new Set(assignments.filter((a) => a.userId === teacherUserId).map((a) => a.sectionId)),
    [assignments, teacherUserId],
  );

  const [selected, setSelected] = useState<Set<string>>(assignedSet);
  const [state, formAction, pending] = useActionState(setTeacherSectionAssignmentsAction, initialState);
  const [successOpen, setSuccessOpen] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const [dismissedSuccess, setDismissedSuccess] = useState<string | null>(null);

  const dialogFeedback = useMemo(() => {
    if (state.success && state.success !== dismissedSuccess) {
      return { confirmation: { title: "Assignments saved", detail: state.success } };
    }
    return { success: null, confirmation: null };
  }, [dismissedSuccess, state.success]);

  const dialog = useActionDialog(dialogFeedback);

  useEffect(() => {
    setSelected(assignedSet);
  }, [assignedSet]);

  useEffect(() => {
    if (!state.success || state.success === dismissedSuccess) {
      return;
    }
    setSavedCount(selected.size);
    setSuccessOpen(true);
  }, [dismissedSuccess, selected.size, state.success]);

  const gradeSortOrder = useMemo(() => new Map(grades.map((g) => [g.id, g.sortOrder])), [grades]);
  const gradeNameById = useMemo(() => new Map(grades.map((g) => [g.id, g.name])), [grades]);

  const activeSections = useMemo(
    () =>
      sections
        .filter((s) => s.status === "active")
        .sort((a, b) => {
          const orderA = gradeSortOrder.get(a.gradeId) ?? 0;
          const orderB = gradeSortOrder.get(b.gradeId) ?? 0;
          if (orderA !== orderB) return orderA - orderB;
          return a.name.localeCompare(b.name, undefined, { numeric: true });
        }),
    [gradeSortOrder, sections],
  );

  const classesHref = `/school/academic?school=${encodeURIComponent(schoolId)}&section=grades`;

  const toggle = (sectionId: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return next;
    });
    dialog.setDirty(true);
  };

  function closeSuccess() {
    if (state.success) {
      setDismissedSuccess(state.success);
    }
    setSuccessOpen(false);
    router.refresh();
  }

  return (
    <>
      <button type="button" onClick={dialog.openDialog} className="text-ink-soft underline-offset-2 hover:underline">
        Class assignments
      </button>

      <FormDialog
        open={dialog.open}
        onClose={dialog.closeDialog}
        title="Assign classes"
        description={`Choose sections ${teacherName} can manage (students, guardians, attendance).`}
        submitLabel="Save assignments"
        formAction={formAction}
        busy={pending}
        dirty={dialog.dirty}
        onDirtyChange={dialog.setDirty}
        error={state.error}
      >
        <input type="hidden" name="schoolId" value={schoolId} />
        <input type="hidden" name="teacherUserId" value={teacherUserId} />
        <input type="hidden" name="sectionIds" value={[...selected].join(",")} />
        <div className="max-h-64 space-y-2 overflow-y-auto rounded-md border border-line bg-paper p-3">
          {sectionsLoadFailed ? (
            <p role="alert" className="text-sm text-red-700">
              Could not load sections. Refresh the page and try again.
            </p>
          ) : activeSections.length === 0 ? (
            <div className="space-y-2 text-sm text-muted">
              <p>No active sections yet. Add classes under Academics first, then return here to assign {teacherName}.</p>
              <Link href={classesHref} className="font-medium text-teal no-underline hover:underline">
                Open Classes → add sections
              </Link>
            </div>
          ) : (
            activeSections.map((section) => {
              const className = gradeNameById.get(section.gradeId) ?? "Class";
              return (
                <label key={section.id} className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                  <input type="checkbox" checked={selected.has(section.id)} onChange={() => toggle(section.id)} />
                  <span>
                    {className} · Section {section.name}
                  </span>
                </label>
              );
            })
          )}
        </div>
      </FormDialog>

      {successOpen && state.success ? (
        <AppDialog
          open={successOpen}
          onClose={closeSuccess}
          title="Class assignments saved"
          description={`${teacherName} can now access the selected sections.`}
          size="sm"
          footer={
            <button type="button" onClick={closeSuccess} className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white">
              Done
            </button>
          }
        >
          <p className="text-sm leading-relaxed text-ink" role="status">
            Saved <span className="font-medium">{savedCount}</span> section{savedCount === 1 ? "" : "s"} for{" "}
            <span className="font-medium">{teacherName}</span>. They will see assigned classes on their dashboard and can take attendance for those
            sections.
          </p>
        </AppDialog>
      ) : null}
    </>
  );
}

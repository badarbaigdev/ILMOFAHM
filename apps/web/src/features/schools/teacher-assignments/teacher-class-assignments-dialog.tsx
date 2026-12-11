"use client";

import { useActionState, useEffect, useMemo, useState } from "react";

import { FormDialog } from "@/components/ui/dialog";
import { pushToast } from "@/components/ui/toast";
import { useActionDialog } from "@/components/ui/use-action-dialog";
import type { SchoolSectionRow } from "@/features/schools/academic/queries";
import {
  setTeacherSectionAssignmentsAction,
  type TeacherAssignmentsActionState,
} from "@/features/schools/teacher-assignments/actions";
import type { TeacherSectionAssignmentRow } from "@/features/schools/teacher-assignments/queries";

const initialState: TeacherAssignmentsActionState = {
  error: null,
  success: null,
};

export function TeacherClassAssignmentsDialog({
  schoolId,
  teacherUserId,
  teacherName,
  sections,
  assignments,
}: {
  schoolId: string;
  teacherUserId: string;
  teacherName: string;
  sections: SchoolSectionRow[];
  assignments: TeacherSectionAssignmentRow[];
}) {
  const assignedSet = useMemo(
    () =>
      new Set(
        assignments
          .filter((a) => a.userId === teacherUserId)
          .map((a) => a.sectionId),
      ),
    [assignments, teacherUserId],
  );

  const [selected, setSelected] = useState<Set<string>>(assignedSet);
  const [state, formAction, pending] = useActionState(
    setTeacherSectionAssignmentsAction,
    initialState,
  );
  const dialog = useActionDialog(state);
  const [seenSuccess, setSeenSuccess] = useState<string | null>(null);

  useEffect(() => {
    setSelected(assignedSet);
  }, [assignedSet]);

  useEffect(() => {
    if (!state.success || state.success === seenSuccess) {
      return;
    }
    setSeenSuccess(state.success);
    dialog.closeDialog();
    pushToast(state.success, "success");
  }, [state.success, seenSuccess, dialog]);

  const activeSections = sections.filter((s) => s.status === "active");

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

  return (
    <>
      <button
        type="button"
        onClick={dialog.openDialog}
        className="text-ink-soft underline-offset-2 hover:underline"
      >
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
        <input
          type="hidden"
          name="sectionIds"
          value={[...selected].join(",")}
        />
        <div className="max-h-64 space-y-2 overflow-y-auto rounded-md border border-line bg-paper p-3">
          {activeSections.length === 0 ? (
            <p className="text-sm text-muted">
              No active sections yet. Add grades and sections under Classes.
            </p>
          ) : (
            activeSections.map((section) => (
              <label
                key={section.id}
                className="flex cursor-pointer items-center gap-2 text-sm text-ink"
              >
                <input
                  type="checkbox"
                  checked={selected.has(section.id)}
                  onChange={() => toggle(section.id)}
                />
                {section.name}
              </label>
            ))
          )}
        </div>
      </FormDialog>
    </>
  );
}

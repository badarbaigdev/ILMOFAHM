"use client";

import { useActionState, useMemo } from "react";

import {
  DialogField,
  DialogTextarea,
  FormDialog,
} from "@/components/ui/dialog";
import { useActionDialog } from "@/components/ui/use-action-dialog";
import {
  applySchoolStaffLeaveAction,
  cancelSchoolStaffLeaveAction,
  decideSchoolStaffLeaveAction,
  type SchoolLeaveActionState,
} from "@/features/schools/leave/actions";
import type { SchoolStaffLeaveRow } from "@/features/schools/leave/queries";
import {
  SchoolDataTable,
  StatusBadge,
  formatListDate,
} from "@/features/schools/ui/data-table";

const initial: SchoolLeaveActionState = { error: null, success: null };

type Props = {
  schoolId: string;
  requests: SchoolStaffLeaveRow[];
  currentMembershipId: string | null;
  canApply: boolean;
  canReview: boolean;
};

function formatRange(start: string, end: string): string {
  if (start === end) {
    return formatListDate(start);
  }
  return `${formatListDate(start)} – ${formatListDate(end)}`;
}

export function SchoolLeavePanel({
  schoolId,
  requests,
  currentMembershipId,
  canApply,
  canReview,
}: Props) {
  const [applyState, applyAction, applyPending] = useActionState(
    applySchoolStaffLeaveAction,
    initial,
  );
  const [decideState, decideAction, decidePending] = useActionState(
    decideSchoolStaffLeaveAction,
    initial,
  );
  const [cancelState, cancelAction, cancelPending] = useActionState(
    cancelSchoolStaffLeaveAction,
    initial,
  );

  const applyDialog = useActionDialog(applyState);

  const myRequests = useMemo(() => {
    if (!currentMembershipId) return [];
    return requests.filter(
      (r) => r.applicantMembershipId === currentMembershipId,
    );
  }, [requests, currentMembershipId]);

  const pendingForReview = useMemo(
    () => requests.filter((r) => r.status === "pending"),
    [requests],
  );

  const visibleRows = canReview ? requests : myRequests;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {canApply
            ? "Submit leave to school administrators for approval."
            : "View leave requests for your school."}
        </p>
        {canApply ? (
          <button
            type="button"
            onClick={applyDialog.openDialog}
            className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white"
          >
            Apply for leave
          </button>
        ) : null}
      </div>

      {(applyState.success || decideState.success || cancelState.success) && (
        <p role="status" className="mt-4 text-sm text-teal">
          {applyState.success || decideState.success || cancelState.success}
        </p>
      )}
      {(applyState.error || decideState.error || cancelState.error) && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {applyState.error || decideState.error || cancelState.error}
        </p>
      )}

      {canReview && pendingForReview.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-sm font-semibold tracking-wide text-ink uppercase">
            Pending approval
          </h2>
          <ul className="mt-3 space-y-3">
            {pendingForReview.map((row) => (
              <li
                key={row.id}
                className="rounded-2xl border border-line bg-paper-elevated px-4 py-3 text-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-ink">
                      {row.applicantName}
                    </p>
                    <p className="text-xs text-muted capitalize">
                      {row.applicantRole} ·{" "}
                      {formatRange(row.startDate, row.endDate)}
                    </p>
                    <p className="mt-2 text-ink">{row.reason}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <form action={decideAction}>
                      <input type="hidden" name="school_id" value={schoolId} />
                      <input type="hidden" name="request_id" value={row.id} />
                      <input type="hidden" name="decision" value="approved" />
                      <input type="hidden" name="review_note" value="" />
                      <button
                        type="submit"
                        disabled={decidePending}
                        className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-900"
                      >
                        Approve
                      </button>
                    </form>
                    <form action={decideAction}>
                      <input type="hidden" name="school_id" value={schoolId} />
                      <input type="hidden" name="request_id" value={row.id} />
                      <input type="hidden" name="decision" value="rejected" />
                      <input type="hidden" name="review_note" value="" />
                      <button
                        type="submit"
                        disabled={decidePending}
                        className="rounded-md border border-line px-3 py-1.5 text-xs font-medium text-ink"
                      >
                        Reject
                      </button>
                    </form>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-8">
        <h2 className="text-sm font-semibold tracking-wide text-ink uppercase">
          {canReview ? "All requests" : "My requests"}
        </h2>
        {visibleRows.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No leave requests yet.</p>
        ) : (
          <div className="mt-4">
            <SchoolDataTable
              selectable={false}
              columns={[
                {
                  id: "applicant",
                  header: canReview ? "Staff" : "Dates",
                  cell: (row) =>
                    canReview ? (
                      <span className="font-medium text-ink">
                        {row.applicantName}
                      </span>
                    ) : (
                      formatRange(row.startDate, row.endDate)
                    ),
                },
                ...(canReview
                  ? [
                      {
                        id: "dates",
                        header: "Dates",
                        cell: (row: SchoolStaffLeaveRow) =>
                          formatRange(row.startDate, row.endDate),
                      },
                    ]
                  : []),
                {
                  id: "reason",
                  header: "Reason",
                  cell: (row) => (
                    <span className="line-clamp-2 text-muted">
                      {row.reason}
                    </span>
                  ),
                },
                {
                  id: "status",
                  header: "Status",
                  cell: (row) => <StatusBadge status={row.status} />,
                },
                {
                  id: "actions",
                  header: "",
                  cell: (row) =>
                    row.status === "pending" &&
                    canApply &&
                    row.applicantMembershipId === currentMembershipId ? (
                      <form action={cancelAction}>
                        <input
                          type="hidden"
                          name="school_id"
                          value={schoolId}
                        />
                        <input type="hidden" name="request_id" value={row.id} />
                        <button
                          type="submit"
                          disabled={cancelPending}
                          className="text-xs font-medium text-muted hover:text-ink"
                        >
                          Cancel
                        </button>
                      </form>
                    ) : null,
                },
              ]}
              rows={visibleRows}
              rowKey={(row) => row.id}
            />
          </div>
        )}
      </section>

      {canApply ? (
        <FormDialog
          open={applyDialog.open}
          onClose={applyDialog.closeDialog}
          title="Apply for leave"
          description="School administrators will review and approve or reject your request."
          submitLabel="Submit request"
          formAction={applyAction}
          busy={applyPending}
          dirty={applyDialog.dirty}
          onDirtyChange={applyDialog.setDirty}
          error={applyState.error}
        >
          <input type="hidden" name="school_id" value={schoolId} />
          <DialogField
            id="leave-start"
            name="start_date"
            label="Start date"
            type="date"
            required
          />
          <DialogField
            id="leave-end"
            name="end_date"
            label="End date"
            type="date"
            required
          />
          <DialogTextarea
            id="leave-reason"
            name="reason"
            label="Reason"
            required
          />
        </FormDialog>
      ) : null}
    </div>
  );
}

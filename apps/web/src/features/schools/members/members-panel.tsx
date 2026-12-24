"use client";

import { useActionState, useEffect, useState } from "react";

import { AppDialog, DialogField, DialogSelect, DialogTextarea, FormDialog } from "@/components/ui/dialog";
import { useActionDialog } from "@/components/ui/use-action-dialog";
import { SimpleCsvImportPanel } from "@/features/schools/bulk-import/simple-csv-import-panel";
import { importSchoolStaffInvitesCsvAction } from "@/features/schools/members/import/actions";
import {
  createSchoolInvitationAction,
  requestSchoolStaffPasswordRecoveryAction,
  setSchoolMembershipRoleAction,
  setSchoolMembershipStatusAction,
  type SchoolMembershipActionState,
} from "@/features/schools/members/actions";
import type { SchoolGradeRow, SchoolSectionRow } from "@/features/schools/academic/queries";
import { CopyableInvitationLink } from "@/features/schools/invitations/share-activation-link";
import { PlanStaffQuotaBanner } from "@/features/schools/billing/plan-staff-quota-banner";
import type { StaffQuotaSnapshot } from "@/features/schools/billing/plan-staff-quota.shared";
import { SchoolInvitationRowActions } from "@/features/schools/members/invitation-row-actions";
import type { SchoolMemberRow, SchoolPendingInviteRow } from "@/features/schools/members/queries";
import { TeacherClassAssignmentsDialog } from "@/features/schools/teacher-assignments/teacher-class-assignments-dialog";
import type { TeacherSectionAssignmentRow } from "@/features/schools/teacher-assignments/queries";
import { PersonCell, SchoolDataTable, StatusBadge, formatListDate } from "@/features/schools/ui/data-table";

const initialState: SchoolMembershipActionState = {
  error: null,
  success: null,
  inviteUrl: null,
};

export function SchoolMembersPanel({
  schoolId,
  schoolName,
  canInvite,
  canManageStatus,
  canManageRole,
  canManageClassAssignments,
  currentUserId,
  members,
  invitations,
  grades,
  sections,
  sectionsLoadFailed,
  teacherAssignments,
  staffQuota = null,
}: {
  schoolId: string;
  schoolName: string;
  canInvite: boolean;
  canManageStatus: boolean;
  canManageRole: boolean;
  canManageClassAssignments: boolean;
  currentUserId: string;
  members: SchoolMemberRow[];
  invitations: SchoolPendingInviteRow[];
  grades: SchoolGradeRow[];
  sections: SchoolSectionRow[];
  sectionsLoadFailed?: boolean;
  teacherAssignments: TeacherSectionAssignmentRow[];
  staffQuota?: StaffQuotaSnapshot | null;
}) {
  const [inviteState, inviteAction, invitePending] = useActionState(createSchoolInvitationAction, initialState);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteDirty, setInviteDirty] = useState(false);
  const [inviteFormKey, setInviteFormKey] = useState(0);
  const [inviteConfirmOpen, setInviteConfirmOpen] = useState(false);
  const [confirmedInviteUrl, setConfirmedInviteUrl] = useState<string | null>(null);
  const [seenInviteToken, setSeenInviteToken] = useState<string | null>(null);

  useEffect(() => {
    if (!inviteState.inviteUrl || !inviteState.success) {
      return;
    }
    if (inviteState.inviteUrl === seenInviteToken) {
      return;
    }
    setSeenInviteToken(inviteState.inviteUrl);
    setConfirmedInviteUrl(inviteState.inviteUrl);
    setInviteOpen(false);
    setInviteDirty(false);
    setInviteConfirmOpen(true);
  }, [inviteState.inviteUrl, inviteState.success, seenInviteToken]);

  const accountantCapReached = staffQuota?.accountants.remaining === 0;
  const teacherCapReached = staffQuota?.teachers.remaining === 0;

  return (
    <div>
      {staffQuota ? <PlanStaffQuotaBanner schoolId={schoolId} snapshot={staffQuota} /> : null}

      <section className="rounded-2xl border border-line bg-paper p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold tracking-wide text-ink uppercase">Staff &amp; roles</h2>
            <p className="mt-1 max-w-2xl text-xs text-muted">
              Invitations for {schoolName} are time-bound and single-use. Owner access is provisioned by the platform. Counts in Plan usage match the
              tables below.
            </p>
          </div>
          {canInvite ? (
            <button
              type="button"
              onClick={() => {
                setInviteDirty(false);
                setInviteFormKey((key) => key + 1);
                setInviteOpen(true);
              }}
              className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white"
            >
              + Invite member
            </button>
          ) : null}
        </div>
      </section>

      <section aria-labelledby="members-heading" className="mt-8">
        <h2 id="members-heading" className="mb-4 text-sm font-semibold tracking-wide text-ink uppercase">
          Current members
        </h2>
        <SchoolDataTable
          rows={members}
          rowKey={(row) => row.id}
          searchPlaceholder="Search members"
          searchText={(row) => [row.fullName ?? "", row.role, row.status].join(" ")}
          filterOptions={[
            { value: "active", label: "Active" },
            { value: "suspended", label: "Suspended" },
            { value: "revoked", label: "Revoked" },
          ]}
          filterValue={(row) => row.status}
          emptyMessage="No members yet."
          exportFileName="school-members"
          columns={[
            {
              id: "name",
              header: "Name",
              cell: (row) => {
                const isSelf = row.userId === currentUserId;
                return <PersonCell name={`${row.fullName ?? "Member"}${isSelf ? " (you)" : ""}`} secondary={row.role} />;
              },
            },
            {
              id: "role",
              header: "Role",
              cell: (row) => <span className="capitalize">{row.role}</span>,
            },
            {
              id: "status",
              header: "Status",
              cell: (row) => <StatusBadge status={row.status} />,
            },
            {
              id: "action",
              header: "Action",
              cell: (row) => (
                <MemberActions
                  member={row}
                  schoolId={schoolId}
                  currentUserId={currentUserId}
                  canManageRole={canManageRole}
                  canManageStatus={canManageStatus}
                  canManageClassAssignments={canManageClassAssignments}
                  grades={grades}
                  sections={sections}
                  sectionsLoadFailed={sectionsLoadFailed}
                  teacherAssignments={teacherAssignments}
                />
              ),
            },
          ]}
        />
      </section>

      <SimpleCsvImportPanel
        schoolId={schoolId}
        canManage={canInvite}
        templateId="staff"
        heading="Bulk staff invites"
        description="Upload a CSV to create multiple pending invitations. Share each invite link from the list below."
        action={importSchoolStaffInvitesCsvAction}
      />

      <section aria-labelledby="invites-heading" className="mt-10 rounded-2xl border border-line bg-paper p-4 sm:p-5">
        <h2 id="invites-heading" className="text-sm font-semibold tracking-wide text-ink uppercase">
          Pending invitations
        </h2>
        <p className="mt-1 mb-4 max-w-2xl text-xs text-muted">Pending invites reserve a seat on your plan until accepted, revoked, or expired.</p>
        <SchoolDataTable
          rows={invitations}
          rowKey={(row) => row.id}
          searchPlaceholder="Search invitations"
          searchText={(row) => [row.email, row.role].join(" ")}
          emptyMessage="No pending invitations."
          exportFileName="school-invitations"
          selectable={false}
          columns={[
            {
              id: "email",
              header: "Email",
              cell: (row) => <span className="font-medium text-teal">{row.email}</span>,
            },
            {
              id: "role",
              header: "Role",
              cell: (row) => <span className="capitalize">{row.role}</span>,
            },
            {
              id: "expires",
              header: "Expires",
              cell: (row) => formatListDate(row.expiresAt.slice(0, 10)),
            },
            {
              id: "action",
              header: "Action",
              cell: (row) => (
                <SchoolInvitationRowActions invitationId={row.id} schoolId={schoolId} email={row.email} role={row.role} canManage={canInvite} />
              ),
            },
          ]}
        />
      </section>

      <FormDialog
        key={inviteFormKey}
        open={inviteOpen}
        onClose={() => {
          setInviteOpen(false);
          setInviteDirty(false);
        }}
        title="Invite member"
        description={`Send a single-use invitation for ${schoolName}.`}
        submitLabel="Create invitation"
        formAction={inviteAction}
        busy={invitePending}
        dirty={inviteDirty}
        onDirtyChange={setInviteDirty}
        error={inviteState.error}
      >
        <input type="hidden" name="school_id" value={schoolId} />
        {teacherCapReached ? (
          <p role="status" className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
            Teacher seats are full on your plan (active accounts + pending invites). Choose another role or upgrade under Plan &amp; billing.
          </p>
        ) : null}
        {accountantCapReached ? (
          <p role="status" className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
            Accountant slots are full on your plan (active + pending invites). Choose another role or upgrade under Plan &amp; billing.
          </p>
        ) : null}
        <DialogField id="invite-email" name="email" label="Email" type="email" required />
        <DialogSelect
          id="invite-role"
          name="role"
          label="Role"
          required
          defaultValue="teacher"
          options={[
            { value: "admin", label: "Admin" },
            { value: "teacher", label: "Teacher" },
            { value: "accountant", label: "Accountant" },
            { value: "staff", label: "Staff" },
          ]}
        />
      </FormDialog>

      {inviteConfirmOpen && confirmedInviteUrl ? (
        <AppDialog
          open={inviteConfirmOpen}
          onClose={() => {
            setInviteConfirmOpen(false);
            setInviteFormKey((key) => key + 1);
          }}
          title="Invitation created"
          description="Share this link once with the invitee. Email delivery is not wired yet."
          size="md"
          footer={
            <button
              type="button"
              onClick={() => {
                setInviteConfirmOpen(false);
                setInviteFormKey((key) => key + 1);
              }}
              className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white"
            >
              Done
            </button>
          }
        >
          <div className="space-y-4">
            <p className="text-sm text-ink" role="status">
              {inviteState.invitedEmail ? (
                <>
                  Invitation for <span className="font-medium">{inviteState.invitedEmail}</span> is ready.
                </>
              ) : (
                inviteState.success
              )}
            </p>
            <CopyableInvitationLink url={confirmedInviteUrl} label="Invite link (shown once)" />
            {canManageClassAssignments ? (
              <p className="text-xs text-muted">
                For teachers: after they accept, open their row under Current members →{" "}
                <span className="font-medium text-ink">Class assignments</span> to choose sections.
              </p>
            ) : null}
          </div>
        </AppDialog>
      ) : null}
    </div>
  );
}

function MemberActions({
  member,
  schoolId,
  currentUserId,
  canManageRole,
  canManageStatus,
  canManageClassAssignments,
  grades,
  sections,
  sectionsLoadFailed,
  teacherAssignments,
}: {
  member: SchoolMemberRow;
  schoolId: string;
  currentUserId: string;
  canManageRole: boolean;
  canManageStatus: boolean;
  canManageClassAssignments: boolean;
  grades: SchoolGradeRow[];
  sections: SchoolSectionRow[];
  sectionsLoadFailed?: boolean;
  teacherAssignments: TeacherSectionAssignmentRow[];
}) {
  const isSelf = member.userId === currentUserId;
  const isOwner = member.role === "owner";
  const showRole = canManageRole && !isOwner && !isSelf;
  const showStatus = canManageStatus && !isSelf;

  const [roleState, roleAction, rolePending] = useActionState(setSchoolMembershipRoleAction, initialState);
  const [statusState, statusAction, statusPending] = useActionState(setSchoolMembershipStatusAction, initialState);
  const [recoveryState, recoveryAction, recoveryPending] = useActionState(requestSchoolStaffPasswordRecoveryAction, initialState);
  const roleDialog = useActionDialog(roleState);
  const statusDialog = useActionDialog(statusState);
  const recoveryDialog = useActionDialog(recoveryState);
  const [nextStatus, setNextStatus] = useState<"active" | "suspended" | "revoked" | null>(null);

  const showClasses = canManageClassAssignments && member.role === "teacher" && member.status === "active";
  const showRecovery = canManageStatus && !isSelf && !isOwner && member.status === "active";

  if (!showRole && !showStatus && !showClasses && !showRecovery) {
    return <span className="text-muted">—</span>;
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {showClasses ? (
        <TeacherClassAssignmentsDialog
          schoolId={schoolId}
          teacherUserId={member.userId}
          teacherName={member.fullName ?? "Teacher"}
          grades={grades}
          sections={sections}
          sectionsLoadFailed={sectionsLoadFailed}
          assignments={teacherAssignments}
        />
      ) : null}
      {showRecovery ? (
        <button type="button" onClick={recoveryDialog.openDialog} className="text-ink-soft underline-offset-2 hover:underline">
          Request password reset
        </button>
      ) : null}
      {showRole ? (
        <button type="button" onClick={roleDialog.openDialog} className="text-ink-soft underline-offset-2 hover:underline">
          Edit role
        </button>
      ) : null}
      {showStatus && member.status !== "active" ? (
        <button
          type="button"
          onClick={() => {
            setNextStatus("active");
            statusDialog.openDialog();
          }}
          className="text-ink-soft underline-offset-2 hover:underline"
        >
          Activate
        </button>
      ) : null}
      {showStatus && member.status === "active" ? (
        <button
          type="button"
          onClick={() => {
            setNextStatus("suspended");
            statusDialog.openDialog();
          }}
          className="text-ink-soft underline-offset-2 hover:underline"
        >
          Suspend
        </button>
      ) : null}
      {showStatus && member.status !== "revoked" ? (
        <button
          type="button"
          onClick={() => {
            setNextStatus("revoked");
            statusDialog.openDialog();
          }}
          className="text-red-700 underline-offset-2 hover:underline"
        >
          Revoke
        </button>
      ) : null}

      <FormDialog
        open={roleDialog.open}
        onClose={roleDialog.closeDialog}
        title="Edit member role"
        description={`Update the role for ${member.fullName ?? "this member"}.`}
        submitLabel="Save role"
        formAction={roleAction}
        busy={rolePending}
        dirty={roleDialog.dirty}
        onDirtyChange={roleDialog.setDirty}
        error={roleState.error}
      >
        <input type="hidden" name="membership_id" value={member.id} />
        <input type="hidden" name="school_id" value={schoolId} />
        <DialogSelect
          id={`role-${member.id}`}
          name="role"
          label="Role"
          required
          defaultValue={member.role}
          options={[
            { value: "admin", label: "Admin" },
            { value: "teacher", label: "Teacher" },
            { value: "accountant", label: "Accountant" },
            { value: "staff", label: "Staff" },
          ]}
        />
      </FormDialog>

      <FormDialog
        open={statusDialog.open && nextStatus !== null}
        onClose={() => {
          statusDialog.closeDialog();
          setNextStatus(null);
        }}
        title={nextStatus === "active" ? "Activate member" : nextStatus === "suspended" ? "Suspend member" : "Revoke member"}
        description={
          nextStatus === "active"
            ? `Restore access for ${member.fullName ?? "this member"}?`
            : nextStatus === "suspended"
              ? `Suspend ${member.fullName ?? "this member"}? They will lose access on the next request.`
              : `Revoke ${member.fullName ?? "this member"} permanently from this school?`
        }
        submitLabel={nextStatus === "active" ? "Activate" : nextStatus === "suspended" ? "Suspend" : "Revoke"}
        formAction={statusAction}
        busy={statusPending}
        error={statusState.error}
        tone={nextStatus === "active" ? "default" : "danger"}
      >
        <input type="hidden" name="membership_id" value={member.id} />
        <input type="hidden" name="school_id" value={schoolId} />
        <input type="hidden" name="status" value={nextStatus ?? ""} />
      </FormDialog>

      <FormDialog
        open={recoveryDialog.open}
        onClose={recoveryDialog.closeDialog}
        title="Request password reset"
        description={`Submit a platform recovery request for ${member.fullName ?? "this member"}. You cannot set or see their password.`}
        submitLabel="Submit request"
        formAction={recoveryAction}
        busy={recoveryPending}
        onDirtyChange={recoveryDialog.setDirty}
        error={recoveryState.error}
      >
        <input type="hidden" name="membership_id" value={member.id} />
        <input type="hidden" name="school_id" value={schoolId} />
        <DialogTextarea
          id={`recovery-reason-${member.id}`}
          name="reason"
          label="Reason for reset"
          required
          rows={3}
          placeholder="For example: staff member locked out after device change."
        />
      </FormDialog>
    </div>
  );
}

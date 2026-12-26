"use client";

import { useActionState, useEffect, useState } from "react";

import { AppDialog, DialogField, FormDialog } from "@/components/ui/dialog";
import { useActionDialog } from "@/components/ui/use-action-dialog";
import { PlanStaffQuotaBanner } from "@/features/schools/billing/plan-staff-quota-banner";
import type { StaffQuotaSnapshot } from "@/features/schools/billing/plan-staff-quota.shared";
import { SimpleCsvImportPanel } from "@/features/schools/bulk-import/simple-csv-import-panel";
import { CopyableInvitationLink } from "@/features/schools/invitations/share-activation-link";
import { createSchoolInvitationAction, type SchoolMembershipActionState } from "@/features/schools/members/actions";
import { SchoolInvitationRowActions } from "@/features/schools/members/invitation-row-actions";
import type { SchoolMemberRow, SchoolPendingInviteRow } from "@/features/schools/members/queries";
import type { SchoolTeacherRow } from "@/features/schools/teachers/queries";
import { importSchoolTeachersCsvAction } from "@/features/schools/teachers/import/actions";
import { PersonCell, SchoolDataTable, StatusBadge, formatListDate } from "@/features/schools/ui/data-table";

const inviteInitial: SchoolMembershipActionState = { error: null, success: null, inviteUrl: null };

type Props = {
  schoolId: string;
  schoolName: string;
  teacherMembers: SchoolMemberRow[];
  teacherInvitations: SchoolPendingInviteRow[];
  directoryTeachers: SchoolTeacherRow[];
  canInvite: boolean;
  staffQuota?: StaffQuotaSnapshot | null;
};

export function SchoolTeachersPanel({
  schoolId,
  schoolName,
  teacherMembers,
  teacherInvitations,
  directoryTeachers,
  canInvite,
  staffQuota = null,
}: Props) {
  const teacherSlotsLeft = staffQuota?.teachers.remaining;
  const teacherCapReached = teacherSlotsLeft === 0;
  const activeDirectoryCount = directoryTeachers.filter((t) => t.status === "active").length;

  const [inviteState, inviteAction, invitePending] = useActionState(createSchoolInvitationAction, inviteInitial);
  const inviteDialog = useActionDialog(inviteState);
  const [inviteFormKey, setInviteFormKey] = useState(0);
  const [inviteLinkOpen, setInviteLinkOpen] = useState(false);
  const [confirmedInviteUrl, setConfirmedInviteUrl] = useState<string | null>(null);
  const [seenInviteToken, setSeenInviteToken] = useState<string | null>(null);

  useEffect(() => {
    if (!inviteState.inviteUrl || !inviteState.success) return;
    if (inviteState.inviteUrl === seenInviteToken) return;
    setSeenInviteToken(inviteState.inviteUrl);
    setConfirmedInviteUrl(inviteState.inviteUrl);
    inviteDialog.closeDialog();
    setInviteLinkOpen(true);
  }, [inviteState.inviteUrl, inviteState.success, seenInviteToken, inviteDialog]);

  return (
    <div>
      {staffQuota ? (
        <PlanStaffQuotaBanner schoolId={schoolId} snapshot={staffQuota} showAccountants={false} teacherDirectoryProfiles={activeDirectoryCount} />
      ) : null}

      <section aria-labelledby="teacher-accounts-heading" className="rounded-2xl border border-line bg-paper p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="teacher-accounts-heading" className="text-sm font-semibold tracking-wide text-ink uppercase">
              Active teacher accounts
            </h2>
            <p className="mt-1 max-w-2xl text-xs text-muted">
              Teachers who accepted an invite and can sign in. Class assignments and academic profiles are managed after they join.
            </p>
          </div>
          {canInvite ? (
            <button
              type="button"
              onClick={() => {
                setInviteFormKey((k) => k + 1);
                inviteDialog.openDialog();
              }}
              disabled={teacherCapReached}
              title={teacherCapReached ? "Your plan has no teacher seats left. Upgrade under Plan & billing." : undefined}
              className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              + Invite teacher
            </button>
          ) : null}
        </div>

        <div className="mt-4">
          <SchoolDataTable
            rows={teacherMembers}
            rowKey={(row) => row.id}
            searchPlaceholder="Search active teachers"
            searchText={(row) => [row.fullName ?? "", row.role, row.status].join(" ")}
            emptyMessage="No active teacher accounts yet. Invite teachers or import a CSV to create pending invites."
            exportFileName="teacher-accounts"
            selectable={false}
            columns={[
              {
                id: "name",
                header: "Name",
                cell: (row) => <PersonCell name={row.fullName ?? "Teacher"} secondary="Teacher account" />,
              },
              {
                id: "status",
                header: "Status",
                cell: (row) => <StatusBadge status={row.status} />,
              },
            ]}
          />
        </div>
      </section>

      <section aria-labelledby="teacher-invites-heading" className="mt-8 rounded-2xl border border-line bg-paper p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="teacher-invites-heading" className="text-sm font-semibold tracking-wide text-ink uppercase">
              Pending teacher invites
            </h2>
            <p className="mt-1 max-w-2xl text-xs text-muted">
              Each row reserves one teacher seat until the invite is accepted, revoked, or expires. Resend creates a new link and invalidates the old
              one.
            </p>
          </div>
        </div>

        <div className="mt-4">
          <SchoolDataTable
            rows={teacherInvitations}
            rowKey={(row) => row.id}
            searchPlaceholder="Search pending invites"
            searchText={(row) => [row.email, row.role].join(" ")}
            emptyMessage="No pending teacher invitations."
            exportFileName="teacher-invitations"
            selectable={false}
            columns={[
              {
                id: "email",
                header: "Email",
                cell: (row) => <span className="font-medium text-teal">{row.email}</span>,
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
        </div>

        <div className="mt-8">
          <SimpleCsvImportPanel
            schoolId={schoolId}
            canManage={canInvite}
            templateId="teachers"
            heading="Bulk teacher invites"
            description="Upload a CSV to create pending teacher invitations (email required). Rows appear in the table above—share each link after import."
            action={importSchoolTeachersCsvAction}
          />
        </div>
      </section>

      <FormDialog
        key={inviteFormKey}
        open={inviteDialog.open}
        onClose={inviteDialog.closeDialog}
        title="Invite teacher"
        description={`Send a single-use teacher invitation for ${schoolName}.`}
        submitLabel="Create invitation"
        formAction={inviteAction}
        busy={invitePending}
        dirty={inviteDialog.dirty}
        onDirtyChange={inviteDialog.setDirty}
        error={inviteState.error}
      >
        <input type="hidden" name="school_id" value={schoolId} />
        <input type="hidden" name="role" value="teacher" />
        {teacherCapReached ? (
          <p role="status" className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
            Teacher seats are full on your plan (active accounts + pending invites). Revoke a pending invite or upgrade under Plan &amp; billing.
          </p>
        ) : null}
        <DialogField id="teacher-invite-email" name="email" label="Email" type="email" required />
      </FormDialog>

      {inviteLinkOpen && confirmedInviteUrl ? (
        <AppDialog
          open={inviteLinkOpen}
          onClose={() => {
            setInviteLinkOpen(false);
            setInviteFormKey((k) => k + 1);
          }}
          title="Invitation created"
          description="Share this link once with the teacher. Email delivery is not wired yet."
          size="md"
          footer={
            <button
              type="button"
              onClick={() => {
                setInviteLinkOpen(false);
                setInviteFormKey((k) => k + 1);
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
          </div>
        </AppDialog>
      ) : null}
    </div>
  );
}

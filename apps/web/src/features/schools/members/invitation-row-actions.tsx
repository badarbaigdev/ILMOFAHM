"use client";

import { useActionState, useEffect, useState } from "react";

import { AppDialog, FormDialog } from "@/components/ui/dialog";
import { useActionDialog } from "@/components/ui/use-action-dialog";
import { CopyableInvitationLink } from "@/features/schools/invitations/share-activation-link";
import { resendSchoolInvitationAction, revokeSchoolInvitationAction, type SchoolMembershipActionState } from "@/features/schools/members/actions";

const initialState: SchoolMembershipActionState = {
  error: null,
  success: null,
  inviteUrl: null,
};

type Props = {
  invitationId: string;
  schoolId: string;
  email: string;
  role: string;
  canManage: boolean;
};

export function SchoolInvitationRowActions({ invitationId, schoolId, email, role, canManage }: Props) {
  const [revokeState, revokeAction, revokePending] = useActionState(revokeSchoolInvitationAction, initialState);
  const [resendState, resendAction, resendPending] = useActionState(resendSchoolInvitationAction, initialState);
  const revokeDialog = useActionDialog(revokeState);
  const resendDialog = useActionDialog(resendState);
  const [resendLinkOpen, setResendLinkOpen] = useState(false);
  const [resendLink, setResendLink] = useState<string | null>(null);
  const [seenResendToken, setSeenResendToken] = useState<string | null>(null);

  useEffect(() => {
    if (!resendState.inviteUrl || !resendState.success) return;
    if (resendState.inviteUrl === seenResendToken) return;
    setSeenResendToken(resendState.inviteUrl);
    setResendLink(resendState.inviteUrl);
    setResendLinkOpen(true);
    resendDialog.closeDialog();
  }, [resendState.inviteUrl, resendState.success, seenResendToken, resendDialog]);

  if (!canManage) {
    return <span className="text-muted">—</span>;
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <button type="button" onClick={resendDialog.openDialog} className="text-ink-soft underline-offset-2 hover:underline">
          Resend
        </button>
        <button type="button" onClick={revokeDialog.openDialog} className="text-red-700 underline-offset-2 hover:underline">
          Revoke
        </button>
      </div>

      <FormDialog
        open={resendDialog.open}
        onClose={resendDialog.closeDialog}
        title="Resend invitation"
        description={`Create a new single-use link for ${email}? The current link will stop working immediately.`}
        submitLabel={resendPending ? "Creating link…" : "Create new link"}
        formAction={resendAction}
        busy={resendPending}
        error={resendState.error}
      >
        <input type="hidden" name="invitation_id" value={invitationId} />
        <input type="hidden" name="school_id" value={schoolId} />
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="role" value={role} />
      </FormDialog>

      <FormDialog
        open={revokeDialog.open}
        onClose={revokeDialog.closeDialog}
        title="Revoke invitation"
        description={`Cancel the pending invitation for ${email}? They will no longer be able to accept this link.`}
        submitLabel="Revoke invitation"
        formAction={revokeAction}
        busy={revokePending}
        error={revokeState.error}
        tone="danger"
      >
        <input type="hidden" name="invitation_id" value={invitationId} />
        <input type="hidden" name="school_id" value={schoolId} />
      </FormDialog>

      {resendLinkOpen && resendLink ? (
        <AppDialog
          open={resendLinkOpen}
          onClose={() => setResendLinkOpen(false)}
          title="New invitation link"
          description="Share this link once with the invitee. Email delivery is not wired yet."
          size="md"
          footer={
            <button type="button" onClick={() => setResendLinkOpen(false)} className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white">
              Done
            </button>
          }
        >
          <div className="space-y-4">
            <p className="text-sm text-ink" role="status">
              {resendState.success}
            </p>
            <CopyableInvitationLink url={resendLink} label="Invite link (shown once)" />
          </div>
        </AppDialog>
      ) : null}
    </>
  );
}

"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { AppDialog, DialogField, DialogTextarea, FormDialog } from "@/components/ui/dialog";
import { FormSubmitButton, LoadingSubmitButton, submitButtonInkClass, submitButtonSecondaryClass } from "@/components/ui/submit-button";
import { useActionDialog } from "@/components/ui/use-action-dialog";
import { ApproveProvisionFields } from "@/features/school-applications/approve-provision-fields";
import { FreshActivationLinkPanel } from "@/features/schools/invitations/share-activation-link";
import {
  initialRegisterInstitutionFromLeadState,
  registerInstitutionFromMarketingLeadAction,
} from "@/features/marketing-inbound/register-institution-action";
import {
  marketingLeadApplicationId,
  marketingLeadInstitutionType,
  marketingLeadProvisionedSchoolId,
} from "@/features/marketing-inbound/lead-payload";
import type { StudioRenderContext } from "@/features/platform/marketing-studio/studio-types";
import { marketingLeadKindLabel, marketingLeadStatusLabel } from "@/features/marketing-inbound/labels";
import type { MarketingLeadEmailPreview } from "@/features/marketing-inbound/lead-email-preview";
import {
  createMarketingLeadOperatorAction,
  initialCreateMarketingLeadOperatorState,
  updateMarketingLeadStatusAction,
} from "@/features/marketing-inbound/operator-actions";
import type { MarketingLeadKind, MarketingLeadRow } from "@/features/marketing-inbound/types";
import { MARKETING_LEAD_STATUSES } from "@/features/marketing-inbound/types";
import { EmailHtmlPreview } from "@/components/ui/email-html-preview";
import { ConsoleEmptyPlaceholder } from "@/components/ui/console-empty-placeholder";

export function MarketingLeadStatusForm({ lead }: { lead: MarketingLeadRow }) {
  return (
    <form action={updateMarketingLeadStatusAction} className="rounded-xl border border-line bg-paper-elevated p-5">
      <h3 className="font-semibold text-ink">Update status</h3>
      <input type="hidden" name="leadId" value={lead.id} />
      <label className="mt-3 block text-sm">
        Status
        <select name="status" defaultValue={lead.status} className="mt-1 w-full rounded-lg border border-line px-3 py-2">
          {MARKETING_LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>
              {marketingLeadStatusLabel[s]}
            </option>
          ))}
        </select>
      </label>
      <label className="mt-3 block text-sm">
        Operator notes
        <textarea
          name="operatorNotes"
          defaultValue={lead.operatorNotes ?? ""}
          className="mt-1 min-h-24 w-full rounded-lg border border-line px-3 py-2"
        />
      </label>
      <FormSubmitButton className={`${submitButtonInkClass} mt-4`} pendingLabel="Saving…">
        Save
      </FormSubmitButton>
    </form>
  );
}

export function MarketingLeadEmailPreviewPanel({ lead, preview }: { lead: MarketingLeadRow; preview: MarketingLeadEmailPreview }) {
  return (
    <div className="rounded-xl border border-line bg-paper-elevated p-5">
      <h3 className="font-semibold text-ink">Reply email</h3>
      <p className="mt-1 text-sm text-muted">
        Branded draft for {lead.contactEmail}. Layout follows Design studio → Email (headers, footer blocks, and school name toggles).
      </p>
      {preview.templateName ? (
        <p className="mt-2 text-xs text-muted">
          Template: <span className="text-ink">{preview.templateName}</span>
          {preview.subject ? (
            <>
              {" "}
              · Subject: <span className="text-ink">{preview.subject}</span>
            </>
          ) : null}
        </p>
      ) : null}
      {preview.enabledIncludes.length > 0 || preview.disabledIncludes.length > 0 ? (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-medium text-teal">Studio email options</summary>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Shown</p>
              <ul className="mt-1 list-inside list-disc text-ink">
                {preview.enabledIncludes.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            {preview.disabledIncludes.length > 0 ? (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">Hidden</p>
                <ul className="mt-1 list-inside list-disc text-muted">
                  {preview.disabledIncludes.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </details>
      ) : null}
      {preview.html ? (
        <>
          <EmailHtmlPreview title="Email preview" html={preview.html} className="mt-3 w-full" />
          <details className="mt-3">
            <summary className="cursor-pointer text-sm font-medium text-teal">HTML source</summary>
            <textarea readOnly className="mt-2 max-h-64 w-full overflow-auto font-mono text-xs" rows={12} value={preview.html} />
          </details>
        </>
      ) : (
        <div className="mt-3">
          <ConsoleEmptyPlaceholder
            title="Email preview unavailable"
            description="Save email layout in Design studio → Email to generate branded replies here."
            minHeight="10rem"
          />
        </div>
      )}
    </div>
  );
}

export function MarketingLeadRegisterDialog({ kind, canManage }: { kind: MarketingLeadKind; canManage: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(createMarketingLeadOperatorAction, initialCreateMarketingLeadOperatorState);
  const formState = state ?? initialCreateMarketingLeadOperatorState;
  const fieldErrors = formState.fieldErrors ?? {};

  if (!canManage) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="cursor-pointer rounded-lg border border-line bg-paper-elevated px-4 py-2 text-sm font-semibold text-ink hover:border-teal/40"
      >
        Register inbound
      </button>
      <AppDialog
        open={open}
        onClose={() => setOpen(false)}
        title={`Register ${marketingLeadKindLabel[kind]}`}
        description="Record a lead you received by phone, WhatsApp, or email. This does not send mail automatically."
        size="lg"
        busy={pending}
        footer={null}
      >
        <form action={formAction} className="space-y-3">
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="sourcePath" value="platform/admin" />
          {formState.error ? (
            <p role="alert" className="text-sm text-red-700">
              {formState.error}
            </p>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              Contact name
              <input name="contactName" className="mt-1 w-full rounded-lg border border-line px-3 py-2" />
            </label>
            <label className="block text-sm">
              Email <span className="text-red-700">*</span>
              <input name="contactEmail" type="email" required className="mt-1 w-full rounded-lg border border-line px-3 py-2" />
              {fieldErrors.contactEmail ? <span className="mt-1 block text-xs text-red-700">{fieldErrors.contactEmail}</span> : null}
            </label>
            <label className="block text-sm">
              Phone
              <input name="contactPhone" className="mt-1 w-full rounded-lg border border-line px-3 py-2" />
            </label>
            <label className="block text-sm">
              School name
              <input name="schoolName" className="mt-1 w-full rounded-lg border border-line px-3 py-2" />
            </label>
            <label className="block text-sm">
              City
              <input name="city" className="mt-1 w-full rounded-lg border border-line px-3 py-2" />
            </label>
            <label className="block text-sm">
              Subject
              <input name="subject" className="mt-1 w-full rounded-lg border border-line px-3 py-2" />
            </label>
          </div>
          <label className="block text-sm">
            Message / notes
            <textarea name="message" rows={4} className="mt-1 w-full rounded-lg border border-line px-3 py-2" />
          </label>
          <p className="text-xs text-muted">
            After saving you will open the new lead to update status and copy the reply email.{" "}
            <Link href="/platform/design-studio" className="text-teal underline-offset-2 hover:underline">
              Design studio
            </Link>
          </p>
          <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
            <button type="button" onClick={() => setOpen(false)} disabled={pending} className={submitButtonSecondaryClass}>
              Cancel
            </button>
            <LoadingSubmitButton pending={pending} className={submitButtonInkClass} pendingLabel="Creating…">
              Create lead
            </LoadingSubmitButton>
          </div>
        </form>
      </AppDialog>
    </>
  );
}

export function MarketingLeadRegisterInstitutionPanel({
  lead,
  emailRenderContext,
  canRegister,
}: {
  lead: MarketingLeadRow;
  emailRenderContext: StudioRenderContext;
  canRegister: boolean;
}) {
  const provisionedSchoolId = marketingLeadProvisionedSchoolId(lead.payload);
  const applicationId = marketingLeadApplicationId(lead.payload);
  const institutionTypeFromPayload = marketingLeadInstitutionType(lead.payload);
  const defaultSchoolName = lead.schoolName?.trim() || "";
  const applicantName = lead.contactName?.trim() || lead.contactEmail;

  const [dialogOpen, setDialogOpen] = useState(false);
  const [institutionType, setInstitutionType] = useState(institutionTypeFromPayload);
  const [state, formAction, pending] = useActionState(registerInstitutionFromMarketingLeadAction, initialRegisterInstitutionFromLeadState);
  const registerDialog = useActionDialog(state);

  if (!canRegister) {
    return null;
  }

  if (provisionedSchoolId) {
    return (
      <section className="rounded-xl border border-teal/30 bg-teal/5 p-5">
        <h3 className="font-semibold text-ink">Institution registered</h3>
        <p className="mt-1 text-sm text-muted">This marketing lead is linked to a provisioned school on the platform.</p>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <Link href={`/platform/schools/${provisionedSchoolId}`} className="font-medium text-teal underline-offset-2 hover:underline">
            Open school
          </Link>
          {applicationId ? (
            <Link href={`/platform/requests/${applicationId}`} className="font-medium text-teal underline-offset-2 hover:underline">
              Open registration request
            </Link>
          ) : null}
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-line bg-paper-elevated p-5">
      <h3 className="font-semibold text-ink">Register institution</h3>
      <p className="mt-1 text-sm text-muted">
        Create the school tenant, default campus, and owner invitation — the same controlled path as{" "}
        <Link href="/platform/requests" className="text-teal underline-offset-2 hover:underline">
          School requests
        </Link>
        . Use the marketing reply email below for acknowledgement; share the owner activation link after registering.
      </p>
      {state.success ? (
        <p role="status" className="mt-3 text-sm text-teal">
          {state.success}
        </p>
      ) : null}
      <button type="button" onClick={() => setDialogOpen(true)} className={`${submitButtonInkClass} mt-4`}>
        Register institution…
      </button>

      <FormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Register institution from lead"
        description="Approves a school application record and provisions the tenant. Share the owner activation link after success."
        submitLabel="Register institution"
        formAction={formAction}
        busy={pending}
        dirty={registerDialog.dirty}
        onDirtyChange={registerDialog.setDirty}
        error={state.error}
        size="lg"
      >
        <input type="hidden" name="leadId" value={lead.id} />
        <input type="hidden" name="leadKind" value={lead.kind} />
        <DialogTextarea id="register-review-notes" name="review_notes" label="Review notes (optional)" rows={2} />
        <DialogField id="register-campus" name="campus_name" label="Default campus name" defaultValue="Main campus" />
        <label className="block text-sm">
          Institution type
          <select
            name="institution_type"
            value={institutionType}
            onChange={(e) => setInstitutionType(e.target.value as "school" | "academy" | "both")}
            className="mt-1 w-full rounded-lg border border-line px-3 py-2"
          >
            <option value="school">School</option>
            <option value="academy">Academy</option>
            <option value="both">School &amp; academy</option>
          </select>
        </label>
        <ApproveProvisionFields
          idPrefix="marketing-register"
          defaultSchoolName={defaultSchoolName}
          contactEmail={lead.contactEmail}
          applicantName={applicantName}
          institutionType={institutionType}
          emailRenderContext={emailRenderContext}
        />
        <label className="flex items-start gap-2 text-sm text-ink">
          <input type="checkbox" name="confirm_register" value="yes" required className="mt-1" />
          <span>
            I confirm provisioning a new school for this marketing lead (contact: <strong>{lead.contactEmail}</strong>).
          </span>
        </label>
      </FormDialog>

      {state.invitationToken ? (
        <div className="mt-6">
          <FreshActivationLinkPanel
            token={state.invitationToken}
            contactEmail={lead.contactEmail}
            ownerLoginEmail={state.ownerLoginEmail ?? ""}
            schoolName={defaultSchoolName || lead.contactEmail}
          />
        </div>
      ) : null}
    </section>
  );
}

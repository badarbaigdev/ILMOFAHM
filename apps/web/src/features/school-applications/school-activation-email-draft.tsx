"use client";

import { useMemo, useState } from "react";

import { StudioEmailIncludeFields } from "@/features/platform/marketing-studio/studio-email-include-fields";
import { defaultEmailStudioConfig } from "@/features/platform/marketing-studio/studio-defaults";
import type { EmailStudioConfig } from "@/features/platform/marketing-studio/studio-types";
import {
  renderSchoolOwnerActivationEmail,
  schoolOwnerActivationEmailSubject,
} from "@/features/school-applications/school-activation-email";

type Props = {
  contactEmail: string;
  recipientName: string;
  schoolName: string;
  ownerLoginEmail: string;
  schoolSlug: string;
  activationUrl: string;
};

export function SchoolActivationEmailDraft({
  contactEmail,
  recipientName,
  schoolName,
  ownerLoginEmail,
  schoolSlug,
  activationUrl,
}: Props) {
  const [emailConfig, setEmailConfig] = useState(defaultEmailStudioConfig);

  const subject = schoolOwnerActivationEmailSubject(schoolName);
  const html = useMemo(
    () =>
      renderSchoolOwnerActivationEmail(
        {
          recipientName,
          schoolName,
          ownerLoginEmail,
          activationUrl,
          portalHost: `${schoolSlug}.ilmofahm.com`,
        },
        { email: emailConfig },
      ),
    [
      recipientName,
      schoolName,
      ownerLoginEmail,
      activationUrl,
      schoolSlug,
      emailConfig,
    ],
  );

  const plainBody = [
    `Hello ${recipientName},`,
    ``,
    `Your ILMOFAHM school registration for ${schoolName} has been approved.`,
    ``,
    `School login email: ${ownerLoginEmail}`,
    `Activation link: ${activationUrl}`,
    ``,
    `Open the link, click Open school dashboard, then set a password.`,
    ``,
    `— The ILMOFAHM team`,
  ].join("\n");

  const mailto = `mailto:${encodeURIComponent(contactEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(plainBody)}`;

  return (
    <section className="mt-6 space-y-4 rounded-md border border-line bg-paper-elevated p-4">
      <h2 className="text-sm font-semibold tracking-wide text-ink uppercase">
        Email to applicant (manual send)
      </h2>
      <p className="text-sm text-muted">
        Send to <span className="font-medium text-ink">{contactEmail}</span>.
        The school signs in with{" "}
        <span className="font-mono text-ink">{ownerLoginEmail}</span> after
        activation.
      </p>

      <StudioEmailIncludeFields
        idPrefix="activation-email"
        config={emailConfig}
        onChange={setEmailConfig}
      />

      <div className="space-y-1">
        <p className="text-xs font-semibold text-muted uppercase">Subject</p>
        <p className="text-sm text-ink">{subject}</p>
      </div>

      <div className="overflow-hidden rounded-lg border border-line">
        <iframe
          title="Activation email preview"
          srcDoc={html}
          className="min-h-[280px] w-full bg-white"
          sandbox=""
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <a
          href={mailto}
          className="inline-flex rounded-md bg-teal px-4 py-2 text-sm font-medium text-white no-underline"
        >
          Open email draft
        </a>
      </div>
    </section>
  );
}

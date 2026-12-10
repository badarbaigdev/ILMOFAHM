"use client";

import Link from "next/link";
import { useMemo } from "react";

import { EmailHtmlPreview } from "@/components/ui/email-html-preview";
import {
  renderSchoolOwnerActivationEmail,
  schoolOwnerActivationEmailSubject,
} from "@/features/school-applications/school-activation-email";
import type { StudioRenderContext } from "@/features/platform/marketing-studio/studio-types";

type Props = {
  contactEmail: string;
  recipientName: string;
  schoolName: string;
  ownerLoginEmail: string;
  schoolSlug: string;
  activationUrl: string;
  renderContext: StudioRenderContext;
};

export function SchoolActivationEmailDraft({
  contactEmail,
  recipientName,
  schoolName,
  ownerLoginEmail,
  schoolSlug,
  activationUrl,
  renderContext,
}: Props) {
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
        renderContext,
      ),
    [
      recipientName,
      schoolName,
      ownerLoginEmail,
      activationUrl,
      schoolSlug,
      renderContext,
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
        activation. Header, footer, and include options match{" "}
        <Link
          href="/platform/design-studio"
          className="font-medium text-ink underline-offset-2 hover:underline"
        >
          Design studio → Email
        </Link>
        .
      </p>

      <div className="space-y-1">
        <p className="text-xs font-semibold text-muted uppercase">Subject</p>
        <p className="text-sm text-ink">{subject}</p>
      </div>

      <EmailHtmlPreview
        title="Activation email preview"
        html={html}
        className="w-full"
        maxHeight="min(75vh, 48rem)"
      />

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

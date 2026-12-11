import Link from "next/link";

import { EmailHtmlPreview } from "@/components/ui/email-html-preview";
import { getEmailTemplate } from "@/features/platform/marketing-studio/email-templates";
import type { StudioRenderContext } from "@/features/platform/marketing-studio/studio-types";

export function RegistrationEmailDraft({
  applicantName,
  schoolName,
  renderContext,
}: {
  applicantName: string;
  schoolName: string;
  renderContext: StudioRenderContext;
}) {
  const template = getEmailTemplate("registration_received");
  if (!template) return null;
  const html = template.render(
    {
      recipientName: applicantName,
      schoolName,
    },
    renderContext,
  );

  return (
    <section className="mt-8 rounded-xl border border-line bg-paper-elevated p-5">
      <h2 className="font-semibold text-ink">Reply email</h2>
      <p className="mt-1 text-sm text-muted">
        Subject: {template.subject}. Layout and includes follow{" "}
        <Link
          href="/platform/design-studio"
          className="font-medium text-ink underline-offset-2 hover:underline"
        >
          Design studio → Email
        </Link>{" "}
        (save settings there to update this preview).
      </p>
      <EmailHtmlPreview
        title="Registration acknowledgement email"
        html={html}
        className="mt-3 w-full"
      />
    </section>
  );
}

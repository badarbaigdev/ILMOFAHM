import { getEmailTemplate } from "@/features/platform/marketing-studio/email-templates";

export function RegistrationEmailDraft({
  applicantName,
  schoolName,
}: {
  applicantName: string;
  schoolName: string;
}) {
  const template = getEmailTemplate("registration_received");
  if (!template) return null;
  const html = template.render({
    recipientName: applicantName,
    schoolName,
  });

  return (
    <section className="mt-8 rounded-xl border border-line bg-paper-elevated p-5">
      <h2 className="font-semibold text-ink">Reply email</h2>
      <p className="mt-1 text-sm text-muted">
        Subject: {template.subject}
      </p>
      <iframe
        title="Registration acknowledgement email"
        srcDoc={html}
        className="mt-3 h-48 w-full rounded-lg border border-line bg-white"
      />
    </section>
  );
}
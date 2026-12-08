import { brand } from "@/lib/brand";

export type EmailTemplateId =
  | "demo_confirmation"
  | "trial_welcome"
  | "registration_received"
  | "contact_reply";

export type EmailTemplate = {
  id: EmailTemplateId;
  name: string;
  subject: string;
  description: string;
  render: (vars: EmailTemplateVars) => string;
};

export type EmailTemplateVars = {
  recipientName: string;
  schoolName?: string;
  demoSlot?: string;
  operatorName?: string;
};

const footer = `
<p style="margin:24px 0 0;font-size:12px;color:#5b6b7c;">
  ${brand.productName} · ${brand.institutionalLabel}<br />
  ${brand.tagline}
</p>`;

function wrapEmail(body: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>${brand.productName}</title></head>
<body style="margin:0;padding:24px;background:#eef3f8;font-family:'Segoe UI',sans-serif;color:#0b1f33;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #d7e0ea;border-radius:12px;">
    <tr><td style="padding:24px 28px;background:#0b1f33;color:#fff;border-radius:12px 12px 0 0;">
      <p style="margin:0;font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:#14b8a6;">${brand.institutionalLabel}</p>
      <p style="margin:6px 0 0;font-size:22px;font-weight:600;">${brand.productName}</p>
    </td></tr>
    <tr><td style="padding:28px;font-size:15px;line-height:1.55;">${body}${footer}</td></tr>
  </table>
</body></html>`;
}

export const EMAIL_TEMPLATES: EmailTemplate[] = [
  {
    id: "demo_confirmation",
    name: "Demo booking confirmation",
    subject: `Your ${brand.productName} demo is scheduled`,
    description: "Send after confirming a calendar demo slot.",
    render: (v) =>
      wrapEmail(`
<p>Hello ${v.recipientName},</p>
<p>Thank you for booking a live walkthrough of ${brand.productName}${v.schoolName ? ` for <strong>${v.schoolName}</strong>` : ""}.</p>
<p><strong>When:</strong> ${v.demoSlot ?? "We will confirm your slot shortly."}</p>
<p>We will meet over a video call and walk through attendance, fees, and school setup — bring your registrar or principal if they can join.</p>
<p>— ${v.operatorName ?? "The ILMOFAHM team"}</p>`),
  },
  {
    id: "trial_welcome",
    name: "Free trial welcome",
    subject: `Your ${brand.productName} trial school`,
    description: "Send when a trial workspace is provisioned.",
    render: (v) =>
      wrapEmail(`
<p>Hello ${v.recipientName},</p>
<p>Your one-month evaluation workspace${v.schoolName ? ` for <strong>${v.schoolName}</strong>` : ""} is being prepared on ${brand.productName}.</p>
<p>We will email sign-in instructions once your review is complete. Use this period to run attendance and setup workflows with your team.</p>
<p>— ${v.operatorName ?? "The ILMOFAHM team"}</p>`),
  },
  {
    id: "registration_received",
    name: "School registration received",
    subject: `We received your ${brand.productName} school application`,
    description: "Acknowledge formal registration applications.",
    render: (v) =>
      wrapEmail(`
<p>Hello ${v.recipientName},</p>
<p>We received your school registration application${v.schoolName ? ` for <strong>${v.schoolName}</strong>` : ""}.</p>
<p>A platform operator will review the details and follow up by email. This message does not grant login access yet.</p>
<p>— ${v.operatorName ?? "The ILMOFAHM team"}</p>`),
  },
  {
    id: "contact_reply",
    name: "Contact reply",
    subject: `Re: your message to ${brand.productName}`,
    description: "Generic reply to contact form messages.",
    render: (v) =>
      wrapEmail(`
<p>Hello ${v.recipientName},</p>
<p>Thank you for contacting ${brand.productName}. We have read your message and will respond with next steps shortly.</p>
<p>If you prefer WhatsApp or a demo, reply to this email and we will arrange it.</p>
<p>— ${v.operatorName ?? "The ILMOFAHM team"}</p>`),
  },
];

export function getEmailTemplate(
  id: EmailTemplateId,
): EmailTemplate | undefined {
  return EMAIL_TEMPLATES.find((t) => t.id === id);
}

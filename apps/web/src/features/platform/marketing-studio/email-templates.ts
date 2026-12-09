import { brand } from "@/lib/brand";

import { escapeHtml, renderBrandedEmailDocument } from "./branded-layout";
import { normalizeStudioRenderContext } from "./studio-render-context";
import type {
  StudioDocumentOptions,
  StudioRenderContext,
} from "./studio-types";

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
  render: (
    vars: EmailTemplateVars,
    context?: StudioRenderContext | Partial<StudioDocumentOptions>,
  ) => string;
};

export type EmailTemplateVars = {
  recipientName: string;
  schoolName?: string;
  demoSlot?: string;
  operatorName?: string;
};

function schoolPhrase(
  schoolName: string | undefined,
  context?: StudioRenderContext | Partial<StudioDocumentOptions>,
): string {
  const { email } = normalizeStudioRenderContext(context);
  if (!email.includes.school_name_in_body || !schoolName?.trim()) {
    return "";
  }
  return ` for <strong>${escapeHtml(schoolName.trim())}</strong>`;
}

export const EMAIL_TEMPLATES: EmailTemplate[] = [
  {
    id: "demo_confirmation",
    name: "Demo booking confirmation",
    subject: `Your ${brand.productName} demo is scheduled`,
    description: "Send after confirming a calendar demo slot.",
    render: (v, context) =>
      renderBrandedEmailDocument(
        `
<p>Hello ${escapeHtml(v.recipientName)},</p>
<p>Thank you for booking a live walkthrough of ${brand.productName}${schoolPhrase(v.schoolName, context)}.</p>
<p><strong>When:</strong> ${escapeHtml(v.demoSlot ?? "We will confirm your slot shortly.")}</p>
<p>We will meet over a video call and walk through attendance, fees, and school setup — bring your registrar or principal if they can join.</p>
<p>— ${escapeHtml(v.operatorName ?? "The ILMOFAHM team")}</p>`,
        context,
      ),
  },
  {
    id: "trial_welcome",
    name: "Free trial welcome",
    subject: `Your ${brand.productName} trial school`,
    description: "Send when a trial workspace is provisioned.",
    render: (v, context) =>
      renderBrandedEmailDocument(
        `
<p>Hello ${escapeHtml(v.recipientName)},</p>
<p>Your one-month evaluation workspace${schoolPhrase(v.schoolName, context)} is being prepared on ${brand.productName}.</p>
<p>We will email sign-in instructions once your review is complete. Use this period to run attendance and setup workflows with your team.</p>
<p>— ${escapeHtml(v.operatorName ?? "The ILMOFAHM team")}</p>`,
        context,
      ),
  },
  {
    id: "registration_received",
    name: "School registration received",
    subject: `We received your ${brand.productName} school application`,
    description: "Acknowledge formal registration applications.",
    render: (v, context) =>
      renderBrandedEmailDocument(
        `
<p>Hello ${escapeHtml(v.recipientName)},</p>
<p>We received your school registration application${schoolPhrase(v.schoolName, context)}.</p>
<p>A platform operator will review the details and follow up by email. This message does not grant login access yet.</p>
<p>— ${escapeHtml(v.operatorName ?? "The ILMOFAHM team")}</p>`,
        context,
      ),
  },
  {
    id: "contact_reply",
    name: "Contact reply",
    subject: `Re: your message to ${brand.productName}`,
    description: "Generic reply to contact form messages.",
    render: (v, context) =>
      renderBrandedEmailDocument(
        `
<p>Hello ${escapeHtml(v.recipientName)},</p>
<p>Thank you for contacting ${brand.productName}. We have read your message and will respond with next steps shortly.</p>
<p>If you prefer WhatsApp or a demo, reply to this email and we will arrange it.</p>
<p>— ${escapeHtml(v.operatorName ?? "The ILMOFAHM team")}</p>`,
        context,
      ),
  },
];

export function getEmailTemplate(
  id: EmailTemplateId,
): EmailTemplate | undefined {
  return EMAIL_TEMPLATES.find((t) => t.id === id);
}

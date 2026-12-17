import type { MarketingLeadRow } from "@/features/marketing-inbound/types";
import { getEmailTemplate, type EmailTemplateId } from "@/features/platform/marketing-studio/email-templates";
import { normalizeStudioRenderContext } from "@/features/platform/marketing-studio/studio-render-context";
import type { EmailIncludeId, StudioRenderContext } from "@/features/platform/marketing-studio/studio-types";

const KIND_TO_TEMPLATE: Record<MarketingLeadRow["kind"], EmailTemplateId> = {
  contact: "contact_reply",
  free_trial: "trial_welcome",
  demo_booking: "demo_confirmation",
  demo_request: "demo_confirmation",
};

const INCLUDE_LABELS: Record<EmailIncludeId, string> = {
  brand_header: "Brand header",
  school_logo: "School logo",
  school_name_in_body: "School name in body",
  contact_footer: "Contact footer block",
  tagline_in_footer: "Tagline in footer",
  email_in_footer: "Email in footer",
  phone_in_footer: "Phone in footer",
  whatsapp_in_footer: "WhatsApp in footer",
};

export type MarketingLeadEmailPreview = {
  html: string | null;
  templateName: string | null;
  subject: string | null;
  enabledIncludes: string[];
  disabledIncludes: string[];
};

export function buildMarketingLeadEmailPreview(lead: MarketingLeadRow, renderContext: StudioRenderContext): MarketingLeadEmailPreview {
  const template = getEmailTemplate(KIND_TO_TEMPLATE[lead.kind]);
  if (!template) {
    return { html: null, templateName: null, subject: null, enabledIncludes: [], disabledIncludes: [] };
  }

  const demoSlot = lead.kind === "demo_booking" && typeof lead.payload.preferredTime === "string" ? lead.payload.preferredTime : undefined;

  const html = template.render(
    {
      recipientName: lead.contactName ?? lead.contactEmail,
      schoolName: lead.schoolName ?? undefined,
      demoSlot,
    },
    renderContext,
  );

  const { email } = normalizeStudioRenderContext(renderContext);
  const enabledIncludes: string[] = [];
  const disabledIncludes: string[] = [];
  for (const [id, label] of Object.entries(INCLUDE_LABELS) as Array<[EmailIncludeId, string]>) {
    if (email.includes[id]) {
      enabledIncludes.push(label);
    } else {
      disabledIncludes.push(label);
    }
  }

  return {
    html,
    templateName: template.name,
    subject: template.subject,
    enabledIncludes,
    disabledIncludes,
  };
}

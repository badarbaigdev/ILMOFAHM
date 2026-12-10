import { brand } from "@/lib/brand";

import {
  escapeHtml,
  renderBrandedEmailDocument,
} from "@/features/platform/marketing-studio/branded-layout";
import { normalizeStudioRenderContext } from "@/features/platform/marketing-studio/studio-render-context";
import type { StudioRenderContext } from "@/features/platform/marketing-studio/studio-types";

export type SchoolActivationEmailVars = {
  recipientName: string;
  schoolName: string;
  ownerLoginEmail: string;
  activationUrl: string;
  portalHost?: string;
};

export function renderSchoolOwnerActivationEmail(
  vars: SchoolActivationEmailVars,
  context?: StudioRenderContext,
): string {
  const { email } = normalizeStudioRenderContext(context);
  const schoolPhrase =
    email.includes.school_name_in_body && vars.schoolName.trim()
      ? ` for <strong>${escapeHtml(vars.schoolName.trim())}</strong>`
      : "";

  const portalLine = vars.portalHost?.trim()
    ? `<p>Your school portal host will be <strong>${escapeHtml(vars.portalHost.trim())}</strong> once DNS is active.</p>`
    : "";

  const body = `
<p>Hello ${escapeHtml(vars.recipientName)},</p>
<p>Your ${brand.productName} school registration${schoolPhrase} has been approved.</p>
<p><strong>School login email:</strong> ${escapeHtml(vars.ownerLoginEmail)}</p>
<p>Open the activation link below, click <strong>Open school dashboard</strong>, then set a password so you can sign in again.</p>
<p><a href="${escapeHtml(vars.activationUrl)}" style="color:#0f766e;font-weight:600;">Activate your school</a></p>
<p style="font-size:13px;color:#555;word-break:break-all;">${escapeHtml(vars.activationUrl)}</p>
${portalLine}
<p>This login is separate from your personal email. Keep the activation link private.</p>
<p>— ${escapeHtml("The ILMOFAHM team")}</p>`;

  return renderBrandedEmailDocument(body, context);
}

export function schoolOwnerActivationEmailSubject(schoolName: string): string {
  const name = schoolName.trim() || "your school";
  return `${brand.productName} approved — activate ${name}`;
}

import { brand } from "@/lib/brand";

import { marketingBrandKit, playbookCards } from "./brand-kit";
import type {
  BusinessCardConfig,
  HandoutPrintConfig,
  StudioContactDetails,
  StudioDocumentOptions,
  StudioRenderContext,
  StudioTypography,
} from "./studio-types";
import {
  DEFAULT_STUDIO_CONTACT,
  DEFAULT_STUDIO_TYPOGRAPHY,
} from "./studio-defaults";
import { normalizeStudioRenderContext } from "./studio-render-context";

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function resolveStudioDocumentOptions(
  options?: Partial<StudioDocumentOptions>,
): StudioDocumentOptions {
  return {
    contact: { ...DEFAULT_STUDIO_CONTACT, ...options?.contact },
    typography: { ...DEFAULT_STUDIO_TYPOGRAPHY, ...options?.typography },
  };
}

function isSafeLogoUrl(url: string): boolean {
  const trimmed = url.trim();
  return /^https:\/\/.+/i.test(trimmed);
}

function contactFooterInner(
  contact: StudioContactDetails,
  options: {
    showTagline: boolean;
    showEmail: boolean;
    showPhone: boolean;
    showWhatsapp: boolean;
  },
): string {
  const lines: string[] = [
    `<strong style="color:${marketingBrandKit.colors.ink};">${escapeHtml(brand.productName)}</strong>
  · ${escapeHtml(brand.institutionalLabel)}`,
  ];
  if (options.showTagline) {
    lines.push(escapeHtml(brand.tagline));
  }
  const contactParts: string[] = [];
  if (options.showEmail) {
    const email = escapeHtml(contact.email.trim());
    contactParts.push(
      `Email: <a href="mailto:${email}" style="color:#0f766e;">${email}</a>`,
    );
  }
  if (options.showPhone) {
    contactParts.push(`Phone: ${escapeHtml(contact.phone.trim())}`);
  }
  if (options.showWhatsapp) {
    const waLabel = escapeHtml(contact.whatsappLabel.trim());
    const waUrl = escapeHtml(contact.whatsappUrl.trim());
    if (waUrl && waLabel) {
      contactParts.push(
        `${waLabel}: <a href="${waUrl}" style="color:#0f766e;">${waUrl}</a>`,
      );
    }
  }
  if (contactParts.length > 0) {
    lines.push(contactParts.join(" · "));
  }
  return lines.join("<br />");
}

function contactFooterHtml(
  contact: StudioContactDetails,
  typography: StudioTypography,
  footerOptions: {
    enabled: boolean;
    showTagline: boolean;
    showEmail: boolean;
    showPhone: boolean;
    showWhatsapp: boolean;
  },
  compact = false,
): string {
  if (!footerOptions.enabled) {
    return "";
  }
  const pad = compact ? "12px 0 0" : "20px 0 0";
  const size = compact
    ? "12px"
    : `${Math.max(12, typography.bodyFontSizePx - 2)}px`;
  return `<p style="margin:${pad};padding-top:12px;border-top:1px solid ${marketingBrandKit.colors.line};font-size:${size};line-height:1.45;color:#5b6b7c;font-family:${typography.bodyFontFamily};">${contactFooterInner(contact, footerOptions)}</p>`;
}

export function brandedEmailHeaderHtml(typography: StudioTypography): string {
  const subSize = Math.max(10, typography.bodyFontSizePx - 4);
  const titleSize = Math.max(18, typography.headingFontSizePx - 4);
  return `
<tr><td style="padding:24px 28px;background:${marketingBrandKit.colors.ink};color:#fff;border-radius:12px 12px 0 0;font-family:${typography.displayFontFamily};">
  <p style="margin:0;font-size:${subSize}px;letter-spacing:0.2em;text-transform:uppercase;color:${marketingBrandKit.colors.tealBright};font-family:${typography.bodyFontFamily};">${escapeHtml(brand.institutionalLabel)}</p>
  <p style="margin:6px 0 0;font-size:${titleSize}px;font-weight:600;">${escapeHtml(brand.productName)}</p>
</td></tr>`;
}

export function renderBrandedEmailDocument(
  bodyHtml: string,
  context?: StudioRenderContext | Partial<StudioDocumentOptions>,
): string {
  const { document: resolved, email: emailConfig } =
    normalizeStudioRenderContext(context);
  const { typography } = resolved;
  const includes = emailConfig.includes;

  const headerRow = includes.brand_header
    ? brandedEmailHeaderHtml(typography)
    : "";

  const logoRow =
    includes.school_logo && isSafeLogoUrl(emailConfig.schoolLogoUrl)
      ? `<tr><td style="padding:20px 28px 0;text-align:center;">
  <img src="${escapeHtml(emailConfig.schoolLogoUrl.trim())}" alt="" style="max-height:56px;max-width:min(240px,100%);object-fit:contain;" />
</td></tr>`
      : "";

  const body = `
<tr><td style="padding:28px;font-size:${typography.bodyFontSizePx}px;line-height:${typography.lineHeight};font-family:${typography.bodyFontFamily};color:${marketingBrandKit.colors.ink};">
  ${bodyHtml}
  ${contactFooterHtml(
    resolved.contact,
    typography,
    {
      enabled: includes.contact_footer,
      showTagline: includes.tagline_in_footer,
      showEmail: includes.email_in_footer,
      showPhone: includes.phone_in_footer,
      showWhatsapp: includes.whatsapp_in_footer,
    },
    true,
  )}
</td></tr>`;

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>${escapeHtml(brand.productName)}</title></head>
<body style="margin:0;padding:24px;background:#eef3f8;font-family:${typography.bodyFontFamily};color:${marketingBrandKit.colors.ink};overflow:hidden;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid ${marketingBrandKit.colors.line};border-radius:12px;">
    ${headerRow}
    ${logoRow}
    ${body}
  </table>
</body></html>`;
}

function handoutHeaderBlock(typography: StudioTypography): string {
  const subSize = Math.max(10, typography.bodyFontSizePx - 3);
  const titleSize = typography.headingFontSizePx;
  return `
<header class="studio-doc-header">
  <p class="studio-doc-kicker">${escapeHtml(brand.institutionalLabel)}</p>
  <h1 class="studio-doc-title">${escapeHtml(brand.productName)}</h1>
</header>
<style>
  .studio-doc-header { background: ${marketingBrandKit.colors.ink}; color: #fff; padding: 20px 24px; border-radius: 12px; margin-bottom: 20px; }
  .studio-doc-kicker { margin: 0; font-size: ${subSize}px; letter-spacing: 0.2em; text-transform: uppercase; color: ${marketingBrandKit.colors.tealBright}; font-family: ${typography.bodyFontFamily}; }
  .studio-doc-title { margin: 8px 0 0; font-size: ${titleSize}px; font-weight: 600; font-family: ${typography.displayFontFamily}; }
</style>`;
}

export function renderBrandedHandoutDocument(
  config: HandoutPrintConfig,
  options?: Partial<StudioDocumentOptions>,
): string {
  const resolved = resolveStudioDocumentOptions(options);
  const { typography } = resolved;
  const sections: string[] = [handoutHeaderBlock(typography)];

  if (config.sections.tagline) {
    sections.push(`<p class="studio-lead">${escapeHtml(brand.tagline)}</p>`);
  }
  if (config.sections.descriptor) {
    sections.push(`<p class="studio-body">${escapeHtml(brand.descriptor)}</p>`);
  }
  if (config.sections.voice) {
    const items = marketingBrandKit.voice
      .map((line) => `<li>${escapeHtml(line)}</li>`)
      .join("");
    sections.push(`<ul class="studio-list">${items}</ul>`);
  }
  if (config.sections.feature_bullets) {
    const lines = config.bulletLines.map((line) => line.trim()).filter(Boolean);
    if (lines.length > 0) {
      sections.push(
        `<ul class="studio-list">${lines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>`,
      );
    }
  }
  if (config.sections.playbook_cards) {
    const cards = config.playbookCardIndices
      .map((index) => playbookCards[index])
      .filter(Boolean);
    for (const card of cards) {
      sections.push(`
<section class="studio-card">
  <h2 class="studio-card-title">${escapeHtml(card.title)}</h2>
  <p class="studio-body">${escapeHtml(card.body)}</p>
</section>`);
    }
  }
  if (config.sections.contact_footer) {
    const footerSize = Math.max(12, typography.bodyFontSizePx - 2);
    sections.push(
      `<footer class="studio-footer" style="margin-top:20px;padding-top:12px;border-top:1px solid ${marketingBrandKit.colors.line};font-size:${footerSize}px;line-height:1.45;color:#5b6b7c;">${contactFooterInner(
        resolved.contact,
        {
          showTagline: true,
          showEmail: true,
          showPhone: true,
          showWhatsapp: true,
        },
      )}</footer>`,
    );
  }

  const content = sections.join("\n");
  const bodySize = typography.bodyFontSizePx;
  const cardTitle = Math.max(16, typography.headingFontSizePx - 8);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(brand.productName)} handout</title>
  <style>
    @page { size: A4; margin: 14mm; }
    html, body { margin: 0; padding: 0; background: #fff; color: ${marketingBrandKit.colors.ink}; font-family: ${typography.bodyFontFamily}; font-size: ${bodySize}px; line-height: ${typography.lineHeight}; }
    .studio-sheet { max-width: 180mm; margin: 0 auto; padding: 8mm 0; }
    .studio-lead { font-family: ${typography.displayFontFamily}; font-size: ${Math.max(bodySize + 4, 18)}px; margin: 0 0 12px; color: ${marketingBrandKit.colors.inkSoft}; }
    .studio-body { margin: 0 0 12px; color: ${marketingBrandKit.colors.inkSoft}; }
    .studio-list { margin: 0 0 16px; padding-left: 1.25rem; color: ${marketingBrandKit.colors.inkSoft}; }
    .studio-list li { margin-bottom: 6px; }
    .studio-card { break-inside: avoid; border: 1px solid ${marketingBrandKit.colors.line}; border-radius: 10px; padding: 14px 16px; margin-bottom: 12px; }
    .studio-card-title { margin: 0 0 8px; font-size: ${cardTitle}px; font-family: ${typography.displayFontFamily}; color: ${marketingBrandKit.colors.ink}; }
    .studio-footer { margin-top: 20px; }
    @media print {
      body { background: white !important; }
      .studio-sheet { padding: 0; max-width: none; }
    }
  </style>
</head>
<body>
  <div class="studio-sheet">
    ${content}
  </div>
</body>
</html>`;
}

/** ISO business card: 85 × 55 mm (landscape). */
const CARD_LANDSCAPE_MM = { width: 85, height: 55 };
const CARD_PORTRAIT_MM = { width: 55, height: 85 };

export function renderBrandedBusinessCard(
  card: BusinessCardConfig,
  options?: Partial<StudioDocumentOptions>,
): string {
  const resolved = resolveStudioDocumentOptions(options);
  const { typography, contact } = resolved;
  const isLandscape = card.orientation === "landscape";
  const size = isLandscape ? CARD_LANDSCAPE_MM : CARD_PORTRAIT_MM;

  const name = escapeHtml(card.personName.trim() || "Your name");
  const title = escapeHtml(card.jobTitle.trim());
  const org = escapeHtml(card.organization.trim());
  const website = escapeHtml(card.websiteUrl.trim());

  const contactLines: string[] = [];
  if (card.includes.email && contact.email.trim()) {
    contactLines.push(
      `<span class="bc-line">✉ ${escapeHtml(contact.email.trim())}</span>`,
    );
  }
  if (card.includes.phone && contact.phone.trim()) {
    contactLines.push(
      `<span class="bc-line">☎ ${escapeHtml(contact.phone.trim())}</span>`,
    );
  }
  if (card.includes.whatsapp && contact.whatsappUrl.trim()) {
    contactLines.push(
      `<span class="bc-line">◎ ${escapeHtml(contact.whatsappLabel.trim())}</span>`,
    );
  }
  if (card.includes.website && website) {
    contactLines.push(`<span class="bc-line">🔗 ${website}</span>`);
  }

  const brandBlock = card.includes.brand_lockup
    ? `<span class="bc-brand-kicker">${escapeHtml(brand.institutionalLabel)}</span>
       <span class="bc-brand-name">${escapeHtml(brand.productName)}</span>`
    : "";

  const taglineBlock =
    card.includes.tagline && card.includes.brand_lockup
      ? `<p class="bc-tagline">${escapeHtml(brand.tagline)}</p>`
      : "";

  const layoutClass = isLandscape ? "bc-landscape" : "bc-portrait";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(brand.productName)} business card</title>
  <style>
    @page { size: ${size.width}mm ${size.height}mm; margin: 0; }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; width: ${size.width}mm; height: ${size.height}mm; overflow: hidden; background: #fff; }
    .bc-card {
      width: ${size.width}mm;
      height: ${size.height}mm;
      font-family: ${typography.bodyFontFamily};
      color: ${marketingBrandKit.colors.ink};
      border: 0.35mm solid ${marketingBrandKit.colors.line};
      border-radius: 2mm;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .bc-landscape .bc-inner { display: grid; grid-template-columns: 36% 1fr; height: 100%; }
    .bc-portrait .bc-inner { display: flex; flex-direction: column; height: 100%; }
    .bc-inner-solo { display: block !important; height: 100%; }
    .bc-accent {
      background: ${marketingBrandKit.colors.ink};
      color: #fff;
      padding: 4mm;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }
    .bc-brand-kicker { font-size: 6pt; letter-spacing: 0.18em; text-transform: uppercase; color: ${marketingBrandKit.colors.tealBright}; }
    .bc-brand-name { display: block; margin-top: 2mm; font-family: ${typography.displayFontFamily}; font-size: 14pt; font-weight: 600; }
    .bc-body { padding: 4mm 5mm; flex: 1; display: flex; flex-direction: column; justify-content: center; }
    .bc-name { margin: 0; font-family: ${typography.displayFontFamily}; font-size: 13pt; font-weight: 600; color: ${marketingBrandKit.colors.ink}; }
    .bc-title { margin: 1.5mm 0 0; font-size: 9pt; color: ${marketingBrandKit.colors.inkSoft}; }
    .bc-org { margin: 1mm 0 0; font-size: 9pt; font-weight: 600; color: ${marketingBrandKit.colors.accent}; }
    .bc-contact { margin-top: 3mm; font-size: 7pt; line-height: 1.45; color: ${marketingBrandKit.colors.inkSoft}; }
    .bc-line { display: block; }
    .bc-tagline { margin: 2mm 0 0; font-size: 6.5pt; color: ${marketingBrandKit.colors.teal}; }
    .bc-portrait .bc-accent { min-height: 22mm; }
    @media print {
      html, body { width: ${size.width}mm; height: ${size.height}mm; }
      .bc-card { border: none; border-radius: 0; }
    }
  </style>
</head>
<body>
  <article class="bc-card ${layoutClass}">
    <div class="bc-inner${card.includes.brand_lockup ? "" : " bc-inner-solo"}">
      ${
        card.includes.brand_lockup
          ? `<div class="bc-accent">${brandBlock}${taglineBlock}</div>`
          : ""
      }
      <div class="bc-body" style="${card.includes.brand_lockup ? "" : "border-top: 3mm solid " + marketingBrandKit.colors.ink + ";"}">
        <h1 class="bc-name">${name}</h1>
        ${title ? `<p class="bc-title">${title}</p>` : ""}
        ${org ? `<p class="bc-org">${org}</p>` : ""}
        ${
          contactLines.length > 0
            ? `<div class="bc-contact">${contactLines.join("")}</div>`
            : ""
        }
      </div>
    </div>
  </article>
</body>
</html>`;
}

export function printHtmlDocument(html: string, title = "Print"): void {
  const printWindow = window.open("", "_blank", "noopener,noreferrer");
  if (!printWindow) {
    return;
  }
  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.document.title = title;
  printWindow.focus();
  const runPrint = () => {
    printWindow.print();
  };
  if (printWindow.document.readyState === "complete") {
    runPrint();
  } else {
    printWindow.addEventListener("load", runPrint, { once: true });
  }
}

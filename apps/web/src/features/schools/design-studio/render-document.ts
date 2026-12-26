import { escapeHtml } from "@/features/platform/marketing-studio/branded-layout";

import type { SchoolDesignBrandContext, SchoolDesignPreviewSample, SchoolDesignStudioSettings, SchoolDesignTemplateId } from "./types";

function brandName(brand: SchoolDesignBrandContext): string {
  return brand.brandDisplayName?.trim() || brand.schoolName;
}

function addressBlock(brand: SchoolDesignBrandContext): string {
  const parts = [brand.addressLine1, brand.city].filter(Boolean);
  return parts.join(", ");
}

function includeOn(settings: SchoolDesignStudioSettings, id: keyof SchoolDesignStudioSettings["includes"]): boolean {
  return Boolean(settings.includes[id]);
}

function docShell(inner: string, brand: SchoolDesignBrandContext, settings: SchoolDesignStudioSettings): string {
  const accent = brand.brandPrimaryColor && /^#[0-9a-fA-F]{6}$/.test(brand.brandPrimaryColor) ? brand.brandPrimaryColor : "#0f766e";
  const bar = includeOn(settings, "brand_color_bar")
    ? `<div style="height:6px;background:${accent};margin-bottom:16px;border-radius:3px;"></div>`
    : "";
  return `<!DOCTYPE html><html><head><meta charset="utf-8"/><style>
    body{font-family:Source Sans 3,Segoe UI,sans-serif;margin:0;padding:24px;color:#122023;background:#fff;}
    h1{font-family:Source Serif 4,Georgia,serif;font-size:22px;margin:0 0 8px;}
    h2{font-size:14px;font-weight:600;color:#4b5a61;margin:0 0 12px;}
    p{font-size:13px;line-height:1.5;margin:0 0 10px;}
    .muted{color:#5c6b73;font-size:12px;}
    .header{display:flex;align-items:center;gap:12px;margin-bottom:12px;}
    .logo{width:48px;height:48px;object-fit:contain;border-radius:8px;border:1px solid #e2e8ec;}
    .sig{margin-top:32px;border-top:1px solid #ccd5db;width:200px;padding-top:6px;font-size:11px;color:#5c6b73;}
    .id-card{width:85.6mm;min-height:53.98mm;border:1px solid #ccd5db;border-radius:12px;overflow:hidden;}
    .id-head{display:flex;align-items:center;gap:8px;padding:8px 12px;background:#f4f7f8;border-bottom:1px solid #e2e8ec;}
    .id-body{padding:12px;display:flex;gap:12px;}
    .photo{width:56px;height:56px;border-radius:8px;background:#dfe7eb;display:flex;align-items:center;justify-content:center;font-size:10px;color:#5c6b73;}
    .qr{width:48px;height:48px;border:1px dashed #9aa8b0;border-radius:4px;font-size:8px;display:flex;align-items:center;justify-content:center;color:#5c6b73;}
  </style></head><body>${bar}${inner}</body></html>`;
}

export function renderSchoolDesignDocument(
  templateId: SchoolDesignTemplateId,
  settings: SchoolDesignStudioSettings,
  brand: SchoolDesignBrandContext,
  sample: SchoolDesignPreviewSample,
): string {
  const copy = settings.templateCopy[templateId];
  const title = escapeHtml(copy.headline);
  const sub = escapeHtml(copy.subheadline);
  const body = escapeHtml(copy.body);
  const today = new Date().toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" });

  const headerParts: string[] = [];
  if (includeOn(settings, "school_logo") && brand.brandLogoUrl) {
    headerParts.push(`<img class="logo" src="${escapeHtml(brand.brandLogoUrl)}" alt="" />`);
  }
  const names: string[] = [];
  if (includeOn(settings, "brand_display_name")) {
    names.push(`<div style="font-weight:700;font-size:15px;">${escapeHtml(brandName(brand))}</div>`);
  }
  if (includeOn(settings, "school_name") && brand.brandDisplayName && brand.brandDisplayName !== brand.schoolName) {
    names.push(`<div class="muted">${escapeHtml(brand.schoolName)}</div>`);
  } else if (includeOn(settings, "school_name") && !includeOn(settings, "brand_display_name")) {
    names.push(`<div style="font-weight:700;font-size:15px;">${escapeHtml(brand.schoolName)}</div>`);
  }
  const headerHtml = `<div class="header">${headerParts.join("")}<div>${names.join("")}</div></div>`;

  const footerLines: string[] = [];
  if (includeOn(settings, "campus_address") && addressBlock(brand)) {
    footerLines.push(escapeHtml(addressBlock(brand)));
  }
  if (includeOn(settings, "phone") && brand.phone) footerLines.push(escapeHtml(brand.phone));
  if (includeOn(settings, "email") && brand.email) footerLines.push(escapeHtml(brand.email));
  if (includeOn(settings, "tagline") && settings.taglineText.trim()) {
    footerLines.push(escapeHtml(settings.taglineText.trim()));
  }
  const footer = footerLines.length ? `<p class="muted">${footerLines.join(" · ")}</p>` : "";

  if (templateId === "student_id_card" || templateId === "teacher_id_card") {
    const role = templateId === "student_id_card" ? "Student" : "Teacher";
    const inner = `<div class="id-card">
      <div class="id-head">
        ${includeOn(settings, "school_logo") && brand.brandLogoUrl ? `<img class="logo" style="width:32px;height:32px" src="${escapeHtml(brand.brandLogoUrl)}" alt="" />` : ""}
        <div style="font-size:11px;font-weight:600">${escapeHtml(brandName(brand))}</div>
      </div>
      <div class="id-body">
        ${includeOn(settings, "person_photo") ? `<div class="photo">Photo</div>` : ""}
        <div style="flex:1;font-size:11px;">
          ${includeOn(settings, "role_label") ? `<div class="muted">${role}</div>` : ""}
          ${includeOn(settings, "person_name") ? `<div style="font-weight:700;font-size:13px">${escapeHtml(sample.personName)}</div>` : ""}
          ${includeOn(settings, "id_number") ? `<div>${escapeHtml(sample.idNumber)}</div>` : ""}
          ${includeOn(settings, "issue_date") ? `<div class="muted">Issued ${escapeHtml(today)}</div>` : ""}
        </div>
        ${includeOn(settings, "qr_code_placeholder") ? `<div class="qr">QR</div>` : ""}
      </div>
    </div>`;
    return docShell(inner, brand, settings);
  }

  const personLine = includeOn(settings, "person_name")
    ? `<p style="font-size:18px;font-weight:700;text-align:center;margin:16px 0">${escapeHtml(sample.personName)}</p>`
    : "";

  const inner = `${headerHtml}
    <h1 style="text-align:center">${title}</h1>
    <h2 style="text-align:center">${sub}</h2>
    ${personLine}
    <p style="text-align:center;max-width:480px;margin:0 auto 16px">${body}</p>
    ${includeOn(settings, "issue_date") ? `<p class="muted" style="text-align:center">Date: ${escapeHtml(today)}</p>` : ""}
    ${includeOn(settings, "signature_line") ? `<div class="sig">Authorized signature</div>` : ""}
    ${footer}`;

  return docShell(inner, brand, settings);
}

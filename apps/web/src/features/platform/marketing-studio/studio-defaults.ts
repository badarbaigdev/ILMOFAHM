import { getWhatsAppTrialHref } from "@/features/marketing/whatsapp-trial";
import { marketingBrandKit } from "@/features/platform/marketing-studio/brand-kit";
import { brand } from "@/lib/brand";
import type {
  BusinessCardConfig,
  EmailStudioConfig,
  HandoutPrintConfig,
  StudioContactDetails,
  StudioDocumentOptions,
  StudioTypography,
} from "@/features/platform/marketing-studio/studio-types";
export const DEFAULT_STUDIO_CONTACT: StudioContactDetails = {
  email: brand.contactEmail,
  phone: "+92 300 000 0000",
  whatsappLabel: "WhatsApp trial line",
  whatsappUrl: getWhatsAppTrialHref(),
};

export const DEFAULT_STUDIO_TYPOGRAPHY: StudioTypography = {
  bodyFontFamily: marketingBrandKit.typography.body,
  displayFontFamily: marketingBrandKit.typography.display,
  bodyFontSizePx: 15,
  headingFontSizePx: 26,
  lineHeight: 1.55,
};

export function defaultStudioDocumentOptions(): StudioDocumentOptions {
  return {
    contact: { ...DEFAULT_STUDIO_CONTACT },
    typography: { ...DEFAULT_STUDIO_TYPOGRAPHY },
  };
}

export const DEFAULT_HANDOUT_BULLETS = [
  "School-isolated data and role-based access",
  "Attendance, fees, students, and examinations",
  "Platform-reviewed onboarding and trial schools",
] as const;

export function defaultEmailStudioConfig(): EmailStudioConfig {
  return {
    includes: {
      brand_header: true,
      school_logo: false,
      school_name_in_body: true,
      contact_footer: true,
      tagline_in_footer: true,
      email_in_footer: true,
      phone_in_footer: true,
      whatsapp_in_footer: true,
    },
    schoolLogoUrl: "",
  };
}

export function defaultBusinessCardConfig(): BusinessCardConfig {
  return {
    orientation: "landscape",
    personName: "Sara Ahmed",
    jobTitle: "School Principal",
    organization: "Northvale Academy",
    websiteUrl: "https://ilmofahm.com",
    includes: {
      brand_lockup: true,
      tagline: true,
      email: true,
      phone: true,
      whatsapp: true,
      website: false,
    },
  };
}

export function defaultHandoutPrintConfig(): HandoutPrintConfig {
  return {
    sections: {
      tagline: true,
      descriptor: true,
      voice: false,
      feature_bullets: true,
      playbook_cards: false,
      contact_footer: true,
    },
    bulletLines: [...DEFAULT_HANDOUT_BULLETS],
    playbookCardIndices: [0, 1],
  };
}

export type StudioContactDetails = {
  email: string;
  phone: string;
  whatsappLabel: string;
  whatsappUrl: string;
};

export type StudioTypography = {
  bodyFontFamily: string;
  displayFontFamily: string;
  bodyFontSizePx: number;
  headingFontSizePx: number;
  lineHeight: number;
};

export type StudioDocumentOptions = {
  contact: StudioContactDetails;
  typography: StudioTypography;
};

export type EmailIncludeId =
  | "brand_header"
  | "school_logo"
  | "school_name_in_body"
  | "contact_footer"
  | "tagline_in_footer"
  | "email_in_footer"
  | "phone_in_footer"
  | "whatsapp_in_footer";

export type EmailStudioConfig = {
  includes: Record<EmailIncludeId, boolean>;
  /** HTTPS URL when school_logo is enabled (e.g. school logo for personalized mail). */
  schoolLogoUrl: string;
};

export type BusinessCardOrientation = "landscape" | "portrait";

export type BusinessCardConfig = {
  orientation: BusinessCardOrientation;
  personName: string;
  jobTitle: string;
  organization: string;
  websiteUrl: string;
  includes: {
    brand_lockup: boolean;
    tagline: boolean;
    email: boolean;
    phone: boolean;
    whatsapp: boolean;
    website: boolean;
  };
};

/** Passed into email/handout renderers from design studio. */
export type StudioRenderContext = {
  document?: Partial<StudioDocumentOptions>;
  email?: Partial<EmailStudioConfig>;
};

export type HandoutSectionId =
  | "tagline"
  | "descriptor"
  | "voice"
  | "feature_bullets"
  | "playbook_cards"
  | "contact_footer";

export type HandoutPrintConfig = {
  sections: Record<HandoutSectionId, boolean>;
  /** One bullet per line when feature_bullets is enabled. */
  bulletLines: string[];
  /** Indices into playbookCards from brand-kit. */
  playbookCardIndices: number[];
};

export const STUDIO_BODY_FONT_OPTIONS = [
  { value: "Source Sans 3, Segoe UI, sans-serif", label: "Source Sans 3" },
  { value: "Segoe UI, system-ui, sans-serif", label: "Segoe UI" },
  { value: "Georgia, serif", label: "Georgia" },
  { value: "Arial, Helvetica, sans-serif", label: "Arial" },
] as const;

export const STUDIO_DISPLAY_FONT_OPTIONS = [
  { value: "Source Serif 4, Georgia, serif", label: "Source Serif 4" },
  { value: "Georgia, serif", label: "Georgia" },
  {
    value: "Source Sans 3, Segoe UI, sans-serif",
    label: "Source Sans 3 (sans)",
  },
] as const;

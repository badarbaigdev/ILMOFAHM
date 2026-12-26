export const SCHOOL_DESIGN_TEMPLATE_IDS = [
  "certificate",
  "achievement_card",
  "advertisement",
  "pamphlet",
  "student_id_card",
  "teacher_id_card",
] as const;

export type SchoolDesignTemplateId = (typeof SCHOOL_DESIGN_TEMPLATE_IDS)[number];

export const SCHOOL_DESIGN_INCLUDE_IDS = [
  "school_logo",
  "school_name",
  "brand_display_name",
  "brand_color_bar",
  "campus_address",
  "phone",
  "email",
  "tagline",
  "person_photo",
  "person_name",
  "id_number",
  "role_label",
  "issue_date",
  "signature_line",
  "qr_code_placeholder",
] as const;

export type SchoolDesignIncludeId = (typeof SCHOOL_DESIGN_INCLUDE_IDS)[number];

export type SchoolDesignTemplateCopy = {
  headline: string;
  subheadline: string;
  body: string;
};

export type SchoolDesignStudioSettings = {
  includes: Record<SchoolDesignIncludeId, boolean>;
  taglineText: string;
  templateCopy: Record<SchoolDesignTemplateId, SchoolDesignTemplateCopy>;
};

export type SchoolDesignBrandContext = {
  schoolName: string;
  brandDisplayName: string | null;
  brandPrimaryColor: string | null;
  brandLogoUrl: string | null;
  email: string | null;
  phone: string | null;
  addressLine1: string | null;
  city: string | null;
};

export type SchoolDesignPreviewSample = {
  personName: string;
  idNumber: string;
  roleLabel: string;
  detailLabel: string;
  detailValue: string;
};

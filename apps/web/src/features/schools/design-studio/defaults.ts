import {
  SCHOOL_DESIGN_INCLUDE_IDS,
  type SchoolDesignIncludeId,
  type SchoolDesignStudioSettings,
  type SchoolDesignTemplateCopy,
  type SchoolDesignTemplateId,
} from "./types";

const DEFAULT_INCLUDES: Record<SchoolDesignIncludeId, boolean> = {
  school_logo: true,
  school_name: true,
  brand_display_name: true,
  brand_color_bar: true,
  campus_address: true,
  phone: true,
  email: true,
  tagline: false,
  person_photo: true,
  person_name: true,
  id_number: true,
  role_label: true,
  issue_date: true,
  signature_line: true,
  qr_code_placeholder: false,
};

const TEMPLATE_DEFAULT_COPY: Record<SchoolDesignTemplateId, SchoolDesignTemplateCopy> = {
  certificate: {
    headline: "Certificate of achievement",
    subheadline: "This is to certify that",
    body: "Has shown outstanding performance and dedication throughout the academic term.",
  },
  achievement_card: {
    headline: "Achievement card",
    subheadline: "Awarded to",
    body: "For excellent progress and conduct.",
  },
  advertisement: {
    headline: "Admissions open",
    subheadline: "Quality education in a caring environment",
    body: "Contact us for campus tours, fee plans, and enrolment details.",
  },
  pamphlet: {
    headline: "School brochure",
    subheadline: "Programs · Faculty · Facilities",
    body: "Use this layout for open-day handouts and community pamphlets.",
  },
  student_id_card: {
    headline: "Student identification",
    subheadline: "Official school ID",
    body: "",
  },
  teacher_id_card: {
    headline: "Teacher identification",
    subheadline: "Official staff ID",
    body: "",
  },
};

export function defaultSchoolDesignStudioSettings(): SchoolDesignStudioSettings {
  const includes = {} as Record<SchoolDesignIncludeId, boolean>;
  for (const id of SCHOOL_DESIGN_INCLUDE_IDS) {
    includes[id] = DEFAULT_INCLUDES[id];
  }
  const templateCopy = { ...TEMPLATE_DEFAULT_COPY };
  return {
    includes,
    taglineText: "Excellence in education",
    templateCopy,
  };
}

export const SCHOOL_DESIGN_TEMPLATE_LABELS: Record<SchoolDesignTemplateId, string> = {
  certificate: "Certificates",
  achievement_card: "Achievement cards",
  advertisement: "School advertisements",
  pamphlet: "Pamphlets & handouts",
  student_id_card: "Student ID cards",
  teacher_id_card: "Teacher ID cards",
};

export const SCHOOL_DESIGN_INCLUDE_LABELS: Record<SchoolDesignIncludeId, string> = {
  school_logo: "School logo",
  school_name: "Legal school name",
  brand_display_name: "Brand display name",
  brand_color_bar: "Brand color accent bar",
  campus_address: "Campus address",
  phone: "Phone number",
  email: "Email address",
  tagline: "Tagline / motto",
  person_photo: "Photo (student / teacher)",
  person_name: "Person name",
  id_number: "ID / roll / staff number",
  role_label: "Role label (Student / Teacher)",
  issue_date: "Issue date",
  signature_line: "Principal signature line",
  qr_code_placeholder: "QR code placeholder",
};

export const ID_CARD_TEMPLATE_IDS: SchoolDesignTemplateId[] = ["student_id_card", "teacher_id_card"];

export function includesRelevantToTemplate(templateId: SchoolDesignTemplateId, includeId: SchoolDesignIncludeId): boolean {
  const idCardOnly: SchoolDesignIncludeId[] = ["person_photo", "person_name", "id_number", "role_label", "qr_code_placeholder"];
  if (ID_CARD_TEMPLATE_IDS.includes(templateId)) {
    return (
      idCardOnly.includes(includeId) || ["school_logo", "school_name", "brand_display_name", "brand_color_bar", "issue_date"].includes(includeId)
    );
  }
  if (idCardOnly.includes(includeId)) {
    return false;
  }
  if (includeId === "signature_line") {
    return templateId === "certificate" || templateId === "achievement_card";
  }
  return true;
}

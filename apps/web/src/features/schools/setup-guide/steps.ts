import type { SchoolRecord } from "@/features/schools/context";

export const SETUP_GUIDE_STEP_IDS = [
  "profile",
  "academic_year",
  "classes",
  "sections",
  "teachers",
  "students",
  "attendance",
] as const;

export type SetupGuideStepId = (typeof SETUP_GUIDE_STEP_IDS)[number];

export type SetupGuideStepDef = {
  id: SetupGuideStepId;
  number: number;
  title: string;
  description: string;
  actionLabel: string;
  href: (schoolId: string) => string;
};

export const SETUP_GUIDE_STEPS: SetupGuideStepDef[] = [
  {
    id: "profile",
    number: 1,
    title: "Set up school profile",
    description:
      "Add your school name, logo, address, and contact details.",
    actionLabel: "Set up profile",
    href: (schoolId) =>
      `/school/settings?school=${encodeURIComponent(schoolId)}&section=profile`,
  },
  {
    id: "academic_year",
    number: 2,
    title: "Create academic year",
    description:
      "Configure your academic session and starting and ending dates.",
    actionLabel: "Add academic year",
    href: (schoolId) =>
      `/school/academic?school=${encodeURIComponent(schoolId)}&section=years`,
  },
  {
    id: "classes",
    number: 3,
    title: "Add classes",
    description:
      "Create classes such as Playgroup, Nursery, KG, and Class 1 to Class 10.",
    actionLabel: "Add classes",
    href: (schoolId) =>
      `/school/academic?school=${encodeURIComponent(schoolId)}&section=grades`,
  },
  {
    id: "sections",
    number: 4,
    title: "Create sections",
    description: "Organize classes into sections such as A, B, and C.",
    actionLabel: "Add sections",
    href: (schoolId) =>
      `/school/academic?school=${encodeURIComponent(schoolId)}&section=grades`,
  },
  {
    id: "teachers",
    number: 5,
    title: "Add teachers",
    description:
      "Register teachers and assign them to classes and sections.",
    actionLabel: "Add teachers",
    href: (schoolId) =>
      `/school/teachers?school=${encodeURIComponent(schoolId)}`,
  },
  {
    id: "students",
    number: 6,
    title: "Add students",
    description:
      "Add student information, guardian details, admission numbers, and assign students to classes and sections.",
    actionLabel: "Add students",
    href: (schoolId) =>
      `/school/students?school=${encodeURIComponent(schoolId)}`,
  },
  {
    id: "attendance",
    number: 7,
    title: "Start marking attendance",
    description:
      "Select a class and section, mark students present, absent, late, or on leave, and submit attendance.",
    actionLabel: "Mark attendance",
    href: (schoolId) =>
      `/school/attendance?school=${encodeURIComponent(schoolId)}`,
  },
];

export type SetupGuideStepProgress = Record<SetupGuideStepId, boolean>;

export function isSchoolProfileStepComplete(school: SchoolRecord): boolean {
  if (school.setupCompletedAt) {
    return true;
  }
  const hasContact =
    Boolean(school.email?.trim()) && Boolean(school.phone?.trim());
  const hasAddress =
    Boolean(school.addressLine1?.trim()) && Boolean(school.city?.trim());
  const hasLogo = Boolean(school.brandLogoUrl?.trim());
  return hasContact && hasAddress && hasLogo;
}

export function countCompletedSteps(progress: SetupGuideStepProgress): number {
  return SETUP_GUIDE_STEP_IDS.filter((id) => progress[id]).length;
}

export function isSetupGuideComplete(progress: SetupGuideStepProgress): boolean {
  return countCompletedSteps(progress) === SETUP_GUIDE_STEP_IDS.length;
}

export function firstIncompleteStepId(
  progress: SetupGuideStepProgress,
): SetupGuideStepId | null {
  for (const id of SETUP_GUIDE_STEP_IDS) {
    if (!progress[id]) return id;
  }
  return null;
}
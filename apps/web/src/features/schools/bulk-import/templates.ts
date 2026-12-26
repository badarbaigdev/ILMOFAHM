import { INVENTORY_CATEGORIES, INVENTORY_CONDITIONS } from "@/features/schools/inventory/validate";

export type BulkImportTemplateId = "students" | "teachers" | "staff" | "inventory";

export type BulkImportColumnHelp = {
  header: string;
  required?: boolean;
  description: string;
};

export type BulkImportColumnGroup = {
  title: string;
  description?: string;
  columns: BulkImportColumnHelp[];
};

export type BulkImportTemplate = {
  id: BulkImportTemplateId;
  title: string;
  fileName: string;
  intro: string;
  csv: string;
  columns: BulkImportColumnHelp[];
  columnGroups?: BulkImportColumnGroup[];
  extraNotes?: string[];
};

const inventoryCategoryList = INVENTORY_CATEGORIES.map((c) => c.value).join(", ");
const inventoryConditionList = INVENTORY_CONDITIONS.map((c) => c.value).join(", ");

export const BULK_IMPORT_TEMPLATES: Record<BulkImportTemplateId, BulkImportTemplate> = {
  students: {
    id: "students",
    title: "Students",
    fileName: "ilmofahm-student-import-template.csv",
    intro: "Each row is one student. You can include class placement and a parent/guardian contact in the same row.",
    csv: [
      "student_number,first_name,last_name,date_of_birth,gender,academic_year_name,class_name,section_name,guardian_first_name,guardian_last_name,guardian_relationship,guardian_phone,guardian_email,guardian_is_primary",
      'STU-001,Sara,Ali,2015-05-01,female,"2026-27",Class 1,A,Fatima,Ali,mother,+92 300 1112233,fatima@example.com,yes',
      'STU-002,Omar,Khan,2014-11-20,male,"2026-27",Class 1,A,Hassan,Khan,father,+92 321 9988776,,yes',
    ].join("\n"),
    columnGroups: [
      {
        title: "Student",
        columns: [
          {
            header: "student_number",
            required: true,
            description: "Unique ID in your school (e.g. STU-001).",
          },
          {
            header: "first_name",
            required: true,
            description: "Given name.",
          },
          {
            header: "last_name",
            required: true,
            description: "Family name.",
          },
          {
            header: "date_of_birth",
            description: "YYYY-MM-DD (optional).",
          },
          {
            header: "gender",
            description: "female, male, other, or unspecified (optional).",
          },
        ],
      },
      {
        title: "Class placement",
        description: "Optional. Names must match Academics exactly (year, class, section).",
        columns: [
          { header: "academic_year_name", description: "e.g. 2026-27" },
          {
            header: "class_name",
            description: "e.g. Class 1 (grade_name also accepted)",
          },
          { header: "section_name", description: "e.g. A" },
        ],
      },
      {
        title: "Parent / guardian",
        description: "Optional. If you add any guardian column, first and last name are required. Existing guardians are matched by email.",
        columns: [
          { header: "guardian_first_name", description: "Contact given name." },
          { header: "guardian_last_name", description: "Contact family name." },
          {
            header: "guardian_relationship",
            description: "mother, father, guardian, grandparent, sibling, or other (defaults to guardian).",
          },
          {
            header: "guardian_phone",
            description: "Main phone for calls and SMS (optional).",
          },
          {
            header: "guardian_email",
            description: "Used to match an existing guardian (optional).",
          },
          {
            header: "guardian_is_primary",
            description: "yes or no — primary contact for this student.",
          },
        ],
      },
    ],
    columns: [
      {
        header: "student_number",
        required: true,
        description: "Unique ID in your school (e.g. STU-001).",
      },
      {
        header: "first_name",
        required: true,
        description: "Student given name.",
      },
      {
        header: "last_name",
        required: true,
        description: "Student family name.",
      },
      { header: "date_of_birth", description: "YYYY-MM-DD (optional)." },
      { header: "gender", description: "male, female, or other (optional)." },
      {
        header: "academic_year_name",
        description: "Must match a year in Academics (optional).",
      },
      {
        header: "class_name",
        description: "Must match the class name in Academics (e.g. Class 1).",
      },
      {
        header: "section_name",
        description: "Must match a section name (optional).",
      },
      {
        header: "guardian_first_name",
        description: "Parent/guardian given name (optional block).",
      },
      {
        header: "guardian_last_name",
        description: "Parent/guardian family name.",
      },
      {
        header: "guardian_relationship",
        description: "mother, father, guardian, etc.",
      },
      { header: "guardian_phone", description: "Contact phone." },
      { header: "guardian_email", description: "Contact email." },
      {
        header: "guardian_is_primary",
        description: "yes/no for primary contact.",
      },
    ],
    extraNotes: [
      "Use class_name (e.g. Class 1) to match Academics; the older grade_name column still works.",
      "Add student photos from each profile after import — photos are not stored in the CSV.",
    ],
  },
  teachers: {
    id: "teachers",
    title: "Teachers",
    fileName: "ilmofahm-teacher-import-template.csv",
    intro: "One row per teacher invite. Each row creates a pending invitation (email required)—not a directory profile.",
    csv: [
      "staff_number,first_name,last_name,email,phone,primary_subject",
      "TCH-101,Amina,Hussain,amina@example.com,+92 300 1112233,Mathematics",
      "TCH-102,Ali,Raza,,+92 321 9988776,Science",
    ].join("\n"),
    columns: [
      {
        header: "staff_number",
        required: true,
        description: "Unique staff ID (e.g. TCH-101).",
      },
      { header: "first_name", required: true, description: "Given name." },
      { header: "last_name", required: true, description: "Family name." },
      { header: "email", required: true, description: "Required — invite is sent to this address." },
      { header: "phone", description: "Contact number (optional)." },
      {
        header: "primary_subject",
        description: "Main subject taught (optional).",
      },
    ],
    extraNotes: [
      "Staff number and name columns are optional labels for your sheet—they are not stored until the teacher accepts and you complete their profile.",
      "After import, resend or revoke invites from the pending table. Share each sign-in link manually.",
    ],
  },
  staff: {
    id: "staff",
    title: "Staff invites",
    fileName: "ilmofahm-staff-invite-template.csv",
    intro: "One row per person to invite to the school app. They will receive a sign-in link from you (email delivery is not automatic yet).",
    csv: ["email,role", "admin@example.com,admin", "teacher@example.com,teacher", "finance@example.com,accountant", "office@example.com,staff"].join(
      "\n",
    ),
    columns: [
      {
        header: "email",
        required: true,
        description: "Invitee email address.",
      },
      {
        header: "role",
        required: true,
        description: "admin, teacher, accountant, or staff.",
      },
    ],
  },
  inventory: {
    id: "inventory",
    title: "Inventory",
    fileName: "ilmofahm-inventory-import-template.csv",
    intro: "One row per stock item. Quantities are whole numbers.",
    csv: [
      "name,category,quantity,reorder_level,condition,unit,sku,location,notes",
      "Classroom chair set,furniture,30,10,good,pcs,CHR-30,Block A storeroom,",
      "A4 paper ream,stationery,48,12,new,ream,PPR-A4,Supply room,80gsm",
    ].join("\n"),
    columns: [
      { header: "name", required: true, description: "Item name." },
      {
        header: "category",
        required: true,
        description: `One of: ${inventoryCategoryList}.`,
      },
      {
        header: "quantity",
        required: true,
        description: "On-hand count (0 or more).",
      },
      {
        header: "reorder_level",
        required: true,
        description: "Alert when quantity is at or below this level.",
      },
      {
        header: "condition",
        required: true,
        description: `One of: ${inventoryConditionList}.`,
      },
      {
        header: "unit",
        required: true,
        description: "Unit label (e.g. pcs, ream, box).",
      },
      { header: "sku", description: "Stock code (optional)." },
      { header: "location", description: "Storage location (optional)." },
      { header: "notes", description: "Free text (optional)." },
    ],
  },
};

export function getBulkImportTemplate(id: BulkImportTemplateId): BulkImportTemplate {
  return BULK_IMPORT_TEMPLATES[id];
}

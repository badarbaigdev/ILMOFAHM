import { brand } from "@/lib/brand";

/** Canonical marketing tokens for handouts, slides, and email HTML. */
export const marketingBrandKit = {
  productName: brand.productName,
  institutionalLabel: brand.institutionalLabel,
  tagline: brand.tagline,
  descriptor: brand.descriptor,
  colors: {
    ink: "#0b1f33",
    inkSoft: "#16324f",
    teal: "#0f766e",
    tealBright: "#14b8a6",
    accent: "#c4825a",
    paper: "#f4f7fb",
    line: "#d7e0ea",
  },
  typography: {
    display: "Source Serif 4, Georgia, serif",
    body: "Source Sans 3, Segoe UI, sans-serif",
  },
  voice: [
    "Say institution when covering schools and academies.",
    "Separate ILMOFAHM subscription from school fee collection.",
    "Do not promise features that are not shipped — mark availability honestly.",
  ],
} as const;

export const playbookCards = [
  {
    title: "Elevator pitch (30s)",
    body: `${brand.productName} is one secure workspace for school administration — attendance, fees, students, and results — with each school's data isolated and role-based access enforced on the server.`,
  },
  {
    title: "Demo opener",
    body: "We will show how a school registers, gets approved, completes setup, takes attendance, and records fees — all without spreadsheets or guessed URLs.",
  },
  {
    title: "Trial close",
    body: "After today’s walkthrough we open a one-month trial school so your office staff can use real workflows. Commercial PKR pricing follows capacity, confirmed in writing.",
  },
  {
    title: "Objection: spreadsheets",
    body: "Spreadsheets break when staff changes or campuses grow. ILMOFAHM keeps an audit-friendly system of record with permissions per role.",
  },
] as const;

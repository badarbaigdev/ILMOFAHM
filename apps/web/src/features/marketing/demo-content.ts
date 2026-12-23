/** Public demo request page copy. */

export const demoPageContent = {
  heading: "Request a demo",
  lead: "Tell us about your school so we can prepare a focused walkthrough for your team.",
  agenda: {
    title: "Typical 45-minute walkthrough",
    items: [
      {
        title: "School registration & approval",
        body: "How applications become a provisioned school with an owner invitation.",
      },
      {
        title: "Setup & academic structure",
        body: "Campuses, years, grades, sections, and staff invitations.",
      },
      {
        title: "Students, guardians & attendance",
        body: "Manual entry, CSV import, relationships, and daily attendance.",
      },
      {
        title: "Getting your school live",
        body: "How applications are reviewed, how your school is activated, and how plans and support work after onboarding.",
      },
    ],
  },
  audience: {
    title: "Who should attend",
    items: ["School owner or principal", "Admin / registrar", "IT or operations lead (optional)"],
  },
} as const;

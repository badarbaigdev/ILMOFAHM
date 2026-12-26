import { brand } from "@/lib/brand";

/** Public contact page copy and sidebar contact lines. */

export const contactPageContent = {
  heading: "Contact",
  lead: `Reach the ILMOFAHM team about onboarding, partnerships, or product questions. Email ${brand.contactEmail} or use the form — we respond during business hours.`,
  channels: [
    {
      title: "School onboarding",
      body: "Register your school online. Our team reviews each application before your workspace is activated.",
      actionLabel: "Register school",
      actionHref: "/register-school",
    },
    {
      title: "Product walkthrough",
      body: "Request a guided demo for owners and administrators evaluating ILMOFAHM.",
      actionLabel: "Request a demo",
      actionHref: "/demo",
    },
    {
      title: "When we are available",
      body: "Monday–Friday, 10:00–18:00 Pakistan Standard Time (PKT). We aim to reply within one business day.",
      actionLabel: null,
      actionHref: null,
    },
  ],
  office: {
    title: "Contact details",
    lines: [brand.productName, brand.contactAddress, brand.contactEmail, brand.contactPhone],
  },
} as const;

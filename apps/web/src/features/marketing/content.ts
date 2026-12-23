/**
 * Static marketing copy for the public website.
 * Structured for future locale files (en → ur / ar) without route rewrites.
 */

import { brand } from "@/lib/brand";

export const marketingNav = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/free-trial", label: "Free trial" },
  { href: "/demo", label: "Book a demo" },
  { href: "/contact", label: "Contact" },
] as const;

export const marketingOnboardingSteps = [
  {
    step: "Step 1",
    title: "Book a live demo",
    body: "Walk through attendance, fees, setup, and school isolation with someone who knows the product.",
  },
  {
    step: "Step 2",
    title: "1-month free trial",
    body: "After the demo we open a trial school on ILMOFAHM so your team can use real workflows.",
  },
  {
    step: "Step 3",
    title: "Extend if you need",
    body: "Trials can be extended on request while you finish evaluation — commercial terms stay separate.",
  },
] as const;

export const marketingCta = {
  register: { href: "/register-school", label: "Register your school" },
  demo: { href: "/demo", label: "Book a demo" },
  whatsapp: { label: "WhatsApp free trial" },
  signIn: { href: "/auth/sign-in", label: "Sign in" },
} as const;

export const homeContent = {
  hero: {
    eyebrow: brand.institutionalLabel,
    title: brand.productName,
    tagline: brand.tagline,
    lead: brand.descriptor,
    supporting: "Administration, attendance, fees, and results in one secure workspace — built for schools that need clear ownership at a glance.",
  },
  glimpse: {
    heading: "See the essentials in one glance",
    lead: "Four pillars schools ask about first. Deeper capability notes live on Features and Pricing.",
    pillars: [
      {
        icon: "🏫",
        title: "School-ready admin",
        body: "Profiles, campuses, roles, and setup — each school isolated with server-enforced access.",
      },
      {
        icon: "📋",
        title: "Daily operations",
        body: "Structure, attendance, and student records designed for real classrooms, not spreadsheets.",
      },
      {
        icon: "💳",
        title: "Fees & visibility",
        body: "Fee tooling and reporting direction with audit-friendly changes — subscription billing separate.",
      },
      {
        icon: "🌍",
        title: "Built to grow",
        body: "Multi-campus schools, Urdu/Arabic-ready structure, and platform review before you go live.",
      },
    ],
  },
  featureOverview: {
    heading: "Built for how schools actually run",
    lead: "ILMOFAHM brings administrative and academic operations into one multi-school platform with role-based access.",
  },
  capabilities: {
    heading: "Academic and administrative capabilities",
    lead: "The platform is designed to cover the full institutional lifecycle — from setup and daily operations to fees and reporting as each area goes live.",
  },
  benefits: {
    heading: "Why institutions choose a dedicated platform",
    lead: "Replace scattered spreadsheets and disconnected tools with a single system of record.",
    items: [
      {
        title: "School-scoped security",
        body: "Each school’s data is isolated. Access comes from verified memberships — not from guessing an ID in a URL.",
      },
      {
        title: "Operational clarity",
        body: "Owners and administrators see structure, people, and processes in one place instead of scattered files.",
      },
      {
        title: "Ready for growth",
        body: "Multi-campus and multi-school architecture from the start, with localization planned for Urdu and Arabic.",
      },
    ],
  },
  pricingPreview: {
    heading: "Straightforward plans",
    lead: "Transparent PKR bands by student count. Compare capacity, then book a demo or register when you are ready to onboard.",
    ctaLabel: "See pricing details",
    ctaHref: "/pricing",
  },
  faq: {
    heading: "Frequently asked questions",
    items: [
      {
        question: "Can we start with a school registration?",
        answer:
          "Yes. Use Register your school to submit an application. The ILMOFAHM team reviews it before your school workspace is activated.",
      },
      {
        question: "Is everything listed available today?",
        answer:
          "The Features page labels each area as Available, In progress, or Planned. You can register, book a demo, or start a trial for modules that are live today.",
      },
      {
        question: "Do you support multiple campuses?",
        answer:
          "Yes. The architecture treats campuses as locations belonging to a school so multi-site institutions can grow without splitting systems.",
      },
      {
        question: "Which languages are supported?",
        answer:
          "English is the initial language. The application is structured so Urdu, Arabic, and right-to-left layouts can be added without rebuilding core workflows.",
      },
    ],
  },
} as const;

export type FeatureAvailability = "available" | "in_progress" | "planned";

export const featuresContent = {
  heading: "Platform capabilities",
  lead: "Explore what ILMOFAHM covers today and what is on the roadmap. Each item is marked Available, In progress, or Planned so you know what to expect.",
  groups: [
    {
      title: "Administration",
      items: [
        {
          title: "School administration",
          body: "School profile, campuses, locale, branding, and setup checklist under owner control.",
          availability: "available" as FeatureAvailability,
        },
        {
          title: "Role-based access",
          body: "Owners, administrators, teachers, accountants, and staff with server-enforced permissions.",
          availability: "available" as FeatureAvailability,
        },
        {
          title: "Multi-school SaaS architecture",
          body: "Shared application with school-isolated data, dedicated school URLs, and secure onboarding reviewed by the ILMOFAHM team.",
          availability: "available" as FeatureAvailability,
        },
      ],
    },
    {
      title: "People and records",
      items: [
        {
          title: "Student records",
          body: "Manual create, CSV import dry-run/commit, enrolments, and student directories.",
          availability: "available" as FeatureAvailability,
        },
        {
          title: "Guardians",
          body: "Guardian contacts and verified student relationship links (portal login planned).",
          availability: "available" as FeatureAvailability,
        },
        {
          title: "Staff management",
          body: "Invite/revoke memberships and roles today; dedicated teacher HR profiles planned.",
          availability: "in_progress" as FeatureAvailability,
        },
      ],
    },
    {
      title: "Academics",
      items: [
        {
          title: "Academic years and classes",
          body: "Years, terms, grades, sections, subjects, and school structure setup.",
          availability: "available" as FeatureAvailability,
        },
        {
          title: "Attendance",
          body: "Daily section sessions, draft/submit marks, and manager corrections.",
          availability: "available" as FeatureAvailability,
        },
        {
          title: "Exams and results",
          body: "Assessments, mark entry, validation, and report cards.",
          availability: "planned" as FeatureAvailability,
        },
      ],
    },
    {
      title: "Finance and insight",
      items: [
        {
          title: "Fee management",
          body: "Fee structures, invoices, payments, and outstanding balances for the school.",
          availability: "planned" as FeatureAvailability,
        },
        {
          title: "Manual SaaS subscriptions",
          body: "Platform plans, school subscriptions, and recorded payments (no gateway yet).",
          availability: "available" as FeatureAvailability,
        },
        {
          title: "Reporting",
          body: "Authorized operational and academic reports with tenant isolation.",
          availability: "planned" as FeatureAvailability,
        },
      ],
    },
  ],
  availabilityLabels: {
    available: "Available",
    in_progress: "In progress",
    planned: "Planned",
  } satisfies Record<FeatureAvailability, string>,
} as const;

type LegalSection = {
  title: string;
  body: string | readonly string[];
};

export const legalContent = {
  privacy: {
    heading: "Privacy policy",
    updated: "2026-12-23",
    disclaimer: [
      "ILMOFAHM is operated from Lahore, Pakistan. This policy explains what personal information we collect through our public website and school management platform, how we use it, and the choices you have.",
      "We handle data in line with applicable Pakistani law, including the Constitution’s protection of privacy, the Prevention of Electronic Crimes Act, 2016 (PECA) where relevant to unauthorised access and misuse of electronic systems, and other regulations that apply to our services. This page is intended to be clear and practical; it does not replace advice from your own legal counsel.",
    ],
    sections: [
      {
        title: "Who we are",
        body: [
          `${brand.productName} provides multi-tenant school and academy management software. Our public contact point is ${brand.contactEmail}, ${brand.contactAddress}, Pakistan.`,
          "If you use ILMOFAHM on behalf of a school, your institution remains responsible for informing parents, staff, and students how it uses their data inside the platform.",
        ],
      },
      {
        title: "What this policy covers",
        body: [
          "This policy applies to visitors of our marketing website (forms such as contact, demo, free trial, and school registration), authenticated users of the ILMOFAHM platform, and data processed to operate and secure the service.",
          "It does not cover third-party websites you reach through links on our site. Their privacy practices are governed by their own policies.",
        ],
      },
      {
        title: "Information we collect",
        body: [
          "Information you provide: names, email addresses, phone numbers, school or institution details, messages, and other fields you submit on forms or inside a provisioned school workspace.",
          "Account and usage data: sign-in identifiers managed through our authentication provider, role and membership records, audit and security logs, and technical data needed to deliver the service (for example device or browser type and approximate timing of requests).",
          "School operational data: records your school enters after onboarding—such as student, guardian, staff, attendance, fee, and academic information. We process this only to provide the service to that school and as instructed by authorised school users.",
        ],
      },
      {
        title: "How we use information",
        body: [
          "We use personal information to respond to enquiries, review school applications, provision and operate school tenants, authenticate users, enforce role-based access, maintain security, provide support, meet billing and subscription obligations, and improve reliability.",
          "We do not sell personal information. We do not use student records from school tenants for our own marketing.",
          "Where Pakistani law requires a lawful basis, we rely on your consent (for example when you submit a form), performance of a contract or steps before a contract (school onboarding), legitimate interests in operating a secure SaaS platform (balanced against your rights), and compliance with legal obligations.",
        ],
      },
      {
        title: "Schools as data controllers",
        body: [
          "For data entered about students, guardians, and staff, the school is generally the data controller and ILMOFAHM acts as a service provider processing that data on the school’s instructions.",
          "Schools should collect only what they need, use it for legitimate educational and administrative purposes, keep access limited to authorised roles, and honour rights requests from data subjects in line with Pakistani law and school policy.",
        ],
      },
      {
        title: "Children and students",
        body: [
          "Schools often process information about minors. Schools must obtain and document any consent or authority required under Pakistani law and their own policies before entering student data.",
          "ILMOFAHM restricts platform access by role, isolates each school’s data, and does not publish student directories on the public marketing site.",
        ],
      },
      {
        title: "When we share information",
        body: [
          "We share data only as needed to run the service: with infrastructure and authentication providers under contractual safeguards, with professional advisers where required, and when disclosure is necessary to comply with law, court order, or competent authority, or to protect rights, safety, and integrity of the platform.",
          "We require service providers to use data only to deliver their part of the service and to apply appropriate security measures.",
        ],
      },
      {
        title: "Where data is stored",
        body: [
          "ILMOFAHM is based in Pakistan. Our application and databases may be hosted on secure cloud infrastructure operated by vetted providers; servers may be located outside Pakistan depending on hosting configuration.",
          "When data is processed across borders, we take steps reasonably necessary to protect it consistent with this policy and applicable law.",
        ],
      },
      {
        title: "How long we keep information",
        body: [
          "We retain marketing enquiries and application records for as long as needed to process your request, maintain business records, and resolve disputes, then delete or anonymise them when no longer required.",
          "School tenant data is retained while the school’s subscription or workspace is active and for a reasonable period afterward to allow export, legal compliance, and backup integrity, unless the school or law requires earlier deletion.",
          "Security and audit logs are kept for limited periods suited to investigation and compliance.",
        ],
      },
      {
        title: "Security",
        body: [
          "We use technical and organisational measures including encrypted transport where supported, authenticated access, server-side permission checks, tenant isolation in the database, and least-privilege access for operations staff.",
          `No online system is completely secure. Please use strong passwords, protect sign-in links, and notify us promptly at ${brand.contactEmail} if you suspect unauthorised access.`,
        ],
      },
      {
        title: "Your rights and choices",
        body: [
          "Subject to applicable Pakistani law, you may request access to personal information we hold about you, ask for correction of inaccurate data, request deletion where we no longer have a lawful reason to keep it, and object to or restrict certain processing where the law allows.",
          "School staff and families should direct most requests about student or employment records to the school first; we will assist the school as their processor where appropriate.",
          "You may unsubscribe from optional marketing messages by contacting us. Operational emails about your account or school workspace may still be sent when necessary.",
        ],
      },
      {
        title: "Cookies and similar technologies",
        body: [
          "Our website and application use cookies and similar storage primarily to keep you signed in, remember security preferences, and protect against abuse. We do not use third-party advertising cookies on the school platform.",
          "You can control cookies through your browser settings; disabling essential cookies may prevent sign-in.",
        ],
      },
      {
        title: "Changes to this policy",
        body:
          "We may update this policy when our practices or legal requirements change. We will post the new version on this page with an updated date. Continued use of the service after changes take effect means you accept the revised policy where permitted by law.",
      },
      {
        title: "Contact and complaints",
        body: [
          `For privacy questions or to exercise your rights, contact us at ${brand.contactEmail} or through the Contact page (${brand.contactAddress}).`,
          "If you believe your information has been mishandled, you may also raise a complaint with the relevant Pakistani regulator or authority once applicable data-protection rules are in force, and you may have remedies under PECA or other law for unauthorised access to systems or data.",
        ],
      },
    ] satisfies readonly LegalSection[],
  },
  terms: {
    heading: "Terms of service",
    updated: "2026-12-23",
    disclaimer: [
      `These terms govern use of the ${brand.productName} public website and school workspaces. ILMOFAHM is operated from ${brand.contactAddress}.`,
      "Your school may also have a separate subscription or services agreement. Where they conflict on commercial matters, the signed agreement with your institution prevails.",
    ],
    sections: [
      {
        title: "The service",
        body: `${brand.productName} provides cloud school and academy management software. Features available to your institution depend on your subscription and how your workspace is configured.`,
      },
      {
        title: "Accounts and security",
        body: [
          "You are responsible for keeping sign-in credentials confidential and for activity under accounts at your school.",
          "We may suspend or limit access to protect users, schools, or the platform, including for suspected abuse or unpaid subscription status.",
        ],
      },
      {
        title: "Acceptable use",
        body: [
          "Do not attempt to access another school’s data, bypass security, scrape or overload the service, upload unlawful content, or use ILMOFAHM in a way that harms others.",
          "Schools must ensure they have authority to enter personal data about students, guardians, and staff.",
        ],
      },
      {
        title: "Fees",
        body: "Subscription fees are agreed in writing. Published PKR bands on the website describe standard pricing; your invoice terms are confirmed before billing begins.",
      },
      {
        title: "Privacy",
        body: `Our Privacy policy describes how we handle personal data. Contact ${brand.contactEmail} for privacy requests.`,
      },
      {
        title: "Governing law",
        body: "These terms are governed by the laws of the Islamic Republic of Pakistan. Courts in Lahore shall have exclusive jurisdiction where permitted by law.",
      },
      {
        title: "Contact",
        body: `Questions about these terms: ${brand.contactEmail}, ${brand.contactPhone}, ${brand.contactAddress}.`,
      },
      {
        title: "Limitation of liability",
        body: "To the extent permitted by Pakistani law, ILMOFAHM is not liable for indirect, incidental, or consequential damages arising from use of the service.",
      },
    ] satisfies readonly LegalSection[],
  },
} as const;

/** Short helper lines on public forms (no internal/dev wording). */
export const formHelpers = {
  register: "We review every application and reply by email. You will receive sign-in instructions only after approval.",
} as const;

import type { MarketingLeadKind, MarketingLeadStatus } from "./types";

export const marketingLeadKindLabel: Record<MarketingLeadKind, string> = {
  demo_booking: "Calendar demo booking",
  free_trial: "Free trial request",
  contact: "Contact message",
  demo_request: "Demo request",
};

export const marketingLeadStatusLabel: Record<MarketingLeadStatus, string> = {
  new: "New",
  in_progress: "In progress",
  closed: "Closed",
  spam: "Spam",
};

export const marketingLeadNav: Array<{
  href: string;
  label: string;
  kind: MarketingLeadKind | "registration";
  description: string;
}> = [
  {
    href: "/platform/requests",
    label: "School registration",
    kind: "registration",
    description: "Formal school applications pending provisioning.",
  },
  {
    href: "/platform/marketing/demo-bookings",
    label: "Demo & calendar",
    kind: "demo_booking",
    description: "Book-a-demo-hour calendar submissions.",
  },
  {
    href: "/platform/marketing/free-trials",
    label: "Free trial requests",
    kind: "free_trial",
    description: "Trial forms after marketing free-trial page.",
  },
  {
    href: "/platform/marketing/contact",
    label: "Contact messages",
    kind: "contact",
    description: "General contact form messages.",
  },
];

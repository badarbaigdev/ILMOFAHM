import type { ConsoleNavGroup } from "@/components/shell/console-nav-model";
import { schoolConsoleNavForRole } from "@/features/schools/school-console-nav";

/** Default school nav for owner/admin (full access). Prefer role-filtered nav in layout. */
export const SCHOOL_CONSOLE_NAV: ConsoleNavGroup[] =
  schoolConsoleNavForRole("admin");

export const PLATFORM_CONSOLE_NAV: ConsoleNavGroup[] = [
  {
    label: "Overview",
    items: [
      {
        href: "/platform",
        label: "Dashboard",
        exact: true,
      },
    ],
  },
  {
    label: "Schools",
    defaultOpen: true,
    items: [
      { href: "/platform/requests", label: "Registration requests" },
      { href: "/platform/schools", label: "Schools" },
    ],
  },
  {
    label: "Marketing inbound",
    defaultOpen: false,
    items: [
      { href: "/platform/marketing/demo-bookings", label: "Demo & calendar" },
      { href: "/platform/marketing/free-trials", label: "Free trial requests" },
      { href: "/platform/marketing/contact", label: "Contact messages" },
      { href: "/platform/design-studio", label: "Design studio" },
    ],
  },
  {
    label: "Billing",
    defaultOpen: false,
    items: [
      { href: "/platform/plans", label: "Plans" },
      { href: "/platform/subscriptions", label: "Subscriptions" },
    ],
  },
  {
    label: "Public website",
    defaultOpen: false,
    items: [
      {
        href: "/platform/public-site",
        label: "Public Site Control",
        exact: true,
      },
    ],
  },
  {
    label: "Operations",
    defaultOpen: false,
    items: [
      { href: "/platform/audit", label: "System audit log" },
      { href: "/platform/backend", label: "Backend & data" },
    ],
  },
  {
    label: "Access",
    defaultOpen: false,
    items: [
      { href: "/platform/password-recovery", label: "Password recovery" },
      { href: "/platform/operators", label: "Operators" },
    ],
  },
];

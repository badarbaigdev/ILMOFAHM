"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/platform/public-site", label: "Overview", exact: true },
  { href: "/platform/public-site/schools", label: "Schools" },
  { href: "/platform/public-site/reviews", label: "Reviews" },
  { href: "/platform/public-site/notifications", label: "Notifications" },
  { href: "/platform/public-site/headlines", label: "Headlines" },
  { href: "/platform/public-site/sections", label: "Sections" },
  { href: "/platform/public-site/settings", label: "Display settings" },
  { href: "/platform/public-site/preview", label: "Preview" },
] as const;

export function PublicSiteSubnav() {
  const pathname = usePathname() ?? "/platform/public-site";

  return (
    <nav
      aria-label="Public Site Control sections"
      className="flex flex-wrap gap-2 border-b border-line pb-4"
    >
      {LINKS.map((link) => {
        const exact = "exact" in link && link.exact === true;
        const active = exact
          ? pathname === link.href
          : pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`rounded-full px-3 py-1.5 text-sm font-medium no-underline ${
              active
                ? "bg-teal text-white"
                : "border border-line bg-paper-elevated text-ink"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

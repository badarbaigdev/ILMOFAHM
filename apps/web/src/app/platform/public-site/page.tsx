import Link from "next/link";

import { requirePlatformOperatorPage } from "@/features/platform/operator/require-operator";
import { fetchPublicSiteOverview } from "@/features/platform/public-site/queries";
import { StatCard } from "@/features/platform/ui/dashboard-charts";

const QUICK_LINKS = [
  { href: "/platform/public-site/schools", label: "School display" },
  { href: "/platform/public-site/reviews", label: "Reviews" },
  { href: "/platform/public-site/notifications", label: "Notifications" },
  { href: "/platform/public-site/headlines", label: "Headlines" },
  { href: "/platform/public-site/sections", label: "Website sections" },
  { href: "/platform/public-site/settings", label: "Display settings" },
  { href: "/platform/public-site/preview", label: "Preview website" },
] as const;

export default async function PublicSiteOverviewPage() {
  const { supabase } = await requirePlatformOperatorPage(
    "platform.public_site.read",
  );

  let stats: Awaited<ReturnType<typeof fetchPublicSiteOverview>> | null = null;
  try {
    stats = await fetchPublicSiteOverview(supabase);
  } catch {
    return (
      <p role="alert" className="text-sm text-red-700">
        Could not load public site overview. Apply database migrations if this
        module was just added.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <section
        aria-label="Public site metrics"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Registered schools"
          value={stats.totalSchools}
          hint={`${stats.publicVisibleSchools} visible publicly`}
          href="/platform/public-site/schools"
        />
        <StatCard
          label="Hidden schools"
          value={stats.hiddenSchools}
          href="/platform/public-site/schools"
        />
        <StatCard
          label="Reviews"
          value={stats.totalReviews}
          hint={`${stats.pendingReviews} pending · ${stats.publishedReviews} published`}
          href="/platform/public-site/reviews"
        />
        <StatCard
          label="Live content"
          value={stats.activeNotifications + stats.activeHeadlines}
          hint={`${stats.activeNotifications} notifications · ${stats.activeHeadlines} headlines`}
          href="/platform/public-site/notifications"
        />
      </section>

      <section className="rounded-2xl border border-line bg-paper-elevated p-5">
        <h2 className="text-sm font-semibold text-ink">Website sections</h2>
        <p className="mt-2 text-sm text-muted">
          {stats.enabledSections} enabled · {stats.disabledSections} disabled
        </p>
        <Link
          href="/platform/public-site/sections"
          className="mt-3 inline-block text-sm text-teal no-underline hover:underline"
        >
          Manage sections
        </Link>
      </section>

      <section className="rounded-2xl border border-line bg-paper-elevated p-5">
        <h2 className="text-sm font-semibold text-ink">Quick links</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {QUICK_LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="rounded-full border border-line bg-white px-3 py-1.5 text-sm font-medium text-ink no-underline hover:border-teal/50"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

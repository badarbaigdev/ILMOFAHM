import Link from "next/link";

import {
  HeadlinesCarousel,
  NotificationsStrip,
  PublicReviewsSection,
  SchoolLogosRow,
  SchoolShowcaseSlider,
} from "@/features/marketing/public-site/home-sections";
import { requirePlatformOperatorPage } from "@/features/platform/operator/require-operator";
import { loadPublicSiteAdminPayload } from "@/features/platform/public-site/queries";
import { isSectionEnabled } from "@/features/marketing/public-site/load-payload";

export default async function PublicSitePreviewPage() {
  const { supabase } = await requirePlatformOperatorPage(
    "platform.public_site.read",
  );

  let payload: Awaited<ReturnType<typeof loadPublicSiteAdminPayload>> | null =
    null;
  try {
    payload = await loadPublicSiteAdminPayload(supabase, { preview: true });
  } catch {
    return (
      <p role="alert" className="text-sm text-red-700">
        Could not load preview payload.
      </p>
    );
  }

  if (!payload) {
    return <p className="text-sm text-muted">No preview data available.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <p>
          Draft preview for operators — includes unpublished content where
          applicable. Visitors only see the live public payload.
        </p>
        <Link
          href="/"
          className="font-semibold text-teal no-underline hover:underline"
        >
          Open live homepage
        </Link>
      </div>

      {isSectionEnabled(payload, "headlines") ? (
        <HeadlinesCarousel headlines={payload.headlines} />
      ) : null}
      {isSectionEnabled(payload, "notifications") ? (
        <NotificationsStrip notifications={payload.notifications} />
      ) : null}
      {isSectionEnabled(payload, "school_showcase") &&
      payload.settings.showcaseEnabled ? (
        <SchoolShowcaseSlider
          schools={payload.showcaseSchools}
          settings={payload.settings}
        />
      ) : null}
      {isSectionEnabled(payload, "school_logos") ? (
        <SchoolLogosRow schools={payload.schools} />
      ) : null}
      {isSectionEnabled(payload, "reviews") &&
      payload.settings.reviewsEnabled ? (
        <PublicReviewsSection reviews={payload.reviews} />
      ) : null}
    </div>
  );
}

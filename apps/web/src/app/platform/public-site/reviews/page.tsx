import { requirePlatformOperatorPage } from "@/features/platform/operator/require-operator";
import { listReviewAdminRows } from "@/features/platform/public-site/queries";
import { ReviewsPanel } from "@/features/platform/public-site/ui/reviews-panel";

export default async function PublicSiteReviewsPage() {
  const { supabase } = await requirePlatformOperatorPage(
    "platform.public_site.manage",
  );

  let reviews: Awaited<ReturnType<typeof listReviewAdminRows>> = [];
  try {
    reviews = await listReviewAdminRows(supabase);
  } catch {
    return (
      <p role="alert" className="text-sm text-red-700">
        Could not load reviews.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Moderation status and public visibility are separate. Only approved,
        published reviews affect school ratings on the public site.
      </p>
      <ReviewsPanel reviews={reviews} />
    </div>
  );
}

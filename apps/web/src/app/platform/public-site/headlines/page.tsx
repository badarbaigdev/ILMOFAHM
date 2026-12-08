import { requirePlatformOperatorPage } from "@/features/platform/operator/require-operator";
import { listHeadlineAdminRows } from "@/features/platform/public-site/queries";
import { HeadlinesManager } from "@/features/platform/public-site/ui/content-forms";

export default async function PublicSiteHeadlinesPage() {
  const { supabase } = await requirePlatformOperatorPage(
    "platform.public_site.manage",
  );

  let rows: Awaited<ReturnType<typeof listHeadlineAdminRows>> = [];
  try {
    rows = await listHeadlineAdminRows(supabase);
  } catch {
    return (
      <p role="alert" className="text-sm text-red-700">
        Could not load headlines.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Headlines rotate in the public banner when published, active, and within
        their configured window.
      </p>
      <HeadlinesManager rows={rows} />
    </div>
  );
}

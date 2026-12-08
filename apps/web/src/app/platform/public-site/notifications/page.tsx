import { requirePlatformOperatorPage } from "@/features/platform/operator/require-operator";
import { listNotificationAdminRows } from "@/features/platform/public-site/queries";
import { NotificationsManager } from "@/features/platform/public-site/ui/content-forms";

export default async function PublicSiteNotificationsPage() {
  const { supabase } = await requirePlatformOperatorPage(
    "platform.public_site.manage",
  );

  let rows: Awaited<ReturnType<typeof listNotificationAdminRows>> = [];
  try {
    rows = await listNotificationAdminRows(supabase);
  } catch {
    return (
      <p role="alert" className="text-sm text-red-700">
        Could not load notifications.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Publication status, active flag, and schedule windows work together.
        Only published, active notifications within their date range appear
        publicly.
      </p>
      <NotificationsManager rows={rows} />
    </div>
  );
}

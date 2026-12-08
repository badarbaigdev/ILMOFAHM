import { requirePlatformOperatorPage } from "@/features/platform/operator/require-operator";
import { listSchoolDisplayRows } from "@/features/platform/public-site/queries";
import { SchoolsDisplayPanel } from "@/features/platform/public-site/ui/schools-panel";

export default async function PublicSiteSchoolsPage() {
  const { supabase } = await requirePlatformOperatorPage(
    "platform.public_site.manage",
  );

  let rows: Awaited<ReturnType<typeof listSchoolDisplayRows>> = [];
  try {
    rows = await listSchoolDisplayRows(supabase);
  } catch {
    return (
      <p role="alert" className="text-sm text-red-700">
        Could not load schools for public display management.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Schools submit name, logo, address, and an administration review from
        Settings → Public listing. Approve pending rows before they appear on
        the public directory grid.
      </p>
      <SchoolsDisplayPanel rows={rows} />
    </div>
  );
}

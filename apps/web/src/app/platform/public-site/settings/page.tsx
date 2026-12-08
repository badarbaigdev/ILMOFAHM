import { requirePlatformOperatorPage } from "@/features/platform/operator/require-operator";
import { getPublicSiteSettingsRow } from "@/features/platform/public-site/queries";
import { SettingsPanel } from "@/features/platform/public-site/ui/sections-settings-panels";

export default async function PublicSiteSettingsPage() {
  const { supabase } = await requirePlatformOperatorPage(
    "platform.public_site.manage",
  );

  let settings: Awaited<ReturnType<typeof getPublicSiteSettingsRow>> | null =
    null;
  try {
    settings = await getPublicSiteSettingsRow(supabase);
  } catch {
    return (
      <p role="alert" className="text-sm text-red-700">
        Could not load display settings.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        When public reviews are globally disabled, no review appears on the
        marketing site even if individually approved and published.
      </p>
      <SettingsPanel settings={settings} />
    </div>
  );
}

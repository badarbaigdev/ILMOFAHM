import { requirePlatformOperatorPage } from "@/features/platform/operator/require-operator";
import { listPublicSiteSections } from "@/features/platform/public-site/queries";
import { SectionsPanel } from "@/features/platform/public-site/ui/sections-settings-panels";

export default async function PublicSiteSectionsPage() {
  const { supabase } = await requirePlatformOperatorPage(
    "platform.public_site.manage",
  );

  let sections: Awaited<ReturnType<typeof listPublicSiteSections>> = [];
  try {
    sections = await listPublicSiteSections(supabase);
  } catch {
    return (
      <p role="alert" className="text-sm text-red-700">
        Could not load website sections.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Disabling a section hides it on the public homepage without deleting
        underlying content. Global display settings can still override
        individual items.
      </p>
      <SectionsPanel sections={sections} />
    </div>
  );
}

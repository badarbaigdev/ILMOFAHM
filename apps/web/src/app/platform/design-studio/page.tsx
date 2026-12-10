import { MarketingStudioPanel } from "@/features/platform/marketing-studio/studio-panel";
import { loadMarketingStudioSettings } from "@/features/platform/marketing-studio/studio-settings-store";
import { platformOperatorHasPermission } from "@/features/platform/operator/permissions";
import { requirePlatformOperatorPage } from "@/features/platform/operator/require-operator";

export default async function DesignStudioPage() {
  const { supabase, user } = await requirePlatformOperatorPage(
    "platform.marketing.read",
  );
  const initial = await loadMarketingStudioSettings(supabase);
  const { data: operatorRow } = await supabase
    .from("platform_operators")
    .select("role")
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle();
  const canManage = platformOperatorHasPermission(
    operatorRow?.role ?? "operator",
    "platform.marketing.manage",
  );

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5"
    >
      <p className="text-[0.65rem] font-semibold tracking-[0.2em] text-teal uppercase">
        Marketing
      </p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
        Design studio
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Brand kit, email and handout layouts with live print preview, editable
        contact details, and playbook cards for sales and onboarding.
      </p>
      <div className="mt-8 max-w-6xl">
        <MarketingStudioPanel initial={initial} canManage={canManage} />
      </div>
    </main>
  );
}

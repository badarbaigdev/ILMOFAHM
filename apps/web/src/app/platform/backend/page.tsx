import { PlatformBackendPanel } from "@/features/platform/ops/backend-panel";
import { gatherBackendReadiness } from "@/features/platform/ops/readiness";
import { requirePlatformOperatorPage } from "@/features/platform/operator/require-operator";

export default async function PlatformBackendPage() {
  await requirePlatformOperatorPage("platform.system.read");
  const report = await gatherBackendReadiness();

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="w-full max-w-none px-3 py-6 outline-none sm:px-4 lg:px-5"
    >
      <p className="text-[0.65rem] font-semibold tracking-[0.2em] text-teal uppercase">
        Operations
      </p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
        Backend &amp; data
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Supabase connection checks, migration troubleshooting, and backup
        commands. Use this after deploy if marketing forms or registration
        requests are empty.
      </p>
      <div className="mt-8 max-w-3xl">
        <PlatformBackendPanel initialReport={report} />
      </div>
    </main>
  );
}

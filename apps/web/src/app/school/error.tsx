"use client";

import { useEffect } from "react";

import { RouteErrorPanel } from "@/components/ui/route-error-panel";

export default function SchoolPortalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[school/error]", error);
  }, [error]);

  return (
    <div className="w-full max-w-none px-3 py-8 sm:px-4 lg:px-5">
      <RouteErrorPanel
        title="School page could not load"
        message="Navigation and your account should still work. Retry this page or use the menu to open another area."
        onRetry={reset}
        digest={error.digest}
      />
    </div>
  );
}

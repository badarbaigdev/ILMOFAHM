"use client";

import { useEffect } from "react";

import { RouteErrorPanel } from "@/components/ui/route-error-panel";

export default function RootError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[app/error]", error);
  }, [error]);

  return (
    <main id="main-content" className="flex min-h-[50vh] items-center justify-center px-4 py-12">
      <RouteErrorPanel
        title="We could not load this page"
        message="The request failed on the server. You can retry or return home."
        onRetry={reset}
        digest={error.digest}
      />
    </main>
  );
}

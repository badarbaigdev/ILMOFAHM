"use client";

import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[global-error]", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="bg-stone-50 font-sans antialiased">
        <main className="flex min-h-screen items-center justify-center px-4 py-12">
          <div role="alert" className="max-w-md rounded-2xl border border-red-200 bg-white px-6 py-8 text-center shadow-sm">
            <h1 className="text-lg font-semibold text-red-950">Application error</h1>
            <p className="mt-2 text-sm text-red-900/90">The app hit an unexpected error. Try again or reload the page.</p>
            {error.digest ? <p className="mt-2 font-mono text-xs text-muted">Reference: {error.digest}</p> : null}
            <button type="button" onClick={reset} className="mt-5 rounded-md bg-red-900 px-4 py-2 text-sm font-medium text-white hover:bg-red-950">
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}

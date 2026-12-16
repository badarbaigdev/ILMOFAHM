"use client";

import Link from "next/link";

export function RouteErrorPanel({
  title = "Something went wrong",
  message,
  onRetry,
  digest,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
  digest?: string;
}) {
  return (
    <div role="alert" className="mx-auto w-full max-w-lg rounded-2xl border border-red-200 bg-red-50/80 px-5 py-6 text-center shadow-sm">
      <h2 className="text-lg font-semibold text-red-950">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-red-900/90">
        {message ?? "This section could not load. The rest of the app should still work — try again or go back."}
      </p>
      {digest ? <p className="mt-2 font-mono text-xs text-red-800/70">Reference: {digest}</p> : null}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        {onRetry ? (
          <button type="button" onClick={onRetry} className="rounded-md bg-red-900 px-4 py-2 text-sm font-medium text-white hover:bg-red-950">
            Try again
          </button>
        ) : null}
        <Link href="/" className="rounded-md border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-950 no-underline hover:bg-red-50">
          Home
        </Link>
      </div>
    </div>
  );
}

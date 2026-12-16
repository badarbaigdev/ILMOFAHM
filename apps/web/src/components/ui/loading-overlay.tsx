"use client";

import { Spinner } from "@/components/ui/spinner";

type LoadingOverlayProps = {
  active: boolean;
  message?: string;
  /** fullscreen = dim entire viewport; section = cover nearest positioned parent */
  scope?: "fullscreen" | "section";
};

export function LoadingOverlay({
  active,
  message = "Please wait…",
  scope = "fullscreen",
}: LoadingOverlayProps) {
  if (!active) return null;

  const positionClass =
    scope === "fullscreen"
      ? "fixed inset-0 z-[200]"
      : "absolute inset-0 z-20 rounded-[inherit]";

  return (
    <div
      className={`${positionClass} flex flex-col items-center justify-center bg-paper/75 backdrop-blur-[2px]`}
      aria-busy="true"
      aria-live="polite"
    >
      <Spinner size={scope === "fullscreen" ? "lg" : "md"} />
      {message ? (
        <p className="mt-3 max-w-xs text-center text-sm font-medium text-ink">
          {message}
        </p>
      ) : null}
    </div>
  );
}

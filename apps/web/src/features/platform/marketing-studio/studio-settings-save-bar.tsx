"use client";

import { useActionState } from "react";

import {
  saveMarketingStudioSettingsFormAction,
  type SaveMarketingStudioSettingsState,
} from "@/features/platform/marketing-studio/studio-settings-actions";
import type { MarketingStudioSettingsSnapshot } from "@/features/platform/marketing-studio/studio-settings-store";

const initial: SaveMarketingStudioSettingsState = {
  error: null,
  success: null,
};

export function StudioSettingsSaveBar({
  snapshot,
  canManage,
}: {
  snapshot: MarketingStudioSettingsSnapshot;
  canManage: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    saveMarketingStudioSettingsFormAction,
    initial,
  );

  if (!canManage) {
    return (
      <p className="mb-4 rounded-lg border border-line bg-paper-elevated px-4 py-3 text-sm text-muted">
        You have read-only access. Operators with marketing manage permission
        can save design studio settings; saved settings apply to all platform
        email previews.
      </p>
    );
  }

  return (
    <div className="mb-4 rounded-lg border border-line bg-paper-elevated px-4 py-3">
      <form action={formAction} className="flex flex-wrap items-center gap-3">
        <input
          type="hidden"
          name="snapshot"
          value={JSON.stringify(snapshot)}
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save design studio settings"}
        </button>
        <p className="text-sm text-muted">
          Contact details, typography, and email include options apply to every
          operator email preview (requests, marketing leads, school activation).
        </p>
      </form>
      {state.error ? (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p role="status" className="mt-2 text-sm text-teal">
          {state.success}
        </p>
      ) : null}
    </div>
  );
}
"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { syncSchoolSetupGuideSnapshotAction } from "@/features/schools/setup-guide/actions";
import type { SchoolSetupGuidePrefs } from "@/features/schools/setup-guide/queries";
import { SchoolSetupGuideDialog } from "@/features/schools/setup-guide/setup-guide-dialog";
import {
  countCompletedSteps,
  isSetupGuideComplete,
  SETUP_GUIDE_STEPS,
  type SetupGuideStepProgress,
} from "@/features/schools/setup-guide/steps";

export function SchoolSetupGuideHost({
  schoolId,
  progress: initialProgress,
  prefs: initialPrefs,
}: {
  schoolId: string;
  progress: SetupGuideStepProgress;
  prefs: SchoolSetupGuidePrefs;
}) {
  const searchParams = useSearchParams();
  const forceOpen = searchParams.get("setupGuide") === "1";

  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState(initialProgress);
  const [prefs, setPrefs] = useState(initialPrefs);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const allDone = isSetupGuideComplete(progress);
  const completed = countCompletedSteps(progress);

  useEffect(() => {
    setProgress(initialProgress);
  }, [initialProgress]);

  useEffect(() => {
    setPrefs(initialPrefs);
  }, [initialPrefs]);

  useEffect(() => {
    setHydrated(true);
  }, []);

  const syncPresent = useCallback(async () => {
    const result = await syncSchoolSetupGuideSnapshotAction(schoolId);
    if (!result.ok && result.error) {
      setErrorMessage(result.error);
    }
  }, [schoolId]);

  useEffect(() => {
    if (!hydrated) return;

    const shouldCelebrate = allDone && prefs.completedAcknowledgedAt == null;
    const isFirstVisit = prefs.firstPresentedAt == null && !allDone;

    if (shouldCelebrate || isFirstVisit) {
      setOpen(true);
      void syncPresent();
    }
  }, [
    hydrated,
    allDone,
    prefs.firstPresentedAt,
    prefs.completedAcknowledgedAt,
    syncPresent,
  ]);

  useEffect(() => {
    if (!hydrated || !forceOpen) return;
    setOpen(true);
    void syncPresent();
  }, [hydrated, forceOpen, syncPresent]);

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ schoolId?: string }>).detail;
      if (detail?.schoolId && detail.schoolId !== schoolId) {
        return;
      }
      setOpen(true);
      void syncPresent();
    };
    window.addEventListener("school-setup-guide-open", handler);
    return () => window.removeEventListener("school-setup-guide-open", handler);
  }, [schoolId, syncPresent]);

  function handleClose() {
    setOpen(false);
    setErrorMessage(null);
  }

  if (!hydrated) {
    return null;
  }

  return (
    <>
      {!open && !allDone ? (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            void syncPresent();
          }}
          className="fixed bottom-20 right-4 z-40 rounded-full border border-line bg-paper-elevated px-4 py-2 text-sm font-medium text-ink shadow-lg hover:border-teal/40 hover:text-teal sm:bottom-6"
        >
          Setup guide · {completed}/{SETUP_GUIDE_STEPS.length}
        </button>
      ) : null}

      <SchoolSetupGuideDialog
        open={open}
        onClose={handleClose}
        schoolId={schoolId}
        progress={progress}
        errorMessage={errorMessage}
        onClearError={() => setErrorMessage(null)}
      />
    </>
  );
}

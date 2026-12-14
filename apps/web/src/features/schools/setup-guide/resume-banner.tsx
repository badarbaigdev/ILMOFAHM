"use client";

import {
  countCompletedSteps,
  isSetupGuideComplete,
  SETUP_GUIDE_STEPS,
  type SetupGuideStepProgress,
} from "@/features/schools/setup-guide/steps";

export function SchoolSetupGuideResumeBanner({
  schoolId,
  progress,
}: {
  schoolId: string;
  progress: SetupGuideStepProgress;
}) {
  if (isSetupGuideComplete(progress)) {
    return null;
  }

  const completed = countCompletedSteps(progress);
  const total = SETUP_GUIDE_STEPS.length;

  return (
    <section
      aria-labelledby="setup-guide-resume-heading"
      className="mb-6 rounded-2xl border border-line bg-paper-elevated px-4 py-4 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="setup-guide-resume-heading"
            className="text-sm font-semibold text-ink"
          >
            School setup guide
          </h2>
          <p className="mt-1 text-sm text-muted">
            {completed} of {total} steps complete — pick up where you left off.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            window.dispatchEvent(
              new CustomEvent("school-setup-guide-open", {
                detail: { schoolId },
              }),
            );
          }}
          className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white"
        >
          Continue setup
        </button>
      </div>
    </section>
  );
}

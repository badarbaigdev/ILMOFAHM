"use client";

import Link from "next/link";
import { useTransition } from "react";

import { AppDialog } from "@/components/ui/dialog";
import { SetupGuideStepIllustration } from "@/features/schools/setup-guide/illustrations";
import {
  acknowledgeSchoolSetupGuideCompleteAction,
  dismissSchoolSetupGuideAction,
} from "@/features/schools/setup-guide/actions";
import {
  countCompletedSteps,
  firstIncompleteStepId,
  isSetupGuideComplete,
  SETUP_GUIDE_STEPS,
  type SetupGuideStepProgress,
} from "@/features/schools/setup-guide/steps";

type Props = {
  open: boolean;
  onClose: () => void;
  schoolId: string;
  progress: SetupGuideStepProgress;
  errorMessage: string | null;
  onClearError: () => void;
};

export function SchoolSetupGuideDialog({
  open,
  onClose,
  schoolId,
  progress,
  errorMessage,
  onClearError,
}: Props) {
  const [pending, startTransition] = useTransition();
  const completed = countCompletedSteps(progress);
  const total = SETUP_GUIDE_STEPS.length;
  const percent = Math.round((completed / total) * 100);
  const allDone = isSetupGuideComplete(progress);
  const nextId = firstIncompleteStepId(progress);
  const nextStep = SETUP_GUIDE_STEPS.find((s) => s.id === nextId);

  function handleDismiss() {
    onClearError();
    startTransition(async () => {
      const result = await dismissSchoolSetupGuideAction(schoolId);
      if (result.ok) {
        onClose();
      }
    });
  }

  function handleAcknowledge() {
    onClearError();
    startTransition(async () => {
      const result = await acknowledgeSchoolSetupGuideCompleteAction(schoolId);
      if (result.ok) {
        onClose();
      }
    });
  }

  return (
    <AppDialog
      open={open}
      onClose={handleDismiss}
      size="xl"
      busy={pending}
      title="Welcome! Let's Set Up Your School"
      description="Complete these 7 simple steps to get your school ready."
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleDismiss}
            disabled={pending}
            className="rounded-md border border-line px-4 py-2 text-sm font-medium text-ink disabled:opacity-60"
          >
            Close
          </button>
          <div className="flex flex-wrap gap-2">
            {allDone ? (
              <button
                type="button"
                onClick={handleAcknowledge}
                disabled={pending}
                className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              >
                {pending ? "Saving…" : "Got it"}
              </button>
            ) : nextStep ? (
              <Link
                href={nextStep.href(schoolId)}
                onClick={() => handleDismiss()}
                className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white no-underline"
              >
                Continue setup
              </Link>
            ) : null}
          </div>
        </div>
      }
    >
      {errorMessage ? (
        <p role="alert" className="mb-4 text-sm text-red-700">
          {errorMessage}
        </p>
      ) : null}

      {allDone ? (
        <div
          role="status"
          className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-6 text-center"
        >
          <p className="text-lg font-semibold text-emerald-900">
            Congratulations! Your school is ready.
          </p>
          <p className="mt-2 text-sm text-emerald-800/90">
            All seven setup steps are complete. You can still open modules
            anytime from the sidebar.
          </p>
        </div>
      ) : (
        <div className="mb-6">
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="font-medium text-ink">
              {completed} of {total} complete
            </span>
            <span className="text-muted">{percent}%</span>
          </div>
          <div
            className="mt-2 h-2.5 overflow-hidden rounded-full bg-line/80"
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-teal transition-all duration-500"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      )}

      <ul className="grid gap-4 sm:grid-cols-2">
        {SETUP_GUIDE_STEPS.map((step) => {
          const done = progress[step.id];
          return (
            <li key={step.id}>
              <article
                className={`flex h-full flex-col overflow-hidden rounded-2xl border shadow-sm transition hover:shadow-md ${
                  done
                    ? "border-emerald-200 bg-emerald-50/40"
                    : "border-line bg-paper hover:border-teal/30"
                }`}
              >
                <SetupGuideStepIllustration stepId={step.id} />
                <div className="flex flex-1 flex-col px-4 pb-4 pt-3">
                  <div className="flex items-start gap-2">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        done
                          ? "bg-emerald-600 text-white"
                          : "bg-line/90 text-ink"
                      }`}
                      aria-hidden
                    >
                      {done ? "✓" : step.number}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-ink">
                        {step.title}
                        {done ? (
                          <span className="sr-only"> — completed</span>
                        ) : null}
                      </h3>
                      <p className="mt-1 text-sm leading-snug text-muted">
                        {step.description}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4">
                    <Link
                      href={step.href(schoolId)}
                      onClick={() => handleDismiss()}
                      className={`inline-flex rounded-md px-3 py-2 text-sm font-medium no-underline ${
                        done
                          ? "border border-emerald-300 bg-white text-emerald-800"
                          : "bg-teal text-white"
                      }`}
                    >
                      {step.actionLabel}
                    </Link>
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </AppDialog>
  );
}

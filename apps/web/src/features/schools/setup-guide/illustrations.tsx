import type { ReactNode } from "react";

import type { SetupGuideStepId } from "@/features/schools/setup-guide/steps";

const WRAPPER =
  "flex aspect-[4/3] w-full items-center justify-center rounded-xl bg-gradient-to-br from-teal/10 via-paper to-sky-50 p-4";

function SvgFrame({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 160 120"
      className="h-full max-h-[140px] w-full max-w-[200px]"
      aria-hidden
    >
      {children}
    </svg>
  );
}

export function SetupGuideStepIllustration({
  stepId,
}: {
  stepId: SetupGuideStepId;
}) {
  switch (stepId) {
    case "profile":
      return (
        <div className={WRAPPER}>
          <SvgFrame>
            <rect
              x="40"
              y="30"
              width="80"
              height="70"
              rx="6"
              fill="#0d9488"
              opacity="0.15"
            />
            <path
              d="M55 55h50v8H55zm0 16h35v6H55zm0 14h42v6H55z"
              fill="#0f766e"
            />
            <polygon points="40,30 80,8 120,30" fill="#14b8a6" />
            <rect x="72" y="18" width="16" height="20" rx="2" fill="#fef3c7" />
          </SvgFrame>
        </div>
      );
    case "academic_year":
      return (
        <div className={WRAPPER}>
          <SvgFrame>
            <rect
              x="30"
              y="22"
              width="100"
              height="76"
              rx="8"
              fill="#fff"
              stroke="#94a3b8"
            />
            <rect x="30" y="22" width="100" height="22" rx="8" fill="#0d9488" />
            <circle cx="52" cy="58" r="6" fill="#cbd5e1" />
            <circle cx="80" cy="58" r="6" fill="#0d9488" />
            <circle cx="108" cy="58" r="6" fill="#cbd5e1" />
            <rect x="42" y="76" width="76" height="6" rx="2" fill="#e2e8f0" />
            <rect x="42" y="86" width="56" height="6" rx="2" fill="#e2e8f0" />
          </SvgFrame>
        </div>
      );
    case "classes":
      return (
        <div className={WRAPPER}>
          <SvgFrame>
            <rect x="25" y="35" width="110" height="60" rx="6" fill="#f1f5f9" />
            <rect
              x="35"
              y="45"
              width="90"
              height="40"
              rx="4"
              fill="#0d9488"
              opacity="0.2"
            />
            <rect x="45" y="28" width="28" height="18" rx="3" fill="#14b8a6" />
            <rect x="78" y="28" width="28" height="18" rx="3" fill="#5eead4" />
            <circle cx="55" cy="65" r="8" fill="#0f766e" />
            <circle cx="80" cy="65" r="8" fill="#0f766e" />
            <circle cx="105" cy="65" r="8" fill="#0f766e" />
          </SvgFrame>
        </div>
      );
    case "sections":
      return (
        <div className={WRAPPER}>
          <SvgFrame>
            <rect
              x="28"
              y="40"
              width="36"
              height="48"
              rx="6"
              fill="#ccfbf1"
              stroke="#14b8a6"
            />
            <rect
              x="62"
              y="40"
              width="36"
              height="48"
              rx="6"
              fill="#e0f2fe"
              stroke="#38bdf8"
            />
            <rect
              x="96"
              y="40"
              width="36"
              height="48"
              rx="6"
              fill="#f3e8ff"
              stroke="#a78bfa"
            />
            <text
              x="46"
              y="68"
              fontSize="14"
              fill="#0f766e"
              textAnchor="middle"
              fontWeight="bold"
            >
              A
            </text>
            <text
              x="80"
              y="68"
              fontSize="14"
              fill="#0369a1"
              textAnchor="middle"
              fontWeight="bold"
            >
              B
            </text>
            <text
              x="114"
              y="68"
              fontSize="14"
              fill="#6d28d9"
              textAnchor="middle"
              fontWeight="bold"
            >
              C
            </text>
          </SvgFrame>
        </div>
      );
    case "teachers":
      return (
        <div className={WRAPPER}>
          <SvgFrame>
            <circle cx="55" cy="48" r="14" fill="#fde68a" />
            <circle cx="105" cy="48" r="14" fill="#fbcfe8" />
            <path
              d="M38 85c4-14 18-22 17-22h0c8 0 20 8 24 22"
              fill="#0d9488"
              opacity="0.35"
            />
            <path
              d="M88 85c4-14 18-22 17-22h0c8 0 20 8 24 22"
              fill="#0d9488"
              opacity="0.35"
            />
            <rect
              x="68"
              y="32"
              width="24"
              height="16"
              rx="3"
              fill="#fff"
              stroke="#94a3b8"
            />
          </SvgFrame>
        </div>
      );
    case "students":
      return (
        <div className={WRAPPER}>
          <SvgFrame>
            <rect
              x="50"
              y="25"
              width="60"
              height="75"
              rx="6"
              fill="#fff"
              stroke="#cbd5e1"
            />
            <circle cx="65" cy="55" r="7" fill="#94a3b8" />
            <circle cx="95" cy="55" r="7" fill="#94a3b8" />
            <rect x="58" y="72" width="44" height="5" rx="2" fill="#e2e8f0" />
            <rect x="58" y="82" width="32" height="5" rx="2" fill="#e2e8f0" />
            <path
              d="M30 95h100"
              stroke="#0d9488"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </SvgFrame>
        </div>
      );
    case "attendance":
      return (
        <div className={WRAPPER}>
          <SvgFrame>
            <rect
              x="35"
              y="28"
              width="90"
              height="70"
              rx="8"
              fill="#fff"
              stroke="#94a3b8"
            />
            <path d="M42 45h76" stroke="#e2e8f0" />
            <path d="M42 62h76" stroke="#e2e8f0" />
            <path d="M42 79h76" stroke="#e2e8f0" />
            <circle cx="118" cy="45" r="6" fill="#22c55e" />
            <circle cx="118" cy="62" r="6" fill="#ef4444" />
            <circle cx="118" cy="79" r="6" fill="#f59e0b" />
            <rect x="48" y="38" width="50" height="6" rx="2" fill="#cbd5e1" />
          </SvgFrame>
        </div>
      );
    default:
      return <div className={WRAPPER} />;
  }
}

import { PlatformLogo } from "@/components/shell/platform-brand";
import { SignInDemoSchoolDashboard } from "@/features/auth/sign-in-demo-school-dashboard";
import { brand } from "@/lib/brand";

const SCHOOL_NAME = "Hamza School and Academy";

/** Fictional school mark for the sign-in hero (not a real tenant). */
function HamzaSchoolLogo() {
  return (
    <span
      aria-hidden
      className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg shadow-md"
    >
      <span className="absolute inset-0 bg-gradient-to-br from-[#1e293b] via-[#0f172a] to-[#134e4a]" />
      <svg
        className="relative h-6 w-6"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M6 24V10l10-5 10 5v14l-10 5-10-5Z"
          stroke="#fbbf24"
          strokeWidth="1.5"
          fill="rgba(251,191,36,0.12)"
        />
        <path
          d="M16 5v22M6 10l10 5 10-5"
          stroke="#5eead4"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <text
          x="16"
          y="19"
          textAnchor="middle"
          fill="#fef3c7"
          fontSize="9"
          fontWeight="700"
          fontFamily="system-ui, sans-serif"
        >
          H
        </text>
      </svg>
    </span>
  );
}

/** Sign-in hero: dark canvas + tilted light dashboard mock (decorative only). */
export function SignInDashboardPreview() {
  return (
    <div className="relative h-full min-h-[20rem] overflow-hidden bg-[#0c1015] lg:min-h-full">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#0f1419] via-[#12171d] to-[#0a0e12]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_85%_20%,rgba(20,184,166,0.18),transparent_55%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_45%_at_15%_85%,rgba(15,118,110,0.12),transparent_50%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent"
      />

      <div
        className="absolute left-4 top-4 z-20 sm:left-6 sm:top-6 lg:left-8 lg:top-8"
        aria-label={`${brand.productName} platform`}
      >
        <p className="text-[0.55rem] font-semibold tracking-[0.16em] text-teal-bright/85 uppercase">
          {brand.institutionalLabel}
        </p>
        <div className="mt-1.5 flex items-center gap-2.5">
          <PlatformLogo size="md" />
          <div>
            <p className="font-display text-lg font-semibold leading-tight text-white">
              {brand.productName}
            </p>
            <p className="mt-0.5 max-w-[14rem] text-xs leading-snug text-white/55">
              {brand.tagline}
            </p>
          </div>
        </div>
      </div>

      <div className="relative flex h-full max-h-full items-center justify-start overflow-hidden px-2 pb-7 pt-[4.5rem] sm:px-4 sm:pt-20 lg:justify-start lg:px-3 lg:pb-6 lg:pt-14">
        <div
          className="sign-in-preview-perspective h-full w-full max-w-none lg:max-h-[calc(100vh-2rem)]"
          aria-hidden
        >
          <div className="sign-in-preview-tilt pointer-events-none relative flex h-full w-[132%] max-w-none items-center justify-center select-none lg:mr-auto lg:w-[138%]">
            <div
              className="absolute -inset-10 -z-10 rounded-[2rem] bg-gradient-to-br from-teal/30 via-teal/5 to-transparent blur-3xl"
              aria-hidden
            />
            <div className="overflow-hidden rounded-2xl border border-white/80 bg-paper shadow-[0_4px_24px_rgba(0,0,0,0.35),0_32px_100px_-16px_rgba(0,0,0,0.55),0_20px_56px_-12px_rgba(15,118,110,0.35),inset_0_1px_0_rgba(255,255,255,0.95)] ring-1 ring-white/10">
              <header className="flex items-center gap-2.5 border-b border-white/10 bg-[#0f1419] px-4 py-3 text-white">
                <HamzaSchoolLogo />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    {SCHOOL_NAME}
                  </p>
                  <p className="truncate text-[0.65rem] text-white/50">
                    School console · sample data
                  </p>
                </div>
              </header>

              <div className="flex bg-paper">
                <aside className="hidden w-12 shrink-0 flex-col gap-2 border-r border-line bg-[#1a222b] py-3 sm:flex">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className={`mx-auto h-7 w-7 rounded-md ${
                        i === 0 ? "bg-teal" : "bg-white/10"
                      }`}
                    />
                  ))}
                </aside>
                <div className="min-w-0 flex-1 bg-paper px-3 py-3 sm:px-4">
                  <SignInDemoSchoolDashboard compact />
                </div>
              </div>
            </div>
          </div>
        </div>

        <p className="absolute bottom-2 left-0 right-0 z-10 text-center text-[0.6rem] font-medium tracking-[0.14em] text-white/40 uppercase">
          Preview · sample data only
        </p>
      </div>
    </div>
  );
}

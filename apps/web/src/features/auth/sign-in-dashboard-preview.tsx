import { brand } from "@/lib/brand";
import { PlatformLogo } from "@/components/shell/platform-brand";

/** Decorative preview of the school console for the sign-in hero panel. */
export function SignInDashboardPreview() {
  return (
    <div className="relative flex h-full min-h-[16rem] flex-col justify-between overflow-hidden bg-[#12171d] p-6 text-white sm:p-8 lg:p-10">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_0%,rgba(20,184,166,0.22),transparent_55%),radial-gradient(ellipse_at_80%_100%,rgba(11,31,51,0.5),transparent_50%)]" />
      <div className="relative">
        <div className="flex items-center gap-3">
          <PlatformLogo size="md" />
          <div>
            <p className="text-[0.6rem] font-semibold tracking-[0.16em] text-teal-bright/90 uppercase">
              {brand.institutionalLabel}
            </p>
            <p className="text-xl font-semibold text-teal-bright">
              {brand.productName}
            </p>
            <p className="mt-1 text-sm text-white/60">{brand.tagline}</p>
          </div>
        </div>
      </div>

      <div className="relative mt-8 flex-1 rounded-2xl border border-white/10 bg-white/5 p-4 shadow-2xl backdrop-blur-sm">
        <div className="grid gap-3 lg:grid-cols-[11rem_1fr]">
          <div className="hidden rounded-xl bg-[#1a222b] p-3 lg:block">
            <div className="h-2 w-16 rounded bg-teal/40" />
            <div className="mt-4 space-y-2">
              <div className="h-2 w-full rounded bg-white/15" />
              <div className="h-2 w-4/5 rounded bg-white/10" />
              <div className="h-8 rounded-md bg-teal/80" />
              <div className="h-2 w-full rounded bg-white/10" />
              <div className="h-2 w-full rounded bg-white/10" />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="h-2 w-24 rounded bg-white/20" />
                <div className="mt-2 h-4 w-40 rounded bg-white/30" />
              </div>
              <div className="h-8 w-8 rounded-full bg-teal/70" />
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {["Students", "Present", "Fees", "Draft"].map((label) => (
                <div
                  key={label}
                  className="rounded-xl border border-white/10 bg-[#1f2730] px-3 py-3"
                >
                  <p className="text-[0.6rem] uppercase tracking-wide text-white/45">
                    {label}
                  </p>
                  <p className="mt-1 text-lg font-semibold text-white">128</p>
                </div>
              ))}
            </div>
            <div className="mt-3 grid gap-2 lg:grid-cols-3">
              {["Notice board", "Upcoming events", "Faculty on leave"].map(
                (title) => (
                  <div
                    key={title}
                    className="rounded-xl border border-white/10 bg-[#1f2730] p-3"
                  >
                    <p className="text-xs font-medium text-white/80">{title}</p>
                    <div className="mt-2 h-2 w-full rounded bg-white/10" />
                    <div className="mt-1.5 h-2 w-5/6 rounded bg-white/10" />
                  </div>
                ),
              )}
            </div>
          </div>
        </div>
      </div>

      <p className="relative mt-6 max-w-lg text-sm leading-relaxed text-white/55">
        {brand.descriptor}
      </p>
    </div>
  );
}

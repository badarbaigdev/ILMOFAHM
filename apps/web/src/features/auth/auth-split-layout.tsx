import { SignInDashboardPreview } from "@/features/auth/sign-in-dashboard-preview";

/** Sign-in / sign-up: form column + decorative dashboard preview (responsive on mobile). */
export function AuthSplitLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden lg:h-screen lg:flex-row lg:overflow-hidden">
      <div className="order-1 flex w-full flex-col justify-center bg-paper px-6 py-10 sm:px-8 lg:min-h-screen lg:w-[35%] lg:shrink-0 lg:px-10 xl:px-12">
        {children}
      </div>

      <div className="order-2 w-full shrink-0 overflow-hidden max-lg:min-h-[min(52vh,26rem)] max-lg:max-h-[min(58vh,30rem)] lg:h-full lg:min-h-0 lg:max-h-none lg:w-[65%] lg:flex-1">
        <SignInDashboardPreview />
      </div>
    </div>
  );
}

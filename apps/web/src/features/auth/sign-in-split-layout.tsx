import Link from "next/link";

import { SignInDashboardPreview } from "@/features/auth/sign-in-dashboard-preview";
import { SignInForm } from "@/features/auth/auth-form";

export function SignInSplitLayout({
  nextPath,
  error,
}: {
  nextPath: string;
  error?: string;
}) {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <div className="order-2 flex w-full flex-col justify-center bg-paper px-6 py-10 sm:px-10 lg:order-2 lg:w-1/4 lg:max-w-md lg:px-8 xl:px-10">
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full outline-none"
        >
          {error ? (
            <p role="alert" className="mb-4 text-sm text-red-700">
              Authentication could not be completed. Please sign in again.
            </p>
          ) : null}
          <SignInForm nextPath={nextPath} variant="minimal" />
          <p className="mt-6 text-sm text-muted">
            <Link
              href="/auth/forgot-password"
              className="font-medium text-ink-soft underline-offset-2 hover:underline"
            >
              Forgot password?
            </Link>
          </p>
          <p className="mt-3 text-sm text-muted">
            <Link
              href={
                nextPath && nextPath !== "/school"
                  ? `/auth/sign-up?next=${encodeURIComponent(nextPath)}`
                  : "/auth/sign-up"
              }
              className="font-medium text-ink-soft underline-offset-2 hover:underline"
            >
              Create an account
            </Link>
          </p>
        </main>
      </div>

      <div className="order-1 min-h-[40vh] w-full lg:order-1 lg:min-h-screen lg:w-3/4 lg:flex-1">
        <SignInDashboardPreview />
      </div>
    </div>
  );
}

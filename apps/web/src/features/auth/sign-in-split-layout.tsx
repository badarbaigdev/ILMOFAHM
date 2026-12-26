import Link from "next/link";

import { AuthSplitLayout } from "@/features/auth/auth-split-layout";
import { SignInForm } from "@/features/auth/auth-form";

export function SignInSplitLayout({ nextPath, error }: { nextPath: string; error?: string }) {
  return (
    <AuthSplitLayout>
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-md outline-none">
        {error ? (
          <p role="alert" className="mb-4 text-sm text-red-700">
            Authentication could not be completed. Please sign in again.
          </p>
        ) : null}
        <SignInForm nextPath={nextPath} variant="minimal" />
        <p className="mt-6 text-sm text-muted">
          <Link href="/auth/forgot-password" className="font-medium text-ink-soft underline-offset-2 hover:underline">
            Forgot password?
          </Link>
        </p>
        <p className="mt-3 text-sm text-muted">
          <Link
            href={nextPath && nextPath !== "/school" ? `/auth/sign-up?next=${encodeURIComponent(nextPath)}` : "/auth/sign-up"}
            className="font-medium text-ink-soft underline-offset-2 hover:underline"
          >
            Create an account
          </Link>
        </p>
      </main>
    </AuthSplitLayout>
  );
}

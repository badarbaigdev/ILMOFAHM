import { safeAuthNextPath } from "@/features/auth/paths";
import { SignInSplitLayout } from "@/features/auth/sign-in-split-layout";

type SignInPageProps = {
  searchParams: Promise<{ next?: string; error?: string }>;
};

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const params = await searchParams;
  const nextPath = safeAuthNextPath(params.next);

  return <SignInSplitLayout nextPath={nextPath} error={params.error} />;
}

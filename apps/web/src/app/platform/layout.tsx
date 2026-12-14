import { ConsoleShell } from "@/components/shell/ConsoleShell";
import { PLATFORM_CONSOLE_NAV } from "@/components/shell/console-nav";
import { signOutAction } from "@/features/auth/actions";
import {
  getRequestProfileLabel,
  getRequestUser,
} from "@/lib/supabase/request-session";

export default async function PlatformLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let userLabel = "Platform operator";
  let userRole = "Operator";

  try {
    const user = await getRequestUser();
    if (user) {
      userLabel =
        (await getRequestProfileLabel(user.id)) ||
        user.email ||
        "Platform operator";
      userRole = "Superadmin";
    }
  } catch {
    // Page-level operator guard handles unauthorized access.
  }

  return (
    <ConsoleShell
      variant="platform"
      navGroups={PLATFORM_CONSOLE_NAV}
      userLabel={userLabel}
      userRole={userRole}
      signOutAction={signOutAction}
    >
      {children}
    </ConsoleShell>
  );
}

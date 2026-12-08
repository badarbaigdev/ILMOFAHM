import { PublicSiteSubnav } from "@/features/platform/public-site/ui/subnav";

export default function PublicSiteControlLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="space-y-6">
      <header>
        <p className="text-[0.65rem] font-semibold tracking-[0.2em] text-teal uppercase">
          Superadmin · Public website
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
          Public Site Control
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-muted">
          Manage schools, reviews, notifications, headlines, and section
          visibility on the marketing website. Changes sync automatically — no
          deployment required.
        </p>
      </header>
      <PublicSiteSubnav />
      {children}
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useId, useRef, useState } from "react";

import {
  NavigationLoadingProvider,
  useNavigationLoading,
} from "@/components/ui/navigation-loading";

import { ConsoleNavGroups } from "@/components/shell/console-nav-groups";
import type { ConsoleNavGroup } from "@/components/shell/console-nav-model";
import { hrefWithSchoolScope } from "@/components/shell/console-nav-model";
import {
  ConsoleHeaderSearch,
  ConsoleNotificationsBell,
} from "@/components/shell/console-header-actions";
import { ConsolePoweredByFooter } from "@/components/shell/console-powered-by-footer";
import { ToastHost } from "@/components/ui/toast";
import {
  ConsolePlatformBrand,
  ConsolePlatformBrandSidebarFooter,
} from "@/components/shell/platform-brand";
import { SchoolLogo } from "@/features/schools/ui/school-logo";

export type {
  ConsoleNavGroup,
  ConsoleNavItem,
} from "@/components/shell/console-nav-model";
export { isConsoleNavActive } from "@/components/shell/console-nav-model";

type Props = {
  variant: "school" | "platform";
  navGroups: ConsoleNavGroup[];
  userLabel: string;
  userRole: string;
  signOutAction: (formData: FormData) => void | Promise<void>;
  children: React.ReactNode;
  brandLabel?: string;
  brandLogoUrl?: string | null;
  accountHref?: string;
  /** When set (platform support session), school nav links keep this tenant in the query. */
  schoolScopeId?: string;
};

/**
 * Shared EduDash-style console chrome for school and platform portals.
 */
export function ConsoleShell(props: Props) {
  return (
    <Suspense fallback={null}>
      <NavigationLoadingProvider>
        <ConsoleShellInner {...props} />
      </NavigationLoadingProvider>
    </Suspense>
  );
}

function ConsoleShellInner({
  variant,
  navGroups,
  userLabel,
  userRole,
  signOutAction,
  children,
  brandLabel,
  brandLogoUrl,
  accountHref,
  schoolScopeId,
}: Props) {
  const { startNavigation } = useNavigationLoading();
  const pathname =
    usePathname() ?? (variant === "platform" ? "/platform" : "/school");
  const homeHref = hrefWithSchoolScope(
    variant === "platform" ? "/platform" : "/school",
    schoolScopeId,
  );
  const scopedAccountHref = accountHref
    ? hrefWithSchoolScope(accountHref, schoolScopeId)
    : undefined;
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);
  const schoolBrand =
    variant === "school" ? brandLabel?.trim() || "School" : null;
  const userInitials =
    userLabel
      .split(/\s+/)
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";

  return (
    <div className="console-app-shell fixed inset-0 z-0 flex overflow-hidden bg-[#eef1f4] text-ink">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <aside className="hidden h-full max-h-dvh min-h-0 w-64 shrink-0 flex flex-col bg-[#1a222b] text-white lg:flex">
        <div className="shrink-0 border-b border-white/10 px-5 py-5">
          {variant === "school" ? (
            <Link
              href={homeHref}
              className="flex items-center gap-3 no-underline"
              aria-label={schoolBrand ?? "School home"}
              onClick={() => startNavigation()}
            >
              <SchoolLogo
                schoolName={schoolBrand ?? "School"}
                logoUrl={brandLogoUrl}
                size="lg"
              />
              <div className="min-w-0">
                <p className="truncate text-base font-semibold leading-tight text-white">
                  {schoolBrand}
                </p>
                <p className="mt-1 text-[0.65rem] text-white/55">
                  School console
                </p>
              </div>
            </Link>
          ) : (
            <ConsolePlatformBrand href={homeHref} subtitle="Platform console" />
          )}
        </div>

        <nav
          aria-label={variant === "platform" ? "Platform" : "School"}
          className="console-nav-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3"
        >
          <ConsoleNavGroups
            groups={navGroups}
            pathname={pathname}
            schoolScopeId={schoolScopeId}
            onNavigate={() => startNavigation()}
          />
        </nav>

        <ConsolePlatformBrandSidebarFooter />
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex shrink-0 items-center gap-3 border-b border-white/10 bg-[#1a222b] px-3 py-2.5 text-white sm:px-4 lg:px-5">
          <button
            type="button"
            className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm font-medium text-white hover:bg-white/10 lg:hidden"
            aria-expanded={mobileNavOpen}
            onClick={() => setMobileNavOpen((v) => !v)}
          >
            Menu
          </button>

          <div className="ml-auto flex min-w-0 items-center justify-end gap-2 sm:gap-3">
            <ConsoleHeaderSearch
              variant={variant}
              schoolScopeId={schoolScopeId}
            />
            <ConsoleNotificationsBell />
            {variant === "platform" ? (
              <Link
                href="/"
                className="hidden text-sm text-white/65 no-underline hover:text-white xl:inline"
              >
                Public site
              </Link>
            ) : null}
            <AccountMenu
              userLabel={userLabel}
              userRole={userRole}
              initials={userInitials}
              accountHref={scopedAccountHref}
              signOutAction={signOutAction}
              tone="dark"
              compact
            />
          </div>
        </header>

        {mobileNavOpen ? (
          <MobileNavDrawer
            variant={variant}
            navGroups={navGroups}
            pathname={pathname}
            schoolBrand={schoolBrand}
            brandLogoUrl={brandLogoUrl}
            schoolScopeId={schoolScopeId}
            onClose={() => setMobileNavOpen(false)}
          />
        ) : null}

        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain">
          {children}
        </div>
        <ConsolePoweredByFooter />
        <ToastHost />
      </div>
    </div>
  );
}

function MobileNavDrawer({
  variant,
  navGroups,
  pathname,
  schoolBrand,
  brandLogoUrl,
  schoolScopeId,
  onClose,
}: {
  variant: "school" | "platform";
  navGroups: ConsoleNavGroup[];
  pathname: string;
  schoolBrand: string | null;
  brandLogoUrl?: string | null;
  schoolScopeId?: string;
  onClose: () => void;
}) {
  const { startNavigation } = useNavigationLoading();

  function handleNavigate() {
    startNavigation();
    onClose();
  }

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label="Close menu"
        className="fixed inset-0 z-40 bg-ink/40"
        onClick={onClose}
      />
      <div className="fixed inset-x-0 top-0 z-50 flex max-h-[min(85dvh,32rem)] flex-col rounded-b-xl border-b border-white/10 bg-[#1a222b] text-white shadow-lg">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-white/10 px-4 py-3">
          {variant === "school" ? (
            <Link
              href={hrefWithSchoolScope("/school", schoolScopeId)}
              className="flex min-w-0 flex-1 items-center gap-2.5 no-underline"
              onClick={handleNavigate}
            >
              <SchoolLogo
                schoolName={schoolBrand ?? "School"}
                logoUrl={brandLogoUrl}
                size="sm"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">
                  {schoolBrand}
                </p>
                <p className="text-[0.65rem] text-white/55">School console</p>
              </div>
            </Link>
          ) : (
            <ConsolePlatformBrand
              href="/platform"
              subtitle="Platform console"
            />
          )}
          <button
            type="button"
            className="shrink-0 rounded-md px-2 py-1 text-sm text-white/70 hover:bg-white/10 hover:text-white"
            onClick={onClose}
          >
            Close
          </button>
        </div>
        <nav
          aria-label={variant === "platform" ? "Platform" : "School"}
          className="console-nav-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3"
        >
          <ConsoleNavGroups
            groups={navGroups}
            pathname={pathname}
            schoolScopeId={schoolScopeId}
            onNavigate={handleNavigate}
          />
        </nav>
        <ConsolePlatformBrandSidebarFooter />
      </div>
    </div>
  );
}

function AccountMenu({
  userLabel,
  userRole,
  initials,
  accountHref,
  signOutAction,
  tone = "light",
  compact = false,
}: {
  userLabel: string;
  userRole: string;
  initials: string;
  accountHref?: string;
  signOutAction: (formData: FormData) => void | Promise<void>;
  tone?: "light" | "dark";
  compact?: boolean;
}) {
  const triggerClass = compact
    ? tone === "dark"
      ? "inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white shadow-sm transition hover:border-teal-bright/40 hover:bg-white/10"
      : "inline-flex h-9 w-9 items-center justify-center rounded-full border border-line/80 bg-paper text-ink shadow-sm transition hover:border-teal/35"
    : tone === "dark"
      ? "inline-flex max-w-[min(100%,15rem)] items-center gap-2 rounded-full border border-white/15 bg-white/5 py-1 pl-1 pr-2.5 text-left text-sm text-white shadow-sm transition hover:border-teal-bright/40 hover:bg-white/10 sm:max-w-[18rem] sm:gap-2.5 sm:pr-3"
      : "inline-flex max-w-[min(100%,15rem)] items-center gap-2 rounded-full border border-line/80 bg-paper py-1 pl-1 pr-2.5 text-left text-sm text-ink shadow-sm transition hover:border-teal/35 hover:shadow-md sm:max-w-[18rem] sm:gap-2.5 sm:pr-3";
  const ringClass =
    tone === "dark" ? "ring-2 ring-[#1a222b]" : "ring-2 ring-paper-elevated";
  const roleTextClass = tone === "dark" ? "text-white/55" : "text-muted";
  const chevronClass = tone === "dark" ? "text-white/50" : "text-muted";
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
        className={triggerClass}
        aria-label={compact ? `Account menu for ${userLabel}` : undefined}
      >
        <span
          aria-hidden={!compact}
          className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-teal to-[#0f5c56] font-semibold text-white ${compact ? "h-7 w-7 text-[0.65rem]" : `h-9 w-9 text-xs ${ringClass}`}`}
        >
          {initials}
        </span>
        {compact ? null : (
          <>
            <span className="hidden min-w-0 flex-1 sm:block">
              <span className="block truncate text-sm font-medium leading-tight">
                {userLabel}
              </span>
              <span
                className={`block truncate text-[0.65rem] leading-tight capitalize ${roleTextClass}`}
              >
                {userRole}
              </span>
            </span>
            <span
              aria-hidden
              className={`hidden shrink-0 text-[0.6rem] transition sm:inline ${chevronClass} ${open ? "rotate-180" : ""}`}
            >
              ▾
            </span>
          </>
        )}
      </button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 z-30 mt-2 w-[min(100vw-1.5rem,16rem)] overflow-hidden rounded-xl border border-line bg-paper-elevated shadow-lg"
        >
          <div className="border-b border-line bg-paper px-4 py-3">
            <div className="flex items-center gap-3">
              <span
                aria-hidden
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-teal to-[#0f5c56] text-sm font-semibold text-white"
              >
                {initials}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">
                  {userLabel}
                </p>
                <p className="truncate text-xs text-muted capitalize">
                  {userRole}
                </p>
              </div>
            </div>
          </div>
          <div className="p-1.5">
            {accountHref ? (
              <Link
                href={accountHref}
                role="menuitem"
                className="block rounded-lg px-3 py-2.5 text-sm text-ink no-underline hover:bg-paper"
                onClick={() => setOpen(false)}
              >
                Account settings
              </Link>
            ) : null}
            <form action={signOutAction}>
              <button
                type="submit"
                role="menuitem"
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-ink hover:bg-paper"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

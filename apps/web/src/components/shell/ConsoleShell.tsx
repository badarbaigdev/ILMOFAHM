"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { ConsoleNavGroups } from "@/components/shell/console-nav-groups";
import type { ConsoleNavGroup } from "@/components/shell/console-nav-model";
import { ToastHost } from "@/components/ui/toast";
import { SchoolLogo } from "@/features/schools/ui/school-logo";
import { brand } from "@/lib/brand";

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
};

/**
 * Shared EduDash-style console chrome for school and platform portals.
 */
export function ConsoleShell({
  variant,
  navGroups,
  userLabel,
  userRole,
  signOutAction,
  children,
  brandLabel,
  brandLogoUrl,
  accountHref,
}: Props) {
  const pathname =
    usePathname() ?? (variant === "platform" ? "/platform" : "/school");
  const homeHref = variant === "platform" ? "/platform" : "/school";
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);
  const schoolBrand =
    variant === "school" ? brandLabel?.trim() || "School console" : null;
  const initials =
    userLabel
      .split(/\s+/)
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";

  return (
    <div className="flex h-dvh max-h-dvh overflow-hidden bg-[#eef1f4] text-ink">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <aside className="hidden h-full max-h-dvh min-h-0 w-64 shrink-0 flex flex-col bg-[#1a222b] text-white lg:flex">
        <div className="shrink-0 border-b border-white/10 px-5 py-5">
          <p className="text-[0.65rem] font-semibold tracking-[0.18em] text-teal-bright uppercase">
            {brand.productName}
          </p>
          <Link
            href={homeHref}
            className="mt-2 flex items-center gap-2.5 no-underline"
          >
            {variant === "school" ? (
              <SchoolLogo
                schoolName={schoolBrand ?? "School"}
                logoUrl={brandLogoUrl}
                size="sm"
              />
            ) : null}
            <span className="min-w-0 text-lg font-semibold tracking-tight text-white">
              {variant === "platform" ? "Platform console" : schoolBrand}
            </span>
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-3 border-b border-white/10 px-5 py-4">
          <div
            aria-hidden
            className="flex h-10 w-10 items-center justify-center rounded-full bg-teal text-sm font-semibold"
          >
            {initials}
          </div>
          <div className="min-w-0">
            {variant === "school" && accountHref ? (
              <Link
                href={accountHref}
                className="block truncate text-sm font-medium text-white no-underline hover:underline"
              >
                {userLabel}
              </Link>
            ) : (
              <p className="truncate text-sm font-medium">{userLabel}</p>
            )}
            <p className="text-xs text-white/60">{userRole}</p>
          </div>
        </div>

        <nav
          aria-label={variant === "platform" ? "Platform" : "School"}
          className="console-nav-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3"
        >
          <ConsoleNavGroups groups={navGroups} pathname={pathname} />
        </nav>

        <div className="shrink-0 border-t border-white/10 px-5 py-3">
          {variant === "school" && accountHref ? (
            <Link
              href={accountHref}
              className="mb-2 block text-xs text-white/60 no-underline underline-offset-2 hover:text-white hover:underline"
            >
              Account
            </Link>
          ) : null}
          <form action={signOutAction}>
            <button
              type="submit"
              className="text-xs text-white/60 underline-offset-2 hover:text-white hover:underline"
            >
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {variant === "platform" ? (
          <header className="flex shrink-0 flex-wrap items-center gap-3 border-b border-line bg-paper-elevated px-3 py-3 sm:px-4 lg:px-5">
            <button
              type="button"
              className="rounded-md border border-line bg-paper px-3 py-2 text-sm font-medium text-ink lg:hidden"
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen((v) => !v)}
            >
              Menu
            </button>
            <div className="min-w-0 flex-1">
              <label className="sr-only" htmlFor="console-search">
                Search
              </label>
              <input
                id="console-search"
                type="search"
                placeholder="Search schools, requests…"
                className="w-full max-w-md rounded-md border border-line bg-paper px-3 py-2 text-sm text-ink"
              />
            </div>
            <Link
              href="/"
              className="text-sm text-muted no-underline hover:text-ink"
            >
              Public site
            </Link>
            <form action={signOutAction} className="lg:hidden">
              <button
                type="submit"
                className="text-sm text-ink underline-offset-2 hover:underline"
              >
                Sign out
              </button>
            </form>
          </header>
        ) : (
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line bg-paper-elevated px-3 py-3 sm:px-4 lg:px-5">
            <button
              type="button"
              className="rounded-md border border-line bg-paper px-3 py-2 text-sm font-medium text-ink lg:hidden"
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen((v) => !v)}
            >
              Menu
            </button>
            <AccountMenu
              userLabel={userLabel}
              accountHref={accountHref}
              signOutAction={signOutAction}
            />
          </header>
        )}

        {mobileNavOpen ? (
          <MobileNavDrawer
            variant={variant}
            navGroups={navGroups}
            pathname={pathname}
            signOutAction={signOutAction}
            onClose={() => setMobileNavOpen(false)}
          />
        ) : null}

        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
          {children}
        </div>
        <ToastHost />
      </div>
    </div>
  );
}

function MobileNavDrawer({
  variant,
  navGroups,
  pathname,
  signOutAction,
  onClose,
}: {
  variant: "school" | "platform";
  navGroups: ConsoleNavGroup[];
  pathname: string;
  signOutAction: (formData: FormData) => void | Promise<void>;
  onClose: () => void;
}) {
  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label="Close menu"
        className="fixed inset-0 z-40 bg-ink/40"
        onClick={onClose}
      />
      <div className="fixed inset-x-0 top-0 z-50 flex max-h-[min(85dvh,32rem)] flex-col rounded-b-xl border-b border-white/10 bg-[#1a222b] text-white shadow-lg">
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-3">
          <p className="text-sm font-semibold">
            {variant === "platform" ? "Platform menu" : "School menu"}
          </p>
          <button
            type="button"
            className="rounded-md px-2 py-1 text-sm text-white/70 hover:bg-white/10 hover:text-white"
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
            onNavigate={onClose}
          />
        </nav>
        <div className="shrink-0 border-t border-white/10 px-4 py-3">
          <form action={signOutAction}>
            <button
              type="submit"
              className="text-sm text-white/70 underline-offset-2 hover:text-white hover:underline"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function AccountMenu({
  userLabel,
  accountHref,
  signOutAction,
}: {
  userLabel: string;
  accountHref?: string;
  signOutAction: (formData: FormData) => void | Promise<void>;
}) {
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
        className="inline-flex items-center gap-2 rounded-md border border-line bg-paper px-3 py-1.5 text-sm text-ink"
      >
        <span className="max-w-[10rem] truncate">{userLabel}</span>
        <span aria-hidden className="text-muted">
          ▾
        </span>
      </button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 z-30 mt-1 min-w-[11rem] rounded-md border border-line bg-paper-elevated py-1 shadow-md"
        >
          {accountHref ? (
            <Link
              href={accountHref}
              role="menuitem"
              className="block px-3 py-2 text-sm text-ink no-underline hover:bg-paper"
              onClick={() => setOpen(false)}
            >
              View profile
            </Link>
          ) : null}
          <form action={signOutAction}>
            <button
              type="submit"
              role="menuitem"
              className="block w-full px-3 py-2 text-left text-sm text-ink hover:bg-paper"
            >
              Sign out
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}

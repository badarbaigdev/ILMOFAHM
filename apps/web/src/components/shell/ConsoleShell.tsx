"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { ToastHost } from "@/components/ui/toast";
import { SchoolLogo } from "@/features/schools/ui/school-logo";
import { brand } from "@/lib/brand";

export type ConsoleNavItem = {
  href: string;
  label: string;
  /** When true, only the exact pathname matches (dashboard roots). */
  exact?: boolean;
  /** Shown but not navigable (e.g. school prospect before approval). */
  disabled?: boolean;
};

export type ConsoleNavGroup = {
  label: string;
  items: ConsoleNavItem[];
};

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

function hrefWithSchoolScope(href: string, schoolId?: string): string {
  if (!schoolId || !href.startsWith("/school")) {
    return href;
  }
  const hashIdx = href.indexOf("#");
  const hash = hashIdx >= 0 ? href.slice(hashIdx) : "";
  const withoutHash = hashIdx >= 0 ? href.slice(0, hashIdx) : href;
  const [path, search = ""] = withoutHash.split("?");
  const params = new URLSearchParams(search);
  params.set("school", schoolId);
  return `${path}?${params.toString()}${hash}`;
}

export function isConsoleNavActive(
  pathname: string,
  item: ConsoleNavItem,
): boolean {
  if (item.exact) {
    return pathname === item.href;
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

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
  schoolScopeId,
}: Props) {
  const pathname =
    usePathname() ?? (variant === "platform" ? "/platform" : "/school");
  const homeHref = hrefWithSchoolScope(
    variant === "platform" ? "/platform" : "/school",
    schoolScopeId,
  );
  const scopedAccountHref = accountHref
    ? hrefWithSchoolScope(accountHref, schoolScopeId)
    : undefined;
  const flatItems = navGroups.flatMap((g) => g.items);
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

      <aside className="hidden h-full max-h-dvh w-64 shrink-0 flex-col bg-[#1a222b] text-white lg:flex">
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
            {variant === "school" && scopedAccountHref ? (
              <Link
                href={scopedAccountHref}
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
          className="flex-1 overflow-y-auto px-3 py-4"
        >
          {navGroups.map((group) => (
            <div key={group.label} className="mb-5">
              <p className="px-2 text-[0.65rem] font-semibold tracking-[0.14em] text-white/40 uppercase">
                {group.label}
              </p>
              <ul className="mt-2 space-y-0.5">
                {group.items.map((item) => {
                  const active =
                    !item.disabled && isConsoleNavActive(pathname, item);
                  return (
                    <li key={item.href}>
                      {item.disabled ? (
                        <span
                          className="block cursor-not-allowed rounded-md px-3 py-2 text-sm text-white/35"
                          aria-disabled="true"
                        >
                          {item.label}
                        </span>
                      ) : (
                        <Link
                          href={hrefWithSchoolScope(item.href, schoolScopeId)}
                          prefetch={false}
                          aria-current={active ? "page" : undefined}
                          className={
                            active
                              ? "block rounded-md bg-teal px-3 py-2 text-sm font-medium text-white no-underline"
                              : "block rounded-md px-3 py-2 text-sm text-white/75 no-underline hover:bg-white/5 hover:text-white"
                          }
                        >
                          {item.label}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/10 px-5 py-3">
          {variant === "school" && scopedAccountHref ? (
            <Link
              href={scopedAccountHref}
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
          <header className="flex shrink-0 items-center justify-end border-b border-line bg-paper-elevated px-3 py-3 sm:px-4 lg:px-5">
            <AccountMenu
              userLabel={userLabel}
              accountHref={scopedAccountHref}
              signOutAction={signOutAction}
            />
          </header>
        )}

        <nav
          aria-label="Mobile modules"
          className="flex shrink-0 gap-2 overflow-x-auto border-b border-line bg-paper-elevated px-3 py-2 sm:px-4 lg:hidden"
        >
          {flatItems.map((item) => {
            const active = !item.disabled && isConsoleNavActive(pathname, item);
            if (item.disabled) {
              return (
                <span
                  key={item.href}
                  aria-disabled="true"
                  className="shrink-0 cursor-not-allowed rounded-md border border-line/60 px-3 py-1.5 text-xs text-muted"
                >
                  {item.label}
                </span>
              );
            }
            return (
              <Link
                key={item.href}
                href={hrefWithSchoolScope(item.href, schoolScopeId)}
                prefetch={false}
                className={
                  active
                    ? "shrink-0 rounded-md bg-ink px-3 py-1.5 text-xs font-medium text-paper-elevated no-underline"
                    : "shrink-0 rounded-md border border-line px-3 py-1.5 text-xs text-ink no-underline"
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
          {children}
        </div>
        <ToastHost />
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

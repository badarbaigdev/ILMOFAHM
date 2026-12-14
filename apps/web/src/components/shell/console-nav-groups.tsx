"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import {
  type ConsoleNavGroup,
  type ConsoleNavItem,
  hrefWithSchoolScope,
  isConsoleNavActive,
} from "@/components/shell/console-nav-model";

function groupHasActive(pathname: string, group: ConsoleNavGroup): boolean {
  return group.items.some(
    (item) => !item.disabled && isConsoleNavActive(pathname, item),
  );
}

function NavItemLink({
  item,
  pathname,
  schoolScopeId,
  onNavigate,
}: {
  item: ConsoleNavItem;
  pathname: string;
  schoolScopeId?: string;
  onNavigate?: () => void;
}) {
  const active = !item.disabled && isConsoleNavActive(pathname, item);
  if (item.disabled) {
    return (
      <span
        className="block cursor-not-allowed rounded-md px-3 py-2 text-sm text-white/35"
        aria-disabled="true"
      >
        {item.label}
      </span>
    );
  }
  return (
    <Link
      href={hrefWithSchoolScope(item.href, schoolScopeId)}
      prefetch={false}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={
        active
          ? "block rounded-md bg-teal px-3 py-2 text-sm font-medium text-white no-underline"
          : "block rounded-md px-3 py-2 text-sm text-white/75 no-underline hover:bg-white/5 hover:text-white"
      }
    >
      {item.label}
    </Link>
  );
}

function CollapsibleGroup({
  group,
  pathname,
  schoolScopeId,
  onNavigate,
}: {
  group: ConsoleNavGroup;
  pathname: string;
  schoolScopeId?: string;
  onNavigate?: () => void;
}) {
  const activeInGroup = groupHasActive(pathname, group);
  const [open, setOpen] = useState(group.defaultOpen ?? activeInGroup ?? false);

  useEffect(() => {
    if (activeInGroup) {
      setOpen(true);
    }
  }, [activeInGroup, pathname]);

  if (group.items.length === 0) {
    return null;
  }

  if (group.items.length === 1 && group.label === "Overview") {
    return (
      <div className="mb-3">
        <ul>
          <li>
            <NavItemLink
              item={group.items[0]!}
              pathname={pathname}
              schoolScopeId={schoolScopeId}
              onNavigate={onNavigate}
            />
          </li>
        </ul>
      </div>
    );
  }

  const panelId = `nav-group-${group.label.replace(/\s+/g, "-").toLowerCase()}`;

  return (
    <div className="mb-2 border-b border-white/5 pb-2 last:border-b-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-2 text-left text-[0.65rem] font-semibold tracking-[0.14em] text-white/50 uppercase hover:bg-white/5 hover:text-white/70"
      >
        <span>{group.label}</span>
        <span
          aria-hidden
          className={`text-[0.6rem] transition-transform ${open ? "rotate-180" : ""}`}
        >
          ▾
        </span>
      </button>
      {open ? (
        <ul id={panelId} className="mt-1 space-y-0.5">
          {group.items.map((item) => (
            <li key={item.href}>
              <NavItemLink
                item={item}
                pathname={pathname}
                schoolScopeId={schoolScopeId}
                onNavigate={onNavigate}
              />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function ConsoleNavGroups({
  groups,
  pathname,
  schoolScopeId,
  onNavigate,
}: {
  groups: ConsoleNavGroup[];
  pathname: string;
  schoolScopeId?: string;
  onNavigate?: () => void;
}) {
  return (
    <>
      {groups.map((group) => (
        <CollapsibleGroup
          key={group.label}
          group={group}
          pathname={pathname}
          schoolScopeId={schoolScopeId}
          onNavigate={onNavigate}
        />
      ))}
    </>
  );
}

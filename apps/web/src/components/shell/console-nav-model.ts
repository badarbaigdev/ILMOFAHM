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
  /** Sidebar section starts expanded (still opens when a child route is active). */
  defaultOpen?: boolean;
};

export function isConsoleNavActive(
  pathname: string,
  item: ConsoleNavItem,
): boolean {
  if (item.exact) {
    return pathname === item.href;
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/** Preserve `?school=` on school console links during platform support sessions. */
export function hrefWithSchoolScope(href: string, schoolId?: string): string {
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

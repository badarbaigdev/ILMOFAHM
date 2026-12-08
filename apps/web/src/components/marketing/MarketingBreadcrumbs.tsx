import Link from "next/link";

export type MarketingCrumb = {
  label: string;
  href?: string;
};

type MarketingBreadcrumbsProps = {
  items: readonly MarketingCrumb[];
  onDark?: boolean;
};

export function MarketingBreadcrumbs({
  items,
  onDark = true,
}: MarketingBreadcrumbsProps) {
  const linkClass = onDark
    ? "text-white/70 hover:text-white"
    : "text-muted hover:text-ink";

  return (
    <nav aria-label="Breadcrumb" className="text-xs">
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li
              key={`${item.label}-${index}`}
              className="flex items-center gap-2"
            >
              {index > 0 ? (
                <span
                  className={onDark ? "text-white/40" : "text-line"}
                  aria-hidden
                >
                  /
                </span>
              ) : null}
              {item.href && !isLast ? (
                <Link href={item.href} className={linkClass}>
                  {item.label}
                </Link>
              ) : (
                <span
                  className={
                    onDark
                      ? "font-medium text-white/90"
                      : "font-medium text-ink"
                  }
                  aria-current={isLast ? "page" : undefined}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

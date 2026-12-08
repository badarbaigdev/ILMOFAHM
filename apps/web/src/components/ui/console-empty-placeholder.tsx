type ConsoleEmptyPlaceholderProps = {
  title?: string;
  description?: string;
  minHeight?: string;
};

/**
 * Empty state for console tables and panels — dashed frame like media placeholders.
 */
export function ConsoleEmptyPlaceholder({
  title = "Nothing here yet",
  description = "New entries will appear in this list when submitted.",
  minHeight = "12rem",
}: ConsoleEmptyPlaceholderProps) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line/90 bg-paper-elevated/40 px-6 py-10 text-center"
      style={{ minHeight }}
      role="status"
    >
      <span
        aria-hidden
        className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-line/80 bg-paper text-2xl text-muted/70"
      >
        ▢
      </span>
      <p className="text-sm font-medium text-ink">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>
    </div>
  );
}

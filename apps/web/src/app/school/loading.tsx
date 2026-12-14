export default function SchoolConsoleLoading() {
  return (
    <div
      className="w-full max-w-none animate-pulse px-3 py-6 sm:px-4 lg:px-5"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="h-4 w-48 rounded bg-line/80" />
      <div className="mt-4 h-8 w-64 max-w-full rounded bg-line" />
      <div className="mt-3 h-4 w-full max-w-xl rounded bg-line/70" />
      <div className="mt-8 flex gap-2">
        <div className="h-9 w-24 rounded bg-line/80" />
        <div className="h-9 w-24 rounded bg-line/60" />
        <div className="h-9 w-24 rounded bg-line/60" />
      </div>
      <div className="mt-8 space-y-3">
        <div className="h-24 rounded-xl bg-line/50" />
        <div className="h-24 rounded-xl bg-line/40" />
        <div className="h-24 rounded-xl bg-line/30" />
      </div>
    </div>
  );
}

export default function PlatformConsoleLoading() {
  return (
    <div
      className="w-full max-w-none animate-pulse px-3 py-6 sm:px-4 lg:px-5"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="h-8 w-56 max-w-full rounded bg-line" />
      <div className="mt-3 h-4 w-full max-w-2xl rounded bg-line/70" />
      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-28 rounded-xl bg-line/50" />
        <div className="h-28 rounded-xl bg-line/40" />
        <div className="h-28 rounded-xl bg-line/30" />
      </div>
    </div>
  );
}

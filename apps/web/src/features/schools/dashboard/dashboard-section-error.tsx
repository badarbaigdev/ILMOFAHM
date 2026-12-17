export function DashboardSectionError({ title, message }: { title: string; message?: string }) {
  return (
    <div className="my-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
      <p className="font-medium">{title}</p>
      {message ? <p className="mt-1 text-red-700">{message}</p> : null}
    </div>
  );
}

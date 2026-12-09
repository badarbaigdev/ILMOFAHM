type FormSubmitErrorAlertProps = {
  error: string;
  errorCode?: string | null;
  errorHint?: string | null;
};

export function FormSubmitErrorAlert({
  error,
  errorCode,
  errorHint,
}: FormSubmitErrorAlertProps) {
  return (
    <div
      className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
      role="alert"
    >
      <p>{error}</p>
      {errorCode ? (
        <p className="mt-1 font-mono text-xs text-red-800/80">
          Reference: {errorCode}
        </p>
      ) : null}
      {errorHint ? (
        <p className="mt-2 text-xs text-red-800/90">{errorHint}</p>
      ) : null}
    </div>
  );
}

/** Shown when the user can view a page but not edit (no role jargon). */
export function SchoolReadOnlyHint({ what }: { what: string }) {
  return <p className="text-sm text-muted">You can view {what}. Editing isn&apos;t available on your account.</p>;
}

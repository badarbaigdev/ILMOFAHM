/** Date formatting for school console tables (server + client safe). */

export function formatListDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatSerial(index: number): string {
  return String(index + 1).padStart(2, "0");
}

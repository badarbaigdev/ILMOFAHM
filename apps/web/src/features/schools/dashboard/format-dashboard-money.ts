/** PKR display for dashboard cards (safe for client and server). */
export function formatDashboardMoney(amount: string): string {
  const n = Number(amount);
  if (!Number.isFinite(n)) return amount;
  return `₨ ${n.toLocaleString("en-PK", { maximumFractionDigits: 0 })}`;
}

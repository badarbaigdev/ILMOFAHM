import { StatCard } from "@/features/platform/ui/dashboard-charts";
import { DashboardMetricsStrip } from "@/features/schools/dashboard/dashboard-metrics-strip";
import { DashboardSectionError } from "@/features/schools/dashboard/dashboard-section-error";
import { loadDashboardCoreLists } from "@/features/schools/dashboard/dashboard-loaders";
import type { DashboardStreamContext } from "@/features/schools/dashboard/dashboard-stream-context";
import { formatDashboardMoney } from "@/features/schools/dashboard/format-dashboard-money";

export async function DashboardManagerMetricsSection({ ctx }: { ctx: DashboardStreamContext }) {
  try {
    const core = await loadDashboardCoreLists(ctx.schoolId, ctx.today, ctx.role, ctx.userId, {
      loadStudents: ctx.loadStudents,
      loadTeachers: ctx.loadTeachers,
      loadFees: ctx.loadFees,
      loadAttendance: ctx.loadAttendance,
    });
    const q = `school=${ctx.schoolId}`;

    return (
      <DashboardMetricsStrip
        schoolId={ctx.schoolId}
        today={ctx.today}
        canNotifyTeachers={ctx.canNotifyTeachers}
        showFinance={ctx.showFinance}
        studentCount={core.studentCount}
        enrolmentCount={core.enrolmentCount}
        attendanceDay={core.attendanceDay}
        attendanceOpen={core.attendanceOpen}
        feeDue={core.feeSummary.due}
        feeCollected={core.feeSummary.collected}
        feeOverdue={core.feeSummary.overdue}
        q={q}
      />
    );
  } catch {
    return <DashboardSectionError title="Summary metrics could not load" />;
  }
}

export async function DashboardAccountantMetricsSection({ ctx }: { ctx: DashboardStreamContext }) {
  try {
    const core = await loadDashboardCoreLists(ctx.schoolId, ctx.today, ctx.role, ctx.userId, {
      loadStudents: ctx.loadStudents,
      loadTeachers: false,
      loadFees: ctx.loadFees,
      loadAttendance: false,
    });
    const q = `school=${ctx.schoolId}`;
    const formatMoney = formatDashboardMoney;

    return (
      <section aria-label="Fee metrics" className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardStatCardsAccountant
          q={q}
          feeDue={core.feeSummary.due}
          feeCollected={core.feeSummary.collected}
          feeOverdue={core.feeSummary.overdue}
          formatMoney={formatMoney}
        />
      </section>
    );
  } catch {
    return <DashboardSectionError title="Fee summary could not load" />;
  }
}

function DashboardStatCardsAccountant({
  q,
  feeDue,
  feeCollected,
  feeOverdue,
  formatMoney,
}: {
  q: string;
  feeDue: string;
  feeCollected: string;
  feeOverdue: string;
  formatMoney: (amount: string) => string;
}) {
  return (
    <>
      <StatCard label="Collected (all)" value={formatMoney(feeCollected)} hint="Recorded payments" href={`/school/fees?${q}`} tone="ok" />
      <StatCard label="Outstanding" value={formatMoney(feeDue)} hint="Open charges" href={`/school/fees?${q}`} tone="warn" />
      <StatCard
        label="Overdue"
        value={formatMoney(feeOverdue)}
        hint="Past due"
        href={`/school/fees?${q}`}
        tone={Number(feeOverdue) > 0 ? "warn" : "default"}
      />
      <StatCard label="Fee module" value="→" hint="Vouchers & receipts" href={`/school/fees?${q}`} tone="info" />
    </>
  );
}

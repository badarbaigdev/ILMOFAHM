"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useMemo, useState } from "react";

import { AppDialog, DialogField, DialogSelect, FormDialog } from "@/components/ui/dialog";
import { useNavigationLoading } from "@/components/ui/navigation-loading";
import { useActionDialog } from "@/components/ui/use-action-dialog";
import {
  type SchoolAttendanceActionState,
  correctSchoolAttendanceMarkAction,
  openSchoolAttendanceSessionAction,
  requestSchoolAttendanceReminderAction,
  saveSchoolAttendanceMarksAction,
  submitSchoolAttendanceSessionAction,
} from "@/features/schools/attendance/actions";
import type { SchoolActivityLogRow } from "@/features/schools/logs/queries";
import type { AttendanceClassRow } from "@/features/schools/attendance/class-rows";
import type { SchoolAttendanceMarkRow, SchoolAttendanceSessionRow } from "@/features/schools/attendance/queries";
import { countAttendanceStatuses, primaryStatusEntries, type SchoolAttendanceDaySummary } from "@/features/schools/attendance/summary";
import {
  ATTENDANCE_STATUS_LABELS,
  PRIMARY_ATTENDANCE_STATUSES,
  attendanceStatusLabel,
  type AttendanceStatus,
} from "@/features/schools/attendance/validate";
import type { SchoolGradeRow, SchoolSectionRow } from "@/features/schools/academic/queries";
import type { SchoolStudentRow } from "@/features/schools/students/queries";
import { StatusBadge } from "@/features/schools/ui/data-table";
import { SchoolLogo } from "@/features/schools/ui/school-logo";

const initial: SchoolAttendanceActionState = { error: null, success: null };

type DraftMark = {
  studentId: string;
  status: AttendanceStatus;
  note: string;
};

type Props = {
  schoolId: string;
  schoolName: string;
  schoolLogoUrl?: string | null;
  sections: SchoolSectionRow[];
  grades: SchoolGradeRow[];
  students: SchoolStudentRow[];
  classRows: AttendanceClassRow[];
  sessions: SchoolAttendanceSessionRow[];
  activeSession: SchoolAttendanceSessionRow | null;
  marks: SchoolAttendanceMarkRow[];
  selectedSectionId: string;
  selectedDate: string;
  daySummary: SchoolAttendanceDaySummary;
  canManage: boolean;
  canCorrect: boolean;
  canNotifyTeachers: boolean;
  attendanceReminders: SchoolActivityLogRow[];
  /** When true, day summary cards render in a parent Suspense section. */
  hideDaySummary?: boolean;
  hidePageHeader?: boolean;
};

function statusTone(status: AttendanceStatus): string {
  switch (status) {
    case "present":
      return "border-emerald-300 bg-emerald-50 text-emerald-800";
    case "absent":
      return "border-red-300 bg-red-50 text-red-800";
    case "late":
      return "border-amber-300 bg-amber-50 text-amber-900";
    case "excused":
      return "border-sky-300 bg-sky-50 text-sky-900";
    case "half_day":
      return "border-violet-300 bg-violet-50 text-violet-900";
    default:
      return "border-line bg-paper text-ink";
  }
}

function formatDisplayDate(iso: string): string {
  const date = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function sessionStatusLabel(status: string): string {
  if (status === "not_started") return "Not started";
  return status.replace(/_/g, " ");
}

function AttendanceStatusSummaryGrid({ counts }: { counts: ReturnType<typeof countAttendanceStatuses> }) {
  const entries = primaryStatusEntries(counts).filter((e) => e.value > 0);
  if (entries.length === 0) {
    return <p className="text-sm text-muted">No attendance recorded for this class yet.</p>;
  }
  return (
    <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
      {entries.map(({ status, value }) => (
        <li key={status} className="rounded-lg border border-line bg-paper px-3 py-2 text-sm">
          <span className="text-muted">{ATTENDANCE_STATUS_LABELS[status]}</span>
          <span className="mt-0.5 block text-lg font-semibold text-ink">{value}</span>
        </li>
      ))}
      <li className="rounded-lg border border-line bg-paper px-3 py-2 text-sm">
        <span className="text-muted">Total</span>
        <span className="mt-0.5 block text-lg font-semibold text-ink">{counts.total}</span>
      </li>
    </ul>
  );
}

export function SchoolAttendancePanel({
  schoolId,
  schoolName,
  schoolLogoUrl = null,
  sections,
  grades,
  students,
  classRows,
  sessions,
  activeSession,
  marks,
  selectedSectionId,
  selectedDate,
  daySummary,
  canManage,
  canCorrect,
  canNotifyTeachers,
  attendanceReminders,
  hideDaySummary = false,
  hidePageHeader = false,
}: Props) {
  const router = useRouter();
  const navigation = useNavigationLoading();
  const [openState, openAction, openPending] = useActionState(openSchoolAttendanceSessionAction, initial);
  const [saveState, saveAction, savePending] = useActionState(saveSchoolAttendanceMarksAction, initial);
  const [submitState, submitAction, submitPending] = useActionState(submitSchoolAttendanceSessionAction, initial);
  const [correctState, correctAction, correctPending] = useActionState(correctSchoolAttendanceMarkAction, initial);
  const [reminderState, reminderAction, reminderPending] = useActionState(requestSchoolAttendanceReminderAction, initial);
  const submitDialog = useActionDialog(submitState);
  const correctDialog = useActionDialog(correctState);
  useActionDialog(reminderState);
  const [submitSuccessOpen, setSubmitSuccessOpen] = useState(false);
  const [remindingSectionId, setRemindingSectionId] = useState<string | null>(null);

  const [date, setDate] = useState(selectedDate);
  const [search, setSearch] = useState("");
  const [openingSectionId, setOpeningSectionId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<DraftMark[]>(() =>
    marks.map((m) => ({
      studentId: m.studentId,
      status: m.status as AttendanceStatus,
      note: m.note ?? "",
    })),
  );

  useEffect(() => {
    setDate(selectedDate);
  }, [selectedDate]);

  useEffect(() => {
    setDrafts(
      marks.map((m) => ({
        studentId: m.studentId,
        status: m.status as AttendanceStatus,
        note: m.note ?? "",
      })),
    );
  }, [marks]);

  useEffect(() => {
    if (!openPending) {
      setOpeningSectionId(null);
    }
  }, [openPending]);

  useEffect(() => {
    if (!reminderPending) {
      setRemindingSectionId(null);
    }
  }, [reminderPending]);

  useEffect(() => {
    if (submitState.confirmation) {
      setSubmitSuccessOpen(true);
    }
  }, [submitState.confirmation]);

  const gradeName = useMemo(() => new Map(grades.map((g) => [g.id, g.name])), [grades]);
  const sectionById = useMemo(() => new Map(sections.map((s) => [s.id, s])), [sections]);
  const studentById = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);

  const isDraft = activeSession?.status === "draft";
  const isSubmitted = activeSession?.status === "submitted";
  const showingRegister = Boolean(selectedSectionId);

  const rosterCounts = countAttendanceStatuses(drafts);
  const summarySource = activeSession ? rosterCounts : daySummary.byStatus;
  const summaryCards = primaryStatusEntries(summarySource);

  const filteredDrafts = drafts.filter((draft) => {
    if (!search.trim()) return true;
    const student = studentById.get(draft.studentId);
    if (!student) return false;
    const hay = `${student.studentNumber} ${student.firstName} ${student.lastName}`.toLowerCase();
    return hay.includes(search.trim().toLowerCase());
  });

  function setAllStatus(status: AttendanceStatus) {
    setDrafts((prev) => prev.map((d) => ({ ...d, status })));
  }

  function updateDraft(studentId: string, patch: Partial<Pick<DraftMark, "status" | "note">>) {
    setDrafts((prev) => prev.map((d) => (d.studentId === studentId ? { ...d, ...patch } : d)));
  }

  function sectionLabel(id: string): string {
    const section = sectionById.get(id);
    if (!section) return "Section";
    return `${gradeName.get(section.gradeId) ?? "Class"} · ${section.name}`;
  }

  function navigateToDate(nextDate: string) {
    setDate(nextDate);
    const params = new URLSearchParams({
      school: schoolId,
      date: nextDate,
    });
    if (selectedSectionId) {
      params.set("section", selectedSectionId);
    }
    router.push(`/school/attendance?${params.toString()}`);
  }

  const listHref = `/school/attendance?school=${encodeURIComponent(schoolId)}&date=${encodeURIComponent(date)}`;
  const showRegisterToolbar = showingRegister && isDraft && canManage && drafts.length > 0;

  function beginRegisterNavigation(href: string) {
    navigation?.startNavigation("Opening register…");
    router.prefetch(href);
  }

  useEffect(() => {
    const target = openState.redirectTo?.trim();
    if (!target) return;
    beginRegisterNavigation(target);
    router.push(target);
    router.refresh();
  }, [openState.redirectTo, router, navigation]);

  return (
    <div className={showRegisterToolbar ? "pb-[4.75rem] sm:pb-20" : undefined}>
      {hidePageHeader ? null : (
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <SchoolLogo schoolName={schoolName} logoUrl={schoolLogoUrl} size="sm" />
              <p className="text-[0.65rem] font-semibold tracking-[0.2em] text-teal uppercase">{schoolName}</p>
            </div>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">Attendance</h1>
            <p className="mt-1 text-sm text-muted">
              {showingRegister ? (
                <>
                  <a href={listHref} className="font-medium text-teal no-underline hover:underline">
                    All classes
                  </a>
                  <span className="mx-2 text-line">·</span>
                  {sectionLabel(selectedSectionId)}
                  <span className="mx-2 text-line">·</span>
                </>
              ) : null}
              {formatDisplayDate(selectedDate)}
              {activeSession ? (
                <>
                  <span className="mx-2 text-line">·</span>
                  <StatusBadge status={activeSession.status} />
                </>
              ) : null}
            </p>
          </div>
          <label className="block text-sm">
            <span className="sr-only">Attendance date</span>
            <input
              type="date"
              value={date}
              onChange={(e) => navigateToDate(e.target.value)}
              className="rounded-md border border-line bg-paper-elevated px-3 py-2 text-ink"
            />
          </label>
        </header>
      )}

      {hideDaySummary ? (
        activeSession ? (
          <p className="mt-2 text-xs text-muted">{`${rosterCounts.total} students in this class`}</p>
        ) : null
      ) : (
        <>
          <section aria-label="Attendance summary" className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {summaryCards.map(({ status, value }) => (
              <article key={status} className={`rounded-2xl border p-4 ${statusTone(status)}`}>
                <p className="text-xs font-medium tracking-wide uppercase opacity-80">{ATTENDANCE_STATUS_LABELS[status]}</p>
                <p className="mt-2 text-3xl font-semibold tracking-tight">{value}</p>
              </article>
            ))}
          </section>
          <p className="mt-2 text-xs text-muted">
            {activeSession
              ? `${rosterCounts.total} students in this class`
              : daySummary.markedStudents > 0
                ? `${daySummary.markedStudents} marked · ${daySummary.draftSessions} draft · ${daySummary.submittedSessions} submitted${
                    daySummary.presentRate != null ? ` · ${daySummary.presentRate}% in school` : ""
                  }`
                : "Choose a class below to mark attendance."}
          </p>
        </>
      )}

      {openState.error ? (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {openState.error}
        </p>
      ) : null}

      {attendanceReminders.length > 0 ? (
        <p role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {attendanceReminders[0]!.summary}
        </p>
      ) : null}

      {reminderState.error ? (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {reminderState.error}
        </p>
      ) : null}

      {!showingRegister ? (
        <section aria-labelledby="classes-heading" className="mt-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="classes-heading" className="text-sm font-semibold tracking-wide text-ink uppercase">
                Classes
              </h2>
              <p className="mt-1 text-sm text-muted">Pick a class to mark attendance. Numbers show how many students are in each class.</p>
            </div>
          </div>

          {classRows.length === 0 ? (
            <p className="mt-6 rounded-2xl border border-dashed border-line bg-paper-elevated px-5 py-10 text-center text-sm text-muted">
              No active classes yet. Create grades and sections under Classes, then return here to mark attendance.
            </p>
          ) : (
            <>
              {canManage
                ? classRows.map((row) => (
                    <form
                      key={`form-${row.sectionId}`}
                      id={`open-attendance-${row.sectionId}`}
                      action={openAction}
                      onSubmit={() => setOpeningSectionId(row.sectionId)}
                      className="hidden"
                    >
                      <input type="hidden" name="school_id" value={schoolId} />
                      <input type="hidden" name="section_id" value={row.sectionId} />
                      <input type="hidden" name="attendance_date" value={date} />
                    </form>
                  ))
                : null}
              {canNotifyTeachers
                ? classRows.map((row) => (
                    <form
                      key={`remind-${row.sectionId}`}
                      id={`remind-attendance-${row.sectionId}`}
                      action={reminderAction}
                      onSubmit={() => setRemindingSectionId(row.sectionId)}
                      className="hidden"
                    >
                      <input type="hidden" name="school_id" value={schoolId} />
                      <input type="hidden" name="section_id" value={row.sectionId} />
                      <input type="hidden" name="attendance_date" value={date} />
                    </form>
                  ))
                : null}
              <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-paper-elevated">
                <table className="min-w-full text-left text-sm">
                  <thead className="border-b border-line bg-paper text-xs tracking-wide text-muted uppercase">
                    <tr>
                      <th className="px-4 py-3 font-medium">Class</th>
                      <th className="px-4 py-3 font-medium">Section</th>
                      <th className="px-4 py-3 font-medium">Students</th>
                      <th className="px-4 py-3 font-medium">Today</th>
                      <th className="px-4 py-3 font-medium">
                        <span className="sr-only">Open</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/70">
                    {classRows.map((row) => {
                      const viewHref = `/school/attendance?school=${encodeURIComponent(schoolId)}&section=${encodeURIComponent(row.sectionId)}&date=${encodeURIComponent(date)}`;
                      const formId = `open-attendance-${row.sectionId}`;
                      const isOpening = openPending && openingSectionId === row.sectionId;
                      const canView = row.sessionStatus !== "not_started";
                      const needsSessionOpen = row.sessionStatus === "not_started";

                      return (
                        <tr key={row.sectionId} className="transition hover:bg-paper/80">
                          <td className="px-4 py-3 font-medium text-ink">
                            {canManage && needsSessionOpen ? (
                              <button
                                type="submit"
                                form={formId}
                                disabled={openPending}
                                className="text-left font-medium text-ink hover:text-teal disabled:opacity-60"
                              >
                                {row.gradeName}
                              </button>
                            ) : canView ? (
                              <Link
                                href={viewHref}
                                prefetch
                                onClick={() => beginRegisterNavigation(viewHref)}
                                className="font-medium text-ink no-underline hover:text-teal"
                              >
                                {row.gradeName}
                              </Link>
                            ) : (
                              row.gradeName
                            )}
                          </td>
                          <td className="px-4 py-3 text-ink">
                            {canManage && needsSessionOpen ? (
                              <button
                                type="submit"
                                form={formId}
                                disabled={openPending}
                                className="text-left text-ink hover:text-teal disabled:opacity-60"
                              >
                                {row.sectionName}
                              </button>
                            ) : canView ? (
                              <Link
                                href={viewHref}
                                prefetch
                                onClick={() => beginRegisterNavigation(viewHref)}
                                className="text-ink no-underline hover:text-teal"
                              >
                                {row.sectionName}
                              </Link>
                            ) : (
                              row.sectionName
                            )}
                          </td>
                          <td className="px-4 py-3 text-muted">{row.studentCount}</td>
                          <td className="px-4 py-3">
                            {row.sessionStatus === "not_started" ? (
                              <span className="text-xs text-muted">{sessionStatusLabel(row.sessionStatus)}</span>
                            ) : (
                              <StatusBadge status={row.sessionStatus} />
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex flex-wrap items-center justify-end gap-2">
                              {canNotifyTeachers && row.sessionStatus !== "submitted" ? (
                                <button
                                  type="submit"
                                  form={`remind-attendance-${row.sectionId}`}
                                  disabled={reminderPending}
                                  className="rounded-md border border-line px-3 py-1.5 text-sm font-medium text-ink disabled:opacity-60"
                                >
                                  {reminderPending && remindingSectionId === row.sectionId ? "Sending…" : "Remind"}
                                </button>
                              ) : null}
                              {canManage && needsSessionOpen ? (
                                <button
                                  type="submit"
                                  form={formId}
                                  disabled={openPending}
                                  className="rounded-md bg-teal px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
                                >
                                  {isOpening ? "Opening…" : "Mark"}
                                </button>
                              ) : canManage && canView ? (
                                <Link
                                  href={viewHref}
                                  prefetch
                                  onClick={() => beginRegisterNavigation(viewHref)}
                                  className="rounded-md bg-teal px-3 py-1.5 text-sm font-medium text-white no-underline hover:opacity-95"
                                >
                                  Open
                                </Link>
                              ) : canView ? (
                                <Link
                                  href={viewHref}
                                  prefetch
                                  onClick={() => beginRegisterNavigation(viewHref)}
                                  className="rounded-md border border-line px-3 py-1.5 text-sm font-medium text-ink no-underline hover:border-teal/40"
                                >
                                  View
                                </Link>
                              ) : (
                                <span className="text-xs text-muted">—</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      ) : null}

      {showingRegister && activeSession ? (
        <section aria-labelledby="roster-heading" className="mt-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="roster-heading" className="text-sm font-semibold tracking-wide text-ink uppercase">
                Class attendance
              </h2>
              <p className="mt-1 text-sm text-muted">
                {sectionLabel(activeSession.sectionId)} · {activeSession.attendanceDate}
                {activeSession.submittedAt ? ` · submitted ${new Date(activeSession.submittedAt).toLocaleString()}` : ""}
              </p>
            </div>
            <label className="block text-sm">
              <span className="sr-only">Search students</span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search students"
                className="rounded-md border border-line bg-paper-elevated px-3 py-2 text-ink"
              />
            </label>
          </div>

          {drafts.length === 0 ? (
            <p className="mt-6 text-sm text-muted">No enrolled students in this section roster.</p>
          ) : (
            <form action={saveAction} className="mt-4">
              <input type="hidden" name="school_id" value={schoolId} />
              <input type="hidden" name="session_id" value={activeSession.id} />

              {drafts.map((draft) => (
                <div key={`payload-${draft.studentId}`} className="hidden">
                  <input type="hidden" name="student_id" value={draft.studentId} />
                  <input type="hidden" name="status" value={draft.status} />
                  <input type="hidden" name="note" value={draft.note} />
                </div>
              ))}

              <div className="overflow-x-auto rounded-2xl border border-line bg-paper-elevated">
                <table className="min-w-full text-left text-sm">
                  <thead className="border-b border-line bg-paper text-xs tracking-wide text-muted uppercase">
                    <tr>
                      <th className="px-4 py-3 font-medium">Student</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/70">
                    {filteredDrafts.map((draft) => {
                      const student = studentById.get(draft.studentId);
                      return (
                        <tr key={draft.studentId} className="align-top">
                          <td className="px-4 py-3">
                            <p className="font-medium text-ink">{student ? `${student.firstName} ${student.lastName}` : draft.studentId}</p>
                            <p className="text-xs text-muted">{student?.studentNumber ?? ""}</p>
                          </td>
                          <td className="px-4 py-3">
                            {isDraft && canManage ? (
                              <div role="group" aria-label={`Status for ${student?.firstName ?? "student"}`} className="flex flex-wrap gap-1.5">
                                {PRIMARY_ATTENDANCE_STATUSES.map((status) => {
                                  const active = draft.status === status;
                                  return (
                                    <button
                                      key={status}
                                      type="button"
                                      onClick={() => updateDraft(draft.studentId, { status })}
                                      className={`rounded-md border px-2 py-1 text-xs font-medium transition ${
                                        active ? statusTone(status) : "border-line bg-paper text-muted hover:text-ink"
                                      }`}
                                    >
                                      {ATTENDANCE_STATUS_LABELS[status]}
                                    </button>
                                  );
                                })}
                              </div>
                            ) : (
                              <span className={`inline-flex rounded-md border px-2 py-1 text-xs font-medium ${statusTone(draft.status)}`}>
                                {attendanceStatusLabel(draft.status)}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {isDraft && canManage ? (
                              <input
                                type="text"
                                value={draft.note}
                                onChange={(e) =>
                                  updateDraft(draft.studentId, {
                                    note: e.target.value,
                                  })
                                }
                                placeholder="Optional"
                                maxLength={500}
                                className="w-full min-w-[10rem] rounded-md border border-line bg-paper px-2 py-1.5 text-ink"
                              />
                            ) : (
                              <span className="text-muted">{draft.note || "—"}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {showRegisterToolbar ? (
                <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-3 pb-3 pt-1 sm:px-4 sm:pb-4">
                  <div
                    role="toolbar"
                    aria-label="Register actions"
                    className="pointer-events-auto w-full max-w-md rounded-2xl border border-line bg-paper-elevated/95 p-2 shadow-lg backdrop-blur-sm sm:max-w-lg"
                  >
                    {saveState.error || submitState.error || saveState.success ? (
                      <div className="mb-2 border-b border-line/60 px-1 pb-2 text-center text-xs sm:text-sm">
                        {saveState.error || submitState.error ? (
                          <p role="alert" className="text-red-700">
                            {saveState.error || submitState.error}
                          </p>
                        ) : null}
                        {saveState.success ? (
                          <p role="status" className="text-teal">
                            {saveState.success}
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="grid grid-cols-2 gap-1.5 sm:flex sm:shrink-0">
                        <button
                          type="button"
                          onClick={() => setAllStatus("present")}
                          className="rounded-lg border border-emerald-300/80 bg-emerald-50 px-2.5 py-2 text-xs font-medium text-emerald-900 sm:text-sm"
                        >
                          All present
                        </button>
                        <button
                          type="button"
                          onClick={() => setAllStatus("absent")}
                          className="rounded-lg border border-line bg-paper px-2.5 py-2 text-xs font-medium text-ink sm:text-sm"
                        >
                          All absent
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 sm:flex sm:shrink-0">
                        <button
                          type="submit"
                          disabled={savePending}
                          className="rounded-lg border border-line bg-paper px-3 py-2 text-xs font-medium text-ink disabled:opacity-60 sm:text-sm"
                        >
                          {savePending ? "Saving…" : "Save draft"}
                        </button>
                        <button
                          type="button"
                          onClick={submitDialog.openDialog}
                          className="rounded-lg bg-teal px-3 py-2 text-xs font-medium text-white sm:text-sm"
                        >
                          Submit
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

              {isDraft && canManage && filteredDrafts.length === 0 ? <p className="mt-4 text-sm text-muted">No students match this search.</p> : null}
            </form>
          )}

          {isDraft && canManage && drafts.length > 0 ? (
            <FormDialog
              open={submitDialog.open}
              onClose={submitDialog.closeDialog}
              title="Submit attendance"
              description={`Lock marks for ${sectionLabel(activeSession.sectionId)} on ${activeSession.attendanceDate}? Submitted marks need an admin correction to change.`}
              submitLabel="Submit attendance"
              formAction={submitAction}
              busy={submitPending}
              error={submitState.error}
            >
              <AttendanceStatusSummaryGrid counts={rosterCounts} />
              <input type="hidden" name="school_id" value={schoolId} />
              <input type="hidden" name="session_id" value={activeSession.id} />
              {drafts.map((draft) => (
                <span key={draft.studentId} className="hidden">
                  <input type="hidden" name="student_id" value={draft.studentId} />
                  <input type="hidden" name="status" value={draft.status} />
                  <input type="hidden" name="note" value={draft.note} />
                </span>
              ))}
            </FormDialog>
          ) : null}

          {isSubmitted && canCorrect ? (
            <div className="mt-6">
              <button
                type="button"
                onClick={correctDialog.openDialog}
                className="rounded-md border border-line px-4 py-2 text-sm font-medium text-ink"
              >
                Correct a mark
              </button>
              <FormDialog
                open={correctDialog.open}
                onClose={correctDialog.closeDialog}
                title="Correct attendance mark"
                description="Provide a reason. Corrections are audited."
                submitLabel="Apply correction"
                formAction={correctAction}
                busy={correctPending}
                dirty={correctDialog.dirty}
                onDirtyChange={correctDialog.setDirty}
                error={correctState.error}
              >
                <input type="hidden" name="school_id" value={schoolId} />
                <DialogSelect
                  id="correct-mark"
                  name="mark_id"
                  label="Student mark"
                  required
                  options={marks.map((mark) => {
                    const student = studentById.get(mark.studentId);
                    const name = student ? `${student.firstName} ${student.lastName}` : mark.studentId;
                    return {
                      value: mark.id,
                      label: `${name} · ${attendanceStatusLabel(mark.status)}`,
                    };
                  })}
                />
                <DialogSelect
                  id="correct-status"
                  name="status"
                  label="New status"
                  required
                  options={PRIMARY_ATTENDANCE_STATUSES.map((status) => ({
                    value: status,
                    label: ATTENDANCE_STATUS_LABELS[status],
                  }))}
                />
                <DialogField id="correct-reason" name="reason" label="Reason" required />
              </FormDialog>
            </div>
          ) : null}
        </section>
      ) : null}

      {showingRegister && !activeSession ? (
        <section className="mt-6 rounded-2xl border border-dashed border-line bg-paper-elevated px-5 py-10 text-center">
          <p className="text-sm font-medium text-ink">
            No attendance started for {sectionLabel(selectedSectionId)} on {formatDisplayDate(selectedDate)}.
          </p>
          {canManage ? (
            <form action={openAction} className="mt-4 inline-block">
              <input type="hidden" name="school_id" value={schoolId} />
              <input type="hidden" name="section_id" value={selectedSectionId} />
              <input type="hidden" name="attendance_date" value={date} />
              <button
                type="submit"
                disabled={openPending}
                className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              >
                {openPending ? "Starting…" : "Start attendance"}
              </button>
            </form>
          ) : (
            <p className="mt-2 text-sm text-muted">Attendance has not been started for this class yet.</p>
          )}
        </section>
      ) : null}

      {!showingRegister ? (
        <section aria-labelledby="recent-sessions-heading" className="mt-10 border-t border-line/70 pt-8">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="recent-sessions-heading" className="text-sm font-semibold tracking-wide text-ink uppercase">
                Recent sessions
              </h2>
              <p className="mt-1 text-sm text-muted">Open a class you already started.</p>
            </div>
          </div>
          {sessions.length === 0 ? (
            <p className="mt-4 text-sm text-muted">No attendance sessions yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line/70 rounded-2xl border border-line bg-paper-elevated">
              {sessions.slice(0, 8).map((session) => (
                <li key={session.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <Link
                    href={`/school/attendance?school=${schoolId}&section=${session.sectionId}&date=${session.attendanceDate}`}
                    prefetch
                    onClick={() =>
                      beginRegisterNavigation(`/school/attendance?school=${schoolId}&section=${session.sectionId}&date=${session.attendanceDate}`)
                    }
                    className="min-w-0 font-medium text-ink no-underline hover:underline"
                  >
                    {sectionLabel(session.sectionId)} · {session.attendanceDate}
                  </Link>
                  <StatusBadge status={session.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {submitState.confirmation ? (
        <AppDialog
          open={submitSuccessOpen}
          onClose={() => {
            setSubmitSuccessOpen(false);
            router.refresh();
          }}
          title={submitState.confirmation.title}
          size="sm"
          footer={
            <button
              type="button"
              onClick={() => {
                setSubmitSuccessOpen(false);
                router.refresh();
              }}
              className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white"
            >
              Done
            </button>
          }
        >
          <p className="text-sm leading-relaxed text-ink">{submitState.confirmation.detail}</p>
          {submitState.confirmation.byStatus ? <AttendanceStatusSummaryGrid counts={submitState.confirmation.byStatus} /> : null}
        </AppDialog>
      ) : null}
    </div>
  );
}

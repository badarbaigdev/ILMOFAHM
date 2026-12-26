"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { PersonAvatar, StatusBadge, formatListDate } from "@/features/schools/ui/data-table";
import type { StudentSearchDetail, StudentSearchHit } from "@/features/schools/students/student-search.shared";

type Props = {
  schoolScopeId?: string;
};

type SearchState =
  | { phase: "idle" }
  | { phase: "loading" }
  | { phase: "error"; message: string }
  | { phase: "suggest"; results: StudentSearchHit[] }
  | { phase: "detail"; detail: StudentSearchDetail };

export function SchoolStudentHeaderSearch({ schoolScopeId }: Props) {
  const inputId = useId();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const [state, setState] = useState<SearchState>({ phase: "idle" });

  const schoolId = schoolScopeId?.trim() ?? "";
  const disabled = !schoolId;

  const close = useCallback(() => {
    setOpen(false);
    setState({ phase: "idle" });
    setHighlight(0);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        close();
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open, close]);

  const loadDetail = useCallback(
    async (studentId: string) => {
      if (!schoolId) return;
      setState({ phase: "loading" });
      setOpen(true);
      try {
        const res = await fetch(`/api/school/student-search?school_id=${encodeURIComponent(schoolId)}&student_id=${encodeURIComponent(studentId)}`);
        const json = (await res.json()) as { ok: boolean; detail?: StudentSearchDetail; error?: string };
        if (!res.ok || !json.ok || !json.detail) {
          setState({ phase: "error", message: json.error ?? "Could not load student." });
          return;
        }
        setState({ phase: "detail", detail: json.detail });
      } catch {
        setState({ phase: "error", message: "Could not load student." });
      }
    },
    [schoolId],
  );

  const runSuggest = useCallback(
    (value: string) => {
      if (!schoolId) return;
      const q = value.trim();
      if (q.length < 2) {
        setState({ phase: "idle" });
        return;
      }
      setState({ phase: "loading" });
      setOpen(true);
      void fetch(`/api/school/student-search?school_id=${encodeURIComponent(schoolId)}&q=${encodeURIComponent(q)}`)
        .then((res) => res.json())
        .then((json: { ok: boolean; results?: StudentSearchHit[]; error?: string }) => {
          if (!json.ok) {
            setState({ phase: "error", message: json.error ?? "Search failed." });
            return;
          }
          const results = json.results ?? [];
          setHighlight(0);
          if (results.length === 0) {
            setState({ phase: "suggest", results: [] });
            return;
          }
          setState({ phase: "suggest", results });
        })
        .catch(() => setState({ phase: "error", message: "Search failed." }));
    },
    [schoolId],
  );

  function onChange(value: string) {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (value.trim().length < 2) {
      setState({ phase: "idle" });
      setOpen(value.trim().length > 0);
      return;
    }
    debounceRef.current = setTimeout(() => runSuggest(value), 280);
    setOpen(true);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (state.phase !== "suggest") return;
    const results = state.results;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlight((i) => Math.min(i + 1, Math.max(0, results.length - 1)));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlight((i) => Math.max(i - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const hit = results[highlight];
      if (hit) void loadDetail(hit.id);
    }
  }

  const showPanel = open && !disabled && (query.trim().length > 0 || state.phase === "detail" || state.phase === "loading");

  return (
    <div ref={rootRef} className="relative min-w-0 flex-1 sm:max-w-[14rem] sm:flex-none md:max-w-xs">
      <label htmlFor={inputId} className="sr-only">
        Search students
      </label>
      <input
        id={inputId}
        type="search"
        role="combobox"
        aria-expanded={showPanel}
        aria-controls={listId}
        aria-autocomplete="list"
        placeholder={disabled ? "Select a school…" : "Search students…"}
        disabled={disabled}
        value={query}
        autoComplete="off"
        onFocus={() => {
          if (query.trim().length >= 2) setOpen(true);
        }}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        className="w-full rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-sm text-white placeholder:text-white/40 disabled:opacity-50"
      />

      {showPanel ? (
        <div
          id={listId}
          role="listbox"
          className="absolute right-0 z-[80] mt-2 max-h-[min(70vh,28rem)] w-[min(100vw-1.5rem,22rem)] overflow-y-auto rounded-xl border border-line bg-paper-elevated text-ink shadow-2xl sm:w-[24rem]"
        >
          {state.phase === "loading" ? <p className="px-4 py-3 text-sm text-muted">Searching…</p> : null}
          {state.phase === "error" ? (
            <p role="alert" className="px-4 py-3 text-sm text-red-700">
              {state.message}
            </p>
          ) : null}
          {state.phase === "suggest" && state.results.length === 0 ? (
            <p className="px-4 py-3 text-sm text-muted">No students match &ldquo;{query.trim()}&rdquo;.</p>
          ) : null}
          {state.phase === "suggest" && state.results.length > 0 ? (
            <ul className="divide-y divide-line/70">
              {state.results.map((hit, index) => {
                const name = `${hit.firstName} ${hit.lastName}`;
                const active = index === highlight;
                return (
                  <li key={hit.id} role="option" aria-selected={active}>
                    <button
                      type="button"
                      className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm ${active ? "bg-teal/10" : "hover:bg-paper"}`}
                      onMouseEnter={() => setHighlight(index)}
                      onClick={() => void loadDetail(hit.id)}
                    >
                      <PersonAvatar name={name} photoUrl={hit.photoUrl} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-ink">{name}</span>
                        <span className="block truncate text-xs text-muted">{hit.studentNumber}</span>
                      </span>
                      <StatusBadge status={hit.status} />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
          {state.phase === "detail" ? <StudentSearchDetailPanel detail={state.detail} onClose={close} /> : null}
        </div>
      ) : null}
    </div>
  );
}

function StudentSearchDetailPanel({ detail, onClose }: { detail: StudentSearchDetail; onClose: () => void }) {
  const name = `${detail.student.firstName} ${detail.student.lastName}`;
  const { attendance } = detail;

  return (
    <div className="border-t border-line">
      <div className="flex items-start gap-3 border-b border-line/70 bg-paper px-4 py-3">
        <PersonAvatar name={name} photoUrl={detail.student.photoUrl} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-ink">{name}</p>
            <StatusBadge status={detail.student.status} />
          </div>
          <p className="mt-0.5 text-xs text-muted">
            {detail.student.studentNumber}
            {detail.classLabel !== "—" ? ` · ${detail.classLabel}` : ""}
          </p>
        </div>
        <button type="button" onClick={onClose} className="rounded-md p-1 text-muted hover:bg-paper-elevated hover:text-ink" aria-label="Close">
          <CloseIcon />
        </button>
      </div>

      <div className="space-y-4 px-4 py-3 text-sm">
        <section>
          <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">Profile</h3>
          <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
            <DetailItem label="Class" value={detail.classLabel} />
            <DetailItem label="Enrolment" value={detail.enrolmentStatus ? capitalize(detail.enrolmentStatus) : "Not enrolled"} />
            <DetailItem label="Date of birth" value={formatListDate(detail.student.dateOfBirth)} />
            <DetailItem label="Gender" value={detail.student.gender ? capitalize(detail.student.gender) : "—"} />
          </dl>
        </section>

        <section>
          <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">Attendance</h3>
          {attendance.total === 0 ? (
            <p className="mt-2 text-muted">No attendance marks recorded yet.</p>
          ) : (
            <p className="mt-2 text-ink">
              <span className="font-medium text-teal">{attendance.present}</span> present
              <span className="text-muted"> · </span>
              {attendance.absent} absent
              <span className="text-muted"> · </span>
              {attendance.late} late
              <span className="text-muted"> · </span>
              {attendance.total} total marks
            </p>
          )}
        </section>

        <section>
          <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">Results</h3>
          {detail.examResults.length === 0 ? (
            <p className="mt-2 text-muted">No exam marks yet.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {detail.examResults.map((row, i) => (
                <li key={`${row.examinationName}-${row.subjectName}-${i}`} className="rounded-lg border border-line/80 bg-paper px-3 py-2">
                  <p className="font-medium text-ink">
                    {row.subjectName}
                    <span className="font-normal text-muted"> · {row.examinationName}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {row.marksObtained == null ? "—" : `${row.marksObtained} / ${row.maxMarks}`}
                    {row.gradeLabel ? ` · ${row.gradeLabel}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">Teacher remarks</h3>
          {detail.teacherRemarks.length === 0 ? (
            <p className="mt-2 text-muted">No remarks on exam records.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {detail.teacherRemarks.map((row, i) => (
                <li key={`${row.subjectName}-${i}`} className="rounded-lg border border-line/80 bg-paper px-3 py-2">
                  <p className="text-xs font-medium text-muted">
                    {row.subjectName} · {row.examinationName}
                  </p>
                  <p className="mt-1 text-ink">{row.remarks}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <Link
          href={detail.profileHref}
          className="inline-flex rounded-md bg-teal px-3 py-2 text-sm font-medium text-white no-underline hover:opacity-95"
          onClick={onClose}
        >
          Open full profile
        </Link>
      </div>
    </div>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-ink">{value}</dd>
    </>
  );
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** Keeps the date control responsive while class/register sections stream in. */
export function AttendanceDateFilter({
  schoolId,
  selectedDate,
  selectedSectionId,
}: {
  schoolId: string;
  selectedDate: string;
  selectedSectionId: string;
}) {
  const router = useRouter();
  const [date, setDate] = useState(selectedDate);

  useEffect(() => {
    setDate(selectedDate);
  }, [selectedDate]);

  function onChange(nextDate: string) {
    setDate(nextDate);
    const params = new URLSearchParams({ school: schoolId, date: nextDate });
    if (selectedSectionId) {
      params.set("section", selectedSectionId);
    }
    router.push(`/school/attendance?${params.toString()}`);
  }

  return (
    <label className="block text-sm">
      <span className="sr-only">Attendance date</span>
      <input
        type="date"
        value={date}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-line bg-paper-elevated px-3 py-2 text-ink"
      />
    </label>
  );
}

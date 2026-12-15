"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, useEffect } from "react";

type SearchProps = {
  variant: "school" | "platform";
  schoolScopeId?: string;
};

export function ConsoleHeaderSearch({ variant, schoolScopeId }: SearchProps) {
  const router = useRouter();
  const inputId = useId();
  const placeholder =
    variant === "platform"
      ? "Search schools, requests…"
      : "Search students, teachers…";

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const q = new FormData(form).get("q")?.toString().trim() ?? "";
    const schoolQ = schoolScopeId
      ? `school=${encodeURIComponent(schoolScopeId)}`
      : "";
    if (variant === "platform") {
      const base = "/platform/schools";
      router.push(q ? `${base}?q=${encodeURIComponent(q)}` : base);
      return;
    }
    const base = schoolQ ? `/school/students?${schoolQ}` : "/school/students";
    router.push(q ? `${base}&q=${encodeURIComponent(q)}` : base);
  }

  return (
    <form
      onSubmit={onSubmit}
      className="min-w-0 flex-1 sm:max-w-[14rem] sm:flex-none md:max-w-xs"
    >
      <label htmlFor={inputId} className="sr-only">
        {placeholder}
      </label>
      <input
        id={inputId}
        name="q"
        type="search"
        placeholder={placeholder}
        className="w-full rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-sm text-white placeholder:text-white/40"
      />
    </form>
  );
}

export function ConsoleNotificationsBell() {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label="Notifications"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white hover:bg-white/10"
      >
        <BellIcon />
      </button>
      {open ? (
        <div
          id={menuId}
          role="status"
          className="absolute right-0 z-30 mt-2 w-56 rounded-xl border border-line bg-paper-elevated p-3 text-sm text-muted shadow-lg"
        >
          You&apos;re all caught up — no new notifications.
        </div>
      ) : null}
    </div>
  );
}

function BellIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M18 16v-5a6 6 0 10-12 0v5l-2 2v1h16v-1l-2-2z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path d="M10 20a2 2 0 004 0" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  );
}

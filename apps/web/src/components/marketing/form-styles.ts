/** Shared class names for public marketing forms. */

import type { MarketingFormSurface } from "@/components/marketing/marketing-form-surface";

export const fieldLabelClass = "block text-sm font-medium text-ink";

export const fieldLabelClassOnDark = "block text-sm font-medium text-white/90";

export const fieldInputClass =
  "mt-1.5 w-full rounded-xl border border-line/90 bg-field-fill px-3.5 py-2.5 text-base text-ink shadow-none outline-none transition placeholder:text-muted/70 focus:border-teal focus:ring-2 focus:ring-teal/25";

export const fieldTextareaClass = `${fieldInputClass} min-h-28 resize-y`;

export const fieldErrorClass = "mt-1.5 text-sm text-red-800";

export const fieldErrorClassOnDark = "mt-1.5 text-sm text-red-300";

export const fieldHintClass = "mt-1.5 text-sm text-muted";

export const primaryButtonClass =
  "inline-flex cursor-pointer items-center justify-center rounded-xl bg-ink px-5 py-2.5 text-sm font-semibold text-paper-elevated transition hover:bg-ink-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal disabled:cursor-not-allowed disabled:opacity-60";

export const accentButtonClass =
  "inline-flex items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_28px_-14px_rgba(196,130,90,0.9)] transition hover:bg-[var(--accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60";

export const accentOutlineButtonClass =
  "inline-flex items-center justify-center rounded-xl border border-accent/50 bg-transparent px-5 py-2.5 text-sm font-semibold text-accent transition hover:bg-accent/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export const heroGhostButtonClass =
  "inline-flex items-center justify-center rounded-xl border border-white/35 bg-transparent px-5 py-2.5 text-sm font-semibold text-white transition hover:border-white/60 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

export const marketingFormSubmitClass =
  "inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-paper-elevated transition hover:bg-ink-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal disabled:cursor-not-allowed disabled:opacity-60";

export const marketingFormGridClass = "grid gap-4 sm:grid-cols-2";

export const secondaryButtonClass =
  "inline-flex items-center justify-center rounded-xl border border-line bg-transparent px-5 py-2.5 text-sm font-semibold text-ink transition hover:border-ink/30 hover:bg-paper-elevated/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal";

export const whatsappButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-md border border-[#128C7E]/40 bg-[#128C7E] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_24px_-12px_rgba(18,140,126,0.65)] transition hover:bg-[#0f7a6e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#128C7E]";

export function marketingFieldClasses(surface: MarketingFormSurface = "light") {
  if (surface === "dark") {
    return {
      label: fieldLabelClassOnDark,
      error: fieldErrorClassOnDark,
      hint: "mt-1.5 text-sm text-white/65",
      optionalMuted: "font-normal text-white/55",
    };
  }
  return {
    label: fieldLabelClass,
    error: fieldErrorClass,
    hint: fieldHintClass,
    optionalMuted: "font-normal text-muted",
  };
}

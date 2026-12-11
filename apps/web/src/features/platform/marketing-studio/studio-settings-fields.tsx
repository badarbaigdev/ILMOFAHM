"use client";

import {
  STUDIO_BODY_FONT_OPTIONS,
  STUDIO_DISPLAY_FONT_OPTIONS,
  type StudioContactDetails,
  type StudioTypography,
} from "@/features/platform/marketing-studio/studio-types";

type StudioContactFieldsProps = {
  contact: StudioContactDetails;
  onChange: (next: StudioContactDetails) => void;
  idPrefix: string;
};

export function StudioContactFields({
  contact,
  onChange,
  idPrefix,
}: StudioContactFieldsProps) {
  return (
    <fieldset className="space-y-3 rounded-xl border border-line bg-paper-elevated/50 p-4">
      <legend className="px-1 text-sm font-semibold text-ink">
        Contact on print &amp; email footer
      </legend>
      <label className="block text-sm" htmlFor={`${idPrefix}-email`}>
        Email
        <input
          id={`${idPrefix}-email`}
          type="email"
          className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm"
          value={contact.email}
          onChange={(e) => onChange({ ...contact, email: e.target.value })}
        />
      </label>
      <label className="block text-sm" htmlFor={`${idPrefix}-phone`}>
        Phone
        <input
          id={`${idPrefix}-phone`}
          type="tel"
          className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm"
          value={contact.phone}
          onChange={(e) => onChange({ ...contact, phone: e.target.value })}
        />
      </label>
      <label className="block text-sm" htmlFor={`${idPrefix}-wa-label`}>
        WhatsApp label
        <input
          id={`${idPrefix}-wa-label`}
          className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm"
          value={contact.whatsappLabel}
          onChange={(e) =>
            onChange({ ...contact, whatsappLabel: e.target.value })
          }
        />
      </label>
      <label className="block text-sm" htmlFor={`${idPrefix}-wa-url`}>
        WhatsApp URL
        <input
          id={`${idPrefix}-wa-url`}
          type="url"
          className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm font-mono text-xs"
          value={contact.whatsappUrl}
          onChange={(e) =>
            onChange({ ...contact, whatsappUrl: e.target.value })
          }
        />
      </label>
    </fieldset>
  );
}

type StudioTypographyFieldsProps = {
  typography: StudioTypography;
  onChange: (next: StudioTypography) => void;
  idPrefix: string;
};

export function StudioTypographyFields({
  typography,
  onChange,
  idPrefix,
}: StudioTypographyFieldsProps) {
  return (
    <fieldset className="space-y-3 rounded-xl border border-line bg-paper-elevated/50 p-4">
      <legend className="px-1 text-sm font-semibold text-ink">
        Typography
      </legend>
      <label className="block text-sm" htmlFor={`${idPrefix}-body-font`}>
        Body font
        <select
          id={`${idPrefix}-body-font`}
          className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm"
          value={typography.bodyFontFamily}
          onChange={(e) =>
            onChange({ ...typography, bodyFontFamily: e.target.value })
          }
        >
          {STUDIO_BODY_FONT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm" htmlFor={`${idPrefix}-display-font`}>
        Heading font
        <select
          id={`${idPrefix}-display-font`}
          className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm"
          value={typography.displayFontFamily}
          onChange={(e) =>
            onChange({ ...typography, displayFontFamily: e.target.value })
          }
        >
          {STUDIO_DISPLAY_FONT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm" htmlFor={`${idPrefix}-body-size`}>
          Body size (px)
          <input
            id={`${idPrefix}-body-size`}
            type="number"
            min={12}
            max={20}
            className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm"
            value={typography.bodyFontSizePx}
            onChange={(e) =>
              onChange({
                ...typography,
                bodyFontSizePx: Number(e.target.value) || 15,
              })
            }
          />
        </label>
        <label className="block text-sm" htmlFor={`${idPrefix}-heading-size`}>
          Title size (px)
          <input
            id={`${idPrefix}-heading-size`}
            type="number"
            min={20}
            max={36}
            className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm"
            value={typography.headingFontSizePx}
            onChange={(e) =>
              onChange({
                ...typography,
                headingFontSizePx: Number(e.target.value) || 26,
              })
            }
          />
        </label>
      </div>
      <label className="block text-sm" htmlFor={`${idPrefix}-line-height`}>
        Line height
        <input
          id={`${idPrefix}-line-height`}
          type="number"
          min={1.2}
          max={2}
          step={0.05}
          className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm"
          value={typography.lineHeight}
          onChange={(e) =>
            onChange({
              ...typography,
              lineHeight: Number(e.target.value) || 1.55,
            })
          }
        />
      </label>
    </fieldset>
  );
}

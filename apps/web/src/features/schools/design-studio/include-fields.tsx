"use client";

import { includesRelevantToTemplate, SCHOOL_DESIGN_INCLUDE_LABELS } from "./defaults";
import type { SchoolDesignIncludeId, SchoolDesignStudioSettings, SchoolDesignTemplateId } from "./types";
import { SCHOOL_DESIGN_INCLUDE_IDS } from "./types";

type Props = {
  templateId: SchoolDesignTemplateId;
  settings: SchoolDesignStudioSettings;
  onChange: (next: SchoolDesignStudioSettings) => void;
  idPrefix: string;
};

export function SchoolDesignIncludeFields({ templateId, settings, onChange, idPrefix }: Props) {
  const toggle = (id: SchoolDesignIncludeId, enabled: boolean) => {
    onChange({
      ...settings,
      includes: { ...settings.includes, [id]: enabled },
    });
  };

  const visible = SCHOOL_DESIGN_INCLUDE_IDS.filter((id) => includesRelevantToTemplate(templateId, id));

  return (
    <fieldset className="space-y-2 rounded-xl border border-line p-4">
      <legend className="px-1 text-sm font-semibold text-ink">Include on this layout</legend>
      <p className="text-xs text-muted">Same idea as branding toggles—turn blocks on or off for certificates, print pieces, and ID cards.</p>
      {visible.map((id) => (
        <label key={id} className="flex cursor-pointer items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={settings.includes[id]} onChange={(e) => toggle(id, e.target.checked)} />
          <span>{SCHOOL_DESIGN_INCLUDE_LABELS[id]}</span>
        </label>
      ))}
      {settings.includes.tagline ? (
        <label className="mt-2 block text-sm" htmlFor={`${idPrefix}-tagline`}>
          Tagline text
          <input
            id={`${idPrefix}-tagline`}
            type="text"
            maxLength={200}
            className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm"
            value={settings.taglineText}
            onChange={(e) => onChange({ ...settings, taglineText: e.target.value })}
          />
        </label>
      ) : null}
    </fieldset>
  );
}

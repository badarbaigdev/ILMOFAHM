"use client";

import { useActionState, useMemo, useState } from "react";

import { StudioDocumentPreview } from "@/features/platform/marketing-studio/studio-document-preview";

import { SCHOOL_DESIGN_TEMPLATE_LABELS } from "./defaults";
import { SchoolDesignIncludeFields } from "./include-fields";
import { renderSchoolDesignDocument } from "./render-document";
import { saveSchoolDesignStudioSettingsAction, type SchoolDesignStudioActionState } from "./actions";
import type { SchoolDesignBrandContext, SchoolDesignStudioSettings, SchoolDesignTemplateId } from "./types";
import { SCHOOL_DESIGN_TEMPLATE_IDS } from "./types";
const tabs = SCHOOL_DESIGN_TEMPLATE_IDS.map((id) => ({ id, label: SCHOOL_DESIGN_TEMPLATE_LABELS[id] }));

const initialAction: SchoolDesignStudioActionState = { error: null, success: null };

type Props = {
  schoolId: string;
  initialSettings: SchoolDesignStudioSettings;
  brand: SchoolDesignBrandContext;
  canManage: boolean;
};

export function SchoolDesignStudioPanel({ schoolId, initialSettings, brand, canManage }: Props) {
  const [tab, setTab] = useState<SchoolDesignTemplateId>("certificate");
  const [settings, setSettings] = useState(initialSettings);
  const [saveState, saveAction, savePending] = useActionState(saveSchoolDesignStudioSettingsAction, initialAction);

  const sample = useMemo(
    () => ({
      personName: tab === "teacher_id_card" ? "Ali Raza Khan" : "Ayesha Noor",
      idNumber: tab === "teacher_id_card" ? "T-1042" : "ST-2026-014",
      roleLabel: tab === "teacher_id_card" ? "Teacher" : "Student",
      detailLabel: "Grade",
      detailValue: "Grade 8 · Section B",
    }),
    [tab],
  );

  const previewHtml = useMemo(() => renderSchoolDesignDocument(tab, settings, brand, sample), [tab, settings, brand, sample]);

  const copy = settings.templateCopy[tab];

  return (
    <div className="mt-8 space-y-6">
      <div className="flex flex-wrap gap-2 border-b border-line pb-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${tab === t.id ? "bg-ink text-paper-elevated" : "text-muted hover:bg-paper"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <SchoolDesignIncludeFields templateId={tab} settings={settings} onChange={setSettings} idPrefix={`school-design-${tab}`} />

          <fieldset className="space-y-3 rounded-xl border border-line p-4">
            <legend className="px-1 text-sm font-semibold text-ink">Template text</legend>
            <label className="block text-sm">
              Headline
              <input
                type="text"
                className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm"
                value={copy.headline}
                maxLength={120}
                disabled={!canManage}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    templateCopy: {
                      ...settings.templateCopy,
                      [tab]: { ...copy, headline: e.target.value },
                    },
                  })
                }
              />
            </label>
            <label className="block text-sm">
              Subheadline
              <input
                type="text"
                className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm"
                value={copy.subheadline}
                maxLength={160}
                disabled={!canManage}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    templateCopy: {
                      ...settings.templateCopy,
                      [tab]: { ...copy, subheadline: e.target.value },
                    },
                  })
                }
              />
            </label>
            {!tab.endsWith("_id_card") ? (
              <label className="block text-sm">
                Body
                <textarea
                  rows={4}
                  className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm"
                  value={copy.body}
                  maxLength={800}
                  disabled={!canManage}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      templateCopy: {
                        ...settings.templateCopy,
                        [tab]: { ...copy, body: e.target.value },
                      },
                    })
                  }
                />
              </label>
            ) : null}
          </fieldset>

          {canManage ? (
            <form action={saveAction} className="flex flex-wrap items-center gap-3">
              <input type="hidden" name="school_id" value={schoolId} />
              <input type="hidden" name="settings_json" value={JSON.stringify(settings)} />
              <button
                type="submit"
                disabled={savePending}
                className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              >
                {savePending ? "Saving…" : "Save design studio settings"}
              </button>
              {saveState.error ? (
                <p role="alert" className="text-sm text-red-700">
                  {saveState.error}
                </p>
              ) : null}
              {saveState.success ? (
                <p role="status" className="text-sm text-teal">
                  {saveState.success}
                </p>
              ) : null}
            </form>
          ) : (
            <p className="text-sm text-muted">You have read-only access. A school admin can save layout defaults for your plan.</p>
          )}
        </div>

        <StudioDocumentPreview
          title={`Preview · ${SCHOOL_DESIGN_TEMPLATE_LABELS[tab]}`}
          html={previewHtml}
          printLabel="Print"
          aspectRatio={tab.endsWith("_id_card") ? 85.6 / 53.98 : undefined}
          maxPreviewHeight={tab.endsWith("_id_card") ? 360 : 720}
        />
      </div>
    </div>
  );
}

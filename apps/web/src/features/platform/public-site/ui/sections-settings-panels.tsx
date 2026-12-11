"use client";

import { useFormState } from "react-dom";

import {
  updateSectionAction,
  updateSettingsAction,
  type PublicSiteActionState,
} from "@/features/platform/public-site/actions";

const initial: PublicSiteActionState = { error: null, success: null };

type SectionRow = {
  key: string;
  title: string;
  description: string;
  isEnabled: boolean;
  sortOrder: number;
};

export function SectionsPanel({ sections }: { sections: SectionRow[] }) {
  return (
    <ul className="space-y-3">
      {sections.map((section) => (
        <SectionRowForm key={section.key} section={section} />
      ))}
    </ul>
  );
}

function SectionRowForm({ section }: { section: SectionRow }) {
  const [state, action] = useFormState(updateSectionAction, initial);

  return (
    <li className="rounded-xl border border-line bg-paper-elevated p-4">
      <form
        action={action}
        className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between"
      >
        <input type="hidden" name="section_key" value={section.key} />
        <div>
          <p className="font-medium text-ink">{section.title}</p>
          <p className="mt-1 text-sm text-muted">{section.description}</p>
          <p className="mt-1 text-xs text-muted">Key: {section.key}</p>
          {state.success || state.error ? (
            <p className="mt-2 text-xs text-muted">
              {state.success ?? state.error}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="is_enabled"
              value="true"
              defaultChecked={section.isEnabled}
            />
            Enabled
          </label>
          <label className="text-sm">
            Order
            <input
              type="number"
              name="sort_order"
              defaultValue={section.sortOrder}
              className="ml-2 w-20 rounded border border-line px-2 py-1"
            />
          </label>
          <button
            type="submit"
            className="rounded-md bg-teal px-3 py-2 text-sm font-medium text-white"
          >
            Save
          </button>
        </div>
      </form>
    </li>
  );
}

type SettingsRow = {
  showcase_enabled: boolean;
  reviews_enabled: boolean;
  notifications_enabled: boolean;
  headlines_enabled: boolean;
  max_schools_showcase: number;
  max_reviews_home: number;
  slider_autoplay: boolean;
  slider_interval_ms: number;
};

export function SettingsPanel({ settings }: { settings: SettingsRow }) {
  const [state, action] = useFormState(updateSettingsAction, initial);

  return (
    <form
      action={action}
      className="max-w-2xl space-y-4 rounded-xl border border-line bg-paper-elevated p-5"
    >
      {state.error ? (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="text-sm text-emerald-700">{state.success}</p>
      ) : null}
      <fieldset className="grid gap-2">
        <legend className="text-sm font-semibold text-ink">
          Global toggles
        </legend>
        {(
          [
            {
              name: "showcase_enabled",
              label: "School showcase",
              checked: settings.showcase_enabled,
            },
            {
              name: "reviews_enabled",
              label: "Public reviews",
              checked: settings.reviews_enabled,
            },
            {
              name: "notifications_enabled",
              label: "Notifications",
              checked: settings.notifications_enabled,
            },
            {
              name: "headlines_enabled",
              label: "Headlines",
              checked: settings.headlines_enabled,
            },
            {
              name: "slider_autoplay",
              label: "Slider autoplay",
              checked: settings.slider_autoplay,
            },
          ] as const
        ).map((item) => (
          <label key={item.name} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name={item.name}
              value="true"
              defaultChecked={item.checked}
            />
            {item.label}
          </label>
        ))}
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          Max schools in slider
          <input
            type="number"
            name="max_schools_showcase"
            min={1}
            max={100}
            defaultValue={settings.max_schools_showcase}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="text-sm">
          Max reviews on home
          <input
            type="number"
            name="max_reviews_home"
            min={0}
            max={50}
            defaultValue={settings.max_reviews_home}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="text-sm sm:col-span-2">
          Slider interval (ms)
          <input
            type="number"
            name="slider_interval_ms"
            min={2000}
            max={60000}
            step={500}
            defaultValue={settings.slider_interval_ms}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
      </div>
      <button
        type="submit"
        className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white"
      >
        Save display settings
      </button>
    </form>
  );
}

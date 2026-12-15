"use client";

import { useState } from "react";

import {
  PLAN_MODULE_LABELS,
  PLAN_MODULE_ORDER,
  defaultCustomModuleSelection,
} from "@/features/schools/billing/entitlements";

type Props = {
  visible: boolean;
};

export function CustomPlanModulesField({ visible }: Props) {
  const [selection, setSelection] = useState(defaultCustomModuleSelection);

  if (!visible) {
    return null;
  }

  function toggle(key: (typeof PLAN_MODULE_ORDER)[number]) {
    setSelection((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <fieldset className="rounded-xl border border-line bg-paper px-3 py-3">
      <legend className="px-1 text-sm font-medium text-ink">
        Custom plan modules
      </legend>
      <p className="mb-3 text-xs text-muted">
        Choose the modules your school needs on a Custom plan. We&apos;ll apply
        your selection after approval.
      </p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {PLAN_MODULE_ORDER.map((key) => (
          <li key={key}>
            <label className="flex cursor-pointer items-start gap-2 text-sm">
              <input
                type="checkbox"
                name="custom_module"
                value={key}
                checked={selection[key]}
                onChange={() => toggle(key)}
                className="mt-0.5"
              />
              <span className="text-ink">{PLAN_MODULE_LABELS[key]}</span>
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}

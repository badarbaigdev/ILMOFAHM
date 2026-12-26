import { defaultSchoolDesignStudioSettings } from "./defaults";
import { SCHOOL_DESIGN_INCLUDE_IDS, SCHOOL_DESIGN_TEMPLATE_IDS, type SchoolDesignIncludeId, type SchoolDesignStudioSettings } from "./types";

export function parseSchoolDesignStudioSettings(raw: unknown): SchoolDesignStudioSettings {
  const base = defaultSchoolDesignStudioSettings();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return base;
  }
  const record = raw as Record<string, unknown>;

  const includes = { ...base.includes };
  const rawIncludes = record.includes;
  if (rawIncludes && typeof rawIncludes === "object" && !Array.isArray(rawIncludes)) {
    for (const key of SCHOOL_DESIGN_INCLUDE_IDS) {
      if (key in (rawIncludes as Record<string, unknown>)) {
        includes[key] = Boolean((rawIncludes as Record<string, boolean>)[key]);
      }
    }
  }

  const taglineText = typeof record.taglineText === "string" ? record.taglineText.slice(0, 200) : base.taglineText;

  const templateCopy = { ...base.templateCopy };
  const rawCopy = record.templateCopy;
  if (rawCopy && typeof rawCopy === "object" && !Array.isArray(rawCopy)) {
    for (const id of SCHOOL_DESIGN_TEMPLATE_IDS) {
      const entry = (rawCopy as Record<string, unknown>)[id];
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
      const row = entry as Record<string, unknown>;
      templateCopy[id] = {
        headline: typeof row.headline === "string" ? row.headline.slice(0, 120) : templateCopy[id].headline,
        subheadline: typeof row.subheadline === "string" ? row.subheadline.slice(0, 160) : templateCopy[id].subheadline,
        body: typeof row.body === "string" ? row.body.slice(0, 800) : templateCopy[id].body,
      };
    }
  }

  return { includes, taglineText, templateCopy };
}

export function schoolDesignStudioSettingsToJson(settings: SchoolDesignStudioSettings): Record<string, unknown> {
  return {
    includes: settings.includes,
    taglineText: settings.taglineText,
    templateCopy: settings.templateCopy,
  };
}

export function pickIdCardIncludes(settings: SchoolDesignStudioSettings): Partial<Record<SchoolDesignIncludeId, boolean>> {
  return settings.includes;
}

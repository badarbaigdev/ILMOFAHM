"use client";

import type {
  EmailIncludeId,
  EmailStudioConfig,
} from "@/features/platform/marketing-studio/studio-types";

const EMAIL_INCLUDE_LABELS: Record<EmailIncludeId, string> = {
  brand_header: "ILMOFAHM branded header",
  school_logo: "School logo image",
  school_name_in_body: "School name in message body",
  contact_footer: "Contact footer block",
  tagline_in_footer: "Tagline in footer",
  email_in_footer: "Email in footer",
  phone_in_footer: "Phone in footer",
  whatsapp_in_footer: "WhatsApp in footer",
};

type StudioEmailIncludeFieldsProps = {
  config: EmailStudioConfig;
  onChange: (next: EmailStudioConfig) => void;
  idPrefix: string;
};

export function StudioEmailIncludeFields({
  config,
  onChange,
  idPrefix,
}: StudioEmailIncludeFieldsProps) {
  const toggle = (id: EmailIncludeId, enabled: boolean) => {
    onChange({
      ...config,
      includes: { ...config.includes, [id]: enabled },
    });
  };

  return (
    <fieldset className="space-y-2 rounded-xl border border-line p-4">
      <legend className="px-1 text-sm font-semibold text-ink">
        Include in email
      </legend>
      {(Object.keys(EMAIL_INCLUDE_LABELS) as EmailIncludeId[]).map((id) => (
        <label
          key={id}
          className="flex cursor-pointer items-start gap-2 text-sm"
        >
          <input
            type="checkbox"
            className="mt-1"
            checked={config.includes[id]}
            onChange={(e) => toggle(id, e.target.checked)}
          />
          <span>{EMAIL_INCLUDE_LABELS[id]}</span>
        </label>
      ))}
      {config.includes.school_logo ? (
        <label className="mt-2 block text-sm" htmlFor={`${idPrefix}-logo`}>
          School logo URL (https)
          <input
            id={`${idPrefix}-logo`}
            type="url"
            placeholder="https://…/logo.png"
            className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm"
            value={config.schoolLogoUrl}
            onChange={(e) =>
              onChange({ ...config, schoolLogoUrl: e.target.value })
            }
          />
        </label>
      ) : null}
    </fieldset>
  );
}

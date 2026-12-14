"use client";

import { useEffect, useState } from "react";

import type { InstitutionType } from "@/features/institution/mode";
import type { StudioRenderContext } from "@/features/platform/marketing-studio/studio-types";
import {
  OWNER_ACTIVATION_URL_PLACEHOLDER,
  recommendedOwnerLoginLabel,
} from "@/features/school-applications/owner-login-email-candidates";
import { OwnerLoginEmailPicker } from "@/features/school-applications/owner-login-email-picker";
import { SchoolActivationEmailDraft } from "@/features/school-applications/school-activation-email-draft";
import {
  formatSchoolOwnerLoginEmail,
  isValidSchoolProvisionSlug,
  type OwnerLoginEmailLabel,
  slugifySchoolProvisionName,
} from "@/features/school-applications/provision-slug";

type Props = {
  idPrefix: string;
  defaultSchoolName: string;
  contactEmail: string;
  applicantName: string;
  institutionType: InstitutionType;
  emailRenderContext: StudioRenderContext;
  initialSlug?: string;
  showWelcomePreview?: boolean;
};

export function ApproveProvisionFields({
  idPrefix,
  defaultSchoolName,
  contactEmail,
  applicantName,
  institutionType,
  emailRenderContext,
  initialSlug,
  showWelcomePreview = true,
}: Props) {
  const [schoolName, setSchoolName] = useState(defaultSchoolName);
  const [slug, setSlug] = useState(
    initialSlug?.trim() || slugifySchoolProvisionName(defaultSchoolName),
  );
  const [slugEdited, setSlugEdited] = useState(Boolean(initialSlug?.trim()));
  const [selectedLabel, setSelectedLabel] = useState<OwnerLoginEmailLabel>(
    recommendedOwnerLoginLabel(institutionType),
  );
  const slugValid = isValidSchoolProvisionSlug(slug);
  const ownerLoginEmail = formatSchoolOwnerLoginEmail(slug, selectedLabel);

  useEffect(() => {
    setSelectedLabel(recommendedOwnerLoginLabel(institutionType));
  }, [slug, institutionType]);

  return (
    <div className="space-y-4">
      <input type="hidden" name="school_name" value={schoolName} />
      <input type="hidden" name="school_slug" value={slug} />
      <input type="hidden" name="owner_login_email" value={ownerLoginEmail} />

      <div className="space-y-1.5">
        <label
          className="block text-sm font-medium text-ink"
          htmlFor={`${idPrefix}-school-name`}
        >
          School name (on platform) <span className="text-red-700">*</span>
        </label>
        <input
          id={`${idPrefix}-school-name`}
          className="w-full rounded-md border border-line bg-paper-elevated px-3 py-2 text-ink outline-none focus-visible:border-teal"
          value={schoolName}
          onChange={(e) => {
            const next = e.target.value;
            setSchoolName(next);
            if (!slugEdited) {
              setSlug(slugifySchoolProvisionName(next));
            }
          }}
          required
        />
        <p className="text-xs text-muted">
          Display name in the portal. Can differ from the application.
        </p>
      </div>

      <div className="space-y-1.5">
        <label
          className="block text-sm font-medium text-ink"
          htmlFor={`${idPrefix}-slug`}
        >
          School slug (subdomain) <span className="text-red-700">*</span>
        </label>
        <input
          id={`${idPrefix}-slug`}
          className="w-full rounded-md border border-line bg-paper-elevated px-3 py-2 font-mono text-sm text-ink outline-none focus-visible:border-teal"
          value={slug}
          onChange={(e) => {
            setSlugEdited(true);
            setSlug(e.target.value.toLowerCase());
          }}
          required
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
        />
        <p className="text-xs text-muted">
          Portal host:{" "}
          <span className="font-mono text-ink">
            {slug || "slug"}.ilmofahm.com
          </span>
        </p>
        {!slugValid && slug.length > 0 ? (
          <p role="alert" className="text-sm text-red-700">
            Use lowercase letters, numbers, and hyphens. Avoid reserved names
            (admin, www, school, …).
          </p>
        ) : null}
      </div>

      <OwnerLoginEmailPicker
        idPrefix={idPrefix}
        slug={slug}
        slugValid={slugValid}
        institutionType={institutionType}
        selectedLabel={selectedLabel}
        onSelectLabel={setSelectedLabel}
      />

      <p className="rounded-md border border-line bg-paper px-3 py-2 text-sm text-muted">
        Welcome / activation email goes to{" "}
        <span className="font-medium text-ink">{contactEmail}</span> (applicant
        contact). They sign in later with{" "}
        <span className="font-mono text-ink">{ownerLoginEmail}</span>.
      </p>

      {showWelcomePreview && slugValid ? (
        <div className="rounded-md border border-line/80 bg-paper">
          <p className="border-b border-line px-3 py-2 text-xs font-medium text-muted">
            Welcome email preview (updates as you change slug or login address)
          </p>
          <div className="max-h-[min(420px,50vh)] overflow-y-auto p-1">
            <SchoolActivationEmailDraft
              contactEmail={contactEmail}
              recipientName={applicantName}
              schoolName={schoolName}
              ownerLoginEmail={ownerLoginEmail}
              schoolSlug={slug}
              activationUrl={OWNER_ACTIVATION_URL_PLACEHOLDER}
              renderContext={emailRenderContext}
              compact
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

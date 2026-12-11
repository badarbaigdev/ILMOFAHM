"use client";

import { useEffect, useState } from "react";

import { inspectSchoolOwnerLoginEmail } from "@/features/school-applications/owner-login-inspect";
import type { InstitutionType } from "@/features/institution/mode";
import {
  formatSchoolOwnerLoginEmail,
  isValidSchoolProvisionSlug,
  ownerLoginEmailLabelForInstitution,
  type OwnerLoginEmailLabel,
  slugifySchoolProvisionName,
} from "@/features/school-applications/provision-slug";

type Props = {
  idPrefix: string;
  defaultSchoolName: string;
  contactEmail: string;
  institutionType: InstitutionType;
  initialSlug?: string;
};

export function ApproveProvisionFields({
  idPrefix,
  defaultSchoolName,
  contactEmail,
  institutionType,
  initialSlug,
}: Props) {
  const [schoolName, setSchoolName] = useState(defaultSchoolName);
  const [slug, setSlug] = useState(
    initialSlug?.trim() || slugifySchoolProvisionName(defaultSchoolName),
  );
  const [slugEdited, setSlugEdited] = useState(Boolean(initialSlug?.trim()));
  const defaultLabel = ownerLoginEmailLabelForInstitution(institutionType);
  const [loginLabel, setLoginLabel] = useState<OwnerLoginEmailLabel>(
    institutionType === "both" ? "school" : defaultLabel,
  );
  const ownerLoginEmail = formatSchoolOwnerLoginEmail(
    slug,
    institutionType === "both" ? loginLabel : institutionType,
  );
  const slugValid = isValidSchoolProvisionSlug(slug);

  const [inspectError, setInspectError] = useState<string | null>(null);
  const [authExists, setAuthExists] = useState(false);
  const [inviteExists, setInviteExists] = useState(false);
  const [operatorExists, setOperatorExists] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!slugValid) {
      setAuthExists(false);
      setInviteExists(false);
      setOperatorExists(false);
      setInspectError(null);
      return;
    }

    let cancelled = false;
    setChecking(true);
    void inspectSchoolOwnerLoginEmail(ownerLoginEmail).then((result) => {
      if (cancelled) return;
      setChecking(false);
      if (!result.ok) {
        setInspectError(result.error);
        return;
      }
      setInspectError(null);
      setAuthExists(result.inspect.authUserExists);
      setInviteExists(result.inspect.pendingInvitationExists);
      setOperatorExists(result.inspect.activePlatformOperatorExists);
    });

    return () => {
      cancelled = true;
    };
  }, [ownerLoginEmail, slugValid]);

  const showWarning =
    slugValid && (authExists || inviteExists || operatorExists);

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
          Portal:{" "}
          <span className="font-mono text-ink">
            {slug || "slug"}.ilmofahm.com
          </span>
          {" · "}
          Login: <span className="font-mono text-ink">{ownerLoginEmail}</span>
        </p>
        {!slugValid && slug.length > 0 ? (
          <p role="alert" className="text-sm text-red-700">
            Use lowercase letters, numbers, and hyphens. Avoid reserved names
            (admin, www, school, …).
          </p>
        ) : null}
      </div>

      {institutionType === "both" ? (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-ink">
            Owner login email suffix
          </legend>
          <label className="mr-4 text-sm text-ink">
            <input
              type="radio"
              name={`${idPrefix}-login-label`}
              className="mr-1.5"
              checked={loginLabel === "school"}
              onChange={() => setLoginLabel("school")}
            />
            <span className="font-mono">{slug || "slug"}.school@</span>
          </label>
          <label className="text-sm text-ink">
            <input
              type="radio"
              name={`${idPrefix}-login-label`}
              className="mr-1.5"
              checked={loginLabel === "academy"}
              onChange={() => setLoginLabel("academy")}
            />
            <span className="font-mono">{slug || "slug"}.academy@</span>
          </label>
          <p className="text-xs text-muted">
            Campus subdomain stays{" "}
            <span className="font-mono">{slug || "slug"}.ilmofahm.com</span>;
            this only changes the @ilmofahm.com sign-in address.
          </p>
        </fieldset>
      ) : (
        <p className="text-xs text-muted">
          Login suffix:{" "}
          <span className="font-mono">
            .{ownerLoginEmailLabelForInstitution(institutionType)}@
          </span>{" "}
          from institution type (
          {institutionType === "academy" ? "academy" : "school"}).
        </p>
      )}

      <p className="rounded-md border border-line bg-paper px-3 py-2 text-sm text-muted">
        Contact on application:{" "}
        <span className="font-medium text-ink">{contactEmail}</span> — send the
        activation email here (not to the @ilmofahm.com login).
      </p>

      {checking ? (
        <p className="text-sm text-muted">Checking login email…</p>
      ) : null}
      {inspectError ? (
        <p role="alert" className="text-sm text-red-700">
          {inspectError}
        </p>
      ) : null}
      {showWarning ? (
        <div
          role="alert"
          className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950"
        >
          <strong>Heads up:</strong>{" "}
          {authExists ? "An Auth user already uses this login email. " : null}
          {inviteExists
            ? "A pending invitation already uses this email. "
            : null}
          {operatorExists
            ? "This email belongs to an active platform operator. "
            : null}
          You can still provision if intended; double-check the slug.
        </div>
      ) : null}
    </div>
  );
}

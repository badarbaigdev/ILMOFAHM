"use client";

import { useEffect, useMemo, useState } from "react";

import { inspectSchoolOwnerLoginEmail } from "@/features/school-applications/owner-login-inspect";
import {
  listOwnerLoginEmailCandidates,
  type OwnerLoginEmailCandidate,
} from "@/features/school-applications/owner-login-email-candidates";
import type { InstitutionType } from "@/features/institution/mode";
import type { OwnerLoginEmailLabel } from "@/features/school-applications/provision-slug";

type InspectMap = Partial<
  Record<
    OwnerLoginEmailLabel,
    {
      authExists: boolean;
      inviteExists: boolean;
      operatorExists: boolean;
    }
  >
>;

export function OwnerLoginEmailPicker({
  idPrefix,
  slug,
  slugValid,
  institutionType,
  selectedLabel,
  onSelectLabel,
}: {
  idPrefix: string;
  slug: string;
  slugValid: boolean;
  institutionType: InstitutionType;
  selectedLabel: OwnerLoginEmailLabel;
  onSelectLabel: (label: OwnerLoginEmailLabel) => void;
}) {
  const candidates = useMemo(
    () => listOwnerLoginEmailCandidates(slug, institutionType),
    [slug, institutionType],
  );
  const [inspectMap, setInspectMap] = useState<InspectMap>({});
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!slugValid) {
      setInspectMap({});
      return;
    }

    let cancelled = false;
    setChecking(true);
    void Promise.all(
      candidates.map(async (c) => {
        const result = await inspectSchoolOwnerLoginEmail(c.email);
        if (!result.ok) return [c.label, null] as const;
        return [
          c.label,
          {
            authExists: result.inspect.authUserExists,
            inviteExists: result.inspect.pendingInvitationExists,
            operatorExists: result.inspect.activePlatformOperatorExists,
          },
        ] as const;
      }),
    ).then((rows) => {
      if (cancelled) return;
      setChecking(false);
      const next: InspectMap = {};
      for (const row of rows) {
        if (row[1]) next[row[0]] = row[1];
      }
      setInspectMap(next);
    });

    return () => {
      cancelled = true;
    };
  }, [candidates, slugValid]);

  if (!slugValid) {
    return (
      <p className="text-sm text-muted">
        Enter a valid slug to see system-generated admin login emails.
      </p>
    );
  }

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-ink">
        School principal / admin login email
      </legend>
      <p className="text-xs text-muted">
        Pick one system address. The welcome email below uses this login; the
        activation link is sent to the applicant&apos;s contact email.
      </p>
      {checking ? (
        <p className="text-xs text-muted">Checking availability…</p>
      ) : null}
      <ul className="space-y-2">
        {candidates.map((candidate) => (
          <CandidateRow
            key={candidate.label}
            idPrefix={idPrefix}
            candidate={candidate}
            checked={selectedLabel === candidate.label}
            inspect={inspectMap[candidate.label]}
            onSelect={() => onSelectLabel(candidate.label)}
          />
        ))}
      </ul>
    </fieldset>
  );
}

function CandidateRow({
  idPrefix,
  candidate,
  checked,
  inspect,
  onSelect,
}: {
  idPrefix: string;
  candidate: OwnerLoginEmailCandidate;
  checked: boolean;
  inspect?: {
    authExists: boolean;
    inviteExists: boolean;
    operatorExists: boolean;
  };
  onSelect: () => void;
}) {
  const id = `${idPrefix}-owner-login-${candidate.label}`;
  const conflict =
    inspect &&
    (inspect.authExists || inspect.inviteExists || inspect.operatorExists);

  return (
    <li>
      <label
        htmlFor={id}
        className={`flex cursor-pointer gap-3 rounded-md border px-3 py-2.5 ${
          checked
            ? "border-teal bg-teal/5"
            : "border-line bg-paper-elevated hover:border-teal/40"
        }`}
      >
        <input
          id={id}
          type="radio"
          name={`${idPrefix}-owner-login-label`}
          className="mt-1"
          checked={checked}
          onChange={onSelect}
        />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-ink">
              {candidate.title}
            </span>
            {candidate.recommended ? (
              <span className="rounded-full bg-teal/15 px-2 py-0.5 text-[0.65rem] font-semibold tracking-wide text-teal uppercase">
                Suggested
              </span>
            ) : null}
            {conflict ? (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[0.65rem] font-semibold text-amber-950">
                In use
              </span>
            ) : null}
          </span>
          <span className="mt-0.5 block font-mono text-xs text-ink">
            {candidate.email}
          </span>
          <span className="mt-1 block text-xs text-muted">
            {candidate.description}
          </span>
        </span>
      </label>
    </li>
  );
}

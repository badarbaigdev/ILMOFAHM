"use client";

import { useMemo, useState } from "react";

import {
  EMAIL_TEMPLATES,
  type EmailTemplateId,
  getEmailTemplate,
} from "@/features/platform/marketing-studio/email-templates";
import {
  marketingBrandKit,
  playbookCards,
} from "@/features/platform/marketing-studio/brand-kit";

const tabs = [
  { id: "brand", label: "Brand kit" },
  { id: "email", label: "Email drafts" },
  { id: "playbook", label: "Play cards" },
  { id: "handouts", label: "Handouts & deck" },
] as const;

type TabId = (typeof tabs)[number]["id"];

export function MarketingStudioPanel() {
  const [tab, setTab] = useState<TabId>("brand");
  const [templateId, setTemplateId] =
    useState<EmailTemplateId>("demo_confirmation");
  const [recipientName, setRecipientName] = useState("Sara Ahmed");
  const [schoolName, setSchoolName] = useState("Northvale Academy");

  const emailHtml = useMemo(() => {
    const template = getEmailTemplate(templateId);
    if (!template) return "";
    return template.render({
      recipientName,
      schoolName,
      demoSlot: "Tuesday 10:00 PKT",
      operatorName: "ILMOFAHM Operator",
    });
  }, [templateId, recipientName, schoolName]);

  return (
    <div>
      <div className="flex flex-wrap gap-2 border-b border-line pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={[
              "rounded-lg px-3 py-1.5 text-sm font-medium",
              tab === t.id
                ? "bg-ink text-white"
                : "bg-paper-elevated text-muted hover:text-ink",
            ].join(" ")}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "brand" ? (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <section className="rounded-xl border border-line p-5">
            <h2 className="font-semibold text-ink">Colors</h2>
            <ul className="mt-3 grid grid-cols-3 gap-3">
              {Object.entries(marketingBrandKit.colors).map(([name, hex]) => (
                <li key={name} className="text-center text-xs">
                  <span
                    className="block h-12 w-full rounded-lg border border-line"
                    style={{ background: hex }}
                  />
                  <span className="mt-1 block font-mono">{hex}</span>
                  <span className="text-muted">{name}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-xl border border-line p-5">
            <h2 className="font-semibold text-ink">Copy lockup</h2>
            <p className="mt-2 text-xs tracking-[0.2em] text-teal uppercase">
              {marketingBrandKit.institutionalLabel}
            </p>
            <p className="font-display text-3xl text-ink">
              {marketingBrandKit.productName}
            </p>
            <p className="mt-2 text-muted">{marketingBrandKit.tagline}</p>
            <p className="mt-2 text-sm text-ink-soft">
              {marketingBrandKit.descriptor}
            </p>
            <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-muted">
              {marketingBrandKit.voice.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        </div>
      ) : null}

      {tab === "email" ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="space-y-3 rounded-xl border border-line p-5">
            <label className="block text-sm">
              Template
              <select
                className="mt-1 w-full rounded-lg border border-line px-3 py-2"
                value={templateId}
                onChange={(e) =>
                  setTemplateId(e.target.value as EmailTemplateId)
                }
              >
                {EMAIL_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              Recipient name
              <input
                className="mt-1 w-full rounded-lg border border-line px-3 py-2"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
              />
            </label>
            <label className="block text-sm">
              School name
              <input
                className="mt-1 w-full rounded-lg border border-line px-3 py-2"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
              />
            </label>
            <p className="text-xs text-muted">
              Subject: <strong>{getEmailTemplate(templateId)?.subject}</strong>
            </p>
          </section>
          <section className="rounded-xl border border-line p-5">
            <iframe
              title="Email draft preview"
              srcDoc={emailHtml}
              className="h-96 w-full rounded-lg border border-line bg-white"
            />
            <textarea
              readOnly
              className="mt-3 h-32 w-full font-mono text-xs"
              value={emailHtml}
            />
          </section>
        </div>
      ) : null}

      {tab === "playbook" ? (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {playbookCards.map((card) => (
            <li
              key={card.title}
              className="rounded-xl border border-line bg-paper-elevated p-5 print:break-inside-avoid"
            >
              <h3 className="font-semibold text-ink">{card.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {card.body}
              </p>
            </li>
          ))}
        </ul>
      ) : null}

      {tab === "handouts" ? (
        <div className="mt-6 space-y-4 rounded-xl border border-line p-5">
          <h2 className="font-semibold text-ink">
            Presentation &amp; handouts
          </h2>
          <p className="text-sm text-muted">
            Deck files live in the local-only{" "}
            <code className="text-ink-soft">presentations/</code> folder (not in
            git). Copy into the app for preview:{" "}
            <code className="text-ink-soft">
              ./scripts/copy-presentation-deck.sh
            </code>
            . Then open the HTML deck or save as PDF from the browser print
            dialog.
          </p>
          <a
            href="/marketing/intro-deck.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white"
          >
            Open intro deck (HTML)
          </a>
          <div className="rounded-lg border border-dashed border-line p-4 print:border-solid">
            <p className="text-xs font-bold tracking-wide text-accent uppercase">
              Printable handout
            </p>
            <p className="mt-2 font-display text-2xl text-ink">
              {marketingBrandKit.productName}
            </p>
            <p className="text-muted">{marketingBrandKit.tagline}</p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink-soft">
              <li>School-isolated data &amp; role-based access</li>
              <li>Attendance, fees, students, exams direction</li>
              <li>Platform-reviewed onboarding &amp; trial schools</li>
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  );
}

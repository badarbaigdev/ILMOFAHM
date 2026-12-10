"use client";

import { useId, useMemo, useState } from "react";

import {
  renderBrandedBusinessCard,
  renderBrandedHandoutDocument,
} from "@/features/platform/marketing-studio/branded-layout";
import {
  EMAIL_TEMPLATES,
  type EmailTemplateId,
  getEmailTemplate,
} from "@/features/platform/marketing-studio/email-templates";
import { StudioDocumentPreview } from "@/features/platform/marketing-studio/studio-document-preview";
import { StudioEmailIncludeFields } from "@/features/platform/marketing-studio/studio-email-include-fields";
import {
  StudioContactFields,
  StudioTypographyFields,
} from "@/features/platform/marketing-studio/studio-settings-fields";
import {
  marketingBrandKit,
  playbookCards,
} from "@/features/platform/marketing-studio/brand-kit";
import { StudioSettingsSaveBar } from "@/features/platform/marketing-studio/studio-settings-save-bar";
import type { MarketingStudioSettingsSnapshot } from "@/features/platform/marketing-studio/studio-settings-store";
import type { HandoutSectionId } from "@/features/platform/marketing-studio/studio-types";

const tabs = [
  { id: "brand", label: "Brand kit" },
  { id: "email", label: "Email" },
  { id: "cards", label: "Business cards" },
  { id: "handouts", label: "Handouts & print" },
  { id: "playbook", label: "Play cards" },
] as const;

const CARD_ASPECT = {
  landscape: 85 / 55,
  portrait: 55 / 85,
} as const;

type TabId = (typeof tabs)[number]["id"];

const HANDOUT_SECTION_LABELS: Record<HandoutSectionId, string> = {
  tagline: "Tagline",
  descriptor: "Product descriptor",
  voice: "Brand voice bullets",
  feature_bullets: "Feature bullet list",
  playbook_cards: "Selected play cards",
  contact_footer: "Contact footer (email, phone, WhatsApp)",
};

export function MarketingStudioPanel({
  initial,
  canManage,
}: {
  initial: MarketingStudioSettingsSnapshot;
  canManage: boolean;
}) {
  const formId = useId();
  const [tab, setTab] = useState<TabId>("email");
  const [documentOptions, setDocumentOptions] = useState(initial.document);
  const [handoutConfig, setHandoutConfig] = useState(initial.handout);
  const [emailConfig, setEmailConfig] = useState(initial.email);
  const [businessCard, setBusinessCard] = useState(initial.businessCard);

  const [templateId, setTemplateId] =
    useState<EmailTemplateId>("demo_confirmation");
  const [recipientName, setRecipientName] = useState("Sara Ahmed");
  const [schoolName, setSchoolName] = useState("Northvale Academy");
  const [demoSlot, setDemoSlot] = useState("Tuesday 10:00 PKT");
  const [operatorName, setOperatorName] = useState("ILMOFAHM Operator");
  const [showEmailHtml, setShowEmailHtml] = useState(false);

  const renderContext = useMemo(
    () => ({ document: documentOptions, email: emailConfig }),
    [documentOptions, emailConfig],
  );

  const persistSnapshot = useMemo(
    (): MarketingStudioSettingsSnapshot => ({
      document: documentOptions,
      email: emailConfig,
      handout: handoutConfig,
      businessCard,
    }),
    [documentOptions, emailConfig, handoutConfig, businessCard],
  );

  const emailHtml = useMemo(() => {
    const template = getEmailTemplate(templateId);
    if (!template) return "";
    return template.render(
      {
        recipientName,
        schoolName,
        demoSlot,
        operatorName,
      },
      renderContext,
    );
  }, [
    templateId,
    recipientName,
    schoolName,
    demoSlot,
    operatorName,
    renderContext,
  ]);

  const businessCardHtml = useMemo(
    () => renderBrandedBusinessCard(businessCard, documentOptions),
    [businessCard, documentOptions],
  );

  const handoutHtml = useMemo(
    () => renderBrandedHandoutDocument(handoutConfig, documentOptions),
    [handoutConfig, documentOptions],
  );

  const updateContact = (contact: typeof documentOptions.contact) => {
    setDocumentOptions((prev) => ({ ...prev, contact }));
  };

  const updateTypography = (typography: typeof documentOptions.typography) => {
    setDocumentOptions((prev) => ({ ...prev, typography }));
  };

  const toggleHandoutSection = (id: HandoutSectionId, enabled: boolean) => {
    setHandoutConfig((prev) => ({
      ...prev,
      sections: { ...prev.sections, [id]: enabled },
    }));
  };

  const togglePlaybookCard = (index: number, enabled: boolean) => {
    setHandoutConfig((prev) => {
      const set = new Set(prev.playbookCardIndices);
      if (enabled) {
        set.add(index);
      } else {
        set.delete(index);
      }
      return {
        ...prev,
        playbookCardIndices: [...set].sort((a, b) => a - b),
      };
    });
  };

  return (
    <div>
      <StudioSettingsSaveBar snapshot={persistSnapshot} canManage={canManage} />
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
        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(280px,360px)_1fr]">
          <div className="space-y-4">
            <StudioContactFields
              idPrefix={`${formId}-email`}
              contact={documentOptions.contact}
              onChange={updateContact}
            />
            <StudioTypographyFields
              idPrefix={`${formId}-email-type`}
              typography={documentOptions.typography}
              onChange={updateTypography}
            />
            <StudioEmailIncludeFields
              idPrefix={`${formId}-email-inc`}
              config={emailConfig}
              onChange={setEmailConfig}
            />
            <section className="space-y-3 rounded-xl border border-line p-4">
              <h2 className="text-sm font-semibold text-ink">Message</h2>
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
              <p className="text-xs text-muted">
                {getEmailTemplate(templateId)?.description}
              </p>
              <p className="text-xs text-muted">
                Subject:{" "}
                <strong>{getEmailTemplate(templateId)?.subject}</strong>
              </p>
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
              {templateId === "demo_confirmation" ? (
                <label className="block text-sm">
                  Demo slot
                  <input
                    className="mt-1 w-full rounded-lg border border-line px-3 py-2"
                    value={demoSlot}
                    onChange={(e) => setDemoSlot(e.target.value)}
                  />
                </label>
              ) : null}
              <label className="block text-sm">
                Sign-off name
                <input
                  className="mt-1 w-full rounded-lg border border-line px-3 py-2"
                  value={operatorName}
                  onChange={(e) => setOperatorName(e.target.value)}
                />
              </label>
              <button
                type="button"
                className="text-xs font-medium text-teal underline"
                onClick={() => setShowEmailHtml((v) => !v)}
              >
                {showEmailHtml ? "Hide" : "Show"} HTML source
              </button>
              {showEmailHtml ? (
                <textarea
                  readOnly
                  className="h-32 w-full font-mono text-xs"
                  value={emailHtml}
                />
              ) : null}
            </section>
          </div>
          <StudioDocumentPreview
            title="Email preview"
            html={emailHtml}
            maxPreviewHeight={760}
            printLabel="Open print view"
          />
        </div>
      ) : null}

      {tab === "cards" ? (
        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(280px,360px)_1fr]">
          <div className="space-y-4">
            <StudioContactFields
              idPrefix={`${formId}-card`}
              contact={documentOptions.contact}
              onChange={updateContact}
            />
            <StudioTypographyFields
              idPrefix={`${formId}-card-type`}
              typography={documentOptions.typography}
              onChange={updateTypography}
            />
            <fieldset className="space-y-3 rounded-xl border border-line p-4">
              <legend className="px-1 text-sm font-semibold text-ink">
                Card layout
              </legend>
              <p className="text-xs text-muted">Standard 85 × 55 mm card.</p>
              <div className="flex gap-2">
                {(
                  [
                    { id: "landscape", label: "Landscape" },
                    { id: "portrait", label: "Portrait" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setBusinessCard((prev) => ({
                        ...prev,
                        orientation: opt.id,
                      }))
                    }
                    className={[
                      "flex-1 rounded-lg border px-3 py-2 text-sm font-medium",
                      businessCard.orientation === opt.id
                        ? "border-ink bg-ink text-white"
                        : "border-line text-ink hover:bg-paper-elevated",
                    ].join(" ")}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="space-y-2 rounded-xl border border-line p-4">
              <legend className="px-1 text-sm font-semibold text-ink">
                Person &amp; organization
              </legend>
              <label className="block text-sm">
                Name
                <input
                  className="mt-1 w-full rounded-lg border border-line px-3 py-2"
                  value={businessCard.personName}
                  onChange={(e) =>
                    setBusinessCard((p) => ({
                      ...p,
                      personName: e.target.value,
                    }))
                  }
                />
              </label>
              <label className="block text-sm">
                Job title
                <input
                  className="mt-1 w-full rounded-lg border border-line px-3 py-2"
                  value={businessCard.jobTitle}
                  onChange={(e) =>
                    setBusinessCard((p) => ({
                      ...p,
                      jobTitle: e.target.value,
                    }))
                  }
                />
              </label>
              <label className="block text-sm">
                Organization / school
                <input
                  className="mt-1 w-full rounded-lg border border-line px-3 py-2"
                  value={businessCard.organization}
                  onChange={(e) =>
                    setBusinessCard((p) => ({
                      ...p,
                      organization: e.target.value,
                    }))
                  }
                />
              </label>
            </fieldset>
            <fieldset className="space-y-2 rounded-xl border border-line p-4">
              <legend className="px-1 text-sm font-semibold text-ink">
                Include on card
              </legend>
              {(
                [
                  ["brand_lockup", "ILMOFAHM brand panel"],
                  ["tagline", "Tagline on brand panel"],
                  ["email", "Email"],
                  ["phone", "Phone"],
                  ["whatsapp", "WhatsApp label"],
                  ["website", "Website"],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={businessCard.includes[key]}
                    onChange={(e) =>
                      setBusinessCard((p) => ({
                        ...p,
                        includes: { ...p.includes, [key]: e.target.checked },
                      }))
                    }
                  />
                  {label}
                </label>
              ))}
              {businessCard.includes.website ? (
                <label className="block text-sm">
                  Website URL
                  <input
                    className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm"
                    value={businessCard.websiteUrl}
                    onChange={(e) =>
                      setBusinessCard((p) => ({
                        ...p,
                        websiteUrl: e.target.value,
                      }))
                    }
                  />
                </label>
              ) : null}
            </fieldset>
          </div>
          <StudioDocumentPreview
            title="Business card preview"
            html={businessCardHtml}
            maxPreviewHeight={320}
            aspectRatio={CARD_ASPECT[businessCard.orientation]}
            printLabel="Print card"
          />
        </div>
      ) : null}

      {tab === "handouts" ? (
        <div className="mt-6 space-y-6">
          <div className="grid gap-6 xl:grid-cols-[minmax(280px,360px)_1fr]">
            <div className="space-y-4">
              <StudioContactFields
                idPrefix={`${formId}-handout`}
                contact={documentOptions.contact}
                onChange={updateContact}
              />
              <StudioTypographyFields
                idPrefix={`${formId}-handout-type`}
                typography={documentOptions.typography}
                onChange={updateTypography}
              />
              <fieldset className="space-y-2 rounded-xl border border-line p-4">
                <legend className="px-1 text-sm font-semibold text-ink">
                  Include on handout
                </legend>
                {(
                  Object.keys(HANDOUT_SECTION_LABELS) as HandoutSectionId[]
                ).map((sectionId) => (
                  <label
                    key={sectionId}
                    className="flex cursor-pointer items-start gap-2 text-sm"
                  >
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={handoutConfig.sections[sectionId]}
                      onChange={(e) =>
                        toggleHandoutSection(sectionId, e.target.checked)
                      }
                    />
                    <span>{HANDOUT_SECTION_LABELS[sectionId]}</span>
                  </label>
                ))}
              </fieldset>
              {handoutConfig.sections.feature_bullets ? (
                <label className="block text-sm">
                  Feature bullets (one per line)
                  <textarea
                    className="mt-1 min-h-28 w-full rounded-lg border border-line px-3 py-2 font-mono text-xs"
                    value={handoutConfig.bulletLines.join("\n")}
                    onChange={(e) =>
                      setHandoutConfig((prev) => ({
                        ...prev,
                        bulletLines: e.target.value.split("\n"),
                      }))
                    }
                  />
                </label>
              ) : null}
              {handoutConfig.sections.playbook_cards ? (
                <fieldset className="space-y-2 rounded-xl border border-line p-4">
                  <legend className="px-1 text-sm font-semibold text-ink">
                    Play cards
                  </legend>
                  {playbookCards.map((card, index) => (
                    <label
                      key={card.title}
                      className="flex cursor-pointer items-start gap-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={handoutConfig.playbookCardIndices.includes(
                          index,
                        )}
                        onChange={(e) =>
                          togglePlaybookCard(index, e.target.checked)
                        }
                      />
                      <span>
                        <span className="font-medium text-ink">
                          {card.title}
                        </span>
                        <span className="block text-xs text-muted">
                          {card.body.length > 72
                            ? `${card.body.slice(0, 72)}…`
                            : card.body}
                        </span>
                      </span>
                    </label>
                  ))}
                </fieldset>
              ) : null}
            </div>
            <StudioDocumentPreview
              title="Handout print preview"
              html={handoutHtml}
              maxPreviewHeight={760}
              printLabel="Print handout"
            />
          </div>

          <section className="rounded-xl border border-dashed border-line p-5">
            <h2 className="font-semibold text-ink">Slide deck (local files)</h2>
            <p className="mt-2 text-sm text-muted">
              HTML slide decks live in the gitignored{" "}
              <code className="text-ink-soft">presentations/</code> folder. Run{" "}
              <code className="text-ink-soft">
                ./scripts/copy-presentation-deck.sh
              </code>{" "}
              to preview at{" "}
              <a
                href="/marketing/intro-deck.html"
                className="text-teal underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                /marketing/intro-deck.html
              </a>
              . Deck printing uses the same browser print dialog.
            </p>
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
    </div>
  );
}

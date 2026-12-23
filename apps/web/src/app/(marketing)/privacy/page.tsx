import type { Metadata } from "next";

import { PageIntro } from "@/components/marketing/PageIntro";
import { legalContent } from "@/features/marketing/content";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "ILMOFAHM privacy policy — data practices for our Lahore-based school management platform, aligned with applicable Pakistani law.",
};

function sectionParagraphs(body: string | readonly string[]): readonly string[] {
  return typeof body === "string" ? [body] : body;
}

export default function PrivacyPage() {
  const { privacy } = legalContent;
  const introLead = sectionParagraphs(privacy.disclaimer).join(" ");

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-3xl flex-1 px-6 py-16 outline-none sm:px-10">
      <PageIntro heading={privacy.heading} lead={introLead} notice={`Last updated ${privacy.updated}`} />
      <div className="mt-12 space-y-10">
        {privacy.sections.map((section) => {
          const headingId = section.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
          const paragraphs = sectionParagraphs(section.body);
          return (
            <section key={section.title} aria-labelledby={headingId}>
              <h2 id={headingId} className="font-display text-2xl tracking-tight text-ink">
                {section.title}
              </h2>
              <div className="mt-3 space-y-3">
                {paragraphs.map((paragraph, index) => (
                  <p key={index} className="text-base leading-relaxed text-muted">
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}

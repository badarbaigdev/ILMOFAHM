import type { Metadata } from "next";
import Link from "next/link";

import { MarketingDarkHero } from "@/components/marketing/MarketingDarkHero";
import { MarketingFormCard } from "@/components/marketing/MarketingFormCard";
import { MarketingLeadSidebar } from "@/components/marketing/MarketingLeadSidebar";
import { RegisterSchoolForm } from "@/components/marketing/RegisterSchoolForm";
import { brand } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Register your school",
  description: `Apply to bring your school onto ${brand.productName}. Applications are reviewed by platform administrators before provisioning.`,
};

export default function RegisterSchoolPage() {
  return (
    <main id="main-content" tabIndex={-1} className="outline-none">
      <MarketingDarkHero
        title="Register your school"
        lead="Submit an application for platform review. This does not create an active school or login until operators approve and provision your workspace."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Register" },
        ]}
        showActions={false}
        compact
      />
      <section className="bg-paper py-10 sm:py-12">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 sm:px-10 lg:grid-cols-[0.85fr_1.15fr]">
          <MarketingLeadSidebar variant="trial" />
          <MarketingFormCard title="School application">
            <RegisterSchoolForm panel />
          </MarketingFormCard>
        </div>
      </section>
      <p className="mx-auto max-w-xl px-6 pb-10 text-center text-sm text-muted">
        Evaluating first?{" "}
        <Link
          href="/free-trial"
          className="font-medium text-ink underline-offset-2 hover:underline"
        >
          Start with a free trial request
        </Link>
        .
      </p>
    </main>
  );
}
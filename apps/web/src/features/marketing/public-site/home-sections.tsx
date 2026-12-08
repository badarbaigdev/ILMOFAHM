"use client";

import { useEffect, useMemo, useState } from "react";

import { SchoolLogo } from "@/features/schools/ui/school-logo";
import type { PublicSitePayload } from "@/features/platform/public-site/types";

function Stars({ rating }: { rating: number }) {
  return (
    <span aria-label={`${rating} out of 5 stars`} className="text-amber-500">
      {"★".repeat(rating)}
      <span className="text-line">{"★".repeat(Math.max(0, 5 - rating))}</span>
    </span>
  );
}

export function HeadlinesCarousel({
  headlines,
}: {
  headlines: PublicSitePayload["headlines"];
}) {
  const [index, setIndex] = useState(0);
  const items = headlines;

  useEffect(() => {
    if (items.length <= 1) {
      return;
    }
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % items.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [items.length]);

  if (items.length === 0) {
    return null;
  }

  const current = items[index] ?? items[0];

  return (
    <section
      aria-labelledby="public-headlines-heading"
      className="border-y border-teal/20 bg-gradient-to-r from-teal/10 via-white to-ink/5"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-6 py-5 sm:px-10 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold tracking-[0.2em] text-teal uppercase">
            Announcements
          </p>
          <h2
            id="public-headlines-heading"
            className="mt-2 font-display text-2xl text-ink"
          >
            {current.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {current.shortDescription}
          </p>
        </div>
        {items.length > 1 ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="rounded-full border border-line px-3 py-1 text-sm"
              onClick={() =>
                setIndex((i) => (i - 1 + items.length) % items.length)
              }
            >
              Previous
            </button>
            <button
              type="button"
              className="rounded-full border border-line px-3 py-1 text-sm"
              onClick={() => setIndex((i) => (i + 1) % items.length)}
            >
              Next
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function NotificationsStrip({
  notifications,
}: {
  notifications: PublicSitePayload["notifications"];
}) {
  if (notifications.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Public notifications"
      className="border-b border-line/80 bg-paper-elevated/60"
    >
      <ul className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-6 py-4 sm:px-10">
        {notifications.map((item) => (
          <li
            key={item.id}
            className="flex flex-col gap-1 rounded-xl border border-line bg-white px-4 py-3 sm:flex-row sm:items-start sm:justify-between"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-teal">
                {item.category}
              </p>
              <p className="font-medium text-ink">{item.title}</p>
              <p className="text-sm text-muted">{item.description}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PublicSchoolDirectoryCard({
  school,
}: {
  school: PublicSitePayload["showcaseSchools"][number];
}) {
  const cover = school.coverImageUrl || school.logoUrl;
  const website = school.websiteUrl?.trim();

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[1.35rem] border border-line/80 bg-[#f7f7f5] shadow-[0_20px_50px_-40px_rgba(0,0,0,0.45)]">
      <div className="relative aspect-[4/3] w-full bg-paper-elevated">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted">
            School photo
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
        <h3 className="font-display text-2xl leading-tight tracking-tight text-ink">
          {school.name}
        </h3>
        <p className="mt-2 text-sm text-muted">
          {school.addressLine?.trim() || "Address on file"}
        </p>
        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted">
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="text-base">
              ◉
            </span>
            {school.institutionLabel ?? "School"}
          </li>
          {school.postcode ? (
            <li className="flex items-center gap-1.5">
              <span aria-hidden>✉</span>
              {school.postcode}
            </li>
          ) : null}
          {school.city ? (
            <li className="flex items-center gap-1.5">
              <span aria-hidden>⌁</span>
              {school.city}
            </li>
          ) : null}
        </ul>
        {school.adminReview ? (
          <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-ink-soft">
            “{school.adminReview}”
          </p>
        ) : null}
        <div className="mt-auto border-t border-dashed border-line/80 pt-4">
          {website ? (
            <a
              href={website}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 text-sm font-medium text-ink no-underline"
            >
              <span>Go to School Website</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-white">
                ↗
              </span>
            </a>
          ) : (
            <p className="text-sm text-muted">Website coming soon</p>
          )}
        </div>
      </div>
    </article>
  );
}

export function SchoolShowcaseSlider({
  schools,
  settings,
}: {
  schools: PublicSitePayload["showcaseSchools"];
  settings: PublicSitePayload["settings"];
}) {
  const visible = useMemo(
    () => schools.slice(0, settings.maxSchoolsShowcase),
    [schools, settings.maxSchoolsShowcase],
  );

  if (visible.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="school-showcase-heading"
      className="border-t border-line/80 bg-[#ececea]"
    >
      <div className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-10">
        <h2
          id="school-showcase-heading"
          className="font-display text-2xl tracking-tight text-ink sm:text-3xl"
        >
          Schools directory
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Listings are submitted by school administrators and published after
          platform approval.
        </p>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((school) => (
            <li key={school.id}>
              <PublicSchoolDirectoryCard school={school} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function PublicReviewsSection({
  reviews,
}: {
  reviews: PublicSitePayload["reviews"];
}) {
  if (reviews.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="public-reviews-heading"
      className="border-t border-line/80"
    >
      <div className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-10">
        <h2
          id="public-reviews-heading"
          className="font-display text-2xl tracking-tight text-ink"
        >
          What schools are saying
        </h2>
        <ul className="mt-5 grid gap-3 md:grid-cols-2">
          {reviews.map((review) => (
            <li
              key={review.id}
              className="rounded-2xl border border-line bg-paper-elevated/50 p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink">
                  {review.schoolName}
                </p>
                <Stars rating={review.rating} />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {review.body}
              </p>
              <p className="mt-3 text-xs text-muted">
                {review.reviewerDisplayName} ·{" "}
                {new Date(review.submittedAt).toLocaleDateString()}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function SchoolLogosRow({
  schools,
}: {
  schools: PublicSitePayload["schools"];
}) {
  const withLogos = schools.filter((s) => s.logoUrl);
  if (withLogos.length === 0) {
    return null;
  }

  return (
    <section aria-label="School logos" className="border-t border-line/80 py-6">
      <ul className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-center gap-6 px-6 sm:px-10">
        {withLogos.map((school) => (
          <li key={school.id}>
            <SchoolLogo
              schoolName={school.name}
              logoUrl={school.logoUrl}
              size="lg"
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

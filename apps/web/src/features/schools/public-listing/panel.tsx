"use client";

import { useFormState } from "react-dom";

import {
  submitSchoolPublicListingAction,
  type PublicListingActionState,
} from "@/features/schools/public-listing/actions";

const initial: PublicListingActionState = { error: null, success: null };

export type SchoolPublicListingFormDefaults = {
  schoolId: string;
  name: string;
  logoUrl: string | null;
  coverImageUrl: string | null;
  addressLine1: string | null;
  city: string | null;
  region: string | null;
  postcode: string | null;
  websiteUrl: string | null;
  institutionLabel: string;
  adminReview: string | null;
  listingStatus: string;
  listingReviewNotes: string | null;
};

const STATUS_LABELS: Record<string, string> = {
  not_submitted: "Not submitted",
  pending_review: "Awaiting platform approval",
  approved: "Approved for public display",
  rejected: "Changes requested — edit and resubmit",
};

export function SchoolPublicListingPanel({
  defaults,
}: {
  defaults: SchoolPublicListingFormDefaults;
}) {
  const [state, action] = useFormState(
    submitSchoolPublicListingAction,
    initial,
  );
  const readOnly = defaults.listingStatus === "pending_review";

  return (
    <section className="rounded-2xl border border-line bg-paper-elevated p-5">
      <h2 className="text-lg font-semibold text-ink">Public website listing</h2>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Submit your school name, logo, address, and a short review from school
        administration. Platform operators approve listings before they appear
        on the public site.
      </p>

      <p className="mt-3 text-sm font-medium text-ink">
        Status:{" "}
        <span className="text-teal">
          {STATUS_LABELS[defaults.listingStatus] ?? defaults.listingStatus}
        </span>
      </p>
      {defaults.listingReviewNotes ? (
        <p className="mt-2 text-sm text-muted">
          Platform note: {defaults.listingReviewNotes}
        </p>
      ) : null}

      {state.error ? (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="mt-3 text-sm text-emerald-700">{state.success}</p>
      ) : null}

      <form action={action} className="mt-6 grid gap-4 md:grid-cols-2">
        <input type="hidden" name="school_id" value={defaults.schoolId} />
        <label className="md:col-span-2 text-sm">
          School name
          <input
            name="name"
            defaultValue={defaults.name}
            required
            readOnly={readOnly}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="text-sm">
          Logo URL
          <input
            name="logo_url"
            defaultValue={defaults.logoUrl ?? ""}
            readOnly={readOnly}
            placeholder="https://…"
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="text-sm">
          Cover image URL
          <input
            name="cover_image_url"
            defaultValue={defaults.coverImageUrl ?? ""}
            readOnly={readOnly}
            placeholder="https://… (card header photo)"
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="md:col-span-2 text-sm">
          Street address
          <input
            name="address_line1"
            defaultValue={defaults.addressLine1 ?? ""}
            readOnly={readOnly}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="text-sm">
          City
          <input
            name="city"
            defaultValue={defaults.city ?? ""}
            readOnly={readOnly}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="text-sm">
          Region
          <input
            name="region"
            defaultValue={defaults.region ?? ""}
            readOnly={readOnly}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="text-sm">
          Postcode
          <input
            name="postcode"
            defaultValue={defaults.postcode ?? ""}
            readOnly={readOnly}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="text-sm">
          Type label
          <input
            name="institution_label"
            defaultValue={defaults.institutionLabel}
            readOnly={readOnly}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="md:col-span-2 text-sm">
          School website
          <input
            name="website_url"
            defaultValue={defaults.websiteUrl ?? ""}
            readOnly={readOnly}
            placeholder="https://…"
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="md:col-span-2 text-sm">
          Administration review
          <textarea
            name="admin_review"
            defaultValue={defaults.adminReview ?? ""}
            required
            readOnly={readOnly}
            rows={4}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
            placeholder="A short statement from school leadership for the public directory."
          />
        </label>
        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={readOnly}
            className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {defaults.listingStatus === "approved"
              ? "Submit updates for review"
              : "Submit for approval"}
          </button>
        </div>
      </form>
    </section>
  );
}

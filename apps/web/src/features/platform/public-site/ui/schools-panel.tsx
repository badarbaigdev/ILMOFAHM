"use client";

import { useMemo, useState } from "react";
import { useFormState } from "react-dom";

import {
  bulkSchoolDisplayAction,
  reviewSchoolListingAction,
  updateSchoolDisplayAction,
  type PublicSiteActionState,
} from "@/features/platform/public-site/actions";
import { PublicSchoolDirectoryCard } from "@/features/marketing/public-site/home-sections";
import type { SchoolDisplayAdminRow } from "@/features/platform/public-site/types";
import { SchoolLogo } from "@/features/schools/ui/school-logo";

const initial: PublicSiteActionState = { error: null, success: null };

function locationLabel(row: SchoolDisplayAdminRow) {
  return [row.city, row.region].filter(Boolean).join(", ") || "—";
}

function SchoolPreviewCard({ row }: { row: SchoolDisplayAdminRow }) {
  return (
    <div className="max-w-sm">
      <PublicSchoolDirectoryCard
        school={{
          id: row.schoolId,
          name: row.name,
          slug: row.slug,
          coverImageUrl: row.logoUrl,
          logoUrl: row.logoUrl,
          addressLine: row.city,
          city: row.city,
          region: row.region,
          postcode: null,
          institutionLabel: "School",
          websiteUrl: null,
          adminReview: row.submittedAdminReview,
          averageRating: row.averageRating,
          reviewCount: row.publishedReviewCount,
          includeInShowcase: row.includeInShowcase,
          showcaseSortOrder: row.showcaseSortOrder,
        }}
      />
    </div>
  );
}

export function SchoolsDisplayPanel({
  rows,
}: {
  rows: SchoolDisplayAdminRow[];
}) {
  const [query, setQuery] = useState("");
  const [visibility, setVisibility] = useState<
    "all" | "visible" | "hidden" | "pending_review"
  >("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [previewId, setPreviewId] = useState<string | null>(null);

  const [bulkState, bulkAction] = useFormState(
    bulkSchoolDisplayAction,
    initial,
  );

  const filtered = useMemo(() => {
    return rows.filter((row) => {
      const matchesQuery =
        !query.trim() ||
        row.name.toLowerCase().includes(query.trim().toLowerCase());
      const matchesVisibility =
        visibility === "all" ||
        (visibility === "visible" && row.isPublicVisible) ||
        (visibility === "hidden" && !row.isPublicVisible) ||
        (visibility === "pending_review" &&
          row.listingStatus === "pending_review");
      return matchesQuery && matchesVisibility;
    });
  }, [rows, query, visibility]);

  const previewRow = rows.find((r) => r.schoolId === previewId) ?? null;

  const toggleSelected = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <div className="space-y-4">
      <span className="sr-only" aria-live="polite">
        {bulkState.success ?? bulkState.error}
      </span>

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-[12rem] flex-col gap-1 text-sm">
          <span className="font-medium text-ink">Search</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="rounded-md border border-line px-3 py-2"
            placeholder="School name"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-ink">Visibility</span>
          <select
            value={visibility}
            onChange={(e) =>
              setVisibility(e.target.value as "all" | "visible" | "hidden")
            }
            className="rounded-md border border-line px-3 py-2"
          >
            <option value="all">All</option>
            <option value="visible">Public</option>
            <option value="hidden">Hidden</option>
            <option value="pending_review">Pending approval</option>
          </select>
        </label>
      </div>

      <form action={bulkAction} className="flex flex-wrap items-center gap-2">
        <input
          type="hidden"
          name="school_ids"
          value={[...selected].join(",")}
        />
        <button
          type="submit"
          name="is_public_visible"
          value="true"
          disabled={selected.size === 0}
          className="rounded-md bg-teal px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Enable public ({selected.size})
        </button>
        <button
          type="submit"
          name="is_public_visible"
          value="false"
          disabled={selected.size === 0}
          className="rounded-md border border-line px-3 py-2 text-sm"
        >
          Hide public
        </button>
        <button
          type="submit"
          name="include_in_showcase"
          value="true"
          disabled={selected.size === 0}
          className="rounded-md border border-line px-3 py-2 text-sm"
        >
          Add to slider
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-line bg-paper-elevated">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-line bg-white/60 text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-3 py-2">
                <span className="sr-only">Select</span>
              </th>
              <th className="px-3 py-2">School</th>
              <th className="px-3 py-2">Location</th>
              <th className="px-3 py-2">Tenant</th>
              <th className="px-3 py-2">Listing</th>
              <th className="px-3 py-2">Rating</th>
              <th className="px-3 py-2">Public</th>
              <th className="px-3 py-2">Slider</th>
              <th className="px-3 py-2">Order</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/70">
            {filtered.map((row) => (
              <SchoolRow
                key={row.schoolId}
                row={row}
                checked={selected.has(row.schoolId)}
                onToggle={() => toggleSelected(row.schoolId)}
                onPreview={() =>
                  setPreviewId((id) =>
                    id === row.schoolId ? null : row.schoolId,
                  )
                }
              />
            ))}
          </tbody>
        </table>
      </div>

      {previewRow ? (
        <section className="rounded-xl border border-dashed border-teal/40 bg-teal/5 p-4">
          <h2 className="text-sm font-semibold text-ink">Card preview</h2>
          <div className="mt-3">
            <SchoolPreviewCard row={previewRow} />
          </div>
        </section>
      ) : null}
    </div>
  );
}

function SchoolRow({
  row,
  checked,
  onToggle,
  onPreview,
}: {
  row: SchoolDisplayAdminRow;
  checked: boolean;
  onToggle: () => void;
  onPreview: () => void;
}) {
  const [state, action] = useFormState(updateSchoolDisplayAction, initial);
  const [reviewState, reviewAction] = useFormState(
    reviewSchoolListingAction,
    initial,
  );

  return (
    <tr>
      <td className="px-3 py-2">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          aria-label={`Select ${row.name}`}
        />
      </td>
      <td className="px-3 py-2">
        <div className="flex items-center gap-2">
          <SchoolLogo schoolName={row.name} logoUrl={row.logoUrl} size="sm" />
          <span className="font-medium text-ink">{row.name}</span>
        </div>
        <span className="sr-only">{state.success ?? state.error}</span>
      </td>
      <td className="px-3 py-2 text-muted">{locationLabel(row)}</td>
      <td className="px-3 py-2 text-muted">{row.status}</td>
      <td className="px-3 py-2 text-muted">
        <span className="capitalize">
          {row.listingStatus.replaceAll("_", " ")}
        </span>
        {row.submittedAdminReview ? (
          <p className="mt-1 max-w-xs truncate text-xs text-ink-soft">
            “{row.submittedAdminReview}”
          </p>
        ) : null}
        <span className="sr-only">
          {reviewState.success ?? reviewState.error}
        </span>
        {row.listingStatus === "pending_review" ? (
          <div className="mt-2 flex flex-wrap gap-2">
            <form action={reviewAction}>
              <input type="hidden" name="school_id" value={row.schoolId} />
              <input type="hidden" name="decision" value="approve" />
              <button
                type="submit"
                className="text-xs font-semibold text-teal underline"
              >
                Approve
              </button>
            </form>
            <form action={reviewAction}>
              <input type="hidden" name="school_id" value={row.schoolId} />
              <input type="hidden" name="decision" value="reject" />
              <button type="submit" className="text-xs text-red-700 underline">
                Reject
              </button>
            </form>
          </div>
        ) : null}
      </td>
      <td className="px-3 py-2 text-muted">
        {row.averageRating != null
          ? `${row.averageRating.toFixed(1)} (${row.publishedReviewCount})`
          : "—"}
      </td>
      <td className="px-3 py-2">
        {row.listingStatus === "approved" ? (
          <form action={action} className="inline">
            <input type="hidden" name="school_id" value={row.schoolId} />
            <input
              type="hidden"
              name="is_public_visible"
              value={row.isPublicVisible ? "false" : "true"}
            />
            <button
              type="submit"
              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                row.isPublicVisible
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {row.isPublicVisible ? "Visible" : "Hidden"}
            </button>
          </form>
        ) : (
          <span className="text-xs text-muted">Approve listing first</span>
        )}
      </td>
      <td className="px-3 py-2">
        <form action={action} className="inline">
          <input type="hidden" name="school_id" value={row.schoolId} />
          <input
            type="hidden"
            name="include_in_showcase"
            value={row.includeInShowcase ? "false" : "true"}
          />
          <button type="submit" className="text-xs text-teal underline">
            {row.includeInShowcase ? "In slider" : "Excluded"}
          </button>
        </form>
      </td>
      <td className="px-3 py-2">
        <form action={action} className="flex items-center gap-1">
          <input type="hidden" name="school_id" value={row.schoolId} />
          <input
            name="showcase_sort_order"
            type="number"
            min={0}
            defaultValue={row.showcaseSortOrder}
            className="w-16 rounded border border-line px-1 py-0.5 text-xs"
          />
          <button type="submit" className="text-xs text-teal underline">
            Save
          </button>
        </form>
      </td>
      <td className="px-3 py-2">
        <div className="flex flex-col gap-1">
          <form action={action}>
            <input type="hidden" name="school_id" value={row.schoolId} />
            <input
              type="hidden"
              name="show_logo"
              value={row.showLogo ? "false" : "true"}
            />
            <button type="submit" className="text-xs text-ink underline">
              {row.showLogo ? "Hide logo" : "Show logo"}
            </button>
          </form>
          <button
            type="button"
            onClick={onPreview}
            className="text-left text-xs text-teal underline"
          >
            Preview card
          </button>
        </div>
      </td>
    </tr>
  );
}

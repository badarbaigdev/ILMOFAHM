"use client";

import { useMemo, useState } from "react";
import { useFormState } from "react-dom";

import { FormSubmitButton } from "@/components/ui/submit-button";
import { moderateReviewAction, type PublicSiteActionState } from "@/features/platform/public-site/actions";
import type { ReviewAdminRow } from "@/features/platform/public-site/types";

const initial: PublicSiteActionState = { error: null, success: null };

export function ReviewsPanel({ reviews }: { reviews: ReviewAdminRow[] }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filtered = useMemo(() => {
    return reviews.filter((row) => {
      const matchesQuery =
        !query.trim() ||
        row.schoolName.toLowerCase().includes(query.trim().toLowerCase()) ||
        row.body.toLowerCase().includes(query.trim().toLowerCase());
      const matchesStatus = statusFilter === "all" || row.moderationStatus === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [reviews, query, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search school or review"
          className="rounded-md border border-line px-3 py-2 text-sm"
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-md border border-line px-3 py-2 text-sm">
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-paper-elevated text-xs uppercase text-muted">
            <tr>
              <th className="px-3 py-2">School</th>
              <th className="px-3 py-2">Review</th>
              <th className="px-3 py-2">Rating</th>
              <th className="px-3 py-2">Moderation</th>
              <th className="px-3 py-2">Public</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/70 bg-white">
            {filtered.map((row) => (
              <ReviewRow key={row.id} row={row} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ReviewRow({ row }: { row: ReviewAdminRow }) {
  const [state, action] = useFormState(moderateReviewAction, initial);

  return (
    <tr>
      <td className="px-3 py-2 align-top">
        <p className="font-medium text-ink">{row.schoolName}</p>
        <p className="text-xs text-muted">
          {row.reviewerDisplayName ?? "Anonymous"} · {new Date(row.submittedAt).toLocaleString()}
        </p>
      </td>
      <td className="max-w-md px-3 py-2 align-top text-muted">{row.body}</td>
      <td className="px-3 py-2 align-top">{row.rating}/5</td>
      <td className="px-3 py-2 align-top capitalize">{row.moderationStatus}</td>
      <td className="px-3 py-2 align-top">{row.isPubliclyVisible ? "Published" : "Hidden"}</td>
      <td className="px-3 py-2 align-top">
        <span className="sr-only">{state.success ?? state.error}</span>
        <div className="flex flex-col gap-2">
          <form action={action} className="flex flex-wrap gap-1">
            <input type="hidden" name="review_id" value={row.id} />
            <input type="hidden" name="moderation_status" value="approved" />
            <input type="hidden" name="is_publicly_visible" value="true" />
            <FormSubmitButton
              className="inline-flex cursor-pointer items-center gap-1 bg-transparent p-0 text-xs font-normal text-teal underline disabled:opacity-60"
              pendingLabel="Saving…"
              showSpinner={false}
            >
              Approve & publish
            </FormSubmitButton>
          </form>
          <form action={action}>
            <input type="hidden" name="review_id" value={row.id} />
            <input type="hidden" name="moderation_status" value="rejected" />
            <FormSubmitButton
              className="inline-flex cursor-pointer items-center gap-1 bg-transparent p-0 text-xs font-normal text-red-700 underline disabled:opacity-60"
              pendingLabel="Saving…"
              showSpinner={false}
            >
              Reject
            </FormSubmitButton>
          </form>
          <form action={action}>
            <input type="hidden" name="review_id" value={row.id} />
            <input type="hidden" name="moderation_status" value="approved" />
            <input type="hidden" name="is_publicly_visible" value={row.isPubliclyVisible ? "false" : "true"} />
            <FormSubmitButton
              className="inline-flex cursor-pointer items-center gap-1 bg-transparent p-0 text-xs font-normal text-ink underline disabled:opacity-60"
              pendingLabel="Saving…"
              showSpinner={false}
            >
              {row.isPubliclyVisible ? "Hide public" : "Publish"}
            </FormSubmitButton>
          </form>
        </div>
      </td>
    </tr>
  );
}

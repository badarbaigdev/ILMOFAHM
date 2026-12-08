"use client";

import { useFormState } from "react-dom";

import {
  deleteHeadlineAction,
  deleteNotificationAction,
  saveHeadlineAction,
  saveNotificationAction,
  type PublicSiteActionState,
} from "@/features/platform/public-site/actions";
import type {
  HeadlineAdminRow,
  NotificationAdminRow,
} from "@/features/platform/public-site/types";

const initial: PublicSiteActionState = { error: null, success: null };

export function NotificationsManager({
  rows,
}: {
  rows: NotificationAdminRow[];
}) {
  return (
    <div className="space-y-8">
      <NotificationForm />
      {rows.map((row) => (
        <NotificationForm key={row.id} row={row} />
      ))}
    </div>
  );
}

function NotificationForm({ row }: { row?: NotificationAdminRow }) {
  const [state, action] = useFormState(saveNotificationAction, initial);
  const [, deleteAction] = useFormState(deleteNotificationAction, initial);

  return (
    <form
      action={action}
      className="rounded-xl border border-line bg-paper-elevated p-4"
    >
      {row?.id ? <input type="hidden" name="id" value={row.id} /> : null}
      <p className="text-sm font-semibold text-ink">
        {row ? "Edit notification" : "New notification"}
      </p>
      {state.error ? (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="mt-2 text-sm text-emerald-700">{state.success}</p>
      ) : null}
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <label className="text-sm">
          Title
          <input
            name="title"
            defaultValue={row?.title}
            required
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="text-sm">
          Category
          <input
            name="category"
            defaultValue={row?.category ?? "general"}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="md:col-span-2 text-sm">
          Description
          <textarea
            name="description"
            defaultValue={row?.description}
            required
            rows={3}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="text-sm">
          Image URL (https)
          <input
            name="image_url"
            defaultValue={row?.imageUrl ?? ""}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="text-sm">
          Publication status
          <select
            name="publication_status"
            defaultValue={row?.publicationStatus ?? "draft"}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="is_active"
            value="true"
            defaultChecked={row?.isActive ?? false}
          />
          Active visibility
        </label>
        <label className="text-sm">
          Starts at
          <input
            type="datetime-local"
            name="starts_at"
            defaultValue={toLocalInput(row?.startsAt)}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="text-sm">
          Ends at
          <input
            type="datetime-local"
            name="ends_at"
            defaultValue={toLocalInput(row?.endsAt)}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="text-sm">
          Priority
          <input
            type="number"
            name="display_priority"
            defaultValue={row?.displayPriority ?? 0}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="text-sm">
          Sort order
          <input
            type="number"
            name="sort_order"
            defaultValue={row?.sortOrder ?? 0}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="submit"
          className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white"
        >
          Save
        </button>
        {row?.id ? (
          <button
            formAction={deleteAction}
            className="rounded-md border border-red-200 px-4 py-2 text-sm text-red-700"
          >
            Delete
          </button>
        ) : null}
      </div>
    </form>
  );
}

export function HeadlinesManager({ rows }: { rows: HeadlineAdminRow[] }) {
  return (
    <div className="space-y-8">
      <HeadlineForm />
      {rows.map((row) => (
        <HeadlineForm key={row.id} row={row} />
      ))}
    </div>
  );
}

function HeadlineForm({ row }: { row?: HeadlineAdminRow }) {
  const [state, action] = useFormState(saveHeadlineAction, initial);
  const [, deleteAction] = useFormState(deleteHeadlineAction, initial);

  return (
    <form
      action={action}
      className="rounded-xl border border-line bg-paper-elevated p-4"
    >
      {row?.id ? <input type="hidden" name="id" value={row.id} /> : null}
      <p className="text-sm font-semibold text-ink">
        {row ? "Edit headline" : "New headline"}
      </p>
      {state.error ? (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="mt-2 text-sm text-emerald-700">{state.success}</p>
      ) : null}
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <label className="text-sm">
          Title
          <input
            name="title"
            defaultValue={row?.title}
            required
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="text-sm">
          Banner image URL
          <input
            name="banner_image_url"
            defaultValue={row?.bannerImageUrl ?? ""}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="md:col-span-2 text-sm">
          Short description
          <textarea
            name="short_description"
            defaultValue={row?.shortDescription}
            required
            rows={2}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="md:col-span-2 text-sm">
          Full description
          <textarea
            name="full_description"
            defaultValue={row?.fullDescription ?? ""}
            rows={3}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="text-sm">
          Publication status
          <select
            name="publication_status"
            defaultValue={row?.publicationStatus ?? "draft"}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="is_active"
            value="true"
            defaultChecked={row?.isActive ?? false}
          />
          Active visibility
        </label>
        <label className="text-sm">
          Starts at
          <input
            type="datetime-local"
            name="starts_at"
            defaultValue={toLocalInput(row?.startsAt)}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
        <label className="text-sm">
          Ends at
          <input
            type="datetime-local"
            name="ends_at"
            defaultValue={toLocalInput(row?.endsAt)}
            className="mt-1 w-full rounded-md border border-line px-3 py-2"
          />
        </label>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="submit"
          className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white"
        >
          Save
        </button>
        {row?.id ? (
          <button
            formAction={deleteAction}
            className="rounded-md border border-red-200 px-4 py-2 text-sm text-red-700"
          >
            Delete
          </button>
        ) : null}
      </div>
    </form>
  );
}

function toLocalInput(iso?: string | null) {
  if (!iso) {
    return "";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

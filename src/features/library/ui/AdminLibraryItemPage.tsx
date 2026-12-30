"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Trash2 } from "lucide-react";
import { relative } from "@/src/features/admin/ui/format";
import {
  useAdminCreateLibraryItem,
  useAdminDeleteLibraryItem,
  useAdminLibraryItem,
  useAdminUpdateLibraryItem,
} from "../hooks/useLibrary";
import {
  KIND_LABEL,
  type LibraryItem,
  type LibraryKind,
} from "../types/library";
import { LibraryStatusPill } from "./AdminLibraryPage";
import { EMPTY, LibraryEditor } from "./LibraryEditor";

const btn =
  "inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold ring-1 ring-line ring-inset text-ink hover:ring-ink/40 disabled:opacity-60";

function BackLink() {
  return (
    <Link
      href="/admin/library"
      className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink"
    >
      <ArrowLeft size={16} aria-hidden="true" />
      Library
    </Link>
  );
}

/** /admin/library/new?kind=hotel: type in a new library item. */
export function AdminLibraryNewPage() {
  const params = useSearchParams();
  const router = useRouter();
  const raw = params.get("kind");
  const kind: LibraryKind =
    raw === "service" || raw === "itinerary" ? raw : "hotel";
  const create = useAdminCreateLibraryItem();

  return (
    <div className="max-w-4xl">
      <BackLink />
      <p className="mt-4 text-xs font-semibold tracking-wide text-ink-soft uppercase">
        New {KIND_LABEL[kind].one.toLowerCase()}
      </p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">
        Add {KIND_LABEL[kind].one.toLowerCase()} to the library
      </h1>
      <p className="mt-1 text-sm text-ink-soft">
        Every agency can import it once it&apos;s saved.
      </p>
      <div className="mt-6">
        <LibraryEditor
          key={kind}
          kind={kind}
          initial={EMPTY[kind]}
          saving={create.isPending}
          error={create.error}
          submitLabel="Add to library"
          onSave={(data) =>
            create.mutate(
              { kind, data },
              {
                onSuccess: (item) =>
                  router.replace(`/admin/library/${item.id}`),
              },
            )
          }
        />
      </div>
    </div>
  );
}

/** /admin/library/[itemId]: edit, hide or remove a library item. */
export function AdminLibraryItemPage() {
  const { itemId } = useParams<{ itemId: string }>();
  const { data: item, isPending, error } = useAdminLibraryItem(itemId);

  return (
    <div className="max-w-4xl">
      <BackLink />
      {isPending ? (
        <div className="mt-6 h-40 animate-pulse rounded-2xl bg-mist/70" />
      ) : error ? (
        <p className="mt-6 text-sm text-red-700">
          Couldn&apos;t load: {error.message}
        </p>
      ) : (
        <ItemView item={item} />
      )}
    </div>
  );
}

function ItemView({ item }: { item: LibraryItem }) {
  const router = useRouter();
  const update = useAdminUpdateLibraryItem(item.id);
  const status = useAdminUpdateLibraryItem(item.id);
  const remove = useAdminDeleteLibraryItem();
  const [confirmRemove, setConfirmRemove] = useState(false);

  return (
    <>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-ink-soft uppercase">
            {KIND_LABEL[item.kind].one}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">
            {item.name}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
            <LibraryStatusPill status={item.status} />
            {item.summary}
            <span>· updated {relative(item.updatedAt)}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={status.isPending}
            onClick={() =>
              status.mutate({
                status: item.status === "published" ? "hidden" : "published",
              })
            }
            className={btn}
          >
            {item.status === "published" ? (
              <EyeOff size={15} aria-hidden="true" />
            ) : (
              <Eye size={15} aria-hidden="true" />
            )}
            {item.status === "published" ? "Hide" : "Publish"}
          </button>
          <button
            type="button"
            disabled={remove.isPending}
            onClick={() => setConfirmRemove(true)}
            className={`${btn} text-red-700`}
          >
            <Trash2 size={15} aria-hidden="true" />
            Remove
          </button>
        </div>
      </div>

      {item.status === "hidden" && (
        <p className="mt-4 rounded-xl bg-mist px-4 py-3 text-sm text-ink-soft">
          Hidden: agencies don&apos;t see it. Anything already imported stays in
          their lists.
        </p>
      )}
      {confirmRemove && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          <span>
            Remove {item.name} from the library? Agencies keep anything they
            already imported.
          </span>
          <span className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmRemove(false)}
              className="h-9 rounded-full px-4 font-semibold ring-1 ring-red-200 ring-inset"
            >
              Keep
            </button>
            <button
              type="button"
              disabled={remove.isPending}
              onClick={() =>
                remove.mutate(item.id, {
                  onSuccess: () => router.replace("/admin/library"),
                })
              }
              className="h-9 rounded-full bg-red-700 px-4 font-semibold text-white disabled:opacity-60"
            >
              Remove
            </button>
          </span>
        </div>
      )}
      {(status.error || remove.error) && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {(status.error ?? remove.error)!.message}
        </p>
      )}

      <div className="mt-6">
        <LibraryEditor
          // Starts again from what was saved once the saved item loads.
          key={item.updatedAt}
          kind={item.kind}
          initial={item.data}
          imageUrls={item.imageUrls}
          saving={update.isPending}
          error={update.error}
          saved={update.isSuccess}
          submitLabel="Save changes"
          onSave={(data) => update.mutate({ data })}
        />
      </div>
    </>
  );
}

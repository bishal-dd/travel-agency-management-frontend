"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BedDouble,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { Field, inputCls } from "@/src/features/shared/components/FormBits";
import { relative } from "@/src/features/admin/ui/format";
import {
  useAdminDeleteLibraryItem,
  useAdminLibraryItem,
  useAdminRefreshLibraryItem,
  useAdminUpdateLibraryItem,
} from "../hooks/useLibrary";
import {
  KIND_LABEL,
  type LibraryHotelData,
  type LibraryItem,
  type LibraryItineraryData,
} from "../types/library";
import { LibraryStatusPill } from "./AdminLibraryPage";

const btn =
  "inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold ring-1 ring-line ring-inset text-ink hover:ring-ink/40 disabled:opacity-60";

export function AdminLibraryItemPage() {
  const { itemId } = useParams<{ itemId: string }>();
  const { data: item, isPending, error } = useAdminLibraryItem(itemId);

  return (
    <div className="max-w-4xl">
      <Link
        href="/admin/library"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Library
      </Link>
      {isPending ? (
        <div className="mt-6 h-40 animate-pulse rounded-2xl bg-mist/70" />
      ) : error ? (
        <p className="mt-6 text-sm text-red-700">
          Couldn&apos;t load: {error.message}
        </p>
      ) : (
        <ItemView key={item.updatedAt} item={item} />
      )}
    </div>
  );
}

function ItemView({ item }: { item: LibraryItem }) {
  const router = useRouter();
  const update = useAdminUpdateLibraryItem(item.id);
  const refresh = useAdminRefreshLibraryItem(item.id);
  const remove = useAdminDeleteLibraryItem();
  const [confirmRemove, setConfirmRemove] = useState(false);
  const busy = update.isPending || refresh.isPending || remove.isPending;
  const failure = update.error ?? refresh.error ?? remove.error;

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
            disabled={busy}
            onClick={() =>
              update.mutate({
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
          {item.sourceId && (
            <button
              type="button"
              disabled={busy}
              onClick={() => refresh.mutate()}
              className={btn}
              title="Copy it again from the agency it came from"
            >
              {refresh.isPending ? (
                <Loader2
                  size={15}
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <RefreshCw size={15} aria-hidden="true" />
              )}
              Update from agency
            </button>
          )}
          <button
            type="button"
            disabled={busy}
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
      {failure && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {failure.message}
        </p>
      )}

      <EditForm item={item} />

      {item.kind === "hotel" && (
        <HotelDetails data={item.data as LibraryHotelData} />
      )}
      {item.kind === "itinerary" && <ItineraryDetails item={item} />}
    </>
  );
}

// ---------- edit the record's own fields ----------

type FieldDef = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "number" | "list";
  hint?: string;
};

const FIELDS: Record<LibraryItem["kind"], FieldDef[]> = {
  hotel: [
    { key: "name", label: "Name" },
    { key: "city", label: "Town" },
    { key: "address", label: "Address" },
    { key: "country", label: "Country" },
    { key: "starRating", label: "Stars", type: "number" },
    { key: "contactNumber", label: "Phone" },
    { key: "email", label: "Email" },
    { key: "website", label: "Website" },
    { key: "description", label: "Description", type: "textarea" },
  ],
  service: [
    { key: "name", label: "Name" },
    { key: "category", label: "Category" },
    { key: "durationMinutes", label: "Duration (minutes)", type: "number" },
    { key: "description", label: "Description", type: "textarea" },
  ],
  itinerary: [
    { key: "name", label: "Name" },
    { key: "category", label: "Category" },
    {
      key: "destinations",
      label: "Destinations",
      type: "list",
      hint: "Separate with commas.",
    },
    { key: "description", label: "Description", type: "textarea" },
    {
      key: "inclusions",
      label: "Included",
      type: "list",
      hint: "One per line.",
    },
    {
      key: "exclusions",
      label: "Not included",
      type: "list",
      hint: "One per line.",
    },
  ],
};

function toText(value: unknown, def: FieldDef) {
  if (value == null) return "";
  if (Array.isArray(value))
    return value.join(def.key === "destinations" ? ", " : "\n");
  return String(value);
}

function fromText(text: string, def: FieldDef) {
  const t = text.trim();
  if (def.type === "number") return t ? Number(t) : null;
  if (def.type === "list")
    return t
      .split(def.key === "destinations" ? "," : "\n")
      .map((s) => s.trim())
      .filter(Boolean);
  if (
    def.key === "description" ||
    !["name", "city", "address", "category", "country"].includes(def.key)
  )
    return t || null;
  return t;
}

function EditForm({ item }: { item: LibraryItem }) {
  const defs = FIELDS[item.kind];
  const data = item.data as unknown as Record<string, unknown>;
  const [values, setValues] = useState(() =>
    Object.fromEntries(defs.map((d) => [d.key, toText(data[d.key], d)])),
  );
  const update = useAdminUpdateLibraryItem(item.id);
  const changed = defs.some((d) => values[d.key] !== toText(data[d.key], d));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        update.mutate({
          fields: Object.fromEntries(
            defs.map((d) => [d.key, fromText(values[d.key] ?? "", d)]),
          ),
        });
      }}
      className="mt-6 rounded-2xl border border-line bg-white"
    >
      <div className="border-b border-line px-5 py-4">
        <h2 className="font-semibold text-ink">Details</h2>
        <p className="mt-0.5 text-sm text-ink-soft">
          {item.kind === "service"
            ? "What agencies get. They set their own price after importing."
            : item.kind === "hotel"
              ? "What agencies get. Rooms come from the agency it was added from; agencies set their own rates."
              : "What agencies get. Days, hotels and photos come from the agency it was added from: change them there, then Update from agency."}
        </p>
      </div>
      <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">
        {defs.map((d) => (
          <Field
            key={d.key}
            label={d.label}
            htmlFor={`lib-${d.key}`}
            hint={d.hint}
            className={
              d.type === "textarea" ||
              (d.type === "list" && d.key !== "destinations")
                ? "sm:col-span-2"
                : ""
            }
          >
            {d.type === "textarea" ||
            (d.type === "list" && d.key !== "destinations") ? (
              <textarea
                id={`lib-${d.key}`}
                value={values[d.key]}
                onChange={(e) =>
                  setValues((v) => ({ ...v, [d.key]: e.target.value }))
                }
                rows={d.type === "textarea" ? 5 : 4}
                className={`${inputCls} h-auto py-2 leading-relaxed`}
              />
            ) : (
              <input
                id={`lib-${d.key}`}
                inputMode={d.type === "number" ? "numeric" : undefined}
                value={values[d.key]}
                onChange={(e) =>
                  setValues((v) => ({ ...v, [d.key]: e.target.value }))
                }
                className={inputCls}
              />
            )}
          </Field>
        ))}
      </div>
      <div className="flex items-center justify-end gap-3 border-t border-line px-5 py-3">
        {update.error && (
          <p className="mr-auto text-sm text-red-700">{update.error.message}</p>
        )}
        {update.isSuccess && !changed && (
          <p className="mr-auto text-sm text-emerald-700">Saved.</p>
        )}
        <button
          type="submit"
          disabled={!changed || update.isPending}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-lagoon-deep disabled:opacity-40"
        >
          {update.isPending && (
            <Loader2 size={15} className="animate-spin" aria-hidden="true" />
          )}
          Save
        </button>
      </div>
    </form>
  );
}

// ---------- read-only parts ----------

function HotelDetails({ data }: { data: LibraryHotelData }) {
  return (
    <section className="mt-6 rounded-2xl border border-line bg-white px-5 py-4">
      <h2 className="font-semibold text-ink">Rooms · {data.rooms.length}</h2>
      {data.rooms.length ? (
        <ul className="mt-3 divide-y divide-line">
          {data.rooms.map((r) => (
            <li key={r.name} className="flex items-center gap-3 py-2.5 text-sm">
              <BedDouble
                size={16}
                className="text-ink-soft"
                aria-hidden="true"
              />
              <span className="font-medium text-ink">{r.name}</span>
              <span className="text-ink-soft">
                {r.roomType} · up to {r.maxAdults} adult
                {r.maxAdults === 1 ? "" : "s"}
                {r.maxChildren ? `, ${r.maxChildren} children` : ""}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-ink-soft">No rooms.</p>
      )}
      {!!data.amenities.length && (
        <>
          <h2 className="mt-5 font-semibold text-ink">Amenities</h2>
          <p className="mt-2 text-sm text-ink">
            {data.amenities.map((a) => a.name).join(" · ")}
          </p>
        </>
      )}
    </section>
  );
}

function ItineraryDetails({ item }: { item: LibraryItem }) {
  const data = item.data as LibraryItineraryData;
  const name = (id: string) => item.linked[id]?.name ?? "Removed from library";
  return (
    <section className="mt-6 rounded-2xl border border-line bg-white px-5 py-4">
      <h2 className="font-semibold text-ink">Days · {data.days.length}</h2>
      <ol className="mt-3 space-y-4">
        {data.days.map((d, i) => (
          <li key={i} className="border-l-2 border-line pl-4">
            <p className="text-xs font-semibold tracking-wide text-ink-soft uppercase">
              Day {i + 1}
            </p>
            <p className="font-semibold text-ink">{d.title}</p>
            {(d.overnightLocation || d.destination) && (
              <p className="mt-0.5 flex items-center gap-1 text-sm text-ink-soft">
                <MapPin size={13} aria-hidden="true" />
                {d.overnightLocation || d.destination}
              </p>
            )}
            <p className="mt-1 text-sm text-ink-soft">
              {[
                d.hotelItemId ? `Hotel: ${name(d.hotelItemId)}` : null,
                d.services.length
                  ? `Services: ${d.services.map((s) => `${name(s.itemId)}${s.quantity > 1 ? ` × ${s.quantity}` : ""}`).join(", ")}`
                  : null,
                d.meals.length ? `Meals: ${d.meals.join(", ")}` : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {!!d.images.length && (
              <div className="mt-2 flex gap-2">
                {d.images.map((file) =>
                  item.imageUrls?.[file] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={file}
                      src={item.imageUrls[file]}
                      alt=""
                      className="h-16 w-24 rounded-lg object-cover"
                    />
                  ) : null,
                )}
              </div>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BedDouble,
  Check,
  CheckCircle2,
  Library,
  Loader2,
  Map,
  Search,
  Ticket,
} from "lucide-react";
import { useImportFromLibrary, useLibrary } from "../hooks/useLibrary";
import {
  KIND_LABEL,
  type AgencyLibraryRow,
  type ImportResult,
  type LibraryKind,
} from "../types/library";

const ICON = { hotel: BedDouble, service: Ticket, itinerary: Map };
const ORDER: LibraryKind[] = ["itinerary", "hotel", "service"];

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

/**
 * Pick library items and import copies into the agency. Used in the
 * "Import from library" dialog (one kind: the page it's on) and in
 * onboarding (all kinds, with tabs).
 */
export function LibraryPicker({
  initialKind = "itinerary",
  only,
  onCancel,
  cancelLabel = "Cancel",
  onDone,
  doneLabel = "Done",
}: {
  initialKind?: LibraryKind;
  /** Show just this kind, with no tabs. */
  only?: LibraryKind;
  onCancel: () => void;
  cancelLabel?: string;
  onDone: () => void;
  doneLabel?: string;
}) {
  const [chosenKind, setKind] = useState<LibraryKind>(initialKind);
  const kind = only ?? chosenKind;
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setSearch(input.trim()), 300);
    return () => clearTimeout(t);
  }, [input]);
  // Every item (for counts and what an itinerary brings), then filtered here.
  const all = useLibrary({});
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const importer = useImportFromLibrary();

  const byId = useMemo(
    () => new globalThis.Map((all.data ?? []).map((i) => [i.id, i])),
    [all.data],
  );
  const rows = (all.data ?? []).filter(
    (i) =>
      i.kind === kind &&
      (!search || i.name.toLowerCase().includes(search.toLowerCase())),
  );
  const counts = Object.fromEntries(
    ORDER.map((k) => [
      k,
      (all.data ?? []).filter((i) => i.kind === k && !i.imported).length,
    ]),
  ) as Record<LibraryKind, number>;

  /** What an itinerary brings along that the agency doesn't have yet. */
  const bringsAlong = (row: AgencyLibraryRow) =>
    (row.uses ?? [])
      .map((id) => byId.get(id))
      .filter((u): u is AgencyLibraryRow => !!u && !u.imported);

  const toggle = (id: string) =>
    setPicked((p) => {
      const next = new Set(p);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  if (importer.data)
    return (
      <ImportDone
        result={importer.data}
        onDone={onDone}
        doneLabel={doneLabel}
      />
    );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="space-y-3 border-b border-line px-6 py-4">
        {!only && (
          <div
            className="flex gap-1 overflow-x-auto rounded-full bg-mist p-1"
            role="group"
            aria-label="Show"
          >
            {ORDER.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                aria-pressed={kind === k}
                className={`h-9 flex-1 shrink-0 rounded-full px-3.5 text-sm font-medium whitespace-nowrap ${
                  kind === k
                    ? "bg-white text-ink shadow-sm"
                    : "text-ink-soft hover:text-ink"
                }`}
              >
                {KIND_LABEL[k].many}
                {counts[k] > 0 && (
                  <span className="ml-1.5 text-xs text-ink-soft tabular-nums">
                    {counts[k]}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
        <div className="relative">
          <Search
            size={16}
            className="absolute top-1/2 left-3 -translate-y-1/2 text-ink-soft"
            aria-hidden="true"
          />
          <input
            type="search"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Search ${KIND_LABEL[kind].many.toLowerCase()}`}
            aria-label={`Search ${KIND_LABEL[kind].many.toLowerCase()}`}
            className="h-10 w-full rounded-lg border border-line bg-white pr-3 pl-9 text-sm text-ink outline-none placeholder:text-ink-soft/70 focus:border-lagoon-deep focus:ring-2 focus:ring-lagoon-deep/20"
          />
        </div>
      </div>

      <div className="min-h-[12rem] flex-1 overflow-y-auto px-6 py-3">
        {all.isPending ? (
          <div className="space-y-2" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-14 animate-pulse rounded-xl bg-mist/70"
              />
            ))}
          </div>
        ) : all.error ? (
          <p className="py-6 text-sm text-red-700">
            Couldn&apos;t load the library: {all.error.message}
          </p>
        ) : !rows.length ? (
          <div className="py-10 text-center">
            <Library className="mx-auto text-ink-soft" aria-hidden="true" />
            <p className="mt-2 text-sm text-ink-soft">
              {search
                ? "Nothing matches."
                : `No ${KIND_LABEL[kind].many.toLowerCase()} in the library yet.`}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((row) => {
              const Icon = ICON[row.kind];
              const extra = row.kind === "itinerary" ? bringsAlong(row) : [];
              const on = picked.has(row.id);
              return (
                <li key={row.id}>
                  <label
                    className={`flex gap-3 py-3 ${row.imported ? "opacity-60" : "cursor-pointer"}`}
                  >
                    <input
                      type="checkbox"
                      checked={on || row.imported}
                      disabled={row.imported || importer.isPending}
                      onChange={() => toggle(row.id)}
                      className="mt-1 size-4 shrink-0 accent-[var(--color-ink)]"
                    />
                    <Icon
                      size={18}
                      className="mt-0.5 shrink-0 text-ink-soft"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate font-medium text-ink">
                          {row.name}
                        </span>
                        {row.imported && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                            <Check size={12} aria-hidden="true" /> Imported
                          </span>
                        )}
                      </span>
                      {row.summary && (
                        <span className="block truncate text-xs text-ink-soft">
                          {row.summary}
                        </span>
                      )}
                      {row.description && (
                        <span className="mt-0.5 line-clamp-2 block text-xs text-ink-soft">
                          {row.description}
                        </span>
                      )}
                      {!row.imported && extra.length > 0 && (
                        <span className="mt-1 block text-xs text-lagoon-deep">
                          Also brings{" "}
                          {[
                            plural(
                              extra.filter((e) => e.kind === "hotel").length,
                              "hotel",
                              "hotels",
                            ),
                            plural(
                              extra.filter((e) => e.kind === "service").length,
                              "service",
                              "services",
                            ),
                          ]
                            .filter((t) => !t.startsWith("0 "))
                            .join(" and ")}
                        </span>
                      )}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {importer.error && (
        <p
          role="alert"
          className="mx-6 mb-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {importer.error.message}
        </p>
      )}
      <div className="flex items-center gap-2 border-t border-line px-6 py-4">
        <p className="mr-auto text-xs text-ink-soft">
          Copies are yours to edit, prices included.
        </p>
        <button
          type="button"
          onClick={onCancel}
          disabled={importer.isPending}
          className="inline-flex h-10 items-center rounded-full px-5 text-sm font-semibold whitespace-nowrap text-ink ring-1 ring-line ring-inset hover:ring-ink/40 disabled:opacity-50"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          disabled={!picked.size || importer.isPending}
          onClick={() => importer.mutate([...picked])}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold whitespace-nowrap text-white hover:bg-lagoon-deep disabled:opacity-40"
        >
          {importer.isPending && (
            <Loader2 size={15} className="animate-spin" aria-hidden="true" />
          )}
          {importer.isPending
            ? "Importing…"
            : picked.size
              ? `Import ${picked.size}`
              : "Import"}
        </button>
      </div>
    </div>
  );
}

function ImportDone({
  result,
  onDone,
  doneLabel,
}: {
  result: ImportResult;
  onDone: () => void;
  doneLabel: string;
}) {
  const made = [
    result.itineraries &&
      plural(result.itineraries, "itinerary", "itineraries"),
    result.hotels && plural(result.hotels, "hotel", "hotels"),
    result.services && plural(result.services, "service", "services"),
  ].filter(Boolean);
  const hotels = result.needsRates.filter((n) => n.kind === "hotel");
  const services = result.needsRates.filter((n) => n.kind === "service");
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <CheckCircle2
          className="text-emerald-600"
          size={28}
          aria-hidden="true"
        />
        <p className="mt-3 font-semibold text-ink">
          {made.length
            ? `Imported ${made.join(", ")}.`
            : "Nothing new to import."}
        </p>
        {result.reused > 0 && (
          <p className="mt-1 text-sm text-ink-soft">
            {plural(result.reused, "item was", "items were")} already in your
            lists, so we used those instead of making copies.
          </p>
        )}
        {result.priced.length > 0 && (
          <div
            role="note"
            className="mt-5 rounded-xl bg-lagoon-tint px-4 py-3 text-sm text-ink"
          >
            <p className="font-semibold">Prices can be changed</p>
            <p className="mt-0.5 text-ink-soft">
              These came with suggested prices and costs from the library.
              They&apos;re your copies now: change them to match your own rates
              any time.
            </p>
            <ul className="mt-2 space-y-1">
              {result.priced
                .filter((p) => p.kind === "hotel")
                .map((h) => (
                  <li key={h.id}>
                    <Link
                      href={`/dashboard/hotels/${h.id}`}
                      className="font-medium text-lagoon-deep underline"
                    >
                      {h.name}
                    </Link>{" "}
                    · room rates
                  </li>
                ))}
              {result.priced.some((p) => p.kind === "service") && (
                <li>
                  <Link
                    href="/dashboard/services"
                    className="font-medium text-lagoon-deep underline"
                  >
                    {result.priced
                      .filter((p) => p.kind === "service")
                      .map((p) => p.name)
                      .join(", ")}
                  </Link>{" "}
                  · service prices
                </li>
              )}
            </ul>
          </div>
        )}
        {result.needsRates.length > 0 && (
          <div className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <p className="font-semibold">Set your rates</p>
            <p className="mt-0.5">
              These came without prices, so bookings can&apos;t price them until
              you add yours.
            </p>
            <ul className="mt-2 space-y-1">
              {hotels.map((h) => (
                <li key={h.id}>
                  <Link
                    href={`/dashboard/hotels/${h.id}`}
                    className="font-medium underline"
                  >
                    {h.name}
                  </Link>{" "}
                  · room rates
                </li>
              ))}
              {services.length > 0 && (
                <li>
                  <Link
                    href="/dashboard/services"
                    className="font-medium underline"
                  >
                    {services.map((s) => s.name).join(", ")}
                  </Link>{" "}
                  · service price
                </li>
              )}
            </ul>
          </div>
        )}
      </div>
      <div className="flex justify-end border-t border-line px-6 py-4">
        <button
          type="button"
          onClick={onDone}
          className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-lagoon-deep"
        >
          {doneLabel}
        </button>
      </div>
    </div>
  );
}

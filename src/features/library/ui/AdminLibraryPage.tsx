"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Loader2, Plus, RefreshCw, Search } from "lucide-react";
import { Modal } from "@/src/features/hotel/ui/Modal";
import { PageHeader } from "@/src/features/admin/ui/AdminShell";
import { relative } from "@/src/features/admin/ui/format";
import { useAdminAgencies } from "@/src/features/admin/hooks/useAdmin";
import {
  useAdminAgencySources,
  useAdminLibrary,
  useAdminPublish,
} from "../hooks/useLibrary";
import {
  KIND_LABEL,
  type LibraryKind,
  type SourceRecord,
} from "../types/library";

const FILTERS: { value: LibraryKind | ""; label: string }[] = [
  { value: "", label: "All" },
  { value: "hotel", label: "Hotels" },
  { value: "service", label: "Services" },
  { value: "itinerary", label: "Itineraries" },
];

const searchCls =
  "h-11 w-full rounded-xl border border-line bg-white pr-4 pl-10 text-sm text-ink outline-none placeholder:text-ink-soft focus:border-lagoon-deep focus:ring-2 focus:ring-lagoon-deep/20";

function useDebounced(value: string, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value.trim()), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function LibraryStatusPill({ status }: { status: string }) {
  return status === "published" ? (
    <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
      Published
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full bg-mist px-2.5 py-0.5 text-xs font-semibold text-ink-soft">
      Hidden
    </span>
  );
}

export function AdminLibraryPage() {
  const router = useRouter();
  const [kind, setKind] = useState<LibraryKind | "">("");
  const [input, setInput] = useState("");
  const search = useDebounced(input);
  const [adding, setAdding] = useState(false);
  const { data, isPending, error, isPlaceholderData } = useAdminLibrary({
    kind: kind || undefined,
    search: search || undefined,
  });

  return (
    <div>
      <PageHeader
        title="Library"
        description="Hotels, services and itineraries every agency can import. Rates and costs are never copied: each agency sets its own."
        actions={
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-lagoon-deep"
          >
            <Plus size={16} aria-hidden="true" />
            Add from an agency
          </button>
        }
      />

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1 sm:max-w-md">
          <Search
            size={16}
            className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-soft"
            aria-hidden="true"
          />
          <input
            type="search"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search the library"
            aria-label="Search the library"
            className={searchCls}
          />
        </div>
        <div
          className="flex gap-1 overflow-x-auto rounded-full bg-mist p-1"
          role="group"
          aria-label="Kind"
        >
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setKind(f.value)}
              aria-pressed={kind === f.value}
              className={`h-9 shrink-0 rounded-full px-3.5 text-sm font-medium ${
                kind === f.value
                  ? "bg-white text-ink shadow-sm"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className={`mt-4 overflow-hidden rounded-2xl border border-line bg-white ${isPlaceholderData ? "opacity-60" : ""}`}
      >
        {isPending ? (
          <div className="space-y-2 p-4" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded-xl bg-mist/70"
              />
            ))}
          </div>
        ) : error ? (
          <p className="p-5 text-sm text-red-700">
            Couldn&apos;t load: {error.message}
          </p>
        ) : !data.length ? (
          <div className="p-10 text-center">
            <p className="font-semibold text-ink">
              {search || kind ? "Nothing matches." : "The library is empty."}
            </p>
            {!search && !kind && (
              <p className="mt-1 text-sm text-ink-soft">
                Add hotels, services and itineraries from an agency, such as
                your demo agency.
              </p>
            )}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-line bg-mist/40 text-left text-xs text-ink-soft">
              <tr>
                <th className="w-[40%] px-5 py-3 font-medium">Name</th>
                <th className="px-3 py-3 font-medium">Kind</th>
                <th className="hidden px-3 py-3 font-medium md:table-cell">
                  From
                </th>
                <th className="hidden px-3 py-3 text-right font-medium sm:table-cell">
                  Imported by
                </th>
                <th className="px-5 py-3 text-right font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.map((item) => (
                <tr
                  key={item.id}
                  onClick={(e) => {
                    if ((e.target as HTMLElement).closest("a")) return;
                    router.push(`/admin/library/${item.id}`);
                  }}
                  className="group cursor-pointer transition-colors hover:bg-zinc-100/70"
                >
                  <td className="max-w-0 px-5 py-3">
                    <Link
                      href={`/admin/library/${item.id}`}
                      className="block truncate font-medium text-ink group-hover:underline focus-visible:underline"
                    >
                      {item.name}
                    </Link>
                    <span className="block truncate text-xs text-ink-soft">
                      {item.summary || "—"}
                    </span>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-ink">
                    {KIND_LABEL[item.kind].one}
                  </td>
                  <td className="hidden max-w-0 truncate px-3 py-3 text-ink-soft md:table-cell">
                    {item.sourceName ?? "Deleted agency"}
                    <span className="block text-xs">
                      Updated {relative(item.updatedAt)}
                    </span>
                  </td>
                  <td className="hidden px-3 py-3 text-right text-ink tabular-nums sm:table-cell">
                    {item.imports} {item.imports === 1 ? "agency" : "agencies"}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <LibraryStatusPill status={item.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title="Add from an agency"
        description="Pick an agency, then add its hotels, services or itineraries. An itinerary brings its hotels, services and day photos along."
      >
        {adding && <AddFromAgency />}
      </Modal>
    </div>
  );
}

function AddFromAgency() {
  const [input, setInput] = useState("");
  const search = useDebounced(input);
  const [agencyId, setAgencyId] = useState<string | null>(null);
  const agencies = useAdminAgencies({ search, status: "", page: 1 });
  const sources = useAdminAgencySources(agencyId);

  if (agencyId)
    return (
      <div className="flex min-h-0 flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-line px-6 py-3">
          <p className="min-w-0 truncate text-sm font-semibold text-ink">
            {sources.data?.agency.name ?? "Loading…"}
          </p>
          <button
            type="button"
            onClick={() => setAgencyId(null)}
            className="shrink-0 text-sm font-medium text-lagoon-deep hover:underline"
          >
            Change agency
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {sources.isPending ? (
            <Loader2 className="mx-auto animate-spin text-ink-soft" />
          ) : sources.error ? (
            <p className="text-sm text-red-700">{sources.error.message}</p>
          ) : (
            <div className="space-y-6">
              <SourceSection
                kind="itinerary"
                agencyId={agencyId}
                rows={sources.data.itineraries}
              />
              <SourceSection
                kind="hotel"
                agencyId={agencyId}
                rows={sources.data.hotels}
              />
              <SourceSection
                kind="service"
                agencyId={agencyId}
                rows={sources.data.services}
              />
            </div>
          )}
        </div>
      </div>
    );

  return (
    <div className="flex min-h-0 flex-col px-6 py-4">
      <div className="relative">
        <Search
          size={16}
          className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-soft"
          aria-hidden="true"
        />
        <input
          type="search"
          autoFocus
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Find an agency"
          aria-label="Find an agency"
          className={searchCls}
        />
      </div>
      <ul className="mt-3 max-h-[50dvh] divide-y divide-line overflow-y-auto">
        {agencies.isPending ? (
          <li className="py-6 text-center">
            <Loader2 className="mx-auto animate-spin text-ink-soft" />
          </li>
        ) : !agencies.data?.data.length ? (
          <li className="py-6 text-center text-sm text-ink-soft">
            No agencies match.
          </li>
        ) : (
          agencies.data.data.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => setAgencyId(a.id)}
                className="flex w-full items-center justify-between gap-3 px-2 py-3 text-left hover:bg-mist/60"
              >
                <span className="min-w-0 truncate font-medium text-ink">
                  {a.name}
                </span>
                <span className="shrink-0 text-xs text-ink-soft">
                  {a.owners ?? ""}
                </span>
              </button>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}

function SourceSection({
  kind,
  agencyId,
  rows,
}: {
  kind: LibraryKind;
  agencyId: string;
  rows: SourceRecord[];
}) {
  return (
    <section>
      <h3 className="text-xs font-semibold tracking-wide text-ink-soft uppercase">
        {KIND_LABEL[kind].many} · {rows.length}
      </h3>
      {!rows.length ? (
        <p className="mt-2 text-sm text-ink-soft">None.</p>
      ) : (
        <ul className="mt-2 divide-y divide-line rounded-xl border border-line">
          {rows.map((r) => (
            <SourceRow key={r.id} kind={kind} agencyId={agencyId} row={r} />
          ))}
        </ul>
      )}
    </section>
  );
}

function SourceRow({
  kind,
  agencyId,
  row,
}: {
  kind: LibraryKind;
  agencyId: string;
  row: SourceRecord;
}) {
  const publish = useAdminPublish();
  const inLibrary = !!row.libraryItemId;
  return (
    <li className="flex items-center justify-between gap-3 px-3 py-2.5">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-ink">{row.name}</p>
        <p className="truncate text-xs text-ink-soft">
          {row.detail || "—"}
          {inLibrary && " · in the library"}
        </p>
        {publish.error && (
          <p className="text-xs text-red-700">{publish.error.message}</p>
        )}
      </div>
      <button
        type="button"
        disabled={publish.isPending}
        onClick={() =>
          publish.mutate({ organizationId: agencyId, kind, id: row.id })
        }
        className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold disabled:opacity-60 ${
          inLibrary
            ? "text-ink ring-1 ring-line ring-inset hover:ring-ink/40"
            : "bg-ink text-white hover:bg-lagoon-deep"
        }`}
      >
        {publish.isPending ? (
          <Loader2 size={14} className="animate-spin" aria-hidden="true" />
        ) : publish.isSuccess ? (
          <Check size={14} aria-hidden="true" />
        ) : inLibrary ? (
          <RefreshCw size={14} aria-hidden="true" />
        ) : (
          <Plus size={14} aria-hidden="true" />
        )}
        {inLibrary ? "Update" : "Add"}
      </button>
    </li>
  );
}

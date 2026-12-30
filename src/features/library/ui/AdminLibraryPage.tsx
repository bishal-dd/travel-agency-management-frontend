"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { PageHeader } from "@/src/features/admin/ui/AdminShell";
import { relative } from "@/src/features/admin/ui/format";
import { useAdminLibrary } from "../hooks/useLibrary";
import { KIND_LABEL, type LibraryKind } from "../types/library";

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
  const { data, isPending, error, isPlaceholderData } = useAdminLibrary({
    kind: kind || undefined,
    search: search || undefined,
  });

  return (
    <div>
      <PageHeader
        title="Library"
        description="Hotels, services and itineraries every agency can import, prices included. Each agency can change its copy."
        actions={
          <div className="flex flex-wrap gap-2">
            {(["hotel", "service", "itinerary"] as const).map((k) => (
              <Link
                key={k}
                href={`/admin/library/new?kind=${k}`}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-lagoon-deep"
              >
                <Plus size={16} aria-hidden="true" />
                New {KIND_LABEL[k].one.toLowerCase()}
              </Link>
            ))}
          </div>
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
                Add hotels and services first, then itineraries that use them.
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
                  Updated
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
                    {relative(item.updatedAt)}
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
    </div>
  );
}

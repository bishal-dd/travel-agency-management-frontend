"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useAdminAgencies } from "../hooks/useAdmin";
import type { AgencyStatus } from "../types/admin";
import { PageHeader, StatusPill } from "./AdminShell";
import { fmtDate, relative } from "./format";

const FILTERS: { value: AgencyStatus | ""; label: string }[] = [
  { value: "", label: "All" },
  { value: "trialing", label: "Trial" },
  { value: "active", label: "Paid" },
  { value: "grace", label: "Grace days" },
  { value: "expired", label: "Read-only" },
];

function untilText(a: {
  status: AgencyStatus;
  free: boolean;
  trialEndsAt: string | null;
  paidUntil: string | null;
}) {
  if (a.free) return "No end date";
  if (a.status === "trialing") return `Trial ends ${fmtDate(a.trialEndsAt)}`;
  if (a.paidUntil) return `Paid until ${fmtDate(a.paidUntil)}`;
  return `Trial ended ${fmtDate(a.trialEndsAt)}`;
}

export function AgenciesPage() {
  const params = useSearchParams();
  const router = useRouter();
  const status = (params.get("status") ?? "") as AgencyStatus | "";
  const urlSearch = params.get("search") ?? "";
  const [input, setInput] = useState(urlSearch);
  // The top bar search changes ?search= while this page is open: follow it.
  const [seenSearch, setSeenSearch] = useState(urlSearch);
  if (urlSearch !== seenSearch) {
    setSeenSearch(urlSearch);
    setInput(urlSearch);
  }
  const [search, setSearch] = useState(input);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(input.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [input]);

  const { data, isPending, error, isPlaceholderData } = useAdminAgencies({
    search,
    status,
    page,
  });
  const setStatus = (s: string) => {
    setPage(1);
    router.replace(s ? `/admin/agencies?status=${s}` : "/admin/agencies");
  };

  return (
    <div>
      <PageHeader
        title="Agencies"
        description="Search by agency name, owner email, or the agency ID from a WhatsApp message."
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
            placeholder="Agency, email or ID"
            aria-label="Search agencies"
            className="h-11 w-full rounded-xl border border-line bg-white pr-4 pl-10 text-sm text-ink outline-none placeholder:text-ink-soft focus:border-lagoon-deep focus:ring-2 focus:ring-lagoon-deep/20"
          />
        </div>
        <div
          className="flex gap-1 overflow-x-auto rounded-full bg-mist p-1"
          role="group"
          aria-label="Status"
        >
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatus(f.value)}
              aria-pressed={status === f.value}
              className={`h-9 shrink-0 rounded-full px-3.5 text-sm font-medium ${
                status === f.value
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
            {[0, 1, 2, 3, 4].map((i) => (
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
        ) : !data.data.length ? (
          <p className="p-8 text-center text-sm text-ink-soft">
            No agencies match.
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-line bg-mist/40 text-left text-xs text-ink-soft">
              <tr>
                <th className="w-[34%] px-5 py-3 font-medium">Agency</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="hidden px-3 py-3 font-medium md:table-cell">
                  Plan
                </th>
                <th className="hidden px-3 py-3 text-right font-medium lg:table-cell">
                  Bookings
                </th>
                <th className="hidden px-5 py-3 text-right font-medium sm:table-cell">
                  Last active
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.data.map((a) => (
                <tr
                  key={a.id}
                  // The whole row opens the agency; the name link keeps it
                  // reachable by keyboard and screen readers.
                  onClick={(e) => {
                    if ((e.target as HTMLElement).closest("a")) return;
                    router.push(`/admin/agencies/${a.id}`);
                  }}
                  className="group cursor-pointer transition-colors hover:bg-zinc-100/70"
                >
                  <td className="max-w-0 px-5 py-3">
                    <Link
                      href={`/admin/agencies/${a.id}`}
                      className="block truncate font-medium text-ink group-hover:underline focus-visible:underline"
                    >
                      {a.name}
                    </Link>
                    <span className="block truncate text-xs text-ink-soft">
                      {a.owners ?? "No owner"} · {a.members} member
                      {a.members === 1 ? "" : "s"}
                    </span>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <StatusPill status={a.status} free={a.free} />
                  </td>
                  <td className="hidden px-3 py-3 whitespace-nowrap text-ink md:table-cell">
                    {untilText(a)}
                    {a.plan && !a.free && (
                      <span className="block text-xs text-ink-soft capitalize">
                        {a.plan}
                      </span>
                    )}
                  </td>
                  <td className="hidden px-3 py-3 text-right text-ink tabular-nums lg:table-cell">
                    {a.bookings}
                  </td>
                  <td className="hidden px-5 py-3 text-right whitespace-nowrap text-ink-soft sm:table-cell">
                    {relative(a.lastActiveAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {data && data.pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-end gap-2 text-sm text-ink-soft">
          Page {data.pagination.page} of {data.pagination.totalPages}
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            aria-label="Previous page"
            className="grid size-9 place-items-center rounded-full ring-1 ring-line hover:ring-ink/40 disabled:opacity-40"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            disabled={page >= data.pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            aria-label="Next page"
            className="grid size-9 place-items-center rounded-full ring-1 ring-line hover:ring-ink/40 disabled:opacity-40"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}

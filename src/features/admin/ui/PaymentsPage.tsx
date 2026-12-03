"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { useAdminPayments } from "../hooks/useAdmin";
import { PageHeader } from "./AdminShell";
import { Pager, TableSkeleton } from "./Pager";
import { fmtDate, fmtMoney } from "./format";

export function PaymentsPage() {
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(input.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [input]);

  const { data, isPending, error, isPlaceholderData } = useAdminPayments({
    search,
    page,
  });
  const cur = data?.summary.currency;

  return (
    <div>
      <PageHeader
        title="Payments"
        description="Every plan payment you've recorded, newest first. Record new ones from the agency's page."
      />

      <dl className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          ["This year", data ? fmtMoney(data.summary.thisYear, cur) : "…"],
          [
            search ? "Matching total" : "All time",
            data ? fmtMoney(data.summary.amount, cur) : "…",
          ],
          [
            search ? "Matching payments" : "Payments",
            data ? data.pagination.total.toLocaleString("en-IN") : "…",
          ],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-2xl border border-line bg-white p-5"
          >
            <dt className="text-sm text-ink-soft">{label}</dt>
            <dd className="mt-1 text-2xl font-bold tracking-tight text-ink tabular-nums">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="relative mt-6 sm:max-w-md">
        <Search
          size={16}
          className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-soft"
          aria-hidden="true"
        />
        <input
          type="search"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Agency or reference number"
          aria-label="Search payments"
          className="h-11 w-full rounded-xl border border-line bg-white pr-4 pl-10 text-sm text-ink outline-none placeholder:text-ink-soft focus:border-lagoon-deep focus:ring-2 focus:ring-lagoon-deep/20"
        />
      </div>

      <div
        className={`mt-4 overflow-hidden rounded-2xl border border-line bg-white ${isPlaceholderData ? "opacity-60" : ""}`}
      >
        {isPending ? (
          <TableSkeleton />
        ) : error ? (
          <p className="p-5 text-sm text-red-700">
            Couldn&apos;t load payments: {error.message}
          </p>
        ) : !data.data.length ? (
          <p className="p-8 text-center text-sm text-ink-soft">
            {search
              ? "No payments match."
              : "No payments yet. When an agency pays, open it and use Activate plan."}
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-line bg-mist/40 text-left text-xs text-ink-soft">
              <tr>
                <th className="px-5 py-3 font-medium">Paid on</th>
                <th className="w-[35%] px-3 py-3 font-medium">Agency</th>
                <th className="hidden px-3 py-3 font-medium md:table-cell">
                  Covers
                </th>
                <th className="hidden px-3 py-3 font-medium lg:table-cell">
                  Reference
                </th>
                <th className="px-5 py-3 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.data.map((p) => (
                <tr key={p.id}>
                  <td className="px-5 py-3 whitespace-nowrap text-ink">
                    {fmtDate(p.paidOn)}
                    <span className="block text-xs text-ink-soft capitalize">
                      {p.plan}
                    </span>
                  </td>
                  <td className="max-w-0 px-3 py-3">
                    <Link
                      href={`/admin/agencies/${p.organizationId}`}
                      className="block truncate font-medium text-ink underline decoration-ink/25 underline-offset-4 hover:decoration-ink"
                    >
                      {p.agency}
                    </Link>
                    {p.recordedBy && (
                      <span className="block truncate text-xs text-ink-soft">
                        Recorded by {p.recordedBy}
                      </span>
                    )}
                  </td>
                  <td className="hidden px-3 py-3 whitespace-nowrap text-ink-soft md:table-cell">
                    {fmtDate(p.periodStart)} to {fmtDate(p.periodEnd)}
                  </td>
                  <td className="hidden max-w-48 truncate px-3 py-3 text-ink-soft lg:table-cell">
                    {p.reference || "—"}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold whitespace-nowrap text-ink tabular-nums">
                    {fmtMoney(p.amount, p.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {data && <Pager {...data.pagination} noun="payments" onPage={setPage} />}
    </div>
  );
}

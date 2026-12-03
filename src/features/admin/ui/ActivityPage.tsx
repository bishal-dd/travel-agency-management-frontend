"use client";

import { useState } from "react";
import Link from "next/link";
import { useAdminActivity } from "../hooks/useAdmin";
import type { AuditAction } from "../types/admin";
import { PageHeader } from "./AdminShell";
import { Pager, TableSkeleton } from "./Pager";
import { ACTION_LABEL, detailsText, fmtDateTime } from "./format";

const FILTERS: { value: AuditAction | ""; label: string }[] = [
  { value: "", label: "All" },
  { value: "plan.activate", label: "Plans activated" },
  { value: "trial.extend", label: "Trials extended" },
  { value: "plan.free", label: "Made free" },
  { value: "plan.set_paid_until", label: "Dates changed" },
];

export function ActivityPage() {
  const [action, setAction] = useState<AuditAction | "">("");
  const [page, setPage] = useState(1);
  const { data, isPending, error, isPlaceholderData } = useAdminActivity({
    action,
    page,
  });

  return (
    <div>
      <PageHeader
        title="Activity log"
        description="Every change an admin made to an agency's plan or trial: who, when and why. Entries can't be edited or deleted."
      />

      <div
        className="mt-6 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full bg-mist p-1"
        role="group"
        aria-label="Type of change"
      >
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => {
              setAction(f.value);
              setPage(1);
            }}
            aria-pressed={action === f.value}
            className={`h-9 shrink-0 rounded-full px-3.5 text-sm font-medium ${
              action === f.value
                ? "bg-white text-ink shadow-sm"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div
        className={`mt-4 overflow-hidden rounded-2xl border border-line bg-white ${isPlaceholderData ? "opacity-60" : ""}`}
      >
        {isPending ? (
          <TableSkeleton />
        ) : error ? (
          <p className="p-5 text-sm text-red-700">
            Couldn&apos;t load the activity log: {error.message}
          </p>
        ) : !data.data.length ? (
          <p className="p-8 text-center text-sm text-ink-soft">
            {action
              ? "No changes of this type yet."
              : "No changes yet. Activating a plan or extending a trial shows up here."}
          </p>
        ) : (
          <ol className="divide-y divide-line">
            {data.data.map((a) => (
              <li
                key={a.id}
                className="grid gap-x-6 gap-y-1 px-5 py-4 text-sm sm:grid-cols-[9rem_minmax(0,1fr)]"
              >
                <time
                  dateTime={a.createdAt}
                  className="text-ink-soft tabular-nums"
                >
                  {fmtDateTime(a.createdAt)}
                </time>
                <div className="min-w-0">
                  <p className="text-ink">
                    <span className="font-semibold">
                      {ACTION_LABEL[a.action] ?? a.action}
                    </span>
                    {a.organizationId && (
                      <>
                        {" for "}
                        <Link
                          href={`/admin/agencies/${a.organizationId}`}
                          className="font-medium text-lagoon-deep hover:underline"
                        >
                          {a.agency ?? "a deleted agency"}
                        </Link>
                      </>
                    )}
                  </p>
                  <p className="mt-0.5 break-words text-ink-soft">
                    {detailsText(a.action, a.details)}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-soft">
                    By {a.actorEmail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>

      {data && <Pager {...data.pagination} noun="changes" onPage={setPage} />}
    </div>
  );
}

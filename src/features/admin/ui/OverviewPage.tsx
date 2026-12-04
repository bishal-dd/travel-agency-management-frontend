"use client";

import Link from "next/link";
import { useAdminOverview } from "../hooks/useAdmin";
import { PageHeader } from "./AdminShell";
import type { AgencyStatus } from "../types/admin";
import {
  ACTION_LABEL,
  fmtDate,
  fmtDateTime,
  fmtMoney,
  relative,
} from "./format";

function Stat({
  label,
  value,
  note,
  href,
}: {
  label: string;
  value: string | number;
  note?: string;
  href?: string;
}) {
  const body = (
    <>
      <p className="text-sm text-ink-soft">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight whitespace-nowrap text-ink tabular-nums xl:text-3xl">
        {value}
      </p>
      {note && <p className="mt-1 text-xs text-ink-soft">{note}</p>}
    </>
  );
  const cls = "block rounded-2xl border border-line bg-white p-5";
  return href ? (
    <Link href={href} className={`${cls} hover:border-ink/30`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function Panel({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-line bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <h2 className="font-semibold text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

const listUrl = (status: AgencyStatus) => `/admin/agencies?status=${status}`;

export function OverviewPage() {
  const { data: o, isPending, error } = useAdminOverview();

  if (isPending)
    return (
      <div
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        aria-hidden="true"
      >
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-mist/70" />
        ))}
      </div>
    );
  if (error || !o)
    return (
      <p className="text-sm text-red-700">
        Couldn&apos;t load: {error?.message}
      </p>
    );

  return (
    <div className="space-y-8">
      <PageHeader
        title="Overview"
        description={`${o.total} agencies, ${o.newThisWeek} new this week`}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Stat
          label="In free trial"
          value={o.byStatus.trialing}
          href={listUrl("trialing")}
        />
        <Stat
          label="Paying"
          value={o.byStatus.active}
          href={listUrl("active")}
        />
        <Stat
          label="In grace days"
          value={o.byStatus.grace}
          note="Plan ended, renew soon"
          href={listUrl("grace")}
        />
        <Stat
          label="Read-only"
          value={o.byStatus.expired}
          note="Trial or plan over"
          href={listUrl("expired")}
        />
        <Stat
          label="Received this month"
          value={fmtMoney(
            o.revenueThisMonth.amount,
            o.revenueThisMonth.currency,
          )}
          note={`${o.revenueThisMonth.payments} payment${o.revenueThisMonth.payments === 1 ? "" : "s"}`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Trials ending in the next 7 days">
          {o.endingSoon.length === 0 ? (
            <p className="px-5 py-6 text-sm text-ink-soft">None this week.</p>
          ) : (
            <ul className="divide-y divide-line">
              {o.endingSoon.map((a) => (
                <li key={a.id}>
                  <Link
                    href={`/admin/agencies/${a.id}`}
                    className="flex items-center gap-3 px-5 py-3 hover:bg-mist/40"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-ink">
                        {a.name}
                      </span>
                      <span className="block truncate text-xs text-ink-soft">
                        {a.owners ?? "No owner"}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm text-ink">
                      {fmtDate(a.trialEndsAt)}
                      <span className="block text-right text-xs text-ink-soft">
                        {relative(a.trialEndsAt)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="New agencies this week">
          {o.newAgencies.length === 0 ? (
            <p className="px-5 py-6 text-sm text-ink-soft">
              No sign-ups this week.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {o.newAgencies.map((a) => (
                <li key={a.id}>
                  <Link
                    href={`/admin/agencies/${a.id}`}
                    className="flex items-center gap-3 px-5 py-3 hover:bg-mist/40"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-ink">
                        {a.name}
                      </span>
                      <span className="block truncate text-xs text-ink-soft">
                        {a.owners ?? "No owner"}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm text-ink-soft">
                      {relative(a.createdAt)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel
        title="Recent admin actions"
        action={
          <Link
            href="/admin/activity"
            className="text-sm font-medium text-lagoon-deep hover:underline"
          >
            See all
          </Link>
        }
      >
        {o.recentActions.length === 0 ? (
          <p className="px-5 py-6 text-sm text-ink-soft">Nothing yet.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {o.recentActions.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-5 py-3"
              >
                <span className="font-medium text-ink">
                  {ACTION_LABEL[a.action] ?? a.action}
                </span>
                {a.organizationId && (
                  <Link
                    href={`/admin/agencies/${a.organizationId}`}
                    className="text-lagoon-deep hover:underline"
                  >
                    {a.agency ?? "Deleted agency"}
                  </Link>
                )}
                <span className="ml-auto text-xs text-ink-soft">
                  {a.actorEmail} · {fmtDateTime(a.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

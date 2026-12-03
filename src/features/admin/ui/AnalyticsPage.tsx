"use client";

import { useState } from "react";
import { useAdminAnalytics } from "../hooks/useAdmin";
import type { Analytics, AnalyticsRange } from "../types/admin";
import { PageHeader } from "./AdminShell";
import { BarChart, ChartCard, LineChart, SERIES } from "./charts";
import { fmtMoney } from "./format";

const RANGES: { value: AnalyticsRange; label: string; period: string }[] = [
  { value: "30d", label: "30 days", period: "the last 30 days" },
  { value: "12w", label: "12 weeks", period: "the last 12 weeks" },
  { value: "12m", label: "12 months", period: "the last 12 months" },
];

const count = (v: number) => Math.round(v).toLocaleString("en-IN");

/** Axis money: Nu 25k, Nu 1.2L style kept short. */
const shortMoney = (v: number) =>
  v >= 100000
    ? `Nu ${(v / 100000).toFixed(v % 100000 ? 1 : 0)}L`
    : v >= 1000
      ? `Nu ${(v / 1000).toFixed(v % 1000 ? 1 : 0)}k`
      : `Nu ${v}`;

function bucketLabels(a: Analytics) {
  const d = (s: string) => new Date(`${s}T00:00:00Z`);
  const f = (s: string, o: Intl.DateTimeFormatOptions) =>
    d(s).toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });
  const starts = a.buckets.map((b) => b.start);
  if (a.unit === "day")
    return {
      short: starts.map((s) => f(s, { day: "numeric", month: "short" })),
      full: starts.map((s) =>
        f(s, {
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric",
        }),
      ),
    };
  if (a.unit === "week")
    return {
      short: starts.map((s) => f(s, { day: "numeric", month: "short" })),
      full: starts.map(
        (s) =>
          `Week of ${f(s, { day: "numeric", month: "short", year: "numeric" })}`,
      ),
    };
  return {
    short: starts.map((s) => f(s, { month: "short", year: "2-digit" })),
    full: starts.map((s) => f(s, { month: "long", year: "numeric" })),
  };
}

function Tile({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <p className="text-sm text-ink-soft">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight text-ink tabular-nums sm:text-3xl">
        {value}
      </p>
      <p className="mt-1 text-xs text-ink-soft">{note}</p>
    </div>
  );
}

function PlansNow({ a }: { a: Analytics }) {
  const s = a.summary;
  const rows = [
    { label: "Monthly", value: s.payingMonthly },
    { label: "Yearly", value: s.payingYearly },
    { label: "Free", value: s.free },
  ];
  const max = Math.max(1, ...rows.map((r) => r.value));
  const paying = s.payingMonthly + s.payingYearly;
  return (
    <section className="rounded-2xl border border-line bg-white p-5">
      <h2 className="font-semibold text-ink">Plans right now</h2>
      <p className="mt-0.5 text-sm text-ink-soft">
        {paying} paying agenc{paying === 1 ? "y" : "ies"}, plus free ones you
        set up.
      </p>
      <ul className="mt-5 space-y-4">
        {rows.map((r) => (
          <li key={r.label}>
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-ink-soft">{r.label}</span>
              <span className="font-semibold text-ink tabular-nums">
                {count(r.value)}
              </span>
            </div>
            <div className="mt-1.5 h-2 rounded-full bg-zinc-100">
              <div
                className="h-2 rounded-full"
                style={{
                  width: `${(r.value / max) * 100}%`,
                  background: r.label === "Free" ? "#a1a1aa" : SERIES[0],
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AnalyticsPage() {
  const [range, setRange] = useState<AnalyticsRange>("12w");
  const {
    data: a,
    isPending,
    error,
    isPlaceholderData,
  } = useAdminAnalytics(range);
  const period = RANGES.find((r) => r.value === range)!.period;

  const picker = (
    <div
      className="flex gap-1 rounded-full bg-mist p-1"
      role="group"
      aria-label="Time range"
    >
      {RANGES.map((r) => (
        <button
          key={r.value}
          type="button"
          onClick={() => setRange(r.value)}
          aria-pressed={range === r.value}
          className={`h-9 shrink-0 rounded-full px-3.5 text-sm font-medium ${
            range === r.value
              ? "bg-white text-ink shadow-sm"
              : "text-ink-soft hover:text-ink"
          }`}
        >
          {r.label}
        </button>
      ))}
    </div>
  );

  if (isPending)
    return (
      <div className="space-y-6">
        <PageHeader title="Analytics" actions={picker} />
        <div
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          aria-hidden="true"
        >
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl bg-mist/70"
            />
          ))}
        </div>
        <div
          className="h-80 animate-pulse rounded-2xl bg-mist/70"
          aria-hidden="true"
        />
      </div>
    );
  if (error || !a)
    return (
      <div className="space-y-6">
        <PageHeader title="Analytics" actions={picker} />
        <p className="text-sm text-red-700">
          Couldn&apos;t load analytics: {error?.message}
        </p>
      </div>
    );

  const L = bucketLabels(a);
  const b = a.buckets;
  const s = a.summary;
  const sum = (
    k: "newAgencies" | "newUsers" | "bookings" | "revenue" | "conversions",
  ) => b.reduce((t, x) => t + x[k], 0);
  const rate = s.decided ? Math.round((s.converted / s.decided) * 100) : null;
  const periodCol =
    a.unit === "day" ? "Day" : a.unit === "week" ? "Week of" : "Month";

  return (
    <div className={`space-y-6 ${isPlaceholderData ? "opacity-60" : ""}`}>
      <PageHeader
        title="Analytics"
        description={`How HMT is growing over ${period}. Times are Bhutan time.`}
        actions={picker}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile
          label="Agencies"
          value={count(s.agencies)}
          note={`+${count(sum("newAgencies"))} in ${period}`}
        />
        <Tile
          label="Users"
          value={count(s.users)}
          note={`+${count(sum("newUsers"))} in ${period}`}
        />
        <Tile
          label="Active agencies"
          value={count(s.activeAgencies)}
          note={`of ${count(s.agencies)} used HMT in the last 30 days`}
        />
        <Tile
          label="Trial to paid"
          value={rate === null ? "—" : `${rate}%`}
          note={
            s.decided
              ? `${s.converted} of ${s.decided} agencies past their trial have paid`
              : "No trials have finished yet"
          }
        />
      </div>

      <ChartCard
        title="Growth"
        description="Total agencies and user accounts at the end of each period."
        legend={[
          { name: "Users", color: SERIES[0] },
          { name: "Agencies", color: SERIES[1] },
        ]}
        chart={
          <LineChart
            label={`Total users and agencies over ${period}`}
            labels={L.short}
            fullLabels={L.full}
            format={count}
            series={[
              {
                name: "Users",
                color: SERIES[0],
                values: b.map((x) => x.totalUsers),
              },
              {
                name: "Agencies",
                color: SERIES[1],
                values: b.map((x) => x.totalAgencies),
              },
            ]}
          />
        }
        table={{
          head: [periodCol, "Users", "Agencies", "New users", "New agencies"],
          rows: b.map((x, i) => [
            L.short[i],
            x.totalUsers,
            x.totalAgencies,
            x.newUsers,
            x.newAgencies,
          ]),
        }}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="New agencies"
          description={`${count(sum("newAgencies"))} signed up in ${period}.`}
          chart={
            <BarChart
              label={`New agencies per ${a.unit}`}
              name="new agencies"
              labels={L.short}
              fullLabels={L.full}
              values={b.map((x) => x.newAgencies)}
              format={count}
            />
          }
          table={{
            head: [periodCol, "New agencies"],
            rows: b.map((x, i) => [L.short[i], x.newAgencies]),
          }}
        />
        <ChartCard
          title="Bookings created"
          description={`${count(sum("bookings"))} across all agencies in ${period}. Shows whether agencies actually use HMT.`}
          chart={
            <BarChart
              label={`Bookings created per ${a.unit}`}
              name="bookings"
              labels={L.short}
              fullLabels={L.full}
              values={b.map((x) => x.bookings)}
              format={count}
            />
          }
          table={{
            head: [periodCol, "Bookings"],
            rows: b.map((x, i) => [L.short[i], x.bookings]),
          }}
        />
        <ChartCard
          title="Plan revenue"
          description={`${fmtMoney(sum("revenue"), a.currency)} received in ${period}, from ${count(sum("conversions"))} newly paying agenc${sum("conversions") === 1 ? "y" : "ies"}.`}
          chart={
            <BarChart
              label={`Plan revenue per ${a.unit}`}
              name="received"
              labels={L.short}
              fullLabels={L.full}
              values={b.map((x) => x.revenue)}
              format={(v) => (v === 0 ? "0" : shortMoney(v))}
              tooltipFormat={(v) => fmtMoney(v, a.currency)}
            />
          }
          table={{
            head: [periodCol, "Received", "Newly paying"],
            rows: b.map((x, i) => [
              L.short[i],
              fmtMoney(x.revenue, a.currency),
              x.conversions,
            ]),
          }}
        />
        <PlansNow a={a} />
      </div>
    </div>
  );
}

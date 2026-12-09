"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bus,
  Compass,
  PlaneLanding,
  PlaneTakeoff,
  Plane,
} from "lucide-react";
import { inputCls } from "../../shared/components/FormBits";
import { addDays } from "../../bookings/ui/bookingUi";
import { useBhutanToday } from "../../trips/ui/parts";
import { useFlightBoard } from "../hooks/useFlights";
import { FLIGHT_KIND_LABEL, type BoardFlight } from "../types/flight";
import {
  FlightStatusBadge,
  deadlineText,
  flightDay,
  flightRoute,
} from "./flightUi";

const RANGES = [
  { id: "today", label: "Today", days: 0 },
  { id: "week", label: "Next 7 days", days: 6 },
  { id: "month", label: "Next 30 days", days: 29 },
] as const;
type RangeId = (typeof RANGES)[number]["id"] | "custom";

const bookingHref = (id: string) => `/dashboard/bookings/${id}`;

/** The day that matters to the team: landing for arrivals, leaving otherwise. */
const keyDate = (f: BoardFlight) =>
  f.kind === "arrival" ? f.arrivalDate : f.departureDate;

const ICON = { arrival: PlaneLanding, departure: PlaneTakeoff, other: Plane };

function Crew({ f }: { f: BoardFlight }) {
  if (f.kind === "other")
    return <span className="text-xs text-ink-soft">—</span>;
  const what = f.kind === "arrival" ? "pickup" : "drop-off";
  if (!f.transport && !f.guide)
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600">
        <AlertTriangle size={12} aria-hidden /> No {what} arranged
      </span>
    );
  return (
    <span className="flex flex-wrap gap-1.5 text-xs">
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${f.transport ? "bg-emerald-50 text-emerald-700" : "bg-mist text-ink-soft"}`}
      >
        <Bus size={12} aria-hidden /> {f.transport ? "Vehicle" : "No vehicle"}
      </span>
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${f.guide ? "bg-emerald-50 text-emerald-700" : "bg-mist text-ink-soft"}`}
      >
        <Compass size={12} aria-hidden /> {f.guide ? "Guide" : "No guide"}
      </span>
    </span>
  );
}

function FlightRow({ f }: { f: BoardFlight }) {
  const Icon = ICON[f.kind];
  const time = f.kind === "arrival" ? f.arrivalTime : f.departureTime;
  return (
    <li className="relative grid gap-x-5 gap-y-2 px-5 py-4 transition-colors hover:bg-mist/60 md:grid-cols-[4.5rem_minmax(0,1.3fr)_minmax(0,1.2fr)_minmax(0,1fr)] md:items-center">
      <div className="flex items-center gap-2 md:block">
        <p className="text-lg font-bold tabular-nums text-ink">
          {time ?? "--:--"}
        </p>
        <p className="flex items-center gap-1 text-xs text-ink-soft">
          <Icon size={12} aria-hidden /> {FLIGHT_KIND_LABEL[f.kind]}
        </p>
      </div>
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-ink">
            {f.airline} {f.flightNumber}
          </span>
          <FlightStatusBadge status={f.status} />
        </p>
        <p className="text-sm text-ink-soft">
          {flightRoute(f)}
          {f.pnr && <> · PNR {f.pnr}</>}
        </p>
      </div>
      <div className="min-w-0">
        <Link
          href={bookingHref(f.booking.id)}
          className="font-semibold text-ink after:absolute after:inset-0 hover:text-lagoon-deep"
        >
          {f.customerName}
        </Link>
        <p className="truncate text-sm text-ink-soft">
          {f.booking.reference} · {f.passengerCount} pax
          {f.assignee && <> · {f.assignee.name}</>}
        </p>
      </div>
      <div className="relative z-10 pointer-events-none">
        <Crew f={f} />
      </div>
    </li>
  );
}

export function FlightsPage() {
  const today = useBhutanToday();
  const [range, setRange] = useState<RangeId>("week");
  const [custom, setCustom] = useState({ from: "", to: "" });

  const preset = RANGES.find((r) => r.id === range);
  const from = preset ? (today ?? "") : custom.from;
  const to = preset ? (today ? addDays(today, preset.days) : "") : custom.to;
  const { data, isLoading, error } = useFlightBoard(from, to);

  const flights = (data?.data.flights ?? []).filter(
    (f) => keyDate(f) >= from && keyDate(f) <= to,
  );
  const ticketing = data?.data.ticketing ?? [];
  const byDate = new Map<string, BoardFlight[]>();
  for (const f of flights) {
    const list = byDate.get(keyDate(f)) ?? [];
    list.push(f);
    byDate.set(keyDate(f), list);
  }
  const dates = [...byDate.keys()].sort();
  const arrivals = flights.filter((f) => f.kind === "arrival");
  const guests = arrivals.reduce((n, f) => n + f.passengerCount, 0);
  const unmet = flights.filter(
    (f) => f.kind !== "other" && !f.transport && !f.guide,
  ).length;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Flights</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Who lands and leaves when, whether they&apos;re met, and tickets still
          to issue.
        </p>
      </div>

      {/* Tickets to issue */}
      {ticketing.length > 0 && (
        <section
          aria-labelledby="ticketing-heading"
          className="mb-6 rounded-2xl border border-marigold/50 bg-marigold/10 p-5"
        >
          <h2
            id="ticketing-heading"
            className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink"
          >
            <AlertTriangle size={15} className="text-marigold" aria-hidden />
            Tickets to issue · {ticketing.length}
          </h2>
          <ul className="space-y-2">
            {ticketing.map((f) => (
              <li
                key={f.id}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl bg-white px-4 py-3 text-sm"
              >
                <span className="min-w-0">
                  <span className="font-semibold text-ink">
                    {f.airline} {f.flightNumber}
                  </span>{" "}
                  <span className="text-ink-soft">
                    · {flightDay(f.departureDate)} · {flightRoute(f)} ·{" "}
                    <Link
                      href={bookingHref(f.booking.id)}
                      className="font-medium text-ink hover:text-lagoon-deep"
                    >
                      {f.booking.reference} {f.customerName}
                    </Link>
                  </span>
                </span>
                <span
                  className={`font-semibold ${f.overdue ? "text-red-600" : "text-ink"}`}
                >
                  {data && f.ticketingDeadline
                    ? deadlineText(data.data.today, f.ticketingDeadline)
                    : null}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Range */}
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <div
          role="tablist"
          aria-label="Dates"
          className="flex gap-1 rounded-full bg-mist p-1"
        >
          {[...RANGES, { id: "custom" as const, label: "Pick dates" }].map(
            (r) => (
              <button
                key={r.id}
                type="button"
                role="tab"
                aria-selected={range === r.id}
                onClick={() => {
                  if (r.id === "custom" && !custom.from && today)
                    setCustom({ from: today, to: addDays(today, 13) });
                  setRange(r.id);
                }}
                className={`h-8 rounded-full px-3.5 text-sm font-semibold transition-colors ${
                  range === r.id
                    ? "bg-white text-ink shadow-sm"
                    : "text-ink-soft hover:text-ink"
                }`}
              >
                {r.label}
              </button>
            ),
          )}
        </div>
        {range === "custom" && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              aria-label="From"
              value={custom.from}
              onChange={(e) =>
                setCustom((c) => ({ ...c, from: e.target.value }))
              }
              className={`${inputCls} h-9 w-auto`}
            />
            <span className="text-ink-soft">to</span>
            <input
              type="date"
              aria-label="To"
              value={custom.to}
              min={custom.from}
              onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))}
              className={`${inputCls} h-9 w-auto`}
            />
          </div>
        )}
        {flights.length > 0 && (
          <p className="ml-auto text-sm text-ink-soft">
            {arrivals.length} arrival{arrivals.length === 1 ? "" : "s"} ·{" "}
            {guests} guest{guests === 1 ? "" : "s"} landing
            {unmet > 0 && (
              <span className="font-semibold text-red-600">
                {" "}
                · {unmet} without a pickup or drop-off
              </span>
            )}
          </p>
        )}
      </div>

      {error ? (
        <p className="rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-700">
          {(error as Error).message}
        </p>
      ) : isLoading || !today ? (
        <div className="h-64 animate-pulse rounded-2xl bg-mist" />
      ) : dates.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
          <Plane className="mx-auto text-ink-soft" size={22} aria-hidden />
          <p className="mt-2 font-semibold text-ink">
            No flights in these dates
          </p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-ink-soft">
            Add flights on a booking (Flights section) and they show up here,
            with whether a vehicle and guide meet them.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {dates.map((d) => (
            <section key={d} aria-label={flightDay(d)}>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-ink-soft">
                {d === today
                  ? "Today"
                  : d === addDays(today, 1)
                    ? "Tomorrow"
                    : ""}
                {(d === today || d === addDays(today, 1)) && " · "}
                {flightDay(d)}
              </h2>
              <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
                {byDate.get(d)!.map((f) => (
                  <FlightRow key={f.id} f={f} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

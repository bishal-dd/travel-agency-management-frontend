"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertTriangle, ArrowLeft, Download, Mail, Phone } from "lucide-react";
import { downloadConfirmationsPdf } from "./api";
import { useBookingById } from "../bookings/hooks/useBookingById";
import type { BookingDetail } from "../bookings/types/booking";
import {
  formatDateRange,
  formatDayDate,
  formatPax,
} from "../bookings/ui/bookingUi";
import { AIRPORTS } from "../flights/ui/FlightDialog";
import { ConfirmationDialog, StateBadge, STATE_META } from "./parts";
import type { SupplierConfirmation } from "./types";

/** "KTM (Kathmandu)" or "KTM" → "Kathmandu"; anything else as typed. */
function placeOf(airport: string) {
  const inBrackets = airport.match(/\(([^)]+)\)/)?.[1]?.trim();
  if (inBrackets) return inBrackets;
  const known = AIRPORTS.find((a) =>
    a.startsWith(`${airport.trim().toUpperCase()} (`),
  );
  return known?.match(/\(([^)]+)\)/)?.[1] ?? airport;
}

/** Prerendered placeholder (the page reads the id inside <Suspense>). */
export function ServiceConfirmationsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-16 animate-pulse rounded-2xl bg-mist" />
      <div className="h-48 animate-pulse rounded-2xl bg-mist" />
      <div className="h-72 animate-pulse rounded-2xl bg-mist" />
    </div>
  );
}

/**
 * The booking's hotel, guide and transport confirmations as one sheet:
 * the group's details, then day by day with each night's hotel and
 * whether it's confirmed, then the guide and vehicles.
 */
export function ServiceConfirmationsPage() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const { data: booking, isPending, error } = useBookingById(bookingId);
  const [editing, setEditing] = useState<SupplierConfirmation | null>(null);

  if (isPending) return <ServiceConfirmationsSkeleton />;
  if (error || !booking)
    return (
      <p role="alert" className="text-sm text-red-600">
        {error?.message ?? "Booking not found"}
      </p>
    );

  const suppliers = booking.suppliers ?? [];
  const progress = booking.supplierProgress;
  const canEdit =
    booking.status !== "completed" && booking.status !== "cancelled";
  const open = canEdit ? setEditing : undefined;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/dashboard/bookings/${booking.id}`}
          className="mb-3 inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink"
        >
          <ArrowLeft size={14} aria-hidden="true" /> {booking.reference} ·{" "}
          {booking.customer.name}
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-semibold text-ink">
              Service confirmations
            </h1>
            <p className="mt-1 text-sm text-ink-soft">
              Hotels, guide and transport ·{" "}
              {formatDateRange(booking.startDate, booking.endDate)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {progress && progress.total > 0 && (
              <p
                className={`text-sm font-semibold tabular-nums ${
                  progress.confirmed === progress.total
                    ? "text-emerald-700"
                    : progress.attention > 0
                      ? "text-red-600"
                      : "text-ink-soft"
                }`}
              >
                {progress.confirmed} of {progress.total} confirmed
                {progress.attention > 0 && ` · ${progress.attention} to redo`}
              </p>
            )}
            <DownloadButton booking={booking} />
          </div>
        </div>
      </div>

      <GroupDetails booking={booking} />

      {suppliers.length === 0 ? (
        <p className="rounded-2xl border border-line bg-white p-6 text-sm text-ink-soft">
          No hotels, vehicles or guides on this booking yet. Add them to the
          days on the{" "}
          <Link
            href={`/dashboard/bookings/${booking.id}`}
            className="font-medium text-ink underline underline-offset-2"
          >
            booking
          </Link>
          , and they show up here to confirm.
        </p>
      ) : (
        <>
          <DayTable booking={booking} onEdit={open} />
          <CrewTable
            suppliers={suppliers.filter((s) => s.type !== "hotel")}
            onEdit={open}
          />
        </>
      )}

      {editing && (
        <ConfirmationDialog
          key={editing.key}
          bookingId={booking.id}
          supplier={editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function DownloadButton({ booking }: { booking: BookingDetail }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-end">
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setFailed(null);
          try {
            await downloadConfirmationsPdf(booking.id, booking.reference);
          } catch (e) {
            setFailed(
              e instanceof Error ? e.message : "Couldn't create the PDF",
            );
          } finally {
            setBusy(false);
          }
        }}
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-semibold text-white hover:bg-lagoon-deep disabled:opacity-60"
      >
        <Download size={15} aria-hidden="true" />
        {busy ? "Preparing…" : "Download PDF"}
      </button>
      {failed && (
        <p role="alert" className="mt-1 text-xs text-red-600">
          {failed}
        </p>
      )}
    </div>
  );
}

// ---------- group details ----------

function GroupDetails({ booking }: { booking: BookingDetail }) {
  const suppliers = booking.suppliers ?? [];
  const flights = (booking.flights ?? []).filter(
    (f) => f.status !== "cancelled",
  );
  const arrival = flights.find((f) => f.kind === "arrival");
  const departure = flights.find((f) => f.kind === "departure");
  const rooms = [
    ...new Set(
      suppliers.filter((s) => s.type === "hotel").flatMap((s) => s.details),
    ),
  ];
  const contactOf = (s: SupplierConfirmation) =>
    [s.name, s.contact.phone].filter(Boolean).join(" · ");
  const company = booking.customer.type === "company";

  const rows: [string, ReactNode][] = [
    [
      company ? "Tour operator" : "Customer",
      company && booking.customer.contactPerson
        ? `${booking.customer.name} (${booking.customer.contactPerson})`
        : booking.customer.name,
    ],
    ["Group", booking.title],
    ["No. of pax", formatPax(booking.adults, booking.children)],
    ["Date of visit", formatDateRange(booking.startDate, booking.endDate)],
    [
      "Entry",
      arrival
        ? `${placeOf(arrival.fromAirport)} → ${placeOf(arrival.toAirport)} · ${arrival.airline} ${arrival.flightNumber}`
        : null,
    ],
    [
      "Exit",
      departure
        ? `${placeOf(departure.fromAirport)} → ${placeOf(departure.toAirport)} · ${departure.airline} ${departure.flightNumber}`
        : null,
    ],
    ["Room type", rooms.join(", ") || null],
    [
      "Guide & contact",
      suppliers
        .filter((s) => s.type === "guide")
        .map(contactOf)
        .join("; ") || null,
    ],
    [
      "Vehicle & driver",
      suppliers
        .filter((s) => s.type === "vehicle")
        .map((s) =>
          [s.name, ...s.details.map((d) => d.replace(/^Driver: /, ""))]
            .concat(s.contact.phone ?? [])
            .join(" · "),
        )
        .join("; ") || null,
    ],
  ];

  return (
    <section
      aria-label="Group details"
      className="overflow-hidden rounded-2xl border border-line bg-white"
    >
      <dl className="grid sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="grid grid-cols-[9rem_minmax(0,1fr)] border-b border-line text-sm sm:odd:border-r"
          >
            <dt className="bg-mist/50 px-4 py-2.5 font-medium text-ink-soft">
              {label}
            </dt>
            <dd className="px-4 py-2.5 text-ink">
              {value ?? <span className="text-ink-soft">—</span>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

// ---------- day by day ----------

const th =
  "border-b border-line bg-mist/50 px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-ink-soft";
const td = "border-b border-line px-3 py-2.5 align-top";

/** A status badge you can click to update, when editing is allowed. */
function StatusButton({
  supplier,
  onEdit,
}: {
  supplier: SupplierConfirmation;
  onEdit?: (s: SupplierConfirmation) => void;
}) {
  if (!onEdit) return <StateBadge state={supplier.state} />;
  return (
    <button
      type="button"
      onClick={() => onEdit(supplier)}
      aria-label={`${supplier.name}: ${STATE_META[supplier.state].label}. Update`}
      className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon-deep hover:opacity-80"
    >
      <StateBadge state={supplier.state} />
    </button>
  );
}

/** Same hotel stays on two nights (none counts as different). */
const sameStays = (a: SupplierConfirmation[], b: SupplierConfirmation[]) =>
  a.length > 0 &&
  a.length === b.length &&
  a.every((h, i) => h.key === b[i]!.key);

function DayTable({
  booking,
  onEdit,
}: {
  booking: BookingDetail;
  onEdit?: (s: SupplierConfirmation) => void;
}) {
  const hotels = (booking.suppliers ?? []).filter((s) => s.type === "hotel");
  const flights = (booking.flights ?? []).filter(
    (f) => f.status !== "cancelled",
  );
  const arrival = flights.find((f) => f.kind === "arrival");
  const departure = flights.find((f) => f.kind === "departure");
  const days = booking.days;
  // Hotels whose stay covers each night.
  const tonightOf = days.map((d) =>
    hotels.filter((h) => h.startDate <= d.date && d.date < h.endDate),
  );
  const stay = (d: (typeof days)[number]) =>
    d.overnightLocation || d.destination || null;

  return (
    <section
      aria-labelledby="days-table-heading"
      className="overflow-hidden rounded-2xl border border-line bg-white"
    >
      <h2
        id="days-table-heading"
        className="px-4 pb-3 pt-4 font-semibold text-ink"
      >
        Day by day
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] border-collapse text-sm">
          <thead>
            <tr>
              <th className={th}>Date</th>
              <th className={th}>From</th>
              <th className={th}>To</th>
              <th className={th}>Activity</th>
              <th className={th}>Accommodation</th>
              <th className={th}>Remarks</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d, i) => {
              const tonight = tonightOf[i]!;
              // Later nights of the same stay are covered by the first
              // night's cells, which span them.
              const continued = i > 0 && sameStays(tonightOf[i - 1]!, tonight);
              let span = 1;
              while (
                i + span < days.length &&
                sameStays(tonight, tonightOf[i + span]!)
              )
                span++;
              const last = i === days.length - 1;
              const from =
                i === 0
                  ? arrival
                    ? placeOf(arrival.fromAirport)
                    : d.destination
                  : stay(days[i - 1]!);
              const to =
                last && departure ? placeOf(departure.toAirport) : stay(d);
              return (
                <tr key={d.id}>
                  <td className={`${td} whitespace-nowrap text-ink`}>
                    {formatDayDate(d.date)}
                  </td>
                  <td className={`${td} text-ink`}>{from ?? "—"}</td>
                  <td className={`${td} text-ink`}>{to ?? "—"}</td>
                  <td className={`${td} text-ink`}>
                    {last && days.length > 1 ? "Departure" : d.title}
                  </td>
                  {!continued && (
                    <td className={td} rowSpan={span}>
                      {tonight.length === 0 ? (
                        <span className="text-ink-soft">
                          {last ? "—" : "No hotel"}
                        </span>
                      ) : (
                        <ul className="space-y-1.5">
                          {tonight.map((h) => (
                            <li key={h.key}>
                              <p className="font-medium text-ink">{h.name}</p>
                              <p className="text-xs text-ink-soft">
                                {[
                                  `${h.length} night${h.length === 1 ? "" : "s"}`,
                                  h.details.join(", "),
                                  h.reference && `#${h.reference}`,
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                  )}
                  {!continued && (
                    <td className={td} rowSpan={span}>
                      <ul className="space-y-1.5">
                        {tonight.map((h) => (
                          <li key={h.key} className="min-h-[2.5rem]">
                            <StatusButton supplier={h} onEdit={onEdit} />
                          </li>
                        ))}
                      </ul>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ---------- guide and transport ----------

function CrewTable({
  suppliers,
  onEdit,
}: {
  suppliers: SupplierConfirmation[];
  onEdit?: (s: SupplierConfirmation) => void;
}) {
  if (suppliers.length === 0) return null;
  return (
    <section
      aria-labelledby="crew-table-heading"
      className="overflow-hidden rounded-2xl border border-line bg-white"
    >
      <h2
        id="crew-table-heading"
        className="px-4 pb-3 pt-4 font-semibold text-ink"
      >
        Guide and transport
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] border-collapse text-sm">
          <thead>
            <tr>
              <th className={th}>Service</th>
              <th className={th}>Dates</th>
              <th className={th}>Contact</th>
              <th className={th}>Confirmation</th>
              <th className={th}>Remarks</th>
            </tr>
          </thead>
          <tbody>
            {suppliers.map((s) => (
              <tr key={s.key}>
                <td className={td}>
                  <p className="text-xs text-ink-soft">
                    {s.type === "guide" ? "Guide" : "Vehicle"}
                  </p>
                  <p className="font-medium text-ink">{s.name}</p>
                  {s.details.length > 0 && (
                    <p className="text-xs text-ink-soft">
                      {s.details.join(", ")}
                    </p>
                  )}
                </td>
                <td className={`${td} whitespace-nowrap text-ink`}>
                  {formatDateRange(s.startDate, s.endDate)}
                  <p className="text-xs text-ink-soft">
                    {s.length} day{s.length === 1 ? "" : "s"}
                  </p>
                </td>
                <td className={td}>
                  <div className="space-y-0.5 text-xs">
                    {s.contact.phone && (
                      <a
                        href={`tel:${s.contact.phone}`}
                        className="flex items-center gap-1 text-ink hover:text-lagoon-deep"
                      >
                        <Phone size={12} aria-hidden="true" />
                        {s.contact.phone}
                      </a>
                    )}
                    {s.contact.email && (
                      <a
                        href={`mailto:${s.contact.email}`}
                        className="flex items-center gap-1 text-ink-soft hover:text-lagoon-deep"
                      >
                        <Mail size={12} aria-hidden="true" />
                        {s.contact.email}
                      </a>
                    )}
                    {!s.contact.phone && !s.contact.email && (
                      <span className="text-ink-soft">—</span>
                    )}
                  </div>
                </td>
                <td className={`${td} text-ink`}>
                  {[s.reference && `#${s.reference}`, s.contactName]
                    .filter(Boolean)
                    .join(" · ") || <span className="text-ink-soft">—</span>}
                  {s.note && <p className="text-xs text-ink-soft">{s.note}</p>}
                </td>
                <td className={td}>
                  <StatusButton supplier={s} onEdit={onEdit} />
                  {s.state === "changed" && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-red-600">
                      <AlertTriangle size={12} aria-hidden="true" />{" "}
                      {s.type === "guide"
                        ? "Dates changed"
                        : "Dates or driver changed"}
                    </p>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

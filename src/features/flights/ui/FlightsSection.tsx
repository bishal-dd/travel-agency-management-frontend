"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Pencil,
  PlaneLanding,
  PlaneTakeoff,
  Plane,
  Plus,
  Trash2,
} from "lucide-react";
import { ConfirmDeleteDialog } from "../../shared/components/ConfirmDeleteDialog";
import type { BookingDetail } from "../../bookings/types/booking";
import { todayIso } from "../../bookings/ui/bookingUi";
import { formatPrice } from "@/src/lib/format";
import { useDeleteBookingFlight } from "../hooks/useFlights";
import {
  FLIGHT_KIND_LABEL,
  type BookingFlight,
  type FlightKind,
} from "../types/flight";
import { FlightDialog } from "./FlightDialog";
import {
  FlightStatusBadge,
  deadlineText,
  daysUntil,
  flightDay,
  flightRoute,
} from "./flightUi";

const KIND_ICON = {
  arrival: PlaneLanding,
  departure: PlaneTakeoff,
  other: Plane,
} as const;

/**
 * The booking's flights, booked with the airline or a consolidator and
 * recorded here. Saved straight away (not part of the booking's save bar).
 */
export function FlightsSection({ booking }: { booking: BookingDetail }) {
  const flights = booking.flights ?? [];
  const readOnly =
    booking.status === "completed" || booking.status === "cancelled";
  const today = todayIso();

  const [editing, setEditing] = useState<{
    flight: BookingFlight | null;
    kind: FlightKind;
  } | null>(null);
  const [deleting, setDeleting] = useState<BookingFlight | null>(null);
  const remove = useDeleteBookingFlight();
  const money = (v: string) => formatPrice(v, booking.currency);

  useEffect(() => {
    if (deleting) remove.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deleting]);

  const hasArrival = flights.some(
    (f) => f.kind === "arrival" && f.status !== "cancelled",
  );
  const hasDeparture = flights.some(
    (f) => f.kind === "departure" && f.status !== "cancelled",
  );
  const addKind: FlightKind = !hasArrival
    ? "arrival"
    : !hasDeparture
      ? "departure"
      : "other";

  return (
    <section aria-labelledby="flights-heading" className="mt-8">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="flights-heading" className="text-lg font-bold text-ink">
          Flights
        </h2>
        {!readOnly && flights.length > 0 && (
          <button
            type="button"
            onClick={() => setEditing({ flight: null, kind: addKind })}
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-ink ring-1 ring-inset ring-line hover:ring-ink/40"
          >
            <Plus size={15} /> Add flight
          </button>
        )}
      </div>

      {flights.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-10 text-center">
          <Plane className="mx-auto text-ink-soft" size={22} aria-hidden />
          <p className="mt-2 font-semibold text-ink">No flights yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink-soft">
            Record the flights you book with the airline or a consolidator:
            times, PNR, ticket numbers and fares. Fares are added to the trip
            price.
          </p>
          {!readOnly && (
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setEditing({ flight: null, kind: "arrival" })}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-semibold text-white hover:bg-lagoon-deep"
              >
                <PlaneLanding size={15} /> Add arrival
              </button>
              <button
                type="button"
                onClick={() => setEditing({ flight: null, kind: "departure" })}
                className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-ink ring-1 ring-inset ring-line hover:ring-ink/40"
              >
                <PlaneTakeoff size={15} /> Add departure
              </button>
            </div>
          )}
        </div>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {flights.map((f) => {
            const Icon = KIND_ICON[f.kind];
            const ticketed = f.passengers.filter((p) => p.ticketNumber).length;
            const deadlineSoon =
              f.ticketingDeadline &&
              (f.status === "requested" || f.status === "on_hold") &&
              daysUntil(today, f.ticketingDeadline) <= 3;
            return (
              <li
                key={f.id}
                className={`flex flex-wrap items-start gap-4 px-5 py-4 ${f.status === "cancelled" ? "opacity-60" : ""}`}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-lagoon-tint text-lagoon-deep">
                  <Icon size={18} aria-hidden />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-semibold text-ink">
                      {f.airline} {f.flightNumber}
                    </span>
                    <span className="text-sm text-ink-soft">
                      · {FLIGHT_KIND_LABEL[f.kind]}
                    </span>
                    <FlightStatusBadge status={f.status} />
                  </p>
                  <p className="text-sm text-ink">
                    {flightDay(f.departureDate)} · {flightRoute(f)}
                  </p>
                  <p className="text-xs text-ink-soft">
                    {[
                      f.pnr && `PNR ${f.pnr}`,
                      `${f.passengerCount} passenger${f.passengerCount === 1 ? "" : "s"}`,
                      f.passengers.length > 0 &&
                        `${ticketed}/${f.passengers.length} ticket numbers`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {f.ticketingDeadline &&
                    (f.status === "requested" || f.status === "on_hold") && (
                      <p
                        className={`inline-flex items-center gap-1 text-xs font-medium ${deadlineSoon ? "text-red-600" : "text-ink-soft"}`}
                      >
                        {deadlineSoon && (
                          <AlertTriangle size={12} aria-hidden />
                        )}
                        {deadlineText(today, f.ticketingDeadline)}
                      </p>
                    )}
                  {f.notes && (
                    <p className="whitespace-pre-line text-xs text-ink-soft">
                      {f.notes}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <p className="mr-2 text-right">
                    <span className="block font-semibold tabular-nums text-ink">
                      {money(f.lineTotal)}
                    </span>
                    {Number(f.farePrice) > 0 && (
                      <span className="block text-xs text-ink-soft">
                        {f.passengerCount} × {money(f.farePrice)}
                      </span>
                    )}
                    {f.sourceCurrency && f.sourceFarePrice && (
                      <span className="block text-xs text-ink-soft">
                        entered as{" "}
                        {formatPrice(f.sourceFarePrice, f.sourceCurrency)} each
                      </span>
                    )}
                  </p>
                  {!readOnly && (
                    <>
                      <button
                        type="button"
                        onClick={() => setEditing({ flight: f, kind: f.kind })}
                        aria-label={`Edit ${f.flightNumber}`}
                        className="grid size-8 place-items-center rounded-lg text-ink-soft hover:bg-mist hover:text-ink"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(f)}
                        aria-label={`Remove ${f.flightNumber}`}
                        className="grid size-8 place-items-center rounded-lg text-ink-soft hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={15} />
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing && (
        <FlightDialog
          key={editing.flight?.id ?? `new-${editing.kind}`}
          open
          onClose={() => setEditing(null)}
          booking={booking}
          flight={editing.flight}
          defaultKind={editing.kind}
        />
      )}

      <ConfirmDeleteDialog
        open={!!deleting}
        title="Remove flight?"
        confirmLabel="Remove flight"
        isPending={remove.isPending}
        error={remove.error}
        onClose={() => setDeleting(null)}
        onConfirm={() =>
          deleting &&
          remove.mutate(
            { bookingId: booking.id, flightId: deleting.id },
            { onSuccess: () => setDeleting(null) },
          )
        }
      >
        <p>
          <span className="font-semibold text-ink">
            {deleting?.airline} {deleting?.flightNumber}
          </span>{" "}
          and its ticket numbers will be removed from this booking. To keep a
          record, set its status to Cancelled instead.
        </p>
      </ConfirmDeleteDialog>
    </section>
  );
}

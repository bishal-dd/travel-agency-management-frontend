"use client";

import { useItineraryById } from "../../itineraries/hooks/useItineraryById";
import {
  ItineraryPreview,
  fileSlug,
  tripName,
  type PreviewDay,
} from "../../itineraries/ui/ItineraryPreview";
import { downloadItineraryPdf } from "../api/booking";
import type { BookingDetail } from "../types/booking";
import type { BookingDraftDay } from "./bookingEditorState";
import { addDays } from "./bookingUi";
import { flightLine } from "../../flights/ui/flightUi";

/** Customer-facing labels for what's used on a day; never prices. */
function dayExtras(d: BookingDraftDay) {
  const out: string[] = [];
  if (d.lines.some((l) => l.type === "vehicle"))
    out.push("Private vehicle & driver");
  if (d.lines.some((l) => l.type === "guide")) out.push("Licensed guide");
  for (const l of d.lines) {
    if (l.type !== "service" && l.type !== "other") continue;
    const name = l.description || l.saved?.description;
    if (name) out.push(l.quantity > 1 ? `${name} × ${l.quantity}` : name);
  }
  return out;
}

const hotelOf = (d: BookingDraftDay) =>
  d.lines
    .find((l) => l.type === "hotel")
    ?.saved?.description?.split(" · ")[0] ??
  d.suggestedHotel?.name ??
  "";

/**
 * What the customer will read: the booking's itinerary with no prices. Built
 * from the days on screen so unsaved edits show too. "Download PDF" gets the
 * PDF from the backend, built from the saved booking.
 */
export function BookingItineraryPreview({
  open,
  onClose,
  booking,
  days,
  unsavedChanges,
}: {
  open: boolean;
  onClose: () => void;
  booking: BookingDetail;
  days: BookingDraftDay[];
  /** The PDF is built from the saved booking, so edits must be saved first. */
  unsavedChanges: boolean;
}) {
  const name = tripName(booking.itinerary?.name || booking.title);
  const { data: source } = useItineraryById(booking.itineraryId ?? "");

  const flightsOn = (date: string) =>
    (booking.flights ?? [])
      .filter((f) => f.status !== "cancelled")
      .filter((f) =>
        f.kind === "arrival"
          ? f.arrivalDate === date
          : f.departureDate === date,
      )
      .map(flightLine);

  const previewDays: PreviewDay[] = days.map((d, i) => ({
    key: d.key,
    title: d.title,
    destination: d.destination,
    description: d.description,
    activities: d.activities,
    meals: d.meals,
    overnightLocation: d.overnightLocation,
    hotel: d.suggestedHotel?.name ?? "",
    tableHotel: hotelOf(d),
    extras: dayExtras(d),
    flights: flightsOn(addDays(booking.startDate, i)),
    images: d.images.map((img) => img.url),
  }));

  return (
    <ItineraryPreview
      open={open}
      onClose={onClose}
      documentTitle={`${booking.reference} ${name}`}
      name={name}
      startDate={booking.startDate}
      customerName={booking.customer.name}
      description={source?.description ?? null}
      inclusions={source?.inclusions ?? []}
      exclusions={source?.exclusions ?? []}
      days={previewDays}
      unsavedChanges={unsavedChanges}
      saveFirstHint="Save the booking first"
      onDownload={(format) =>
        downloadItineraryPdf(
          booking.id,
          `${fileSlug(`${booking.reference} ${name}${format === "brief" ? " brief" : format === "images" ? " with images" : ""}`)}.pdf`,
          format,
        )
      }
    />
  );
}

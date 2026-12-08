"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  BedDouble,
  Check,
  Download,
  Loader2,
  MapPin,
  Sparkles,
  Utensils,
  X,
} from "lucide-react";
import { authClient } from "@/src/lib/auth-client";
import { useItineraryById } from "../../itineraries/hooks/useItineraryById";
import { useQuoteSettings } from "../../quotes/hooks/useQuotes";
import { MEALS } from "../../itineraries/constants/itinerary";
import { downloadItineraryPdf } from "../api/booking";
import type { BookingDetail } from "../types/booking";
import type { BookingDraftDay } from "./bookingEditorState";

const ordinal = (n: number) => {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10 > 3 ? 0 : n % 10]}`;
};

const utc = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`);
const monthName = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" }).format(
    d,
  );

/** "24 April to 2nd May - 2027" from YYYY-MM-DD dates. */
function dateRangeText(startIso: string, endIso: string) {
  const start = utc(startIso);
  const end = utc(endIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return "";
  if (end.getTime() === start.getTime())
    return `${start.getUTCDate()} ${monthName(start)} - ${start.getUTCFullYear()}`;
  return `${start.getUTCDate()} ${monthName(start)} to ${ordinal(end.getUTCDate())} ${monthName(end)} - ${end.getUTCFullYear()}`;
}

/** "Sat 24 Apr", same as the quote page. */
const dayLabel = (startIso: string, index: number) => {
  const d = utc(startIso);
  d.setUTCDate(d.getUTCDate() + index);
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(d);
};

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

/** "Classic Bhutan, 7 days" → "Classic Bhutan": the real length comes from the booking. */
const tripName = (name: string) =>
  name.replace(/[\s,–—-]*\d+\s*(days?|nights?)\b.*$/i, "").trim() || name;

/** "Paro - Thimphu", "Thimphu" → ["Paro", "Thimphu"] (same as the PDF). */
function uniquePlaces(values: string[]) {
  const seen = new Map<string, string>();
  for (const v of values)
    for (const part of v.split(/\s+[-–—]\s+|,|·|\//)) {
      const place = part.trim();
      if (place && !seen.has(place.toLowerCase()))
        seen.set(place.toLowerCase(), place);
    }
  return [...seen.values()];
}

const hotelOf = (d: BookingDraftDay) =>
  d.lines
    .find((l) => l.type === "hotel")
    ?.saved?.description?.split(" · ")[0] ??
  d.suggestedHotel?.name ??
  "";

/**
 * Brief table rows, same rules as the backend PDF: "To" is where the day
 * ends (the overnight place) and the next day starts from there.
 */
function briefRows(days: BookingDraftDay[]) {
  let from = "Arrival";
  return days.map((d, i) => {
    const last = i === days.length - 1;
    const destination = d.destination.trim();
    const to = d.overnightLocation.trim() || (last ? "Departure" : destination);
    // "Paro - Thimphu" from Paro to Thimphu passes through nothing else.
    const via = uniquePlaces([destination])
      .filter((p) => p !== from && p !== to)
      .join(", ");
    const row = {
      key: d.key,
      from,
      via,
      to,
      activity: d.title,
      stay: hotelOf(d),
    };
    if (to && to !== "Departure") from = to;
    return row;
  });
}

type Format = "detailed" | "brief";
const FORMATS: { value: Format; label: string }[] = [
  { value: "detailed", label: "Detailed" },
  { value: "brief", label: "Brief" },
];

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
  const { data: org } = authClient.useActiveOrganization();
  const name = tripName(booking.itinerary?.name || booking.title);
  const [format, setFormat] = useState<Format>("detailed");
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  async function download() {
    setDownloading(true);
    setDownloadError(null);
    try {
      await downloadItineraryPdf(
        booking.id,
        `${`${booking.reference} ${name}${format === "brief" ? " brief" : ""}`.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "")}.pdf`,
        format,
      );
    } catch (e) {
      setDownloadError(
        e instanceof Error ? e.message : "Couldn't create the PDF",
      );
    } finally {
      setDownloading(false);
    }
  }
  const { data: source } = useItineraryById(booking.itineraryId ?? "");
  const { data: settings } = useQuoteSettings();
  const inclusions = source?.inclusions ?? [];
  const exclusions = source?.exclusions ?? [];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prevTitle = document.title;
    document.body.style.overflow = "hidden";
    // The PDF's default file name comes from the page title.
    document.title = `${booking.reference} ${name}`;
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.title = prevTitle;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose, booking.reference, name]);

  if (!open || typeof document === "undefined") return null;

  const nights = Math.max(days.length - 1, 0);
  const lengthText =
    days.length > 0
      ? `${nights > 0 ? `${nights} Night${nights === 1 ? "" : "s"} ` : ""}${days.length} day${days.length === 1 ? "" : "s"}`
      : "";
  const end = utc(booking.startDate);
  end.setUTCDate(end.getUTCDate() + Math.max(days.length, 1) - 1);
  const range = dateRangeText(
    booking.startDate,
    end.toISOString().slice(0, 10),
  );
  const destinations = uniquePlaces(days.map((d) => d.destination));
  const mealLabel = (m: string) => MEALS.find((x) => x.value === m)?.label ?? m;

  return createPortal(
    <div
      id="itinerary-print-root"
      role="dialog"
      aria-modal="true"
      aria-label="Itinerary preview"
      className="fixed inset-0 z-50 overflow-y-auto bg-paper"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-white px-4 py-3 print:hidden">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">Preview</p>
          <p className="truncate text-xs text-ink-soft">
            {downloadError ? (
              <span className="text-red-700">{downloadError}</span>
            ) : unsavedChanges ? (
              "Save your changes to include them in the PDF."
            ) : (
              "This is how the customer sees it. Prices are not shown."
            )}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div
            role="radiogroup"
            aria-label="Itinerary format"
            className="grid grid-cols-2 gap-1 rounded-full bg-mist p-1"
          >
            {FORMATS.map((f) => (
              <button
                key={f.value}
                type="button"
                role="radio"
                aria-checked={format === f.value}
                onClick={() => setFormat(f.value)}
                className={`h-7 rounded-full px-3 text-sm font-semibold transition-colors ${
                  format === f.value
                    ? "bg-white text-ink shadow-sm"
                    : "text-ink-soft hover:text-ink"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={download}
            disabled={downloading || unsavedChanges}
            title={unsavedChanges ? "Save the booking first" : undefined}
            className="inline-flex h-9 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white hover:bg-lagoon-deep disabled:opacity-60"
          >
            {downloading ? (
              <Loader2 size={15} className="animate-spin" aria-hidden="true" />
            ) : (
              <Download size={15} aria-hidden="true" />
            )}
            {downloading ? "Preparing PDF…" : "Download PDF"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-ink ring-1 ring-inset ring-line hover:ring-ink/40"
          >
            <X size={15} aria-hidden="true" /> Close
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8 print:max-w-none print:space-y-4 print:p-0">
        <header className="rounded-2xl border border-line bg-white p-6 text-center sm:p-8 print:rounded-none print:border-0 print:p-0">
          {org?.name && (
            <p className="text-lg font-bold text-ink">{org.name}</p>
          )}
          {org?.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={org.logo}
              alt={`${org.name} logo`}
              className="mx-auto my-3 h-28 w-auto"
            />
          )}
          <h1 className="text-lg font-bold text-ink">
            ({[name, lengthText].filter(Boolean).join(" ")})
          </h1>
          {range && <p className="text-lg font-bold text-ink">{range}</p>}
          {source?.description?.trim() && (
            <p className="mx-auto mt-3 max-w-xl whitespace-pre-line text-sm leading-relaxed text-ink">
              {source.description.trim()}
            </p>
          )}
          <p className="mt-2 text-sm text-ink-soft">
            Prepared for {booking.customer.name}
          </p>
          {destinations.length > 0 && (
            <p className="mt-3 text-sm text-ink">
              Destination:{" "}
              <span className="font-bold">{destinations.join(", ")}</span>
            </p>
          )}
        </header>

        {format === "detailed" ? (
          <>
            <section aria-labelledby="itinerary-heading">
              <h2
                id="itinerary-heading"
                className="mb-3 text-lg font-bold text-ink"
              >
                Your itinerary
              </h2>
              {days.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-line bg-white p-6 text-center text-sm text-ink-soft">
                  No days added yet.
                </p>
              ) : (
                <ol className="space-y-3">
                  {days.map((d, i) => {
                    const meals = d.meals.map(mealLabel);
                    const extras = dayExtras(d);
                    const stay =
                      d.suggestedHotel?.name ||
                      (d.overnightLocation
                        ? `Overnight in ${d.overnightLocation}`
                        : "");
                    return (
                      <li
                        key={d.key}
                        className="break-inside-avoid rounded-2xl border border-line bg-white p-5 sm:p-6 "
                      >
                        <p className="text-xs font-semibold uppercase tracking-wide text-lagoon-deep">
                          Day {i + 1} · {dayLabel(booking.startDate, i)}
                        </p>
                        <h3 className="mt-0.5 font-bold text-ink">
                          {d.title || "Untitled day"}
                        </h3>
                        {d.destination && (
                          <p className="mt-0.5 flex items-center gap-1 text-sm text-ink-soft">
                            <MapPin size={13} aria-hidden="true" />{" "}
                            {d.destination}
                          </p>
                        )}
                        {d.description && (
                          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
                            {d.description}
                          </p>
                        )}
                        {d.activities.length > 0 && (
                          <ul className="mt-3 space-y-1 text-sm text-ink">
                            {d.activities.map((a) => (
                              <li key={a} className="flex gap-2">
                                <Sparkles
                                  size={13}
                                  className="mt-1 shrink-0 text-marigold"
                                  aria-hidden="true"
                                />
                                {a}
                              </li>
                            ))}
                          </ul>
                        )}
                        {(stay || meals.length > 0 || extras.length > 0) && (
                          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 border-t border-line pt-3 text-sm text-ink-soft">
                            {stay && (
                              <span className="inline-flex items-center gap-1.5">
                                <BedDouble size={14} aria-hidden="true" />{" "}
                                {stay}
                              </span>
                            )}
                            {meals.length > 0 && (
                              <span className="inline-flex items-center gap-1.5">
                                <Utensils size={14} aria-hidden="true" />{" "}
                                {meals.join(", ")}
                              </span>
                            )}
                            {extras.map((x) => (
                              <span
                                key={x}
                                className="inline-flex items-center gap-1.5"
                              >
                                <Check size={14} aria-hidden="true" /> {x}
                              </span>
                            ))}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>

            {(inclusions.length > 0 || exclusions.length > 0) && (
              <section className="grid gap-4 break-inside-avoid sm:grid-cols-2">
                {inclusions.length > 0 && (
                  <div className="rounded-2xl border border-line bg-white p-5">
                    <h2 className="font-bold text-ink">Included</h2>
                    <ul className="mt-2 space-y-1.5 text-sm text-ink">
                      {inclusions.map((x) => (
                        <li key={x} className="flex gap-2">
                          <Check
                            size={14}
                            className="mt-0.5 shrink-0 text-emerald-600"
                            aria-hidden="true"
                          />{" "}
                          {x}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {exclusions.length > 0 && (
                  <div className="rounded-2xl border border-line bg-white p-5">
                    <h2 className="font-bold text-ink">Not included</h2>
                    <ul className="mt-2 space-y-1.5 text-sm text-ink">
                      {exclusions.map((x) => (
                        <li key={x} className="flex gap-2">
                          <X
                            size={14}
                            className="mt-0.5 shrink-0 text-ink-soft"
                            aria-hidden="true"
                          />{" "}
                          {x}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}

            {(settings?.paymentTerms || settings?.cancellationPolicy) && (
              <section className="space-y-4 break-inside-avoid rounded-2xl border border-line bg-white p-5 text-sm sm:p-6">
                {settings.paymentTerms && (
                  <div>
                    <h2 className="font-bold text-ink">Payment terms</h2>
                    <p className="mt-1 whitespace-pre-line leading-relaxed text-ink-soft">
                      {settings.paymentTerms}
                    </p>
                  </div>
                )}
                {settings.cancellationPolicy && (
                  <div>
                    <h2 className="font-bold text-ink">Cancellation policy</h2>
                    <p className="mt-1 whitespace-pre-line leading-relaxed text-ink-soft">
                      {settings.cancellationPolicy}
                    </p>
                  </div>
                )}
              </section>
            )}
          </>
        ) : (
          <section aria-label="Brief itinerary" className="overflow-x-auto">
            {days.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-line bg-white p-6 text-center text-sm text-ink-soft">
                No days added yet.
              </p>
            ) : (
              <table className="w-full border-collapse bg-white text-left text-sm">
                <thead>
                  <tr className="bg-mist/70">
                    {[
                      "Day",
                      "Date",
                      "From",
                      "Via",
                      "To",
                      "Activity",
                      "Accommodation",
                    ].map((h) => (
                      <th
                        key={h}
                        scope="col"
                        className="border border-line px-3 py-2 font-semibold text-ink"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {briefRows(days).map((r, i) => (
                    <tr key={r.key} className="align-top text-ink">
                      <td className="border border-line px-3 py-2 font-semibold">
                        {i + 1}
                      </td>
                      <td className="whitespace-nowrap border border-line px-3 py-2">
                        {dayLabel(booking.startDate, i)}
                      </td>
                      <td className="border border-line px-3 py-2">{r.from}</td>
                      <td className="border border-line px-3 py-2">{r.via}</td>
                      <td className="border border-line px-3 py-2">{r.to}</td>
                      <td className="border border-line px-3 py-2">
                        {r.activity}
                      </td>
                      <td className="border border-line px-3 py-2">{r.stay}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        )}

        {settings?.footerNote && (
          <p className="whitespace-pre-line text-center text-xs text-ink-soft">
            {settings.footerNote}
          </p>
        )}
      </div>
    </div>,
    document.body,
  );
}

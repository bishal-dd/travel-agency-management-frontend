"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import {
  BedDouble,
  Check,
  Download,
  MapPin,
  Sparkles,
  Utensils,
  X,
} from "lucide-react";
import { authClient } from "@/src/lib/auth-client";
import { useItineraryById } from "../../itineraries/hooks/useItineraryById";
import { useQuoteSettings } from "../../quotes/hooks/useQuotes";
import { MEALS } from "../../itineraries/constants/itinerary";
import type { BookingDetail } from "../types/booking";
import type { BookingDraftDay } from "./bookingEditorState";

/** Shown in the PDF header until the agency has uploaded its own logo. */
const PLACEHOLDER_LOGO = "/itinerary-logo-placeholder.png";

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

/**
 * What the customer will read: the booking's itinerary with no prices. Built
 * from the days on screen so unsaved edits show too. "Download PDF" opens the
 * browser's print dialog (choose "Save as PDF"); only this page is printed.
 */
export function BookingItineraryPreview({
  open,
  onClose,
  booking,
  days,
}: {
  open: boolean;
  onClose: () => void;
  booking: BookingDetail;
  days: BookingDraftDay[];
}) {
  const { data: org } = authClient.useActiveOrganization();
  const name = booking.itinerary?.name || booking.title;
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
      ? `${nights} Night${nights === 1 ? "" : "s"} ${days.length} day${days.length === 1 ? "" : "s"}`
      : "";
  const end = utc(booking.startDate);
  end.setUTCDate(end.getUTCDate() + Math.max(days.length, 1) - 1);
  const range = dateRangeText(
    booking.startDate,
    end.toISOString().slice(0, 10),
  );
  const destinations = [
    ...new Set(days.map((d) => d.destination.trim()).filter(Boolean)),
  ];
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
            This is how the customer sees it. Prices are not shown.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white hover:bg-lagoon-deep"
          >
            <Download size={15} aria-hidden="true" /> Download PDF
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
            <p className="font-serif text-lg font-bold text-ink">{org.name}</p>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={org?.logo || PLACEHOLDER_LOGO}
            alt={org?.name ? `${org.name} logo` : "Agency logo"}
            className="mx-auto my-3 h-28 w-auto"
          />
          <h1 className="font-serif text-lg font-bold text-ink">
            ({[name, lengthText].filter(Boolean).join(" ")})
          </h1>
          {range && (
            <p className="font-serif text-lg font-bold text-ink">{range}</p>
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
                        <MapPin size={13} aria-hidden="true" /> {d.destination}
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
                            <BedDouble size={14} aria-hidden="true" /> {stay}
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

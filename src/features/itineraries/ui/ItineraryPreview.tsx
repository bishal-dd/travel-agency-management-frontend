"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  BedDouble,
  Check,
  Download,
  Loader2,
  MapPin,
  Plane,
  Sparkles,
  Utensils,
  X,
} from "lucide-react";
import { authClient } from "@/src/lib/auth-client";
import { useQuoteSettings } from "../../quotes/hooks/useQuotes";
import { MEALS } from "../constants/itinerary";

/**
 * The customer-facing itinerary, as on the PDF: used for a booking (real
 * dates, the customer's name) and for an itinerary template (day numbers
 * only). Callers turn their own days into PreviewDay; nothing with a price
 * goes in.
 */

/** More activities than this show in two columns, as in the PDF. */
const ACTIVITY_COLUMN_AT = 4;

/** A day's activities; a long list goes in two columns (down, then across). */
export function ActivityList({ activities }: { activities: string[] }) {
  if (!activities.length) return null;
  const columns = activities.length > ACTIVITY_COLUMN_AT;
  return (
    <ul
      className={`mt-3 text-sm text-ink ${columns ? "sm:columns-2 sm:gap-x-4" : ""}`}
    >
      {activities.map((a, i) => (
        <li key={`${i}-${a}`} className="mb-1 flex break-inside-avoid gap-2">
          <Sparkles
            size={13}
            className="mt-1 shrink-0 text-marigold"
            aria-hidden="true"
          />
          {a}
        </li>
      ))}
    </ul>
  );
}

export type ItineraryFormat = "detailed" | "images" | "brief";

export type PreviewDay = {
  key: string;
  title: string;
  destination: string;
  description: string;
  activities: string[];
  meals: string[];
  overnightLocation: string;
  /** Hotel on the day card. */
  hotel: string;
  /** Hotel in the brief table. */
  tableHotel: string;
  /** "Private vehicle & driver", service names, … */
  extras: string[];
  /** "Drukair KB 540 · DEL 07:15 – PBH 10:25" (bookings only). */
  flights?: string[];
  /** Photo links, shown in the "With images" format (at most 3). */
  images?: string[];
};

/**
 * The day's photos in fixed frames, as on the PDF: one wide; two side by
 * side; or one large with two stacked beside it. Photos fill their frame
 * (cropped, never stretched), so any size looks tidy.
 */
export function DayPhotoGrid({
  urls,
  title,
}: {
  urls: string[];
  title: string;
}) {
  const photos = urls.slice(0, 3);
  if (!photos.length) return null;
  const img = (url: string, i: number, className = "") => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={url}
      src={url}
      alt={`${title || "Day"}, photo ${i + 1}`}
      className={`size-full rounded-lg bg-mist object-cover ${className}`}
    />
  );
  if (photos.length === 1)
    return <div className="mt-3 aspect-[50/21]">{img(photos[0]!, 0)}</div>;
  if (photos.length === 2)
    return (
      <div className="mt-3 grid grid-cols-2 gap-1.5">
        {photos.map((u, i) => (
          <div key={u} className="aspect-[25/18]">
            {img(u, i)}
          </div>
        ))}
      </div>
    );
  return (
    <div className="mt-3 grid aspect-[5/2] grid-cols-[62fr_38fr] grid-rows-2 gap-1.5">
      {img(photos[0]!, 0, "row-span-2")}
      {img(photos[1]!, 1)}
      {img(photos[2]!, 2)}
    </div>
  );
}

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

/** "Classic Bhutan, 7 days" → "Classic Bhutan": the length is added from the days. */
export const tripName = (name: string) =>
  name.replace(/[\s,–—-]*\d+\s*(days?|nights?)\b.*$/i, "").trim() || name;

/** "8 Nights 9 days" */
export function tripLengthText(days: number) {
  const nights = Math.max(days - 1, 0);
  return days > 0
    ? `${nights > 0 ? `${nights} Night${nights === 1 ? "" : "s"} ` : ""}${days} day${days === 1 ? "" : "s"}`
    : "";
}

/** For PDF file names: "HMT-0001 Classic Bhutan" → "HMT-0001-Classic-Bhutan". */
export const fileSlug = (v: string) =>
  v.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** "Paro - Thimphu", "Thimphu" → ["Paro", "Thimphu"] (same as the PDF). */
export function uniquePlaces(values: string[]) {
  const seen = new Map<string, string>();
  for (const v of values)
    for (const part of v.split(/\s+[-–—]\s+|,|·|\//)) {
      const place = part.trim();
      if (place && !seen.has(place.toLowerCase()))
        seen.set(place.toLowerCase(), place);
    }
  return [...seen.values()];
}

/**
 * Brief table rows, same rules as the backend PDF: "To" is where the day
 * ends (the overnight place) and the next day starts from there.
 */
function briefRows(days: PreviewDay[]) {
  let from = "Arrival";
  return days.map((d, i) => {
    const last = i === days.length - 1;
    const destination = d.destination.trim();
    const to = d.overnightLocation.trim() || (last ? "Departure" : destination);
    const row = {
      key: d.key,
      from,
      to,
      activity: d.title,
      stay: d.tableHotel,
    };
    if (to && to !== "Departure") from = to;
    return row;
  });
}

export const FORMATS: { value: ItineraryFormat; label: string }[] = [
  { value: "detailed", label: "Detailed" },
  { value: "images", label: "With images" },
  { value: "brief", label: "Brief" },
];

export function ItineraryPreview({
  open,
  onClose,
  documentTitle,
  name,
  startDate,
  customerName,
  description,
  inclusions,
  exclusions,
  days,
  unsavedChanges,
  saveFirstHint,
  onDownload,
}: {
  open: boolean;
  onClose: () => void;
  /** Browser tab title while open (also the default name when printing). */
  documentTitle: string;
  /** Trip name without its length, e.g. "Classic Bhutan". */
  name: string;
  /** null for a template: days are numbered, not dated. */
  startDate: string | null;
  /** null for a template. */
  customerName: string | null;
  description: string | null;
  inclusions: string[];
  exclusions: string[];
  days: PreviewDay[];
  /** The PDF is built from what's saved, so edits must be saved first. */
  unsavedChanges: boolean;
  /** Tooltip on the disabled download button, e.g. "Save the booking first". */
  saveFirstHint: string;
  onDownload: (format: ItineraryFormat) => Promise<void>;
}) {
  const { data: org } = authClient.useActiveOrganization();
  const { data: settings } = useQuoteSettings();
  const [format, setFormat] = useState<ItineraryFormat>("detailed");
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  async function download() {
    setDownloading(true);
    setDownloadError(null);
    try {
      await onDownload(format);
    } catch (e) {
      setDownloadError(
        e instanceof Error ? e.message : "Couldn't create the PDF",
      );
    } finally {
      setDownloading(false);
    }
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prevTitle = document.title;
    document.body.style.overflow = "hidden";
    document.title = documentTitle;
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.title = prevTitle;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose, documentTitle]);

  if (!open || typeof document === "undefined") return null;

  const lengthText = tripLengthText(days.length);
  let range = "";
  if (startDate) {
    const end = utc(startDate);
    end.setUTCDate(end.getUTCDate() + Math.max(days.length, 1) - 1);
    range = dateRangeText(startDate, end.toISOString().slice(0, 10));
  }
  const destinations = uniquePlaces(days.map((d) => d.destination));
  const mealLabel = (m: string) => MEALS.find((x) => x.value === m)?.label ?? m;
  const tableHeaders = [
    "Day",
    ...(startDate ? ["Date"] : []),
    "From",
    "To",
    "Activity",
    "Accommodation",
  ];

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
            className="grid grid-cols-3 gap-1 rounded-full bg-mist p-1"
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
            title={unsavedChanges ? saveFirstHint : undefined}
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
          {description?.trim() && (
            <p className="mx-auto mt-3 max-w-xl whitespace-pre-line text-sm leading-relaxed text-ink">
              {description.trim()}
            </p>
          )}
          {customerName && (
            <p className="mt-2 text-sm text-ink-soft">
              Prepared for {customerName}
            </p>
          )}
          {destinations.length > 0 && (
            <p className="mt-3 text-sm text-ink">
              Destination:{" "}
              <span className="font-bold">{destinations.join(", ")}</span>
            </p>
          )}
        </header>

        {format !== "brief" ? (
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
                    const stay =
                      d.hotel ||
                      (d.overnightLocation
                        ? `Overnight in ${d.overnightLocation}`
                        : "");
                    return (
                      <li
                        key={d.key}
                        className="break-inside-avoid rounded-2xl border border-line bg-white p-5 sm:p-6 "
                      >
                        <p className="text-xs font-semibold uppercase tracking-wide text-lagoon-deep">
                          Day {i + 1}
                          {startDate && <> · {dayLabel(startDate, i)}</>}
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
                        {format === "images" && d.images && (
                          <DayPhotoGrid urls={d.images} title={d.title} />
                        )}
                        {d.flights && d.flights.length > 0 && (
                          <ul className="mt-3 space-y-1 text-sm font-semibold text-ink">
                            {d.flights.map((f) => (
                              <li key={f} className="flex gap-2">
                                <Plane
                                  size={13}
                                  className="mt-1 shrink-0 text-lagoon-deep"
                                  aria-hidden="true"
                                />
                                {f}
                              </li>
                            ))}
                          </ul>
                        )}
                        {d.description && (
                          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
                            {d.description}
                          </p>
                        )}
                        <ActivityList activities={d.activities} />
                        {(stay || meals.length > 0 || d.extras.length > 0) && (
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
                            {d.extras.map((x) => (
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
                    {tableHeaders.map((h) => (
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
                      {startDate && (
                        <td className="whitespace-nowrap border border-line px-3 py-2">
                          {dayLabel(startDate, i)}
                        </td>
                      )}
                      <td className="border border-line px-3 py-2">{r.from}</td>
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

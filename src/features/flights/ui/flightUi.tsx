import { formatDayMonth, formatWeekday } from "../../bookings/ui/bookingUi";
import {
  FLIGHT_STATUS_LABEL,
  type BookingFlight,
  type FlightStatus,
} from "../types/flight";

/** "PBH (Paro)" → "PBH"; anything else as typed. */
export const airportCode = (v: string) =>
  /^([A-Z]{3})\b/.exec(v.trim())?.[1] ?? v.trim();

/** "Sat 24 Apr" */
export const flightDay = (iso: string) =>
  `${formatWeekday(iso)} ${formatDayMonth(iso)}`;

/** "07:15 DEL → PBH 10:25" (+1 when it lands the next day). */
export function flightRoute(f: BookingFlight) {
  const nextDay =
    f.arrivalDate > f.departureDate
      ? ` (+${Math.round((Date.parse(f.arrivalDate) - Date.parse(f.departureDate)) / 86_400_000)})`
      : "";
  return [
    f.departureTime,
    `${airportCode(f.fromAirport)} → ${airportCode(f.toAirport)}`,
    f.arrivalTime ? `${f.arrivalTime}${nextDay}` : nextDay.trim() || null,
  ]
    .filter(Boolean)
    .join(" ");
}

const STATUS_CLS: Record<FlightStatus, string> = {
  requested: "bg-mist text-ink-soft",
  on_hold: "bg-marigold/25 text-ink",
  ticketed: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-red-50 text-red-700 line-through",
};

export function FlightStatusBadge({ status }: { status: FlightStatus }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_CLS[status]}`}
    >
      {FLIGHT_STATUS_LABEL[status]}
    </span>
  );
}

/** Days from today to a date (negative = past). */
export const daysUntil = (today: string, iso: string) =>
  Math.round((Date.parse(iso) - Date.parse(today)) / 86_400_000);

export function deadlineText(today: string, iso: string) {
  const d = daysUntil(today, iso);
  if (d < 0) return `Overdue by ${-d} day${d === -1 ? "" : "s"}`;
  if (d === 0) return "Issue today";
  if (d === 1) return "Issue by tomorrow";
  return `Issue by ${formatDayMonth(iso)} (${d} days)`;
}

/** "Drukair KB 540 · DEL 07:15 – PBH 10:25 (+1)": the customer-facing line, same as the PDF. */
export function flightLine(f: BookingFlight) {
  const nights = Math.round(
    (Date.parse(f.arrivalDate) - Date.parse(f.departureDate)) / 86_400_000,
  );
  const from = [f.fromAirport, f.departureTime].filter(Boolean).join(" ");
  const to = [f.toAirport, f.arrivalTime].filter(Boolean).join(" ");
  return `${f.airline} ${f.flightNumber} · ${from} – ${to}${nights > 0 ? ` (+${nights})` : ""}`;
}

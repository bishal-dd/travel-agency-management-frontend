import type {
  FestivalDate,
  FestivalOccurrence,
  FestivalSize,
} from "../types/festival";

/** A festival this many days or fewer before or after a trip is "nearby". */
export const NEARBY_DAYS = 14;

const DAY = 86_400_000;
const time = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
const daysBetween = (a: string, b: string) =>
  Math.round((time(b) - time(a)) / DAY);

export type FestivalTiming =
  | { kind: "during" }
  /** Ends `days` before the trip starts. */
  | { kind: "before"; days: number }
  /** Starts `days` after the trip ends. */
  | { kind: "after"; days: number };

/** How a festival's dates sit against a trip's from–to. */
export function festivalTiming(
  f: FestivalDate,
  from: string,
  to: string,
): FestivalTiming {
  if (f.endDate < from)
    return { kind: "before", days: daysBetween(f.endDate, from) };
  if (f.startDate > to)
    return { kind: "after", days: daysBetween(to, f.startDate) };
  return { kind: "during" };
}

/** "Ends 3 days before the trip", "Starts the day after the trip ends". */
export function timingText(t: FestivalTiming) {
  if (t.kind === "during") return "During the trip";
  const n = t.days === 1 ? "the day" : `${t.days} days`;
  return t.kind === "before"
    ? `Ends ${n} before the trip starts`
    : `Starts ${n} after the trip ends`;
}

/** Is the festival on `date` ("YYYY-MM-DD")? */
export const festivalOn = (f: FestivalDate, date: string) =>
  f.startDate <= date && date <= f.endDate;

const norm = (v: string) => v.toLowerCase().replace(/\s+/g, " ").trim();

/**
 * Is the festival's place one of these (destinations, overnight stops)?
 * "Paro" matches "Paro" and "Paro valley"; no place never matches.
 */
export function onRoute(place: string | null, places: string[]) {
  if (!place?.trim()) return false;
  const p = norm(place);
  return places.some((raw) => {
    const q = norm(raw);
    return !!q && (q === p || q.includes(p) || p.includes(q));
  });
}

/** Every place name in a list of days: destinations and overnight stops. */
export function routePlaces(
  days: {
    destination?: string | null;
    overnightLocation?: string | null;
  }[],
) {
  return days
    .flatMap((d) => [d.destination, d.overnightLocation])
    .flatMap((v) => (v ?? "").split(/\s+[-–—→]\s+|,|·|\//))
    .map((v) => v.trim())
    .filter(Boolean);
}

const SIZE_ORDER: Record<FestivalSize, number> = {
  major: 0,
  local: 1,
  small: 2,
};

export type RankedFestival = FestivalOccurrence & {
  timing: FestivalTiming;
  onRoute: boolean;
};

/**
 * During the trip first, then on the route, then bigger festivals, then by
 * date. Nearby ones further than NEARBY_DAYS are dropped.
 */
export function rankFestivals(
  occurrences: FestivalOccurrence[],
  from: string,
  to: string,
  places: string[],
): RankedFestival[] {
  return occurrences
    .map((o) => ({
      ...o,
      timing: festivalTiming(o, from, to),
      onRoute: onRoute(o.place, places),
    }))
    .filter((o) => o.timing.kind === "during" || o.timing.days <= NEARBY_DAYS)
    .sort(
      (a, b) =>
        Number(b.timing.kind === "during") -
          Number(a.timing.kind === "during") ||
        Number(b.onRoute) - Number(a.onRoute) ||
        SIZE_ORDER[a.size] - SIZE_ORDER[b.size] ||
        a.startDate.localeCompare(b.startDate),
    );
}

const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...opts, timeZone: "UTC" }).format(
    new Date(time(iso)),
  );

/** "19 Mar 2027", "19–23 Mar 2027", "29 Mar – 2 Apr 2027", across years in full. */
export function dateRangeText({ startDate: a, endDate: b }: FestivalDate) {
  const full = { day: "numeric", month: "short", year: "numeric" } as const;
  if (a === b) return fmt(a, full);
  if (a.slice(0, 4) !== b.slice(0, 4))
    return `${fmt(a, full)} – ${fmt(b, full)}`;
  if (a.slice(0, 7) === b.slice(0, 7))
    return `${fmt(a, { day: "numeric" })}–${fmt(b, full)}`;
  return `${fmt(a, { day: "numeric", month: "short" })} – ${fmt(b, full)}`;
}

/** "5 days" / "1 day". */
export function lengthText({ startDate, endDate }: FestivalDate) {
  const n = daysBetween(startDate, endDate) + 1;
  return `${n} day${n === 1 ? "" : "s"}`;
}

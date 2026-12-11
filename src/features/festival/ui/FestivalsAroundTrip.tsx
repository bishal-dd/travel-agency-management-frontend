"use client";

import { useState } from "react";
import { CalendarRange, MapPin } from "lucide-react";
import { Modal } from "../../hotel/ui/Modal";
import { useTripFestivals } from "../hooks/useTripFestivals";
import {
  NEARBY_DAYS,
  type RankedFestival,
  dateRangeText,
  timingText,
} from "../utils/festivalMatch";
import { FestivalSizeBadge } from "./FestivalBadge";

function FestivalRow({ f }: { f: RankedFestival }) {
  const during = f.timing.kind === "during";
  return (
    <li className="py-2.5">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-semibold text-ink">{f.name}</span>
          <FestivalSizeBadge size={f.size} />
          {f.onRoute && (
            <span className="inline-flex h-6 items-center gap-1 rounded-full bg-lagoon-tint px-2.5 text-xs font-semibold text-lagoon-deep">
              <MapPin size={11} aria-hidden="true" /> On the route
            </span>
          )}
        </p>
        <p className="mt-0.5 text-sm text-ink-soft">
          {dateRangeText(f)}
          {f.place && ` · ${f.place}`}
        </p>
        <p
          className={`mt-0.5 text-xs font-semibold ${during ? "text-amber-700" : "text-ink-soft"}`}
        >
          {timingText(f.timing)}
        </p>
      </div>
    </li>
  );
}

const summaryOf = (ranked: RankedFestival[]) => {
  const during = ranked.filter((f) => f.timing.kind === "during").length;
  return during
    ? `${during} festival${during === 1 ? "" : "s"} during this trip`
    : `Festivals within ${NEARBY_DAYS} days of this trip`;
};

/**
 * Festivals held during from–to or within NEARBY_DAYS of it, as a panel
 * inside a form: during the trip first, then the ones on its route. Shows
 * nothing when there are none, or for a role that can't see festivals.
 */
export function FestivalsAroundTrip({
  from,
  to,
  places,
}: {
  from: string | null | undefined;
  to: string | null | undefined;
  /** The trip's destinations and overnight stops, for "On the route". */
  places: string[];
}) {
  const ranked = useTripFestivals(from, to, places);
  if (!ranked.length) return null;
  return (
    <div
      role="status"
      className="rounded-xl border border-marigold/30 bg-marigold-tint/50 px-4 py-3"
    >
      <p className="text-sm font-semibold text-ink">{summaryOf(ranked)}</p>
      <ul className="divide-y divide-marigold/20">
        {ranked.map((f) => (
          <FestivalRow key={`${f.id}-${f.startDate}`} f={f} />
        ))}
      </ul>
    </div>
  );
}

/**
 * A "Festivals" button (with how many are during the trip) that opens the
 * list in a dialog. Hidden when there are none, or for a role that can't see
 * festivals.
 */
export function FestivalsButton({
  from,
  to,
  places,
}: {
  from: string;
  to: string;
  places: string[];
}) {
  const [open, setOpen] = useState(false);
  const ranked = useTripFestivals(from, to, places);
  if (!ranked.length) return null;
  const during = ranked.filter((f) => f.timing.kind === "during").length;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-ink ring-1 ring-inset ring-line hover:ring-ink/40"
      >
        <CalendarRange size={15} aria-hidden="true" /> Festivals
        <span
          className={`tabular-nums ${during ? "text-amber-700" : "text-ink-soft"}`}
        >
          {during || ranked.length}
        </span>
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        size="sm"
        title="Festivals"
        description={summaryOf(ranked)}
      >
        <ul className="divide-y divide-line overflow-y-auto px-6 pb-4 pt-2">
          {ranked.map((f) => (
            <FestivalRow key={`${f.id}-${f.startDate}`} f={f} />
          ))}
        </ul>
      </Modal>
    </>
  );
}

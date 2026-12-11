"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Modal } from "../../hotel/ui/Modal";
import type { Festival, FestivalSize } from "../types/festival";

const SIZE_RANK: Record<FestivalSize, number> = {
  major: 0,
  local: 1,
  small: 2,
};

const DOT_STYLE: Record<FestivalSize, string> = {
  major: "bg-marigold",
  local: "bg-lagoon",
  small: "bg-ink-soft/40",
};

const SIZE_LABEL: Record<FestivalSize, string> = {
  major: "Major",
  local: "Local",
  small: "Small",
};

const pad = (n: number) => String(n).padStart(2, "0");
const monthName = (m: number) =>
  new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(2000, m, 1)),
  );
const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...opts, timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );

/** "28 Dec", "28–31 Dec", "29 Mar – 2 Apr"; with years only across a year. */
function datesText(a: string, b: string) {
  const dm = { day: "numeric", month: "short" } as const;
  if (a.slice(0, 4) !== b.slice(0, 4)) {
    const full = { ...dm, year: "numeric" } as const;
    return `${fmt(a, full)} – ${fmt(b, full)}`;
  }
  if (a === b) return fmt(a, dm);
  if (a.slice(0, 7) === b.slice(0, 7))
    return `${fmt(a, { day: "numeric" })}–${fmt(b, dm)}`;
  return `${fmt(a, dm)} – ${fmt(b, dm)}`;
}

/** Festivals shown in a month's box; the rest are behind "Show all". */
const PER_MONTH = 3;

/** The PER_MONTH biggest festivals of the month, in date order. */
function firstFew(inMonth: Occurrence[]) {
  if (inMonth.length <= PER_MONTH) return inMonth;
  const keep = new Set(
    [...inMonth]
      .sort(
        (a, b) =>
          SIZE_RANK[a.festival.size] - SIZE_RANK[b.festival.size] ||
          a.startDate.localeCompare(b.startDate),
      )
      .slice(0, PER_MONTH),
  );
  return inMonth.filter((o) => keep.has(o));
}

type Occurrence = {
  key: string;
  festival: Festival;
  startDate: string;
  endDate: string;
};

/**
 * The year as twelve months, each listing its festivals by date: "28–31 Dec
 * · Paro Tshechu · Paro". A festival running into the next month is listed
 * in both.
 */
export function FestivalCalendar({
  year,
  festivals,
  onOpen,
  onAdd,
}: {
  year: number;
  festivals: Festival[];
  /** Opens a festival, e.g. to edit it. Not given: the rows aren't buttons. */
  onOpen?: (f: Festival) => void;
  /** Adds a festival in a month ("YYYY-MM"). Not given: no Add buttons. */
  onAdd?: (month: string) => void;
}) {
  const occurrences = useMemo<Occurrence[]>(() => {
    const from = `${year}-01-01`;
    const to = `${year}-12-31`;
    return festivals
      .flatMap((festival) =>
        festival.dates
          .filter((d) => d.startDate <= to && d.endDate >= from)
          .map((d) => ({
            key: `${festival.id}-${d.startDate}`,
            festival,
            startDate: d.startDate,
            endDate: d.endDate,
          })),
      )
      .sort(
        (a, b) =>
          a.startDate.localeCompare(b.startDate) ||
          SIZE_RANK[a.festival.size] - SIZE_RANK[b.festival.size] ||
          a.festival.name.localeCompare(b.festival.name),
      );
  }, [festivals, year]);

  // The month whose festivals are open in the "Show all" dialog.
  const [allFor, setAllFor] = useState<number | null>(null);
  const monthFestivals = (m: number) => {
    const first = `${year}-${pad(m + 1)}-01`;
    const last = `${year}-${pad(m + 1)}-31`;
    return occurrences.filter((o) => o.startDate <= last && o.endDate >= first);
  };

  const now = new Date();
  const thisMonth = now.getFullYear() === year ? now.getMonth() : undefined;

  return (
    <div className="p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-soft">
        {(Object.keys(SIZE_LABEL) as FestivalSize[]).map((s) => (
          <span key={s} className="inline-flex items-center gap-1.5">
            <span
              className={`size-2.5 rounded-full ${DOT_STYLE[s]}`}
              aria-hidden="true"
            />
            {SIZE_LABEL[s]}
          </span>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {Array.from({ length: 12 }, (_, m) => {
          const inMonth = monthFestivals(m);
          const shown = firstFew(inMonth);
          const current = m === thisMonth;
          return (
            <section
              key={m}
              aria-label={`${monthName(m)} ${year}`}
              className={`group rounded-xl border p-3 transition-colors hover:border-ink/25 ${
                current ? "border-ink/40" : "border-line"
              }`}
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                  {monthName(m)}
                  {current && (
                    <span className="rounded-full bg-mist px-2 py-0.5 text-[11px] font-semibold text-ink-soft">
                      This month
                    </span>
                  )}
                </h3>
                {onAdd && (
                  <button
                    type="button"
                    onClick={() => onAdd(`${year}-${pad(m + 1)}`)}
                    aria-label={`Add festival in ${monthName(m)} ${year}`}
                    title={`Add festival in ${monthName(m)}`}
                    className="inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-ink-soft ring-1 ring-inset ring-line transition-colors hover:bg-lagoon-tint hover:text-lagoon-deep hover:ring-lagoon/30 group-hover:text-lagoon-deep focus-visible:text-lagoon-deep"
                  >
                    <Plus size={13} aria-hidden="true" /> Add
                  </button>
                )}
              </div>
              {inMonth.length === 0 ? (
                <p className="text-sm text-ink-soft/70">No festivals</p>
              ) : (
                <>
                  <ul className="space-y-0.5 text-sm">
                    {shown.map((o) => (
                      <li key={o.key}>
                        <Row occurrence={o} onOpen={onOpen} />
                      </li>
                    ))}
                  </ul>
                  {inMonth.length > shown.length && (
                    <button
                      type="button"
                      onClick={() => setAllFor(m)}
                      className="mt-1.5 inline-flex h-7 items-center rounded-full px-2.5 text-xs font-semibold text-lagoon-deep transition-colors hover:bg-lagoon-tint"
                    >
                      Show all {inMonth.length}
                    </button>
                  )}
                </>
              )}
            </section>
          );
        })}
      </div>

      <Modal
        open={allFor !== null}
        onClose={() => setAllFor(null)}
        size="sm"
        title={
          allFor !== null
            ? `Festivals in ${monthName(allFor)} ${year}`
            : "Festivals"
        }
        description={
          allFor !== null
            ? `${monthFestivals(allFor).length} festivals, by date`
            : undefined
        }
      >
        {allFor !== null && (
          <ul className="space-y-0.5 overflow-y-auto px-6 pb-5 pt-2 text-sm">
            {monthFestivals(allFor).map((o) => (
              <li key={o.key}>
                <Row
                  occurrence={o}
                  onOpen={
                    onOpen &&
                    ((f) => {
                      setAllFor(null);
                      onOpen(f);
                    })
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </div>
  );
}

function Row({
  occurrence: o,
  onOpen,
}: {
  occurrence: Occurrence;
  onOpen?: (f: Festival) => void;
}) {
  const content = (
    <>
      <span className="shrink-0 font-semibold tabular-nums text-ink">
        {datesText(o.startDate, o.endDate)}
      </span>
      <span className="min-w-0">
        <span className="text-ink-soft">· </span>
        <span
          className={`mr-1.5 inline-block size-2 rounded-full align-middle ${DOT_STYLE[o.festival.size]}`}
          aria-hidden="true"
        />
        <span className="font-medium text-ink">{o.festival.name}</span>
        {o.festival.place && (
          <span className="text-ink-soft"> · {o.festival.place}</span>
        )}
        <span className="sr-only">, {SIZE_LABEL[o.festival.size]}</span>
      </span>
    </>
  );
  return onOpen ? (
    <button
      type="button"
      onClick={() => onOpen(o.festival)}
      className="-mx-1.5 flex w-[calc(100%+0.75rem)] items-baseline gap-1.5 rounded-md px-1.5 py-1 text-left hover:bg-mist"
    >
      {content}
    </button>
  ) : (
    <span className="flex items-baseline gap-1.5 py-1">{content}</span>
  );
}

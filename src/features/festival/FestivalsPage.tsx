"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  List,
  MapPin,
  Plus,
  Search,
} from "lucide-react";
import { useCan } from "@/src/lib/useCan";
import { ConfirmDeleteDialog } from "../shared/components/ConfirmDeleteDialog";
import {
  ListMessage,
  RowActions,
  SkeletonRows,
} from "../shared/components/ListPage";
import { useDeleteFestival, useFestivals } from "./hooks/useFestivals";
import type { Festival } from "./types/festival";
import { FestivalSizeBadge } from "./ui/FestivalBadge";
import { FestivalCalendar } from "./ui/FestivalCalendar";
import { FestivalFormDialog } from "./ui/FestivalFormDialog";
import { dateRangeText } from "./utils/festivalMatch";

const THIS_YEAR = new Date().getFullYear();
const YEARS = [THIS_YEAR, THIS_YEAR + 1];
type YearFilter = number | "all";
type View = "table" | "calendar";

/** The festival's dates in `year` (all of them for "all"). */
const datesIn = (f: Festival, year: YearFilter) =>
  year === "all"
    ? f.dates
    : f.dates.filter(
        (d) =>
          d.startDate.startsWith(String(year)) ||
          d.endDate.startsWith(String(year)),
      );

function Dates({ festival, year }: { festival: Festival; year: YearFilter }) {
  const dates = datesIn(festival, year);
  if (!dates.length)
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-700">
        <AlertCircle size={14} aria-hidden="true" />
        {year === "all" ? "No dates yet" : `No ${year} dates`}
      </span>
    );
  return (
    <ul className="space-y-0.5 text-sm tabular-nums text-ink">
      {dates.map((d) => (
        <li key={d.startDate}>{dateRangeText(d)}</li>
      ))}
    </ul>
  );
}

export function FestivalsPage() {
  const { festivals, isPending, error, refetch } = useFestivals();
  const remove = useDeleteFestival();
  const { can } = useCan();
  const canAdd = can({ festival: ["create"] });
  const canEdit = can({ festival: ["update"] });
  const canDelete = can({ festival: ["delete"] });

  const [query, setQuery] = useState("");
  const [year, setYear] = useState<YearFilter>(THIS_YEAR);
  const [missingOnly, setMissingOnly] = useState(false);
  const [view, setView] = useState<View>("table");
  // The calendar shows one year at a time, any year.
  const [calendarYear, setCalendarYear] = useState(THIS_YEAR);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Festival | null>(null);
  const [deleting, setDeleting] = useState<Festival | null>(null);

  useEffect(() => {
    if (deleting) remove.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deleting]);

  const missing = useMemo(
    () => festivals.filter((f) => datesIn(f, year).length === 0),
    [festivals, year],
  );
  // Off by itself once nothing is missing (its button is hidden then).
  const onlyMissing = missingOnly && missing.length > 0;
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    // The calendar shows every festival; "missing dates" is for the table.
    const from = view === "table" && onlyMissing ? missing : festivals;
    return from.filter(
      (f) =>
        !q ||
        f.name.toLowerCase().includes(q) ||
        (f.place ?? "").toLowerCase().includes(q),
    );
  }, [festivals, missing, onlyMissing, query, view]);

  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (f: Festival) => {
    setEditing(f);
    setFormOpen(true);
  };
  const actions = (f: Festival) =>
    canEdit && canDelete ? (
      <RowActions
        label={f.name}
        onEdit={() => openEdit(f)}
        onDelete={() => setDeleting(f)}
      />
    ) : null;

  const tab = (value: YearFilter, label: string) => (
    <button
      key={label}
      type="button"
      aria-pressed={year === value}
      onClick={() => setYear(value)}
      className={`h-8 rounded-full px-3.5 text-sm font-semibold transition-colors ${
        year === value
          ? "bg-white text-ink shadow-sm"
          : "text-ink-soft hover:text-ink"
      }`}
    >
      {label}
    </button>
  );

  const viewTab = (value: View, label: string, icon: React.ReactNode) => (
    <button
      type="button"
      aria-pressed={view === value}
      onClick={() => {
        setView(value);
        // Open the calendar on the year picked in the table.
        if (value === "calendar" && year !== "all") setCalendarYear(year);
      }}
      className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors ${
        view === value
          ? "bg-white text-ink shadow-sm"
          : "text-ink-soft hover:text-ink"
      }`}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Festivals
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            Festival dates, shown on bookings held during or near them.
          </p>
        </div>
        {canAdd && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex h-10 shrink-0 items-center gap-2 self-start rounded-full bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-lagoon-deep sm:self-auto"
          >
            <Plus size={16} /> Add festival
          </button>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-white">
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center lg:justify-between">
          <label className="relative block lg:w-80">
            <span className="sr-only">Search festivals</span>
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft"
              aria-hidden="true"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or place"
              className="h-10 w-full rounded-full border border-line bg-white pl-9 pr-4 text-sm text-ink outline-none placeholder:text-ink-soft/70 focus:border-lagoon-deep focus:ring-2 focus:ring-lagoon-deep/20"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex gap-1 rounded-full bg-mist p-1"
              role="group"
              aria-label="View"
            >
              {viewTab("table", "Table", <List size={15} aria-hidden="true" />)}
              {viewTab(
                "calendar",
                "Calendar",
                <CalendarDays size={15} aria-hidden="true" />,
              )}
            </div>
            {view === "calendar" ? (
              <div
                className="flex items-center gap-1 rounded-full bg-mist p-1"
                role="group"
                aria-label="Year"
              >
                <button
                  type="button"
                  onClick={() => setCalendarYear((y) => y - 1)}
                  aria-label={`Show ${calendarYear - 1}`}
                  className="grid size-8 place-items-center rounded-full text-ink-soft hover:bg-white hover:text-ink"
                >
                  <ChevronLeft size={16} />
                </button>
                <span
                  aria-live="polite"
                  className="min-w-12 text-center text-sm font-semibold tabular-nums text-ink"
                >
                  {calendarYear}
                </span>
                <button
                  type="button"
                  onClick={() => setCalendarYear((y) => y + 1)}
                  aria-label={`Show ${calendarYear + 1}`}
                  className="grid size-8 place-items-center rounded-full text-ink-soft hover:bg-white hover:text-ink"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            ) : (
              <div
                className="flex gap-1 rounded-full bg-mist p-1"
                role="group"
                aria-label="Year"
              >
                {YEARS.map((y) => tab(y, String(y)))}
                {tab("all", "All years")}
              </div>
            )}
            {view === "table" && festivals.length > 0 && missing.length > 0 && (
              <button
                type="button"
                aria-pressed={onlyMissing}
                onClick={() => setMissingOnly(!onlyMissing)}
                className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors ${
                  onlyMissing
                    ? "bg-amber-100 text-amber-800"
                    : "text-amber-700 ring-1 ring-inset ring-amber-200 hover:bg-amber-50"
                }`}
              >
                <AlertCircle size={14} aria-hidden="true" />
                {missing.length} missing{" "}
                {year === "all" ? "dates" : `${year} dates`}
              </button>
            )}
          </div>
        </div>

        {isPending ? (
          <SkeletonRows />
        ) : error ? (
          <ListMessage
            title="Couldn't load festivals"
            body={error.message}
            action={
              <button
                type="button"
                onClick={() => refetch()}
                className="inline-flex h-10 items-center rounded-full px-5 text-sm font-semibold ring-1 ring-inset ring-line hover:ring-ink/40"
              >
                Try again
              </button>
            }
          />
        ) : festivals.length === 0 ? (
          <ListMessage
            icon={<CalendarRange size={22} />}
            title="No festivals yet"
            body="Add the festivals you plan trips around. Bookings held during or near them will show them."
            action={
              canAdd ? (
                <button
                  type="button"
                  onClick={openAdd}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-lagoon-deep"
                >
                  <Plus size={16} /> Add your first festival
                </button>
              ) : undefined
            }
          />
        ) : shown.length === 0 ? (
          <ListMessage
            title="No matching festivals"
            body="Try a different search or year."
          />
        ) : view === "calendar" ? (
          <FestivalCalendar
            year={calendarYear}
            festivals={shown}
            onOpen={canEdit ? openEdit : undefined}
          />
        ) : (
          <>
            {/* Desktop table */}
            <table className="hidden w-full text-left md:table">
              <thead>
                <tr className="border-b border-line text-xs font-semibold uppercase tracking-wide text-ink-soft">
                  <th className="px-5 py-3 font-semibold">Festival</th>
                  <th className="px-5 py-3 font-semibold">Place</th>
                  <th className="px-5 py-3 font-semibold">Size</th>
                  <th className="px-5 py-3 font-semibold">
                    {year === "all" ? "Dates" : `Dates in ${year}`}
                  </th>
                  <th className="px-5 py-3">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shown.map((f) => (
                  <tr
                    key={f.id}
                    className="align-top transition-colors hover:bg-paper"
                  >
                    <td className="max-w-md px-5 py-4">
                      <p className="font-semibold text-ink">{f.name}</p>
                      {f.description && (
                        <p className="mt-0.5 line-clamp-2 text-sm text-ink-soft">
                          {f.description}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-sm text-ink">
                      {f.place ?? <span className="text-ink-soft">—</span>}
                    </td>
                    <td className="px-5 py-4">
                      <FestivalSizeBadge size={f.size} />
                    </td>
                    <td className="px-5 py-4">
                      <Dates festival={f} year={year} />
                    </td>
                    <td className="px-3 py-3">{actions(f)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile cards */}
            <ul className="divide-y divide-line md:hidden">
              {shown.map((f) => (
                <li key={f.id} className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">{f.name}</p>
                      {f.place && (
                        <p className="mt-0.5 flex items-center gap-1 text-sm text-ink-soft">
                          <MapPin size={13} aria-hidden="true" /> {f.place}
                        </p>
                      )}
                    </div>
                    <FestivalSizeBadge size={f.size} />
                  </div>
                  <div className="flex items-end justify-between gap-3">
                    <Dates festival={f} year={year} />
                    {actions(f)}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <FestivalFormDialog
        open={formOpen}
        festival={editing}
        onClose={() => setFormOpen(false)}
      />

      <ConfirmDeleteDialog
        open={!!deleting}
        title="Delete festival?"
        confirmLabel="Delete festival"
        isPending={remove.isPending}
        error={remove.error}
        onClose={() => setDeleting(null)}
        onConfirm={() =>
          deleting &&
          remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })
        }
      >
        <p>
          <span className="font-semibold text-ink">{deleting?.name}</span> and
          all its dates will be removed. Bookings will no longer show it. This
          can&apos;t be undone.
        </p>
      </ConfirmDeleteDialog>
    </>
  );
}

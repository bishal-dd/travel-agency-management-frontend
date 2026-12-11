"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarRange, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useCan } from "@/src/lib/useCan";
import { ConfirmDeleteDialog } from "../shared/components/ConfirmDeleteDialog";
import { ListMessage, SkeletonRows } from "../shared/components/ListPage";
import { useDeleteFestival, useFestivals } from "./hooks/useFestivals";
import type { Festival } from "./types/festival";
import { FestivalCalendar } from "./ui/FestivalCalendar";
import { FestivalFormDialog } from "./ui/FestivalFormDialog";

const THIS_YEAR = new Date().getFullYear();

export function FestivalsPage() {
  const { festivals, isPending, error, refetch } = useFestivals();
  const remove = useDeleteFestival();
  const { can } = useCan();
  const canAdd = can({ festival: ["create"] });
  const canEdit = can({ festival: ["update"] });
  const canDelete = can({ festival: ["delete"] });

  const [query, setQuery] = useState("");
  const [year, setYear] = useState(THIS_YEAR);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Festival | null>(null);
  /** "YYYY-MM" when adding from a month: its date pickers open there. */
  const [addMonth, setAddMonth] = useState<string>();
  const [deleting, setDeleting] = useState<Festival | null>(null);

  useEffect(() => {
    if (deleting) remove.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deleting]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return festivals.filter(
      (f) =>
        !q ||
        f.name.toLowerCase().includes(q) ||
        (f.place ?? "").toLowerCase().includes(q),
    );
  }, [festivals, query]);

  const openAdd = (month: string) => {
    setEditing(null);
    setAddMonth(month);
    setFormOpen(true);
  };
  const openEdit = (f: Festival) => {
    setEditing(f);
    setAddMonth(undefined);
    setFormOpen(true);
  };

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
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-white">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="relative block sm:w-80">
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
          <div
            className="flex items-center gap-1 self-start rounded-full bg-mist p-1 sm:self-auto"
            role="group"
            aria-label="Year"
          >
            <button
              type="button"
              onClick={() => setYear((y) => y - 1)}
              aria-label={`Show ${year - 1}`}
              className="grid size-8 place-items-center rounded-full text-ink-soft hover:bg-white hover:text-ink"
            >
              <ChevronLeft size={16} />
            </button>
            <span
              aria-live="polite"
              className="min-w-12 text-center text-sm font-semibold tabular-nums text-ink"
            >
              {year}
            </span>
            <button
              type="button"
              onClick={() => setYear((y) => y + 1)}
              aria-label={`Show ${year + 1}`}
              className="grid size-8 place-items-center rounded-full text-ink-soft hover:bg-white hover:text-ink"
            >
              <ChevronRight size={16} />
            </button>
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
        ) : festivals.length > 0 && shown.length === 0 ? (
          <ListMessage
            title="No matching festivals"
            body="Try a different name or place."
          />
        ) : (
          <>
            {festivals.length === 0 && (
              <div className="flex items-center gap-3 border-b border-line bg-paper px-5 py-3 text-sm text-ink-soft">
                <CalendarRange
                  size={18}
                  className="shrink-0 text-lagoon-deep"
                  aria-hidden="true"
                />
                {canAdd
                  ? "No festivals yet. Use Add on a month to add the festivals you plan trips around."
                  : "No festivals yet."}
              </div>
            )}
            <FestivalCalendar
              year={year}
              festivals={shown}
              onOpen={canEdit ? openEdit : undefined}
              onAdd={canAdd ? openAdd : undefined}
            />
          </>
        )}
      </div>

      <FestivalFormDialog
        open={formOpen}
        festival={editing}
        month={addMonth}
        onClose={() => setFormOpen(false)}
        onDelete={
          canDelete && editing
            ? () => {
                setFormOpen(false);
                setDeleting(editing);
              }
            : undefined
        }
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

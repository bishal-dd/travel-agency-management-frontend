"use client";

import { useState } from "react";
import { CalendarPlus, Loader2, Pencil, Trash2 } from "lucide-react";
import { inputCls } from "../../shared/components/FormBits";
import { Modal } from "../../hotel/ui/Modal";
import {
  useDeleteSeason,
  useSaveSeason,
  useSeasons,
} from "../hooks/useSeasons";
import { MONTHS, describeMonths } from "../seasons";
import type { PriceSeason } from "../types/season";

const MAX_SEASONS = 10;

/**
 * The agency's own seasons (festivals and the like), under Hotel seasons.
 * Like High season, each is a set of months that repeats every year.
 */
export function SeasonsSection({
  highSeasonMonths,
}: {
  highSeasonMonths: number[];
}) {
  const { data: seasons, isPending, error } = useSeasons();
  const [editing, setEditing] = useState<PriceSeason | "new" | null>(null);
  const count = seasons?.length ?? 0;

  return (
    <div className="border-t border-line pt-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-ink">Your own seasons</h3>
          <p className="mt-0.5 text-xs text-ink-soft">
            For example a festival season. Rooms can have their own price for
            these months, which wins over High and Low. Each month can be in one
            season.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing("new")}
          disabled={count >= MAX_SEASONS}
          title={
            count >= MAX_SEASONS ? `Up to ${MAX_SEASONS} seasons` : undefined
          }
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-ink ring-1 ring-inset ring-line hover:ring-ink/40 disabled:opacity-50"
        >
          <CalendarPlus size={15} aria-hidden="true" />
          Add season
        </button>
      </div>

      {isPending ? (
        <div className="mt-3 h-14 animate-pulse rounded-xl bg-mist" />
      ) : error ? (
        <p className="mt-3 text-sm text-red-700">
          Couldn&apos;t load seasons: {error.message}
        </p>
      ) : !seasons?.length ? (
        <p className="mt-3 rounded-xl bg-mist/60 px-4 py-3 text-sm text-ink-soft">
          No seasons of your own yet. Rooms use High and Low only.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl ring-1 ring-line">
          {seasons.map((s) => (
            <SeasonRow key={s.id} season={s} onEdit={() => setEditing(s)} />
          ))}
        </ul>
      )}

      {editing && (
        <SeasonDialog
          season={editing === "new" ? null : editing}
          others={(seasons ?? []).filter(
            (s) => editing === "new" || s.id !== editing.id,
          )}
          highSeasonMonths={highSeasonMonths}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function SeasonRow({
  season: s,
  onEdit,
}: {
  season: PriceSeason;
  onEdit: () => void;
}) {
  const del = useDeleteSeason();
  const [confirming, setConfirming] = useState(false);

  return (
    <li className="flex flex-wrap items-center gap-3 bg-white px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink">{s.name}</p>
        <p className="text-xs text-ink-soft">
          {describeMonths(s.months)}, every year
        </p>
      </div>
      {confirming ? (
        <div className="flex items-center gap-2 text-xs">
          <span className="text-ink-soft">
            Delete? Rooms lose their prices for it.
          </span>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="h-8 rounded-full px-3 font-semibold text-ink-soft hover:text-ink"
          >
            Keep
          </button>
          <button
            type="button"
            disabled={del.isPending}
            onClick={() => del.mutate(s.id)}
            className="inline-flex h-8 items-center gap-1 rounded-full bg-red-600 px-3 font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            {del.isPending && <Loader2 size={12} className="animate-spin" />}
            Delete
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit ${s.name}`}
            className="grid size-8 place-items-center rounded-lg text-ink-soft hover:bg-mist hover:text-ink"
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            onClick={() => setConfirming(true)}
            aria-label={`Delete ${s.name}`}
            className="grid size-8 place-items-center rounded-lg text-ink-soft hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 size={14} />
          </button>
        </div>
      )}
      {del.error && (
        <p role="alert" className="w-full text-xs text-red-700">
          {del.error.message}
        </p>
      )}
    </li>
  );
}

function SeasonDialog({
  season,
  others,
  highSeasonMonths,
  onClose,
}: {
  season: PriceSeason | null;
  others: PriceSeason[];
  highSeasonMonths: number[];
  onClose: () => void;
}) {
  const save = useSaveSeason();
  const [name, setName] = useState(season?.name ?? "");
  const [months, setMonths] = useState<number[]>(season?.months ?? []);
  const [problem, setProblem] = useState<string | null>(null);

  /** Month → the other season it's already in. */
  const takenBy = new Map<number, string>();
  for (const o of others) for (const m of o.months) takenBy.set(m, o.name);

  function toggle(m: number) {
    setMonths((ms) =>
      ms.includes(m)
        ? ms.filter((x) => x !== m)
        : [...ms, m].sort((a, b) => a - b),
    );
    setProblem(null);
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setProblem("Give the season a name.");
    if (!months.length) return setProblem("Pick at least one month.");
    setProblem(null);
    save.mutate(
      { id: season?.id, input: { name: name.trim(), months } },
      { onSuccess: onClose },
    );
  }

  return (
    <Modal
      open
      onClose={onClose}
      locked={save.isPending}
      size="sm"
      title={season ? "Edit season" : "Add season"}
      description="Rooms can have their own price in these months, every year."
    >
      <form onSubmit={onSubmit}>
        <div className="space-y-4 px-6 py-5">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink">
              Name
            </span>
            <input
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setProblem(null);
              }}
              placeholder="e.g. Festival season"
              maxLength={60}
              autoFocus
              className={inputCls}
            />
          </label>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-ink">
              Months
            </span>
            <div
              role="group"
              aria-label="Season months"
              className="grid grid-cols-4 gap-2"
            >
              {MONTHS.map((label, i) => {
                const m = i + 1;
                const on = months.includes(m);
                const taken = takenBy.get(m);
                return (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={on}
                    disabled={!!taken}
                    title={taken ? `Already in "${taken}"` : undefined}
                    onClick={() => toggle(m)}
                    className={`h-10 rounded-xl text-sm font-semibold transition-colors disabled:cursor-not-allowed ${
                      on
                        ? "bg-ink text-white"
                        : taken
                          ? "bg-mist/60 text-ink-soft/50 line-through"
                          : "bg-white text-ink-soft ring-1 ring-inset ring-line hover:text-ink hover:ring-ink/40"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-ink-soft">
              {months.length
                ? `${describeMonths(months)}, every year. ${
                    months.some((m) => highSeasonMonths.includes(m))
                      ? "Wins over High season in those months."
                      : "Wins over Low season in those months."
                  }`
                : takenBy.size
                  ? "Crossed-out months are already in another season."
                  : "Tap the months this season covers."}
            </p>
          </div>

          {(problem || save.error) && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {problem ?? save.error?.message}
            </p>
          )}
        </div>
        <div className="flex justify-end gap-2 border-t border-line px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={save.isPending}
            className="inline-flex h-10 items-center rounded-full px-5 text-sm font-semibold text-ink ring-1 ring-inset ring-line hover:ring-ink/40 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={save.isPending}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-lagoon-deep disabled:opacity-60"
          >
            {save.isPending && <Loader2 size={15} className="animate-spin" />}
            {season ? "Save season" : "Add season"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

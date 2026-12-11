"use client";

import { useEffect, useState } from "react";
import { CalendarPlus, Trash2, X } from "lucide-react";
import { DatePicker } from "@/src/components/ui/date-picker";
import { Modal } from "../../hotel/ui/Modal";
import {
  Field,
  FormFooter,
  ServerError,
  inputCls,
} from "../../shared/components/FormBits";
import { useSaveFestival } from "../hooks/useFestivals";
import {
  FESTIVAL_SIZES,
  type Festival,
  type FestivalDate,
  type FestivalSize,
} from "../types/festival";
import { dateRangeText, lengthText } from "../utils/festivalMatch";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Pass a festival to edit it; leave null to add a new one. */
  festival?: Festival | null;
  /** "YYYY-MM": the month its date pickers open on, e.g. from the calendar. */
  month?: string;
  /** Shows a Delete button when editing. */
  onDelete?: () => void;
};

const monthLabel = (month: string) =>
  new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));

type DateRow = FestivalDate & { key: number };

let nextKey = 0;
const row = (d: FestivalDate = { startDate: "", endDate: "" }): DateRow => ({
  ...d,
  key: nextKey++,
});

export function FestivalFormDialog({
  open,
  onClose,
  festival,
  month,
  onDelete,
}: Props) {
  const save = useSaveFestival();
  return (
    <Modal
      open={open}
      onClose={onClose}
      locked={save.isPending}
      size="lg"
      title={
        festival
          ? "Edit festival"
          : month
            ? `Add festival in ${monthLabel(month)}`
            : "Add festival"
      }
      description="Add its dates for each year as they're announced."
    >
      {/* Mounted on each open, so the form starts from the festival again. */}
      {open && (
        <FestivalForm
          key={festival?.id ?? `new-${month ?? ""}`}
          festival={festival ?? null}
          month={month}
          save={save}
          onClose={onClose}
          onDelete={festival ? onDelete : undefined}
        />
      )}
    </Modal>
  );
}

function FestivalForm({
  festival,
  month,
  save,
  onClose,
  onDelete,
}: {
  festival: Festival | null;
  month?: string;
  save: ReturnType<typeof useSaveFestival>;
  onClose: () => void;
  onDelete?: () => void;
}) {
  // Empty date pickers open on this month.
  const openTo = month ? `${month}-01` : undefined;
  const [name, setName] = useState(festival?.name ?? "");
  const [place, setPlace] = useState(festival?.place ?? "");
  const [size, setSize] = useState<FestivalSize>(festival?.size ?? "local");
  const [description, setDescription] = useState(festival?.description ?? "");
  // A new festival starts with one empty date to fill in.
  const [dates, setDates] = useState<DateRow[]>(() =>
    festival ? festival.dates.map((d) => row(d)) : [row()],
  );
  const [nameError, setNameError] = useState<string>();
  const [datesError, setDatesError] = useState<string>();

  // Clear an error left from the last time the dialog was open.
  const { reset } = save;
  useEffect(() => reset(), [reset]);

  const setDate = (key: number, patch: Partial<FestivalDate>) => {
    setDatesError(undefined);
    setDates((ds) =>
      ds.map((d) => {
        if (d.key !== key) return d;
        const next = { ...d, ...patch };
        // Picking a start fills an empty or earlier end: most festivals are short.
        if (
          patch.startDate &&
          (!next.endDate || next.endDate < patch.startDate)
        )
          next.endDate = patch.startDate;
        return next;
      }),
    );
  };

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    reset(); // drop the last attempt's server error
    const trimmed = name.trim();
    if (!trimmed) return setNameError("Give the festival a name.");

    // Rows left completely empty are ignored; half-filled ones are not.
    const filled = dates.filter((d) => d.startDate || d.endDate);
    if (filled.some((d) => !d.startDate || !d.endDate))
      return setDatesError("Each date needs a start and an end.");
    if (filled.some((d) => d.endDate < d.startDate))
      return setDatesError("An end date is before its start date.");
    const sorted = [...filled].sort((x, y) =>
      x.startDate.localeCompare(y.startDate),
    );
    for (let i = 1; i < sorted.length; i++)
      if (sorted[i]!.startDate <= sorted[i - 1]!.endDate)
        return setDatesError(
          `${dateRangeText(sorted[i - 1]!)} and ${dateRangeText(sorted[i]!)} overlap.`,
        );

    save.mutate(
      {
        id: festival?.id,
        data: {
          name: trimmed,
          place: place.trim() || null,
          size,
          description: description.trim() || null,
          dates: filled.map(({ startDate, endDate }) => ({
            startDate,
            endDate,
          })),
        },
      },
      { onSuccess: onClose },
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="grid gap-5 overflow-y-auto px-6 py-6 sm:grid-cols-2">
        <Field
          label="Name"
          htmlFor="festival-name"
          required
          error={nameError}
          className="sm:col-span-2"
        >
          <input
            id="festival-name"
            autoFocus
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (nameError) setNameError(undefined);
            }}
            aria-invalid={!!nameError}
            placeholder="e.g. Paro Tshechu"
            className={inputCls}
          />
        </Field>

        <Field
          label="Place"
          htmlFor="festival-place"
          hint="Matched against a booking's destinations."
        >
          <input
            id="festival-place"
            value={place}
            onChange={(e) => setPlace(e.target.value)}
            placeholder="e.g. Paro"
            className={inputCls}
          />
        </Field>

        <Field label="Size">
          <div
            className="flex gap-1 rounded-full bg-mist p-1"
            role="group"
            aria-label="Size"
          >
            {FESTIVAL_SIZES.map((s) => (
              <button
                key={s.value}
                type="button"
                aria-pressed={size === s.value}
                onClick={() => setSize(s.value)}
                className={`h-8 flex-1 rounded-full text-sm font-semibold transition-colors ${
                  size === s.value
                    ? "bg-white text-ink shadow-sm"
                    : "text-ink-soft hover:text-ink"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </Field>

        <Field
          label="Description"
          htmlFor="festival-description"
          className="sm:col-span-2"
        >
          <textarea
            id="festival-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="What guests will see, and anything to plan for"
            className={`${inputCls} h-auto resize-y py-2`}
          />
        </Field>

        <Field
          label="Dates"
          error={datesError}
          hint="One row each time it's held, e.g. each year."
          className="sm:col-span-2"
        >
          <ul className="space-y-2">
            {dates.map((d, i) => (
              <li key={d.key} className="flex items-center gap-2">
                <div className="grid min-w-0 flex-1 grid-cols-2 gap-2">
                  <DatePicker
                    value={d.startDate}
                    onChange={(v) => setDate(d.key, { startDate: v })}
                    openTo={openTo}
                    placeholder="Starts"
                    aria-label={`Date ${i + 1} start`}
                    className={inputCls}
                  />
                  <DatePicker
                    value={d.endDate}
                    onChange={(v) => setDate(d.key, { endDate: v })}
                    min={d.startDate || undefined}
                    openTo={openTo}
                    placeholder="Ends"
                    aria-label={`Date ${i + 1} end`}
                    className={inputCls}
                  />
                </div>
                <span className="hidden w-14 shrink-0 text-xs text-ink-soft sm:block">
                  {d.startDate && d.endDate && d.endDate >= d.startDate
                    ? lengthText(d)
                    : ""}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDatesError(undefined);
                    setDates((ds) => ds.filter((x) => x.key !== d.key));
                  }}
                  aria-label={`Remove date ${i + 1}`}
                  className="grid size-9 shrink-0 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-red-50 hover:text-red-600"
                >
                  <X size={15} />
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setDates((ds) => [...ds, row()])}
            className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold text-lagoon-deep ring-1 ring-inset ring-line transition-colors hover:bg-lagoon-tint"
          >
            <CalendarPlus size={15} /> Add dates
          </button>
        </Field>
      </div>

      <ServerError error={save.error} />
      <FormFooter
        onCancel={onClose}
        isPending={save.isPending}
        submitLabel={festival ? "Save changes" : "Add festival"}
        start={
          onDelete && (
            <button
              type="button"
              onClick={onDelete}
              disabled={save.isPending}
              className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 size={15} aria-hidden="true" /> Delete
            </button>
          )
        }
      />
    </form>
  );
}

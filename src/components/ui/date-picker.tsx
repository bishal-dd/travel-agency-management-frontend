"use client";

import * as React from "react";
import { CalendarDays } from "lucide-react";

import { cn } from "@/src/lib/cn";
import { Calendar } from "./calendar";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

/** "2027-03-15" → a local Date (no time zone shift). */
function toDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return undefined;
  return new Date(y, m - 1, d);
}

/** A local Date → "2027-03-15". */
function toIso(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const label = (date: Date) =>
  date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export interface DatePickerProps {
  id?: string;
  /** "YYYY-MM-DD", or "" for no date. */
  value: string;
  onChange: (value: string) => void;
  /** Earliest and latest dates that can be picked, "YYYY-MM-DD". */
  min?: string;
  max?: string;
  disabled?: boolean;
  /** Stops the form submitting without a date, like a required input. */
  required?: boolean;
  placeholder?: string;
  /** Classes for the button, e.g. the form's input classes. */
  className?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  /** Month and year dropdowns, for dates far off, like a date of birth. */
  yearPicker?: boolean;
  /** No dates after today, e.g. a date of birth. */
  noFuture?: boolean;
  /** "YYYY-MM-DD": the month the calendar opens on while there's no date. */
  openTo?: string;
}

/**
 * A date field: a button showing the date that opens shadcn's Calendar.
 * Takes and gives "YYYY-MM-DD" strings, like <input type="date">.
 */
export function DatePicker({
  id,
  value,
  onChange,
  min,
  max,
  disabled,
  required,
  placeholder = "Pick a date",
  className,
  yearPicker,
  noFuture,
  openTo,
  ...aria
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const selected = value ? toDate(value) : undefined;
  const minDate = min ? toDate(min) : undefined;
  const maxDate = max ? toDate(max) : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <span className="relative block min-w-0">
        <PopoverTrigger asChild disabled={disabled}>
          <button
            id={id}
            type="button"
            aria-label={aria["aria-label"]}
            className={cn(
              "inline-flex items-center gap-2 text-left tabular-nums disabled:cursor-not-allowed disabled:opacity-60",
              className,
              // Buttons can't be aria-invalid: show the error like an input's.
              aria["aria-invalid"] && "border-red-500",
            )}
          >
            <CalendarDays
              size={15}
              className="shrink-0 text-ink-soft"
              aria-hidden="true"
            />
            <span
              className={cn("min-w-0 truncate", !selected && "text-ink-soft")}
            >
              {selected ? label(selected) : placeholder}
            </span>
          </button>
        </PopoverTrigger>
        {required && (
          // Lets the browser block submitting with no date, as before.
          <input
            tabIndex={-1}
            aria-hidden="true"
            required
            value={value}
            onChange={() => {}}
            onFocus={() => setOpen(true)}
            className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
          />
        )}
      </span>
      <PopoverContent className="w-auto p-0" align="start">
        <PickerCalendar
          selected={selected}
          minDate={minDate}
          maxDate={maxDate}
          yearPicker={yearPicker}
          noFuture={noFuture}
          openTo={openTo ? toDate(openTo) : undefined}
          onSelect={(date) => {
            if (date) onChange(toIso(date));
            setOpen(false);
          }}
        />
        {value && !required && (
          <div className="border-t border-border px-3 py-2">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className="text-xs font-semibold text-ink-soft hover:text-ink"
            >
              Clear date
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

/**
 * The calendar inside the popover. It only renders once opened, so reading
 * today's date here never happens while the page is prerendered.
 */
function PickerCalendar({
  selected,
  minDate,
  maxDate,
  yearPicker,
  noFuture,
  openTo,
  onSelect,
}: {
  selected?: Date;
  minDate?: Date;
  maxDate?: Date;
  yearPicker?: boolean;
  noFuture?: boolean;
  openTo?: Date;
  onSelect: (date: Date | undefined) => void;
}) {
  const today = new Date();
  const latest = noFuture && (!maxDate || maxDate > today) ? today : maxDate;
  const outOfRange = [
    ...(minDate ? [{ before: minDate }] : []),
    ...(latest ? [{ after: latest }] : []),
  ];
  return (
    <Calendar
      mode="single"
      selected={selected}
      defaultMonth={selected ?? openTo ?? minDate ?? latest}
      disabled={outOfRange}
      captionLayout={yearPicker ? "dropdown" : "label"}
      startMonth={yearPicker ? (minDate ?? new Date(1920, 0)) : undefined}
      endMonth={
        yearPicker
          ? (latest ?? new Date(today.getFullYear() + 10, 11))
          : undefined
      }
      onSelect={onSelect}
    />
  );
}

"use client";

import { DatePicker } from "@/src/components/ui/date-picker";
import { useRef, useState, type FormEvent } from "react";
import { Modal } from "../../hotel/ui/Modal";
import {
  Field,
  FormFooter,
  ServerError,
  inputCls,
} from "../../shared/components/FormBits";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import type { BookingDetail } from "../../bookings/types/booking";
import { formatPrice } from "@/src/lib/format";
import { useFlightFx, useSaveBookingFlight } from "../hooks/useFlights";
import {
  FLIGHT_KINDS,
  FLIGHT_KIND_LABEL,
  FLIGHT_STATUSES,
  FLIGHT_STATUS_LABEL,
  type BookingFlight,
  type BookingFlightInput,
  type FlightKind,
} from "../types/flight";

/** Suggestions only: any airline or airport can be typed. */
const AIRLINES = ["Drukair", "Bhutan Airlines"];
export const AIRPORTS = [
  "PBH (Paro)",
  "DEL (Delhi)",
  "KTM (Kathmandu)",
  "BKK (Bangkok)",
  "SIN (Singapore)",
  "CCU (Kolkata)",
  "IXB (Bagdogra)",
  "GAU (Guwahati)",
  "DAC (Dhaka)",
  "BOM (Mumbai)",
  "BLR (Bengaluru)",
  "GYA (Gaya)",
];
const HOME_AIRPORT = "PBH (Paro)";

const OTHER = "__other__";

/**
 * Pick a common value from the shadcn Select, or "Other…" to type one in.
 * Anything already saved that isn't in the list opens as typed.
 */
function PickOrType({
  id,
  options,
  value,
  onChange,
  placeholder,
  invalid,
}: {
  id: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  invalid: boolean;
}) {
  const [typing, setTyping] = useState(
    () => value !== "" && !options.includes(value),
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const focusInput = useRef(false);
  return (
    <div className="space-y-2">
      <Select
        value={typing ? OTHER : value}
        onValueChange={(v) => {
          if (v === OTHER) {
            focusInput.current = true;
            setTyping(true);
            onChange("");
          } else {
            setTyping(false);
            onChange(v);
          }
        }}
      >
        <SelectTrigger id={id} aria-invalid={invalid && !typing}>
          <SelectValue>
            {/* Nothing picked yet: our Select has no item for "", so say so. */}
            {value === "" && !typing ? (
              <span className="text-ink-soft">Choose</span>
            ) : undefined}
          </SelectValue>
        </SelectTrigger>
        <SelectContent
          // After "Other…", put the cursor in the text box, not back on the list.
          onCloseAutoFocus={(e) => {
            if (!focusInput.current) return;
            focusInput.current = false;
            e.preventDefault();
            inputRef.current?.focus();
          }}
        >
          {options.map((o) => (
            <SelectItem key={o} value={o}>
              {o}
            </SelectItem>
          ))}
          <SelectItem value={OTHER}>Other…</SelectItem>
        </SelectContent>
      </Select>
      {typing && (
        <input
          aria-label={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          ref={inputRef}
          aria-invalid={invalid}
          className={inputCls}
        />
      )}
    </div>
  );
}

type Form = {
  kind: FlightKind;
  status: BookingFlightInput["status"];
  airline: string;
  flightNumber: string;
  fromAirport: string;
  toAirport: string;
  departureDate: string;
  departureTime: string;
  arrivalDate: string;
  arrivalTime: string;
  pnr: string;
  ticketingDeadline: string;
  passengerCount: string;
  /** Traveller name → ticket number; only the ones on this flight. */
  tickets: Record<string, string>;
  farePrice: string;
  fareCost: string;
  /** The currency the fare is typed in, e.g. BTN on a USD booking. */
  fareCurrency: string;
  notes: string;
};

/** Currencies a fare can be entered in (any with a rate converts). */
const FARE_CURRENCIES = ["BTN", "USD", "INR", "EUR"];

/** "8500" BTN at 0.011765 → "100.00" (a preview; the server converts exactly). */
const convertPreview = (amount: string, fxRate: string) =>
  (Math.round(Number(amount) * Number(fxRate) * 100) / 100).toFixed(2);

function initialForm(
  booking: BookingDetail,
  flight: BookingFlight | null,
  kind: FlightKind,
): Form {
  if (flight)
    return {
      kind: flight.kind,
      status: flight.status,
      airline: flight.airline,
      flightNumber: flight.flightNumber,
      fromAirport: flight.fromAirport,
      toAirport: flight.toAirport,
      departureDate: flight.departureDate,
      departureTime: flight.departureTime ?? "",
      arrivalDate: flight.arrivalDate,
      arrivalTime: flight.arrivalTime ?? "",
      pnr: flight.pnr ?? "",
      ticketingDeadline: flight.ticketingDeadline ?? "",
      passengerCount: String(flight.passengerCount),
      tickets: Object.fromEntries(
        flight.passengers.map((p) => [p.name, p.ticketNumber ?? ""]),
      ),
      // Entered in another currency: edit it as entered.
      farePrice: flight.sourceCurrency
        ? (flight.sourceFarePrice ?? "")
        : flight.farePrice,
      fareCost: flight.sourceCurrency
        ? (flight.sourceFareCost ?? "")
        : (flight.fareCost ?? ""),
      fareCurrency: flight.sourceCurrency ?? booking.currency,
      notes: flight.notes ?? "",
    };

  // New: everyone on the booking flies, on the first / last day.
  const date = kind === "departure" ? booking.endDate : booking.startDate;
  const names = booking.travellers.map((t) => t.name).filter(Boolean);
  return {
    kind,
    status: "requested",
    airline: AIRLINES[0]!,
    flightNumber: "",
    fromAirport: kind === "departure" ? HOME_AIRPORT : "",
    toAirport: kind === "arrival" ? HOME_AIRPORT : "",
    departureDate: date,
    departureTime: "",
    arrivalDate: date,
    arrivalTime: "",
    pnr: "",
    ticketingDeadline: "",
    passengerCount: String(
      Math.max(booking.adults + booking.children, names.length, 1),
    ),
    tickets: Object.fromEntries(names.map((n) => [n, ""])),
    farePrice: "",
    fareCost: "",
    fareCurrency: booking.currency,
    notes: "",
  };
}

type Errors = Partial<Record<keyof Form, string>>;

function validate(f: Form): Errors {
  const e: Errors = {};
  if (!f.airline.trim()) e.airline = "Enter the airline";
  if (!f.flightNumber.trim()) e.flightNumber = "Enter the flight number";
  if (!f.fromAirport.trim()) e.fromAirport = "Where it leaves from";
  if (!f.toAirport.trim()) e.toAirport = "Where it lands";
  if (!f.departureDate) e.departureDate = "Pick a date";
  if (!f.arrivalDate) e.arrivalDate = "Pick a date";
  else if (f.departureDate && f.arrivalDate < f.departureDate)
    e.arrivalDate = "Can't land before it leaves";
  const count = Number(f.passengerCount);
  const named = Object.keys(f.tickets).length;
  if (!Number.isInteger(count) || count < 1)
    e.passengerCount = "At least 1 passenger";
  else if (count < named)
    e.passengerCount = `${named} travellers are ticked, so at least ${named}`;
  const money = /^\d{1,8}(\.\d{1,2})?$/;
  if (f.farePrice.trim() && !money.test(f.farePrice.trim()))
    e.farePrice = "Enter an amount like 450 or 450.50";
  if (f.fareCost.trim() && !money.test(f.fareCost.trim()))
    e.fareCost = "Enter an amount like 400 or 400.50";
  return e;
}

function toInput(f: Form): BookingFlightInput {
  const orNull = (v: string) => (v.trim() === "" ? null : v.trim());
  return {
    kind: f.kind,
    status: f.status,
    airline: f.airline.trim(),
    flightNumber: f.flightNumber.trim(),
    fromAirport: f.fromAirport.trim(),
    toAirport: f.toAirport.trim(),
    departureDate: f.departureDate,
    departureTime: orNull(f.departureTime),
    arrivalDate: f.arrivalDate,
    arrivalTime: orNull(f.arrivalTime),
    pnr: orNull(f.pnr),
    ticketingDeadline: orNull(f.ticketingDeadline),
    passengerCount: Number(f.passengerCount),
    passengers: Object.entries(f.tickets).map(([name, ticketNumber]) => ({
      name,
      ticketNumber: orNull(ticketNumber),
    })),
    farePrice: f.farePrice.trim() || "0",
    fareCost: orNull(f.fareCost),
    fareCurrency: f.fareCurrency,
    notes: orNull(f.notes),
  };
}

/** Mount it per flight (it starts from `flight` / `defaultKind`). */
export function FlightDialog({
  open,
  onClose,
  booking,
  flight,
  defaultKind = "arrival",
}: {
  open: boolean;
  onClose: () => void;
  booking: BookingDetail;
  /** null = add a new flight. */
  flight: BookingFlight | null;
  defaultKind?: FlightKind;
}) {
  const save = useSaveBookingFlight();
  const [form, setForm] = useState<Form>(() =>
    initialForm(booking, flight, defaultKind),
  );
  const [errors, setErrors] = useState<Errors>({});

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  // Everyone who could be on the flight: the booking's travellers, plus any
  // names saved on it before a traveller was renamed or removed.
  const names = [
    ...new Set([
      ...booking.travellers.map((t) => t.name).filter(Boolean),
      ...Object.keys(form.tickets),
    ]),
  ];

  function toggle(name: string, on: boolean) {
    setForm((f) => {
      const tickets = { ...f.tickets };
      if (on) tickets[name] = "";
      else delete tickets[name];
      const count = Number(f.passengerCount) || 0;
      const named = Object.keys(tickets).length;
      return {
        ...f,
        tickets,
        passengerCount: String(Math.max(count, named, 1)),
      };
    });
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    save.mutate(
      { bookingId: booking.id, flightId: flight?.id, flight: toInput(form) },
      { onSuccess: onClose },
    );
  }

  const count = Number(form.passengerCount) || 0;
  const fare = Number(form.farePrice) || 0;

  // A fare in another currency: the rate it converts at, for the preview.
  const converting = form.fareCurrency !== booking.currency;
  // Unchanged since it was saved: it keeps the rate it was saved at.
  const savedFx =
    flight?.sourceCurrency === form.fareCurrency &&
    sameAmount(flight.sourceFarePrice, form.farePrice) &&
    sameAmount(flight.sourceFareCost, form.fareCost)
      ? flight.fxRate
      : null;
  const fx = useFlightFx(
    booking.id,
    form.fareCurrency,
    open && converting && !savedFx,
  );
  const fxRate = converting ? (savedFx ?? fx.data?.fxRate ?? null) : null;
  const inBooking = (amount: string) =>
    formatPrice(convertPreview(amount, fxRate!), booking.currency);
  const currencyOptions = [
    ...new Set([booking.currency, ...FARE_CURRENCIES, form.fareCurrency]),
  ];

  let fareHint: string;
  if (!converting)
    fareHint =
      fare > 0 && count > 0
        ? `Customer pays ${(fare * count).toFixed(2)} for ${count}.`
        : "What the customer pays. Leave empty if flights are paid separately.";
  else if (fare > 0 && fxRate)
    fareHint = `= ${inBooking(form.farePrice)} each. Customer pays ${formatPrice((Number(convertPreview(form.farePrice, fxRate)) * count).toFixed(2), booking.currency)} for ${count}.`;
  else fareHint = "What the customer pays.";

  let currencyHint = "The currency on the airline's invoice.";
  if (converting && fx.isLoading && !savedFx)
    currencyHint = "Getting the exchange rate…";
  else if (converting && fxRate)
    currencyHint = `${rateText(fxRate, form.fareCurrency, booking.currency)}${
      savedFx ? ", the rate it was saved at." : ". Converted when saved."
    }`;

  const costHint =
    converting && Number(form.fareCost) > 0 && fxRate
      ? `= ${inBooking(form.fareCost)} each.`
      : "What the agency pays the airline.";

  return (
    <Modal
      open={open}
      onClose={onClose}
      locked={save.isPending}
      title={flight ? "Edit flight" : "Add flight"}
      description="Record a flight booked with the airline or a consolidator."
    >
      <form
        onSubmit={onSubmit}
        noValidate
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="grid flex-1 grid-cols-1 gap-x-4 gap-y-5 overflow-y-auto px-6 py-6 sm:grid-cols-2">
          <Field label="Flight" htmlFor="flight-kind">
            <Select
              value={form.kind}
              onValueChange={(v) => set("kind", v as FlightKind)}
            >
              <SelectTrigger id="flight-kind">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FLIGHT_KINDS.map((k) => (
                  <SelectItem key={k} value={k}>
                    {FLIGHT_KIND_LABEL[k]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Status" htmlFor="flight-status">
            <Select
              value={form.status}
              onValueChange={(v) => set("status", v as Form["status"])}
            >
              <SelectTrigger id="flight-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FLIGHT_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {FLIGHT_STATUS_LABEL[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field
            label="Airline"
            htmlFor="flight-airline"
            required
            error={errors.airline}
          >
            <PickOrType
              id="flight-airline"
              options={AIRLINES}
              value={form.airline}
              onChange={(v) => set("airline", v)}
              placeholder="Airline name"
              invalid={!!errors.airline}
            />
          </Field>
          <Field
            label="Flight number"
            htmlFor="flight-number"
            required
            error={errors.flightNumber}
          >
            <input
              id="flight-number"
              value={form.flightNumber}
              onChange={(e) => set("flightNumber", e.target.value)}
              placeholder="KB 540"
              aria-invalid={!!errors.flightNumber}
              className={`${inputCls} uppercase`}
            />
          </Field>

          <Field
            label="From"
            htmlFor="flight-from"
            required
            error={errors.fromAirport}
          >
            <PickOrType
              id="flight-from"
              options={AIRPORTS}
              value={form.fromAirport}
              onChange={(v) => set("fromAirport", v)}
              placeholder="Airport code or name"
              invalid={!!errors.fromAirport}
            />
          </Field>
          <Field
            label="To"
            htmlFor="flight-to"
            required
            error={errors.toAirport}
          >
            <PickOrType
              id="flight-to"
              options={AIRPORTS}
              value={form.toAirport}
              onChange={(v) => set("toAirport", v)}
              placeholder="Airport code or name"
              invalid={!!errors.toAirport}
            />
          </Field>

          <div className="grid grid-cols-[minmax(0,1fr)_8.5rem] gap-2">
            <Field
              label="Departs"
              htmlFor="flight-dep-date"
              required
              error={errors.departureDate}
            >
              <DatePicker
                id="flight-dep-date"
                value={form.departureDate}
                onChange={(v) => {
                  // Most flights land the same day: keep them together.
                  setForm((f) => ({
                    ...f,
                    departureDate: v,
                    arrivalDate:
                      f.arrivalDate === f.departureDate || f.arrivalDate < v
                        ? v
                        : f.arrivalDate,
                  }));
                }}
                aria-invalid={!!errors.departureDate}
                className={inputCls}
              />
            </Field>
            <Field label="Time" htmlFor="flight-dep-time">
              <input
                id="flight-dep-time"
                type="time"
                value={form.departureTime}
                onChange={(e) => set("departureTime", e.target.value)}
                className={inputCls}
              />
            </Field>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_8.5rem] gap-2">
            <Field
              label="Lands"
              htmlFor="flight-arr-date"
              required
              error={errors.arrivalDate}
            >
              <DatePicker
                id="flight-arr-date"
                value={form.arrivalDate}
                min={form.departureDate}
                onChange={(v) => set("arrivalDate", v)}
                aria-invalid={!!errors.arrivalDate}
                className={inputCls}
              />
            </Field>
            <Field label="Time" htmlFor="flight-arr-time">
              <input
                id="flight-arr-time"
                type="time"
                value={form.arrivalTime}
                onChange={(e) => set("arrivalTime", e.target.value)}
                className={inputCls}
              />
            </Field>
          </div>

          <Field
            label="Booking reference (PNR)"
            htmlFor="flight-pnr"
            hint="The airline's reference for this booking."
          >
            <input
              id="flight-pnr"
              value={form.pnr}
              onChange={(e) => set("pnr", e.target.value)}
              placeholder="ABC123"
              className={`${inputCls} uppercase`}
            />
          </Field>
          <Field
            label="Ticketing deadline"
            htmlFor="flight-deadline"
            hint="Issue tickets by this date or the seats are released."
          >
            <DatePicker
              id="flight-deadline"
              value={form.ticketingDeadline}
              onChange={(v) => set("ticketingDeadline", v)}
              className={inputCls}
            />
          </Field>

          {/* Passengers */}
          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 text-sm font-medium text-ink">
              Passengers and ticket numbers
            </legend>
            {names.length === 0 ? (
              <p className="text-sm text-ink-soft">
                Add the travellers to the booking to record a ticket number for
                each. For now, enter how many are flying.
              </p>
            ) : (
              <ul className="space-y-2">
                {names.map((name) => {
                  const on = name in form.tickets;
                  return (
                    <li
                      key={name}
                      className="grid grid-cols-[minmax(0,1fr)_12rem] items-center gap-3"
                    >
                      <label className="flex min-w-0 items-center gap-2 text-sm text-ink">
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={(e) => toggle(name, e.target.checked)}
                          className="size-4 accent-lagoon-deep"
                        />
                        <span className="truncate">{name}</span>
                      </label>
                      <input
                        aria-label={`Ticket number for ${name}`}
                        value={form.tickets[name] ?? ""}
                        disabled={!on}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            tickets: { ...f.tickets, [name]: e.target.value },
                          }))
                        }
                        placeholder="Ticket number"
                        className={`${inputCls} h-9 disabled:bg-mist/60 disabled:text-ink-soft`}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </fieldset>

          <Field
            label="Passengers"
            htmlFor="flight-pax"
            required
            error={errors.passengerCount}
            hint="Used for the price: fare × passengers."
          >
            <input
              id="flight-pax"
              type="number"
              min={1}
              inputMode="numeric"
              value={form.passengerCount}
              onChange={(e) => set("passengerCount", e.target.value)}
              aria-invalid={!!errors.passengerCount}
              className={inputCls}
            />
          </Field>
          <Field
            label="Fare currency"
            htmlFor="flight-currency"
            error={
              converting && !savedFx && fx.error
                ? `${fx.error.message}, or enter the fare in ${booking.currency}.`
                : undefined
            }
            hint={currencyHint}
          >
            <Select
              value={form.fareCurrency}
              onValueChange={(v) => set("fareCurrency", v)}
            >
              <SelectTrigger id="flight-currency">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {currencyOptions.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c === booking.currency ? `${c} (booking currency)` : c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field
            label={`Fare per passenger (${form.fareCurrency})`}
            htmlFor="flight-price"
            error={errors.farePrice}
            hint={fareHint}
          >
            <input
              id="flight-price"
              inputMode="decimal"
              value={form.farePrice}
              onChange={(e) => set("farePrice", e.target.value)}
              placeholder="0.00"
              aria-invalid={!!errors.farePrice}
              className={inputCls}
            />
          </Field>
          <Field
            label={`Cost per passenger (${form.fareCurrency})`}
            htmlFor="flight-cost"
            error={errors.fareCost}
            hint={costHint}
          >
            <input
              id="flight-cost"
              inputMode="decimal"
              value={form.fareCost}
              onChange={(e) => set("fareCost", e.target.value)}
              placeholder="0.00"
              aria-invalid={!!errors.fareCost}
              className={inputCls}
            />
          </Field>

          <Field label="Notes" htmlFor="flight-notes" className="sm:col-span-2">
            <textarea
              id="flight-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="Baggage, seats, meal requests…"
              className={`${inputCls} h-auto py-2`}
            />
          </Field>
        </div>

        <ServerError error={save.error} />
        <FormFooter
          onCancel={onClose}
          isPending={save.isPending}
          submitLabel={flight ? "Save flight" : "Add flight"}
        />
      </form>
    </Modal>
  );
}

const sameAmount = (saved: string | null, typed: string) =>
  saved == null
    ? typed.trim() === ""
    : typed.trim() !== "" && Number(saved) === Number(typed);

/** Readable way round: "1 USD = 85.00 BTN", not "1 BTN = 0.01 USD". */
function rateText(fxRate: string, from: string, to: string) {
  const rate = Number(fxRate);
  return rate < 1
    ? `1 ${to} = ${(1 / rate).toFixed(2)} ${from}`
    : `1 ${from} = ${rate.toFixed(2)} ${to}`;
}

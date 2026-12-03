"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Loader2, Minus, Plus } from "lucide-react";
import { useCreateRoom } from "../hooks/useCreateRoom";
import { useUpdateRoom } from "../hooks/useUpdateRoom";
import type { CreateRoomPayload, Room, UpdateRoomPayload } from "../types/room";
import { Modal } from "../../hotel/ui/Modal";
import { usePricingSettings } from "../../settings/hooks/usePricingSettings";
import { describeMonths } from "../../settings/seasons";
import { useSeasons } from "../../settings/hooks/useSeasons";

const ROOM_TYPES = [
  "Single",
  "Double",
  "Twin",
  "Triple",
  "Family",
  "Deluxe",
  "Suite",
];

type FormState = {
  name: string;
  description: string;
  roomType: string;
  maxAdults: number;
  maxChildren: number;
  totalRooms: number;
  /** High season rate per room per night; "" = not set. */
  ratePrice: string;
  rateCost: string;
  /** Low season rate; "" = same as high season. */
  lowPrice: string;
  lowCost: string;
  /** The agency's own seasons, by season id; "" = that night's High / Low. */
  seasonPrices: Record<string, { price: string; cost: string }>;
  rateCurrency: string;
  status: "active" | "inactive";
};

/** BTN first: hotels usually charge agencies in ngultrum. */
const RATE_CURRENCIES = ["BTN", "USD", "INR", "EUR"];

const isMoney = (v: string) =>
  /^\d{1,8}(\.\d{1,2})?$/.test(v.trim().replace(/,/g, ""));
/** "10200.00" → "10200", null → "" */
const moneyText = (v: string | null | undefined) =>
  v == null ? "" : String(Number(v));

const empty: FormState = {
  name: "",
  description: "",
  roomType: "",
  maxAdults: 2,
  maxChildren: 0,
  totalRooms: 1,
  ratePrice: "",
  rateCost: "",
  lowPrice: "",
  lowCost: "",
  seasonPrices: {},
  rateCurrency: "BTN",
  status: "active",
};

function fromRoom(r: Room): FormState {
  return {
    name: r.name,
    description: r.description ?? "",
    roomType: r.roomType,
    maxAdults: r.maxAdults,
    maxChildren: r.maxChildren,
    totalRooms: r.totalRooms,
    ratePrice: moneyText(r.ratePrice),
    rateCost: moneyText(r.rateCost),
    lowPrice: moneyText(r.lowPrice),
    lowCost: moneyText(r.lowCost),
    seasonPrices: Object.fromEntries(
      (r.seasonRates ?? []).map((x) => [
        x.seasonId,
        { price: moneyText(x.price), cost: moneyText(x.cost) },
      ]),
    ),
    rateCurrency: r.rateCurrency ?? "BTN",
    status: r.status,
  };
}

/** Field errors; season inputs use "season:<id>:price" / ":cost". */
type Errors = Partial<Record<keyof FormState | `season:${string}`, string>>;

function validate(f: FormState): Errors {
  const e: Errors = {};
  if (!f.name.trim()) e.name = "Room name is required.";
  if (!f.roomType.trim()) e.roomType = "Room type is required.";
  if (!Number.isInteger(f.maxAdults) || f.maxAdults < 1)
    e.maxAdults = "At least 1 adult.";
  if (!Number.isInteger(f.maxChildren) || f.maxChildren < 0)
    e.maxChildren = "Can't be negative.";
  if (!Number.isInteger(f.totalRooms) || f.totalRooms < 1)
    e.totalRooms = "At least 1 room.";
  if (f.ratePrice.trim() && !isMoney(f.ratePrice))
    e.ratePrice = "Enter an amount like 120 or 10200.";
  if (f.rateCost.trim() && !isMoney(f.rateCost))
    e.rateCost = "Enter an amount like 90 or 7500.";
  if (f.lowPrice.trim() && !isMoney(f.lowPrice))
    e.lowPrice = "Enter an amount like 100 or 8500.";
  if (f.lowCost.trim() && !isMoney(f.lowCost))
    e.lowCost = "Enter an amount like 70 or 6000.";
  for (const [id, v] of Object.entries(f.seasonPrices)) {
    if (v.price.trim() && !isMoney(v.price))
      e[`season:${id}:price`] = "Enter an amount like 150.";
    if (v.cost.trim() && !isMoney(v.cost))
      e[`season:${id}:cost`] = "Enter an amount like 110.";
  }
  return e;
}

const inputCls =
  "h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none transition-shadow placeholder:text-ink-soft/70 focus:border-lagoon-deep focus:ring-2 focus:ring-lagoon-deep/20 aria-[invalid=true]:border-red-500";

function Field({
  label,
  hint,
  required,
  error,
  className = "",
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <span className="mb-1.5 block text-sm font-medium text-ink">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs text-red-600">{error}</span>
      ) : (
        hint && <span className="mt-1 block text-xs text-ink-soft">{hint}</span>
      )}
    </div>
  );
}

/** − [ n ] + counter; typing a number directly also works. */
function Stepper({
  value,
  onChange,
  min,
  label,
  invalid,
}: {
  value: number;
  onChange: (n: number) => void;
  min: number;
  label: string;
  invalid?: boolean;
}) {
  const btn =
    "grid size-10 shrink-0 place-items-center text-ink-soft transition-colors hover:bg-mist hover:text-ink disabled:opacity-40";
  return (
    <div
      className={`flex h-10 items-center overflow-hidden rounded-lg border bg-white ${
        invalid ? "border-red-500" : "border-line"
      }`}
    >
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className={btn}
      >
        <Minus size={14} />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        aria-label={label}
        value={Number.isNaN(value) ? "" : value}
        onChange={(e) =>
          onChange(e.target.value === "" ? NaN : Number(e.target.value))
        }
        className="h-full w-full min-w-0 border-x border-line bg-transparent text-center text-sm font-semibold text-ink outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button
        type="button"
        aria-label={`Increase ${label}`}
        onClick={() => onChange((Number.isNaN(value) ? min : value) + 1)}
        className={btn}
      >
        <Plus size={14} />
      </button>
    </div>
  );
}

type Props = {
  open: boolean;
  onClose: () => void;
  hotelId: string;
  /** Pass a room to edit it; leave null to add a new one. */
  room?: Room | null;
};

export function RoomFormDialog({ open, onClose, hotelId, room }: Props) {
  const isEdit = !!room;
  const create = useCreateRoom();
  const update = useUpdateRoom();
  const isPending = isEdit ? update.isPending : create.isPending;
  const error = isEdit ? update.error : create.error;

  const [form, setForm] = useState<FormState>(empty);
  const { data: pricing } = usePricingSettings();
  const highMonths = pricing ? describeMonths(pricing.highSeasonMonths) : null;
  // Each of the agency's own seasons gets a price row.
  const { data: allSeasons } = useSeasons();
  const ownSeasons = allSeasons ?? [];
  const [errors, setErrors] = useState<Errors>({});

  // Fresh form + cleared server errors each time it opens.
  useEffect(() => {
    if (!open) return;
    setForm(room ? fromRoom(room) : empty);
    setErrors({});
    create.reset();
    update.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, room]);

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((x) => ({ ...x, [key]: undefined }));
  }

  function setSeasonPrice(id: string, key: "price" | "cost", value: string) {
    setForm((f) => ({
      ...f,
      seasonPrices: {
        ...f.seasonPrices,
        [id]: {
          ...(f.seasonPrices[id] ?? { price: "", cost: "" }),
          [key]: value,
        },
      },
    }));
    const k = `season:${id}:${key}` as const;
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    const money = (v: string) => (v.trim() ? v.trim().replace(/,/g, "") : null);
    const seasonRates = Object.entries(form.seasonPrices)
      .map(([seasonId, v]) => ({
        seasonId,
        price: money(v.price),
        cost: money(v.cost),
      }))
      .filter((r) => r.price || r.cost);

    const base = {
      name: form.name.trim(),
      roomType: form.roomType.trim(),
      maxAdults: form.maxAdults,
      maxChildren: form.maxChildren,
      totalRooms: form.totalRooms,
      // Empty = no rate (null clears an existing one on edit).
      ratePrice: form.ratePrice.trim()
        ? form.ratePrice.trim().replace(/,/g, "")
        : null,
      rateCost: form.rateCost.trim()
        ? form.rateCost.trim().replace(/,/g, "")
        : null,
      lowPrice: form.lowPrice.trim()
        ? form.lowPrice.trim().replace(/,/g, "")
        : null,
      lowCost: form.lowCost.trim()
        ? form.lowCost.trim().replace(/,/g, "")
        : null,
      // All season prices; ended seasons (not shown) keep what they had.
      seasonRates: seasonRates,
      rateCurrency:
        form.ratePrice.trim() ||
        form.rateCost.trim() ||
        form.lowPrice.trim() ||
        form.lowCost.trim() ||
        seasonRates.length
          ? form.rateCurrency
          : null,
      status: form.status,
    };

    if (room) {
      const data: UpdateRoomPayload = {
        ...base,
        // null clears a description that was removed
        description: form.description.trim() || null,
      };
      update.updateRoom(
        { roomId: room.id, hotelId, data },
        { onSuccess: onClose },
      );
    } else {
      const payload: CreateRoomPayload = {
        ...base,
        hotelId,
        description: form.description.trim() || undefined,
      };
      create.createRoom(payload, { onSuccess: onClose });
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      locked={isPending}
      title={isEdit ? "Edit room" : "Add room"}
      description={
        isEdit
          ? `Update ${room!.name}.`
          : "Add a room type guests can be booked into at this hotel."
      }
    >
      <form
        onSubmit={onSubmit}
        noValidate
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="grid flex-1 grid-cols-1 gap-x-4 gap-y-5 overflow-y-auto px-6 py-6 sm:grid-cols-2">
          <Field
            label="Room name"
            required
            error={errors.name}
            className="sm:col-span-2"
          >
            <input
              autoFocus
              value={form.name}
              onChange={(e) => setField("name", e.target.value)}
              aria-invalid={!!errors.name}
              aria-label="Room name"
              placeholder="e.g. Deluxe Valley View"
              className={inputCls}
            />
          </Field>

          <Field
            label="Room type"
            required
            error={errors.roomType}
            className="sm:col-span-2"
          >
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label="Common room types"
            >
              {ROOM_TYPES.map((t) => {
                const on = form.roomType.toLowerCase() === t.toLowerCase();
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setField("roomType", t)}
                    className={`h-8 rounded-full px-3.5 text-sm font-semibold transition-colors ${
                      on
                        ? "bg-ink text-white"
                        : "bg-mist text-ink-soft hover:text-ink"
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
            <input
              value={form.roomType}
              onChange={(e) => setField("roomType", e.target.value)}
              aria-invalid={!!errors.roomType}
              aria-label="Room type"
              placeholder="Or type your own"
              className={`${inputCls} mt-2`}
            />
          </Field>

          <Field label="Description" className="sm:col-span-2">
            <textarea
              value={form.description}
              onChange={(e) => setField("description", e.target.value)}
              aria-label="Description"
              rows={3}
              placeholder="Bed setup, view, size, amenities"
              className={`${inputCls} h-auto resize-y py-2`}
            />
          </Field>

          <Field label="Max adults" error={errors.maxAdults}>
            <Stepper
              label="max adults"
              min={1}
              value={form.maxAdults}
              invalid={!!errors.maxAdults}
              onChange={(n) => setField("maxAdults", n)}
            />
          </Field>

          <Field label="Max children" error={errors.maxChildren}>
            <Stepper
              label="max children"
              min={0}
              value={form.maxChildren}
              invalid={!!errors.maxChildren}
              onChange={(n) => setField("maxChildren", n)}
            />
          </Field>

          <Field
            label="Number of rooms"
            hint="How many of this room the hotel has."
            error={errors.totalRooms}
          >
            <Stepper
              label="number of rooms"
              min={1}
              value={form.totalRooms}
              invalid={!!errors.totalRooms}
              onChange={(n) => setField("totalRooms", n)}
            />
          </Field>

          <Field label="Status">
            <div className="flex gap-1 rounded-full bg-mist p-1">
              {(["active", "inactive"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={form.status === s}
                  onClick={() => setField("status", s)}
                  className={`h-8 flex-1 rounded-full text-sm font-semibold capitalize transition-colors ${
                    form.status === s
                      ? "bg-white text-ink shadow-sm"
                      : "text-ink-soft hover:text-ink"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </Field>

          <div className="space-y-3 border-t border-line pt-5 sm:col-span-2">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-ink">
                  Rates per room per night
                </p>
                <p className="text-xs text-ink-soft">
                  Used to price this room on bookings, night by night by season.
                  {highMonths && (
                    <> High season is {highMonths} (Settings, Pricing).</>
                  )}{" "}
                  Leave low season empty if the price doesn&apos;t change.
                </p>
              </div>
              <div className="relative w-[6.5rem] shrink-0">
                <select
                  value={form.rateCurrency}
                  onChange={(e) => setField("rateCurrency", e.target.value)}
                  aria-label="Rate currency"
                  className={`${inputCls} appearance-none pr-8`}
                >
                  {[...new Set([form.rateCurrency, ...RATE_CURRENCIES])].map(
                    (c) => (
                      <option key={c}>{c}</option>
                    ),
                  )}
                </select>
                <ChevronDown
                  size={14}
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-soft"
                />
              </div>
            </div>

            <div
              role="table"
              aria-label="Rates per room per night"
              className="grid grid-cols-[6.5rem_1fr_1fr] items-start gap-x-3 gap-y-2 sm:grid-cols-[9.5rem_1fr_1fr]"
            >
              <span role="columnheader">
                <span className="sr-only">Season</span>
              </span>
              <span role="columnheader" className="text-xs text-ink-soft">
                <span className="block font-medium text-ink">Price</span>
                Customer pays
              </span>
              <span role="columnheader" className="text-xs text-ink-soft">
                <span className="block font-medium text-ink">Cost</span>
                You pay the hotel
              </span>

              {(
                [
                  ["High season", "ratePrice", "rateCost", "Not set"],
                  ["Low season", "lowPrice", "lowCost", "Same as high"],
                ] as const
              ).map(([label, priceKey, costKey, placeholder]) => (
                <div key={label} role="row" className="contents">
                  <span
                    role="rowheader"
                    className="flex h-10 items-center text-sm font-medium text-ink"
                  >
                    {label}
                  </span>
                  <div role="cell">
                    <input
                      inputMode="decimal"
                      value={form[priceKey]}
                      onChange={(e) => setField(priceKey, e.target.value)}
                      aria-invalid={!!errors[priceKey]}
                      aria-label={`${label} price per night`}
                      placeholder={placeholder}
                      className={`${inputCls} text-right font-semibold tabular-nums`}
                    />
                    {errors[priceKey] && (
                      <span className="mt-1 block text-xs text-red-600">
                        {errors[priceKey]}
                      </span>
                    )}
                  </div>
                  <div role="cell">
                    <input
                      inputMode="decimal"
                      value={form[costKey]}
                      onChange={(e) => setField(costKey, e.target.value)}
                      aria-invalid={!!errors[costKey]}
                      aria-label={`${label} cost per night`}
                      placeholder={placeholder}
                      className={`${inputCls} text-right tabular-nums`}
                    />
                    {errors[costKey] && (
                      <span className="mt-1 block text-xs text-red-600">
                        {errors[costKey]}
                      </span>
                    )}
                  </div>
                </div>
              ))}

              {ownSeasons.map((season) => {
                const v = form.seasonPrices[season.id] ?? {
                  price: "",
                  cost: "",
                };
                return (
                  <div key={season.id} role="row" className="contents">
                    <span role="rowheader" className="min-w-0 py-1 text-sm">
                      <span
                        className="block truncate font-medium text-ink"
                        title={season.name}
                      >
                        {season.name}
                      </span>
                      <span className="block truncate text-[11px] text-ink-soft">
                        {describeMonths(season.months)}
                      </span>
                    </span>
                    {(["price", "cost"] as const).map((key) => {
                      const err = errors[`season:${season.id}:${key}`];
                      return (
                        <div role="cell" key={key}>
                          <input
                            inputMode="decimal"
                            value={v[key]}
                            onChange={(e) =>
                              setSeasonPrice(season.id, key, e.target.value)
                            }
                            aria-invalid={!!err}
                            aria-label={`${season.name} ${key} per night`}
                            placeholder="High / Low"
                            className={`${inputCls} text-right tabular-nums ${key === "price" ? "font-semibold" : ""}`}
                          />
                          {err && (
                            <span className="mt-1 block text-xs text-red-600">
                              {err}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            {ownSeasons.length > 0 && (
              <p className="text-xs text-ink-soft">
                Empty season prices use that night&apos;s High or Low price.
              </p>
            )}
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="mx-6 mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {error.message}
          </p>
        )}

        <div className="flex justify-end gap-2 border-t border-line px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="inline-flex h-10 items-center rounded-full px-5 text-sm font-semibold text-ink ring-1 ring-inset ring-line hover:ring-ink/40 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-lagoon-deep disabled:opacity-60"
          >
            {isPending && <Loader2 size={15} className="animate-spin" />}
            {isPending ? "Saving..." : isEdit ? "Save changes" : "Add room"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BedDouble,
  ImageIcon,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
  ChipPicker,
  Field,
  inputCls,
} from "@/src/features/shared/components/FormBits";
import { TagInput } from "@/src/features/shared/components/TagInput";
import { StarPicker } from "@/src/features/hotel/ui/StarRating";
import { ROOM_TYPES } from "@/src/features/room/ui/RoomFormDialog";
import {
  CATEGORIES as SERVICE_CATEGORIES,
  DURATION_PRESETS,
} from "@/src/features/service/ui/ServiceFormDialog";
import {
  DESTINATIONS,
  EXCLUSIONS,
  INCLUSIONS,
  ITINERARY_CATEGORIES,
} from "@/src/features/itineraries/constants/itinerary";
import { DayFormDialogView } from "@/src/features/itineraries/ui/DayFormDialog";
import type { DraftDay } from "@/src/features/itineraries/utils/editorState";
import type {
  ItineraryHotelSummary,
  ItineraryServiceSummary,
  Meal,
} from "@/src/features/itineraries/types/itinerary";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { uploadLibraryImage } from "../api/library";
import { useAdminLibrary } from "../hooks/useLibrary";
import type {
  LibraryData,
  LibraryHotelData,
  LibraryItineraryData,
  LibraryKind,
  LibraryServiceData,
} from "../types/library";

/**
 * The HMT admin's forms for library items: the same fields as the agency
 * dashboard's. Prices are copied on import; each agency can change its copy.
 */

export const EMPTY: {
  hotel: LibraryHotelData;
  service: LibraryServiceData;
  itinerary: LibraryItineraryData;
} = {
  hotel: {
    name: "",
    description: null,
    address: "",
    city: "",
    country: "Bhutan",
    contactNumber: null,
    email: null,
    website: null,
    starRating: null,
    rooms: [],
    amenities: [],
  },
  service: {
    name: "",
    description: null,
    category: "",
    durationMinutes: null,
    price: null,
    cost: null,
    currency: "BTN",
  },
  itinerary: {
    name: "",
    description: null,
    category: null,
    destinations: [],
    coverImageUrl: null,
    inclusions: [],
    exclusions: [],
    days: [],
  },
};

type EditorProps<T> = {
  initial: T;
  /** Day photo links, by file name (itineraries). */
  imageUrls?: Record<string, string>;
  saving: boolean;
  error: Error | null;
  submitLabel: string;
  /** Saved and nothing changed since: show "Saved". */
  saved?: boolean;
  onSave: (data: T) => void;
};

export function LibraryEditor({
  kind,
  ...props
}: { kind: LibraryKind } & EditorProps<LibraryData>) {
  if (kind === "hotel")
    return <HotelEditor {...(props as EditorProps<LibraryHotelData>)} />;
  if (kind === "service")
    return <ServiceEditor {...(props as EditorProps<LibraryServiceData>)} />;
  return <ItineraryEditor {...(props as EditorProps<LibraryItineraryData>)} />;
}

// ---------- shared pieces ----------

const text = (v: string | null | undefined) => v ?? "";
const orNull = (v: string) => v.trim() || null;

/** The owner's forms offer these; "Other" takes any 3-letter code. */
const CURRENCIES = ["BTN", "USD", "INR", "EUR"];
/** Typed amount → stored amount: commas dropped, "" = not set. */
const amount = (v: string) => orNull(v.replace(/,/g, ""));
const isMoney = (v: string | null) =>
  v === null || /^\d{1,10}(\.\d{1,2})?$/.test(v);
const isCurrency = (v: string | null) => !!v && /^[A-Z]{3}$/.test(v);

function CurrencyPicker({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  const known = CURRENCIES.includes(value);
  return (
    <div className="flex gap-2">
      <Select
        value={known ? value : "__other"}
        onValueChange={(v) => onChange(v === "__other" ? "" : v)}
      >
        <SelectTrigger aria-label={label} className="w-28 font-semibold">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {CURRENCIES.map((c) => (
            <SelectItem key={c} value={c}>
              {c}
            </SelectItem>
          ))}
          <SelectItem value="__other">Other</SelectItem>
        </SelectContent>
      </Select>
      {!known && (
        <input
          aria-label={`${label} code`}
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          maxLength={3}
          placeholder="e.g. THB"
          className={`${inputCls} w-28 font-mono uppercase`}
        />
      )}
    </div>
  );
}

function MoneyInput({
  value,
  onChange,
  label,
  placeholder,
  strong,
}: {
  value: string | null;
  onChange: (v: string | null) => void;
  label: string;
  placeholder: string;
  strong?: boolean;
}) {
  return (
    <input
      inputMode="decimal"
      value={text(value)}
      onChange={(e) => onChange(amount(e.target.value))}
      aria-invalid={!isMoney(value)}
      aria-label={label}
      placeholder={placeholder}
      className={`${inputCls} text-right tabular-nums ${strong ? "font-semibold" : ""}`}
    />
  );
}

function Card({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-line bg-white">
      <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h2 className="font-semibold text-ink">{title}</h2>
          {description && (
            <p className="mt-0.5 text-sm text-ink-soft">{description}</p>
          )}
        </div>
        {action}
      </div>
      <div className="px-5 py-5">{children}</div>
    </section>
  );
}

function SaveBar({
  saving,
  error,
  saved,
  dirty,
  submitLabel,
  problem,
}: {
  saving: boolean;
  error: Error | null;
  saved?: boolean;
  dirty: boolean;
  submitLabel: string;
  problem?: string;
}) {
  return (
    <div className="sticky bottom-0 z-10 -mx-1 flex items-center justify-end gap-3 rounded-2xl border border-line bg-white/95 px-5 py-3 shadow-lift backdrop-blur">
      {problem || error ? (
        <p role="alert" className="mr-auto text-sm text-red-700">
          {problem || error?.message}
        </p>
      ) : saved && !dirty ? (
        <p className="mr-auto text-sm text-emerald-700">Saved.</p>
      ) : (
        <p className="mr-auto text-xs text-ink-soft">
          Agencies get a copy on import and can change anything, prices
          included.
        </p>
      )}
      <button
        type="submit"
        disabled={saving || !dirty}
        className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold whitespace-nowrap text-white hover:bg-lagoon-deep disabled:opacity-40"
      >
        {saving && (
          <Loader2 size={15} className="animate-spin" aria-hidden="true" />
        )}
        {saving ? "Saving…" : submitLabel}
      </button>
    </div>
  );
}

/** JSON with object keys sorted, so key order doesn't count as a change. */
function stable(v: unknown): string {
  return JSON.stringify(v, (_, x) =>
    x && typeof x === "object" && !Array.isArray(x)
      ? Object.fromEntries(
          Object.entries(x).sort(([a], [b]) => a.localeCompare(b)),
        )
      : x,
  );
}

function useDirty<T>(initial: T, value: T) {
  return useMemo(() => stable(initial) !== stable(value), [initial, value]);
}

// ---------- hotel ----------

type Room = LibraryHotelData["rooms"][number];
const emptyRoom = (): Room => ({
  name: "",
  description: null,
  roomType: "Double",
  maxAdults: 2,
  maxChildren: 0,
  totalRooms: 1,
  ratePrice: null,
  rateCost: null,
  lowPrice: null,
  lowCost: null,
  rateCurrency: "BTN",
});

function HotelEditor({
  initial,
  saving,
  error,
  saved,
  submitLabel,
  onSave,
}: EditorProps<LibraryHotelData>) {
  const [h, setH] = useState(initial);
  const [problem, setProblem] = useState("");
  const dirty = useDirty(initial, h);
  const set = <K extends keyof LibraryHotelData>(
    key: K,
    value: LibraryHotelData[K],
  ) => {
    setH((x) => ({ ...x, [key]: value }));
    setProblem("");
  };
  const setAmenity = (
    i: number,
    patch: Partial<LibraryHotelData["amenities"][number]>,
  ) =>
    set(
      "amenities",
      h.amenities.map((a, j) => (j === i ? { ...a, ...patch } : a)),
    );
  const setRoom = (i: number, patch: Partial<Room>) =>
    set(
      "rooms",
      h.rooms.map((r, j) => (j === i ? { ...r, ...patch } : r)),
    );

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!h.name.trim()) return setProblem("Give the hotel a name.");
    if (!h.address.trim() || !h.city.trim() || !h.country.trim())
      return setProblem("Address, town and country are needed.");
    if (h.rooms.some((r) => !r.name.trim() || !r.roomType.trim()))
      return setProblem("Every room needs a name and a type.");
    if (h.amenities.some((a) => !a.name.trim()))
      return setProblem("Every amenity needs a name.");
    for (const r of h.rooms) {
      const amounts = [r.ratePrice, r.rateCost, r.lowPrice, r.lowCost];
      if (!amounts.every(isMoney))
        return setProblem(
          `${r.name || "A room"}: enter amounts like 1500 or 99.50.`,
        );
      if (amounts.some((v) => v !== null) && !isCurrency(r.rateCurrency))
        return setProblem(
          `${r.name || "A room"}: pick a currency (a 3-letter code).`,
        );
    }
    const names = h.rooms.map((r) => r.name.trim().toLowerCase());
    if (new Set(names).size !== names.length)
      return setProblem("Two rooms have the same name.");
    onSave({
      ...h,
      name: h.name.trim(),
      address: h.address.trim(),
      city: h.city.trim(),
      country: h.country.trim(),
      rooms: h.rooms.map((r) => ({ ...r, name: r.name.trim() })),
      amenities: h.amenities.map((a) => ({ ...a, name: a.name.trim() })),
    });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Card title="Hotel">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Hotel name" required className="sm:col-span-2">
            <input
              value={h.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="e.g. Zhiwa Ling Heritage"
              className={inputCls}
              aria-label="Hotel name"
            />
          </Field>
          <Field label="Description" className="sm:col-span-2">
            <textarea
              value={text(h.description)}
              onChange={(e) => set("description", orNull(e.target.value))}
              rows={3}
              aria-label="Description"
              className={`${inputCls} h-auto resize-y py-2`}
            />
          </Field>
          <Field label="Star rating" className="sm:col-span-2">
            <StarPicker
              value={h.starRating ?? undefined}
              onChange={(v) => set("starRating", v ?? null)}
            />
          </Field>
          <Field label="Address" required className="sm:col-span-2">
            <input
              value={h.address}
              onChange={(e) => set("address", e.target.value)}
              placeholder="e.g. Satsam Chorten, Paro"
              className={inputCls}
              aria-label="Address"
            />
          </Field>
          <Field label="Town" required>
            <input
              value={h.city}
              list="lib-towns"
              onChange={(e) => set("city", e.target.value)}
              placeholder="e.g. Paro"
              className={inputCls}
              aria-label="Town"
            />
            <datalist id="lib-towns">
              {DESTINATIONS.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
          </Field>
          <Field label="Country" required>
            <input
              value={h.country}
              onChange={(e) => set("country", e.target.value)}
              className={inputCls}
              aria-label="Country"
            />
          </Field>
          <Field label="Phone">
            <input
              value={text(h.contactNumber)}
              onChange={(e) => set("contactNumber", orNull(e.target.value))}
              className={inputCls}
              aria-label="Phone"
            />
          </Field>
          <Field label="Email">
            <input
              type="email"
              value={text(h.email)}
              onChange={(e) => set("email", orNull(e.target.value))}
              className={inputCls}
              aria-label="Email"
            />
          </Field>
          <Field label="Website" className="sm:col-span-2">
            <input
              value={text(h.website)}
              onChange={(e) => set("website", orNull(e.target.value))}
              placeholder="https://"
              className={inputCls}
              aria-label="Website"
            />
          </Field>
        </div>
      </Card>

      <Card
        title={`Rooms · ${h.rooms.length}`}
        description="Room types agencies get. They add their own rates per room after importing."
        action={
          <button
            type="button"
            onClick={() => set("rooms", [...h.rooms, emptyRoom()])}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-ink ring-1 ring-line ring-inset hover:ring-ink/40"
          >
            <Plus size={14} aria-hidden="true" /> Add room
          </button>
        }
      >
        {!h.rooms.length ? (
          <p className="text-sm text-ink-soft">No rooms yet.</p>
        ) : (
          <ul className="space-y-4">
            {h.rooms.map((r, i) => (
              <li key={i} className="rounded-xl border border-line p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <BedDouble size={15} aria-hidden="true" />
                    Room {i + 1}
                  </p>
                  <button
                    type="button"
                    aria-label={`Remove room ${i + 1}`}
                    onClick={() =>
                      set(
                        "rooms",
                        h.rooms.filter((_, j) => j !== i),
                      )
                    }
                    className="grid size-8 place-items-center rounded-lg text-ink-soft hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Room name" required className="sm:col-span-3">
                    <input
                      value={r.name}
                      onChange={(e) => setRoom(i, { name: e.target.value })}
                      placeholder="e.g. Deluxe Room"
                      className={inputCls}
                      aria-label={`Room ${i + 1} name`}
                    />
                  </Field>
                  <Field label="Room type" required className="sm:col-span-3">
                    <ChipPicker
                      label={`Room ${i + 1} type`}
                      options={ROOM_TYPES}
                      value={r.roomType}
                      onPick={(v) => setRoom(i, { roomType: v })}
                    />
                  </Field>
                  <Field label="Max adults">
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={r.maxAdults}
                      onChange={(e) =>
                        setRoom(i, { maxAdults: Number(e.target.value) || 1 })
                      }
                      className={inputCls}
                      aria-label={`Room ${i + 1} max adults`}
                    />
                  </Field>
                  <Field label="Max children">
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={r.maxChildren}
                      onChange={(e) =>
                        setRoom(i, { maxChildren: Number(e.target.value) || 0 })
                      }
                      className={inputCls}
                      aria-label={`Room ${i + 1} max children`}
                    />
                  </Field>
                  <Field label="Number of rooms">
                    <input
                      type="number"
                      min={1}
                      value={r.totalRooms}
                      onChange={(e) =>
                        setRoom(i, { totalRooms: Number(e.target.value) || 1 })
                      }
                      className={inputCls}
                      aria-label={`Room ${i + 1} number of rooms`}
                    />
                  </Field>
                  <Field label="Description" className="sm:col-span-3">
                    <input
                      value={text(r.description)}
                      onChange={(e) =>
                        setRoom(i, { description: orNull(e.target.value) })
                      }
                      className={inputCls}
                      aria-label={`Room ${i + 1} description`}
                    />
                  </Field>
                  <div className="space-y-3 border-t border-line pt-4 sm:col-span-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          Rates per room per night
                        </p>
                        <p className="text-xs text-ink-soft">
                          Copied to agencies on import; each agency can change
                          them. Leave low season empty if the price doesn&apos;t
                          change.
                        </p>
                      </div>
                      <CurrencyPicker
                        label={`Room ${i + 1} rate currency`}
                        value={r.rateCurrency ?? "BTN"}
                        onChange={(v) => setRoom(i, { rateCurrency: v })}
                      />
                    </div>
                    <div className="grid grid-cols-[6.5rem_1fr_1fr] items-center gap-x-3 gap-y-2 sm:grid-cols-[9.5rem_1fr_1fr]">
                      <span />
                      <span className="text-xs text-ink-soft">
                        <span className="block font-medium text-ink">
                          Price
                        </span>
                        Customer pays
                      </span>
                      <span className="text-xs text-ink-soft">
                        <span className="block font-medium text-ink">Cost</span>
                        Agency pays the hotel
                      </span>
                      {(
                        [
                          ["High season", "ratePrice", "rateCost", "Not set"],
                          ["Low season", "lowPrice", "lowCost", "Same as high"],
                        ] as const
                      ).map(([label, priceKey, costKey, placeholder]) => (
                        <div key={label} className="contents">
                          <span className="text-sm font-medium text-ink">
                            {label}
                          </span>
                          <MoneyInput
                            strong
                            label={`Room ${i + 1} ${label} price per night`}
                            value={r[priceKey]}
                            placeholder={placeholder}
                            onChange={(v) => setRoom(i, { [priceKey]: v })}
                          />
                          <MoneyInput
                            label={`Room ${i + 1} ${label} cost per night`}
                            value={r[costKey]}
                            placeholder={placeholder}
                            onChange={(v) => setRoom(i, { [costKey]: v })}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card
        title={`Amenities · ${h.amenities.length}`}
        action={
          <button
            type="button"
            onClick={() =>
              set("amenities", [
                ...h.amenities,
                { name: "", description: null },
              ])
            }
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-ink ring-1 ring-line ring-inset hover:ring-ink/40"
          >
            <Plus size={14} aria-hidden="true" /> Add amenity
          </button>
        }
      >
        {!h.amenities.length ? (
          <p className="text-sm text-ink-soft">No amenities yet.</p>
        ) : (
          <ul className="space-y-4">
            {h.amenities.map((a, i) => (
              <li
                key={i}
                className="flex gap-3 rounded-xl border border-line p-4"
              >
                <div className="grid min-w-0 flex-1 gap-4">
                  <Field label="Name" required>
                    <input
                      value={a.name}
                      onChange={(e) => setAmenity(i, { name: e.target.value })}
                      placeholder="e.g. Hot stone bath"
                      className={inputCls}
                      aria-label={`Amenity ${i + 1} name`}
                    />
                  </Field>
                  <Field label="Description">
                    <textarea
                      value={text(a.description)}
                      onChange={(e) =>
                        setAmenity(i, { description: orNull(e.target.value) })
                      }
                      rows={2}
                      placeholder="Hours, extra cost, anything guests should know"
                      aria-label={`Amenity ${i + 1} description`}
                      className={`${inputCls} h-auto resize-y py-2`}
                    />
                  </Field>
                </div>
                <button
                  type="button"
                  aria-label={`Remove amenity ${i + 1}`}
                  onClick={() =>
                    set(
                      "amenities",
                      h.amenities.filter((_, j) => j !== i),
                    )
                  }
                  className="grid size-8 shrink-0 place-items-center rounded-lg text-ink-soft hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <SaveBar
        saving={saving}
        error={error}
        saved={saved}
        dirty={dirty}
        submitLabel={submitLabel}
        problem={problem}
      />
    </form>
  );
}

// ---------- service ----------

function ServiceEditor({
  initial,
  saving,
  error,
  saved,
  submitLabel,
  onSave,
}: EditorProps<LibraryServiceData>) {
  const [s, setS] = useState(initial);
  const [problem, setProblem] = useState("");
  const dirty = useDirty(initial, s);
  const set = <K extends keyof LibraryServiceData>(
    key: K,
    value: LibraryServiceData[K],
  ) => {
    setS((x) => ({ ...x, [key]: value }));
    setProblem("");
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!s.name.trim()) return setProblem("Give the service a name.");
    if (!s.category.trim()) return setProblem("Pick or type a category.");
    if (!isMoney(s.price) || !isMoney(s.cost))
      return setProblem("Enter amounts like 1500 or 99.50.");
    if (!isCurrency(s.currency))
      return setProblem("Pick a currency (a 3-letter code).");
    onSave({ ...s, name: s.name.trim(), category: s.category.trim() });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Card
        title="Service"
        description="The price and cost are copied to agencies on import; each agency can change them."
      >
        <div className="grid gap-4">
          <Field label="Service name" required>
            <input
              value={s.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="e.g. Paro airport transfer"
              className={inputCls}
              aria-label="Service name"
            />
          </Field>
          <Field label="Category" required>
            <ChipPicker
              label="Common categories"
              options={SERVICE_CATEGORIES}
              value={s.category}
              onPick={(v) => set("category", v)}
            />
            <input
              value={s.category}
              onChange={(e) => set("category", e.target.value)}
              placeholder="Or type your own"
              className={`${inputCls} mt-2`}
              aria-label="Category"
            />
          </Field>
          <Field label="Price">
            <div className="flex gap-2">
              <CurrencyPicker
                label="Currency"
                value={s.currency}
                onChange={(v) => set("currency", v)}
              />
              <MoneyInput
                strong
                label="Price"
                value={s.price}
                placeholder="Not set"
                onChange={(v) => set("price", v)}
              />
            </div>
          </Field>
          <Field
            label="Cost"
            hint={`What the agency pays per unit, in ${s.currency || "the same currency"}. Optional; used for profit and what suppliers are owed.`}
          >
            <MoneyInput
              label="Cost"
              value={s.cost}
              placeholder="Not set"
              onChange={(v) => set("cost", v)}
            />
          </Field>
          <Field label="Duration (minutes)">
            <ChipPicker
              label="Common durations"
              options={DURATION_PRESETS.map((p) => p.label)}
              value={
                DURATION_PRESETS.find((p) => p.minutes === s.durationMinutes)
                  ?.label ?? ""
              }
              onPick={(label) =>
                set(
                  "durationMinutes",
                  DURATION_PRESETS.find((p) => p.label === label)?.minutes ??
                    null,
                )
              }
            />
            <input
              inputMode="numeric"
              value={s.durationMinutes ?? ""}
              onChange={(e) => {
                const n = Number(e.target.value);
                set(
                  "durationMinutes",
                  e.target.value.trim() && Number.isInteger(n) && n > 0
                    ? n
                    : null,
                );
              }}
              placeholder="Minutes"
              className={`${inputCls} mt-2 max-w-40`}
              aria-label="Duration in minutes"
            />
          </Field>
          <Field label="Description">
            <textarea
              value={text(s.description)}
              onChange={(e) => set("description", orNull(e.target.value))}
              rows={4}
              aria-label="Description"
              className={`${inputCls} h-auto resize-y py-2`}
            />
          </Field>
        </div>
      </Card>
      <SaveBar
        saving={saving}
        error={error}
        saved={saved}
        dirty={dirty}
        submitLabel={submitLabel}
        problem={problem}
      />
    </form>
  );
}

// ---------- itinerary ----------

type Overview = Omit<LibraryItineraryData, "days">;

const newKey = () => crypto.randomUUID();

function ItineraryEditor({
  initial,
  imageUrls = {},
  saving,
  error,
  saved,
  submitLabel,
  onSave,
}: EditorProps<LibraryItineraryData>) {
  const hotelRows = useAdminLibrary({ kind: "hotel" });
  const serviceRows = useAdminLibrary({ kind: "service" });
  const hotels: ItineraryHotelSummary[] = useMemo(
    () =>
      (hotelRows.data ?? []).map((h) => ({
        id: h.id,
        name: h.name,
        city: h.city ?? "",
      })),
    [hotelRows.data],
  );
  const services: ItineraryServiceSummary[] = useMemo(
    () =>
      (serviceRows.data ?? []).map((s) => ({
        id: s.id,
        name: s.name,
        category: s.category ?? "",
        durationMinutes: null,
        // Library services have no price: the agency sets it.
        price: "",
        currency: "",
        status: s.status === "published" ? "active" : "inactive",
      })),
    [serviceRows.data],
  );

  const toDraft = (d: LibraryItineraryData["days"][number]): DraftDay => {
    const h = d.hotelItemId ? hotels.find((x) => x.id === d.hotelItemId) : null;
    return {
      key: newKey(),
      title: d.title,
      description: text(d.description),
      destination: text(d.destination),
      activities: d.activities,
      meals: d.meals as Meal[],
      overnightLocation: text(d.overnightLocation),
      suggestedHotel: d.hotelItemId
        ? (h ?? { id: d.hotelItemId, name: "Hotel", city: "" })
        : null,
      images: d.images.map((file) => ({ file, url: imageUrls[file] ?? "" })),
      services: d.services.map(({ itemId, quantity }) => ({
        quantity,
        service: services.find((x) => x.id === itemId) ?? {
          id: itemId,
          name: "Service",
          category: "",
          durationMinutes: null,
          price: "",
          currency: "",
          status: "active",
        },
      })),
    };
  };
  const fromDraft = (d: DraftDay): LibraryItineraryData["days"][number] => ({
    title: d.title.trim(),
    description: orNull(d.description),
    destination: orNull(d.destination),
    activities: d.activities,
    meals: d.meals,
    overnightLocation: orNull(d.overnightLocation),
    hotelItemId: d.suggestedHotel?.id ?? null,
    services: d.services.map((s) => ({
      itemId: s.service.id,
      quantity: s.quantity,
    })),
    images: d.images.map((i) => i.file),
  });

  const { days: initialDays, ...initialOverview } = initial;
  const [overview, setOverview] = useState<Overview>(initialOverview);
  const [days, setDays] = useState<DraftDay[] | null>(null);
  const [problem, setProblem] = useState("");
  const [editing, setEditing] = useState<{
    index: number;
    day: DraftDay;
  } | null>(null);

  // Days need the library's hotels and services to show names: build them
  // once those have loaded.
  const ready = hotelRows.isSuccess && serviceRows.isSuccess;
  if (ready && days === null) setDays(initialDays.map(toDraft));
  const current: LibraryItineraryData = {
    ...overview,
    days: (days ?? []).map(fromDraft),
  };
  const dirty = useDirty(initial, ready && days ? current : initial);

  const set = <K extends keyof Overview>(key: K, value: Overview[K]) => {
    setOverview((x) => ({ ...x, [key]: value }));
    setProblem("");
  };
  const move = (i: number, by: -1 | 1) =>
    setDays((ds) => {
      if (!ds) return ds;
      const next = [...ds];
      const [d] = next.splice(i, 1);
      next.splice(i + by, 0, d!);
      return next;
    });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!overview.name.trim()) return setProblem("Give the itinerary a name.");
    onSave({ ...current, name: overview.name.trim() });
  }

  return (
    <>
      <form onSubmit={submit} noValidate className="space-y-5">
        <Card title="Itinerary">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" required className="sm:col-span-2">
              <input
                value={overview.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. Classic Bhutan, 7 days"
                className={inputCls}
                aria-label="Itinerary name"
              />
            </Field>
            <Field label="Category" className="sm:col-span-2">
              <ChipPicker
                label="Category"
                options={ITINERARY_CATEGORIES}
                value={text(overview.category)}
                onPick={(v) =>
                  set("category", overview.category === v ? null : v)
                }
              />
            </Field>
            <Field label="Destinations" className="sm:col-span-2">
              <TagInput
                id="lib-destinations"
                value={overview.destinations}
                onChange={(v) => set("destinations", v)}
                suggestions={DESTINATIONS}
                placeholder="e.g. Paro, then press Enter"
                capitalize
              />
            </Field>
            <Field label="Description" className="sm:col-span-2">
              <textarea
                value={text(overview.description)}
                onChange={(e) => set("description", orNull(e.target.value))}
                rows={4}
                aria-label="Description"
                className={`${inputCls} h-auto resize-y py-2`}
              />
            </Field>
            <Field label="Included">
              <TagInput
                id="lib-inclusions"
                value={overview.inclusions}
                onChange={(v) => set("inclusions", v)}
                suggestions={INCLUSIONS}
                placeholder="Type and press Enter"
              />
            </Field>
            <Field label="Not included">
              <TagInput
                id="lib-exclusions"
                value={overview.exclusions}
                onChange={(v) => set("exclusions", v)}
                suggestions={EXCLUSIONS}
                placeholder="Type and press Enter"
              />
            </Field>
            <Field
              label="Cover image URL"
              hint="Paste a link to an image for now."
              className="sm:col-span-2"
            >
              <input
                type="url"
                value={text(overview.coverImageUrl)}
                onChange={(e) => set("coverImageUrl", orNull(e.target.value))}
                placeholder="https://"
                className={inputCls}
                aria-label="Cover image URL"
              />
            </Field>
          </div>
        </Card>

        <Card
          title={`Days · ${days?.length ?? initialDays.length}`}
          description="Hotels and services come from the library: add them there first."
          action={
            <button
              type="button"
              disabled={!ready}
              onClick={() =>
                setEditing({
                  index: days?.length ?? 0,
                  day: {
                    key: newKey(),
                    title: "",
                    description: "",
                    destination: "",
                    activities: [],
                    meals: [],
                    overnightLocation: "",
                    suggestedHotel: null,
                    images: [],
                    services: [],
                  },
                })
              }
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-ink ring-1 ring-line ring-inset hover:ring-ink/40 disabled:opacity-50"
            >
              <Plus size={14} aria-hidden="true" /> Add day
            </button>
          }
        >
          {!ready ? (
            <Loader2 className="mx-auto animate-spin text-ink-soft" />
          ) : !days?.length ? (
            <p className="text-sm text-ink-soft">No days yet.</p>
          ) : (
            <ol className="space-y-3">
              {days.map((d, i) => (
                <li
                  key={d.key}
                  className="flex gap-3 rounded-xl border border-line p-4"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-ink text-sm font-semibold text-white">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink">{d.title}</p>
                    {d.description && (
                      <p className="mt-0.5 line-clamp-2 text-sm text-ink-soft">
                        {d.description}
                      </p>
                    )}
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft">
                      {(d.overnightLocation || d.destination) && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={12} aria-hidden="true" />
                          {d.overnightLocation || d.destination}
                        </span>
                      )}
                      {d.suggestedHotel && (
                        <span className="inline-flex items-center gap-1">
                          <BedDouble size={12} aria-hidden="true" />
                          {d.suggestedHotel.name}
                        </span>
                      )}
                      {d.services.length > 0 && (
                        <span>
                          {d.services.map((s) => s.service.name).join(", ")}
                        </span>
                      )}
                      {d.images.length > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <ImageIcon size={12} aria-hidden="true" />
                          {d.images.length}
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-start gap-0.5">
                    <IconButton
                      label={`Move day ${i + 1} up`}
                      disabled={i === 0}
                      onClick={() => move(i, -1)}
                    >
                      <ArrowUp size={15} />
                    </IconButton>
                    <IconButton
                      label={`Move day ${i + 1} down`}
                      disabled={i === days.length - 1}
                      onClick={() => move(i, 1)}
                    >
                      <ArrowDown size={15} />
                    </IconButton>
                    <IconButton
                      label={`Edit day ${i + 1}`}
                      onClick={() => setEditing({ index: i, day: d })}
                    >
                      <Pencil size={15} />
                    </IconButton>
                    <IconButton
                      label={`Remove day ${i + 1}`}
                      danger
                      onClick={() =>
                        setDays((ds) => ds && ds.filter((_, j) => j !== i))
                      }
                    >
                      <Trash2 size={15} />
                    </IconButton>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <SaveBar
          saving={saving}
          error={error}
          saved={saved}
          dirty={dirty}
          submitLabel={submitLabel}
          problem={problem}
        />
      </form>

      {/* Outside the form: React sends the day form's submit up to any form around it. */}
      <DayFormDialogView
        open={!!editing}
        dayNumber={(editing?.index ?? 0) + 1}
        initial={editing?.day ?? null}
        onClose={() => setEditing(null)}
        onSave={(day) => {
          setDays((ds) => {
            const list = ds ?? [];
            const at = editing!.index;
            return at < list.length
              ? list.map((d, j) => (j === at ? day : d))
              : [...list, day];
          });
          setEditing(null);
        }}
        subtitle="Changes are kept until you save."
        hotels={hotels}
        services={services}
        uploadImage={uploadLibraryImage}
        noServicesText="No services in the library yet. Add them first."
      />
    </>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`grid size-8 place-items-center rounded-lg text-ink-soft disabled:opacity-30 ${
        danger
          ? "hover:bg-red-50 hover:text-red-600"
          : "hover:bg-mist hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

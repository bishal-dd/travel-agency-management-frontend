"use client";

import { DatePicker } from "@/src/components/ui/date-picker";
import { ConfirmationsLink } from "../../confirmations/ConfirmationsLink";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BedDouble,
  Building2,
  Eye,
  CalendarDays,
  AlertTriangle,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Route,
  Star,
  Trash2,
  User,
  Users,
  Utensils,
  Images,
  X,
} from "lucide-react";

import { ConfirmDeleteDialog } from "../../shared/components/ConfirmDeleteDialog";
import { inputCls } from "../../shared/components/FormBits";
import { useHotels } from "../../hotel/hooks/useHotels";

import { useBookingById } from "../hooks/useBookingById";
import { useDayPlanPrices } from "../hooks/useDayPlanPrices";
import { useChangeBookingStatus } from "../hooks/useChangeBookingStatus";
import { useDeleteBooking } from "../hooks/useDeleteBooking";
import { useSaveBookingDays } from "../hooks/useSaveBookingDays";
import { useSaveBookingTravellers } from "../hooks/useSaveBookingTravellers";
import type { BookingDetail, BookingStatus } from "../types/booking";
import {
  type BookingDraftDay,
  type DraftTraveller,
  daysFrom,
  daysProblem,
  daysToInput,
  newTraveller,
  travellersFrom,
  travellersToInput,
} from "./bookingEditorState";
import {
  BookingStatusBadge,
  addDays,
  formatDateRange,
  formatDayDate,
  formatDayMonth,
  formatPax,
  formatWeekday,
  statusActionLabel,
  tripLength,
} from "./bookingUi";
import { EditBookingDialog } from "./EditBookingDialog";
import { BookingItineraryPreview } from "./BookingItineraryPreview";
import { ApprovalPanel, HandledBy, useApprovalBlock } from "./BookingApproval";

import { PricingSection } from "./PricingSection";
import { DayPlan, type PlanPickers } from "./DayPlan";
import { TripCrewBar } from "./TripCrewBar";
import { FlightsSection } from "../../flights/ui/FlightsSection";
import { useTripFestivals } from "../../festival/hooks/useTripFestivals";
import { FestivalsButton } from "../../festival/ui/FestivalsAroundTrip";
import {
  festivalOn,
  onRoute,
  routePlaces,
} from "../../festival/utils/festivalMatch";
import {
  type LinePrice,
  type LineTotals,
  carryOverLines,
  sumLines,
} from "./dayPlanState";
import { useDrivers } from "../../driver/hooks/useDrivers";
import { useGuides } from "../../guide/hooks/useGuides";
import { MEALS } from "../../itineraries/constants/itinerary";
import { DayFormDialog } from "../../itineraries/ui/DayFormDialog";
import { newDay, DraftDay } from "../../itineraries/utils/editorState";
import { QuotesPanel } from "../../quotes/ui/QuotesPanel";
import { useServices } from "../../service/hooks/useServices";
import { useVehicles } from "../../vehicle/hooks/useVehicles";
import { PaymentsPanel } from "../../payments/ui/PaymentsPanel";
import { BookingFilesPanel } from "../../booking-files/ui/BookingFilesPanel";

/** Records for the day pickers, loaded once. Keep ≤ your backend's max `limit`. */
const PICKER_LIMIT = 100;

const backLink = (
  <Link
    href="/dashboard/bookings"
    className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink"
  >
    <ArrowLeft size={15} /> Bookings
  </Link>
);

/** Prerendered placeholder (the page reads the id with useParams inside <Suspense>). */
export function BookingPageSkeleton() {
  return (
    <div aria-label="Loading booking">
      <div className="mb-5 h-5 w-24 animate-pulse rounded bg-mist" />
      <div className="mb-6 h-32 animate-pulse rounded-2xl bg-mist" />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-mist" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-2xl bg-mist" />
      </div>
    </div>
  );
}

export function BookingPage() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const { data, isPending, error } = useBookingById(bookingId);

  if (isPending) return <BookingPageSkeleton />;

  if (error || !data) {
    return (
      <>
        {backLink}
        <div className="rounded-2xl border border-line bg-white px-6 py-16 text-center">
          <p className="font-semibold text-ink">
            {error ? "Couldn't load this booking" : "Booking not found"}
          </p>
          <p className="mt-1 text-sm text-ink-soft">
            {error?.message ??
              "It may have been deleted, or belongs to another agency."}
          </p>
        </div>
      </>
    );
  }

  return <BookingEditor key={data.id} booking={data} />;
}

// ---------- Status actions ----------

/** Moves that need a confirmation first. */
const CONFIRM: Partial<
  Record<BookingStatus, { title: string; body: string; button: string }>
> = {
  cancelled: {
    title: "Cancel this booking?",
    body: "It becomes read-only. You can reopen it later as an inquiry.",
    button: "Cancel booking",
  },
  completed: {
    title: "Mark the trip as completed?",
    body: "Completed bookings are final and can't be changed afterwards.",
    button: "Complete trip",
  },
};

function StatusActions({
  booking,
  disabled,
  confirmBlocked,
}: {
  booking: BookingDetail;
  disabled: boolean;
  /** Why "Mark as quoted" / "Confirm" are locked (staff waiting on approval), or null. */
  confirmBlocked: string | null;
}) {
  const change = useChangeBookingStatus();
  const [confirming, setConfirming] = useState<BookingStatus | null>(null);
  const [pendingStatus, setPendingStatus] = useState<BookingStatus | null>(
    null,
  );

  function go(status: BookingStatus) {
    setPendingStatus(status);
    change.mutate(
      { bookingId: booking.id, status },
      {
        onSuccess: () => setConfirming(null),
        onSettled: () => setPendingStatus(null),
      },
    );
  }

  // Forward moves first and filled; backward / cancel as outlined buttons.
  const order: BookingStatus[] = [
    "quoted",
    "confirmed",
    "in_progress",
    "completed",
    "inquiry",
    "cancelled",
  ];
  const forward = new Set<BookingStatus>([
    "quoted",
    "confirmed",
    "in_progress",
    "completed",
  ]);
  const actions = [...booking.allowedStatuses].sort(
    (a, b) => order.indexOf(a) - order.indexOf(b),
  );
  const isBack = (s: BookingStatus) =>
    !forward.has(s) || (booking.status === "confirmed" && s === "quoted");

  if (!actions.length) return null;

  const dialog = confirming ? CONFIRM[confirming] : undefined;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {actions.map((s) => {
          // A new price for the customer: marking an inquiry quoted, or confirming.
          const gated =
            s === "confirmed" ||
            (s === "quoted" && booking.status === "inquiry");
          const blocked = gated ? confirmBlocked : null;
          return (
            <button
              key={s}
              type="button"
              disabled={disabled || change.isPending || !!blocked}
              title={disabled ? "Saving your changes…" : (blocked ?? undefined)}
              onClick={() => (CONFIRM[s] ? setConfirming(s) : go(s))}
              className={`inline-flex h-9 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors disabled:opacity-50 ${
                s === "cancelled"
                  ? "text-red-600 ring-1 ring-inset ring-red-200 hover:bg-red-50"
                  : isBack(s)
                    ? "text-ink ring-1 ring-inset ring-line hover:ring-ink/40"
                    : "bg-ink text-white hover:bg-lagoon-deep"
              }`}
            >
              {pendingStatus === s && !confirming && (
                <Loader2 size={14} className="animate-spin" />
              )}
              {statusActionLabel(booking.status, s)}
            </button>
          );
        })}
      </div>
      {confirmBlocked &&
        (actions.includes("confirmed") ||
          (booking.status === "inquiry" && actions.includes("quoted"))) && (
          <p className="mt-2 text-xs text-ink-soft">{confirmBlocked}</p>
        )}
      {change.error && !confirming && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {change.error.message}
        </p>
      )}

      <ConfirmDeleteDialog
        open={!!dialog}
        title={dialog?.title ?? ""}
        confirmLabel={dialog?.button ?? ""}
        isPending={change.isPending}
        error={confirming ? change.error : null}
        onClose={() => setConfirming(null)}
        onConfirm={() => confirming && go(confirming)}
      >
        <p>{dialog?.body}</p>
      </ConfirmDeleteDialog>
    </>
  );
}

// ---------- Travellers ----------

function TravellerRow({
  t,
  index,
  readOnly,
  onChange,
  onRemove,
  onMakeLead,
}: {
  t: DraftTraveller;
  index: number;
  readOnly: boolean;
  onChange: (t: DraftTraveller) => void;
  onRemove: () => void;
  onMakeLead: () => void;
}) {
  const set =
    (k: keyof DraftTraveller) => (e: React.ChangeEvent<HTMLInputElement>) =>
      onChange({ ...t, [k]: e.target.value });
  const id = (field: string) => `traveller-${t.key}-${field}`;
  // Same box as the rest of HMT, slightly bigger text for typing names and numbers.
  const field = `${inputCls} text-[15px] disabled:bg-mist/50 disabled:text-ink-soft`;
  const label = "mb-1 block text-xs font-medium text-ink-soft";

  return (
    <li className="rounded-xl border border-line p-3">
      <div className="flex items-center gap-2">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-mist text-xs font-bold text-ink-soft">
          {index + 1}
        </span>
        <input
          aria-label={`Traveller ${index + 1} name`}
          value={t.name}
          onChange={set("name")}
          disabled={readOnly}
          placeholder="Full name as on passport"
          className={`${field} min-w-0 flex-1 font-semibold`}
        />
        <button
          type="button"
          onClick={onMakeLead}
          disabled={readOnly}
          aria-pressed={t.isLead}
          aria-label={
            t.isLead
              ? `${t.name || "Traveller"} is the lead`
              : `Make ${t.name || "traveller"} the lead`
          }
          title={t.isLead ? "Lead traveller" : "Make lead traveller"}
          className={`grid size-9 shrink-0 place-items-center rounded-lg transition-colors ${
            t.isLead
              ? "text-marigold"
              : "text-ink-soft/40 hover:bg-mist hover:text-ink"
          }`}
        >
          <Star size={16} className={t.isLead ? "fill-marigold" : ""} />
        </button>
        {!readOnly && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove traveller ${index + 1}`}
            className="grid size-9 shrink-0 place-items-center rounded-lg text-ink-soft hover:bg-red-50 hover:text-red-600"
          >
            <X size={15} />
          </button>
        )}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-x-2 gap-y-3">
        <div className="min-w-0">
          <label htmlFor={id("nationality")} className={label}>
            Nationality
          </label>
          <input
            id={id("nationality")}
            value={t.nationality}
            onChange={set("nationality")}
            disabled={readOnly}
            placeholder="e.g. India"
            autoComplete="off"
            className={field}
          />
        </div>
        <div className="min-w-0">
          <label htmlFor={id("dob")} className={label}>
            Date of birth
          </label>
          <DatePicker
            id={id("dob")}
            value={t.dateOfBirth}
            onChange={(v) => onChange({ ...t, dateOfBirth: v })}
            yearPicker
            noFuture
            disabled={readOnly}
            className={`${field} px-2`}
          />
        </div>
        <div className="col-span-2">
          <label htmlFor={id("passport")} className={label}>
            Passport / CID number
          </label>
          <input
            id={id("passport")}
            value={t.passportOrCid}
            onChange={set("passportOrCid")}
            disabled={readOnly}
            placeholder="e.g. Z1234567"
            autoComplete="off"
            className={`${field} tracking-wide tabular-nums placeholder:tracking-normal`}
          />
        </div>
      </div>
    </li>
  );
}

// ---------- Days ----------

function DayCard({
  day,
  number,
  date,
  isFirst,
  isLast,
  readOnly,
  onEdit,
  onEditPhotos,
  festivals,
  onMove,
  onDelete,
  onLinesChange,
  prices,
  totals,
  currency,
  pickers,
}: {
  day: BookingDraftDay;
  number: number;
  date: string;
  isFirst: boolean;
  isLast: boolean;
  readOnly: boolean;
  onEdit: () => void;
  /** Opens the day's dialog at its photos. */
  onEditPhotos: () => void;
  /** Festivals held on this day; onRoute when in one of the day's places. */
  festivals: {
    key: string;
    name: string;
    place: string | null;
    onRoute: boolean;
  }[];
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
  onLinesChange: (lines: BookingDraftDay["lines"]) => void;
  prices: Map<string, LinePrice>;
  totals: LineTotals;
  currency: string;
  pickers: PlanPickers;
}) {
  const meals = MEALS.filter((m) => day.meals.includes(m.value)).map(
    (m) => m.label,
  );
  const iconBtn =
    "grid size-8 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-mist hover:text-ink disabled:pointer-events-none disabled:opacity-30";

  return (
    <li className="rounded-2xl border border-line bg-white p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <div className="w-14 shrink-0 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">
            Day {number}
          </p>
          <p className="text-sm font-bold text-ink">{formatDayMonth(date)}</p>
          <p className="text-[11px] text-ink-soft">{formatWeekday(date)}</p>
        </div>

        <button
          type="button"
          onClick={onEdit}
          disabled={readOnly}
          className="min-w-0 flex-1 text-left disabled:cursor-default"
        >
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold text-ink">{day.title}</span>
            {day.images.length > 0 && (
              // Inside the card's edit button: a click here opens the dialog
              // at the photos instead of the title.
              <span
                onClick={(e) => {
                  e.stopPropagation();
                  onEditPhotos();
                }}
                title={readOnly ? undefined : "Edit photos"}
                className={`inline-flex items-center gap-1 rounded-full bg-lagoon-tint px-2 py-0.5 text-xs font-medium text-lagoon-deep ${readOnly ? "" : "transition-colors hover:bg-lagoon-deep hover:text-white"}`}
              >
                <Images size={12} aria-hidden="true" />
                {day.images.length}{" "}
                {day.images.length === 1 ? "photo" : "photos"}
              </span>
            )}
            {festivals.map((f) => (
              <span
                key={f.key}
                title={
                  f.place
                    ? `${f.name} in ${f.place}${f.onRoute ? ", on today's route" : ""}`
                    : f.name
                }
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                  f.onRoute
                    ? "bg-marigold-tint text-amber-800"
                    : "bg-mist text-ink-soft"
                }`}
              >
                {f.name}
                {f.place && !f.onRoute && ` · ${f.place}`}
              </span>
            ))}
          </span>
          {day.description && (
            <p className="mt-0.5 line-clamp-2 text-sm text-ink-soft">
              {day.description}
            </p>
          )}
          <span className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-soft">
            {(day.overnightLocation || day.suggestedHotel) && (
              <span className="flex items-center gap-1.5">
                <BedDouble size={14} aria-hidden="true" />
                {day.overnightLocation || day.suggestedHotel?.city}
                {day.suggestedHotel && (
                  <span className="text-ink">· {day.suggestedHotel.name}</span>
                )}
              </span>
            )}
            {meals.length > 0 && (
              <span className="flex items-center gap-1.5">
                <Utensils size={14} aria-hidden="true" /> {meals.join(", ")}
              </span>
            )}
            {day.activities.length > 0 && (
              <span className="flex max-w-[26rem] items-center gap-1.5">
                <MapPin size={14} className="shrink-0" aria-hidden="true" />
                <span className="truncate">{day.activities.join(" · ")}</span>
              </span>
            )}
          </span>
        </button>

        {!readOnly && (
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={() => onMove(-1)}
              disabled={isFirst}
              aria-label={`Move day ${number} up`}
              className={iconBtn}
            >
              <ArrowUp size={15} />
            </button>
            <button
              type="button"
              onClick={() => onMove(1)}
              disabled={isLast}
              aria-label={`Move day ${number} down`}
              className={iconBtn}
            >
              <ArrowDown size={15} />
            </button>
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Edit day ${number}`}
              className={iconBtn}
            >
              <Pencil size={14} />
            </button>
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Delete day ${number}`}
              className="grid size-8 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 size={14} />
            </button>
          </div>
        )}
      </div>

      <DayPlan
        lines={day.lines}
        onChange={onLinesChange}
        prices={prices}
        totals={totals}
        currency={currency}
        readOnly={readOnly}
        pickers={pickers}
      />
    </li>
  );
}

// ---------- Editor ----------

/** Why a part of the booking isn't saved yet, shown beside that part. */
function HeldNotice({ text }: { text: string }) {
  return (
    <p className="mb-3 flex items-start gap-2 rounded-lg bg-marigold-tint px-4 py-2 text-sm text-amber-800">
      <AlertTriangle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span>Not saved yet. {text}</span>
    </p>
  );
}

/** The booking's travellers and days as they're sent to the server. */
const serverCopy = (b: BookingDetail) => ({
  travellers: JSON.stringify(travellersToInput(travellersFrom(b))),
  days: JSON.stringify(daysToInput(daysFrom(b))),
});

function BookingEditor({ booking }: { booking: BookingDetail }) {
  const router = useRouter();
  const saveTravellers = useSaveBookingTravellers();
  const saveDays = useSaveBookingDays();
  const remove = useDeleteBooking();

  const [travellers, setTravellers] = useState<DraftTraveller[]>(() =>
    travellersFrom(booking),
  );
  const [days, setDays] = useState<BookingDraftDay[]>(() => daysFrom(booking));
  const [editingDay, setEditingDay] = useState<{
    day: BookingDraftDay;
    index: number;
    /** Open the dialog at its photos (from the photo count). */
    photos?: boolean;
  } | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const readOnly =
    booking.status === "completed" || booking.status === "cancelled";
  // What the server last had, to tell edits made here from changes made
  // elsewhere (another user, "Current rates").
  const [synced, setSynced] = useState(() => serverCopy(booking));
  const travellersNow = JSON.stringify(travellersToInput(travellers));
  const daysNow = JSON.stringify(daysToInput(days));
  const travellersDirty = travellersNow !== synced.travellers;
  const daysDirty = daysNow !== synced.days;
  const dirty = travellersDirty || daysDirty;

  // ----- day plans: pickers, live prices, totals -----
  const { hotels } = useHotels({ status: "active", limit: PICKER_LIMIT });
  const { vehicles } = useVehicles({ status: "active", limit: PICKER_LIMIT });
  const { drivers } = useDrivers({ status: "active", limit: PICKER_LIMIT });
  const { guides } = useGuides({ status: "active", limit: PICKER_LIMIT });
  const { services } = useServices({ status: "active", limit: PICKER_LIMIT });
  const pickers: PlanPickers = { hotels, vehicles, drivers, guides, services };

  const prices = useDayPlanPrices(booking.id, days, booking.startDate);
  const dayTotals = days.map((d) => sumLines(d.lines, prices));
  const hasLines = days.some((d) => d.lines.length > 0);

  const setDayLines = (key: string, lines: BookingDraftDay["lines"]) =>
    setDays((ds) => ds.map((d) => (d.key === key ? { ...d, lines } : d)));

  /** A new day starts with the last day's vehicle, driver and guide. */
  const blankDay = (): BookingDraftDay => ({
    ...newDay(),
    lines: carryOverLines(days[days.length - 1]?.lines),
  });

  // When the server copy changes, take what changed there, unless that part
  // has edits of its own here (they're saved over it next).
  useEffect(() => {
    const server = serverCopy(booking);
    if (server.travellers !== synced.travellers && !travellersDirty)
      setTravellers(travellersFrom(booking));
    if (server.days !== synced.days && !daysDirty) setDays(daysFrom(booking));
    setSynced(server);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booking.updatedAt]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function moveDay(index: number, dir: -1 | 1) {
    setDays((ds) => {
      const next = [...ds];
      const [d] = next.splice(index, 1);
      next.splice(index + dir, 0, d!);
      return next;
    });
  }

  function saveDayFromDialog(edited: DraftDay) {
    setDays((ds) => {
      const existing = ds.find((d) => d.key === edited.key);
      // The dialog edits the day's details; its lines are edited on the card.
      const day: BookingDraftDay = {
        ...edited,
        lines:
          existing?.lines ?? (edited as Partial<BookingDraftDay>).lines ?? [],
      };
      return existing
        ? ds.map((d) => (d.key === day.key ? day : d))
        : [...ds, day];
    });
    setEditingDay(null);
  }

  // ----- saving: every change is saved a moment after it's made -----
  // Travellers and days save on their own: something incomplete in one
  // holds back only that one.
  const pendingPrices = dayTotals.some((t) => t.pending > 0);
  /** What stops the travellers from saving, e.g. one without a name. */
  const travellersProblem = (() => {
    const unnamed = travellers.findIndex((t) => !t.name.trim());
    return unnamed === -1 ? null : `Traveller ${unnamed + 1} needs a name.`;
  })();
  /** What stops the days from saving, e.g. a vehicle line with no vehicle. */
  const daysProblemText = (() => {
    const dayProblem = daysProblem(days);
    if (dayProblem) return dayProblem;
    const unpriced = dayTotals.findIndex((t) => t.needsPrice > 0);
    return unpriced === -1
      ? null
      : `Day ${unpriced + 1}: something has no rate. Set a price for it, or add the rate first.`;
  })();
  const heldTravellers = travellersDirty ? travellersProblem : null;
  const heldDays = daysDirty ? daysProblemText : null;
  const canSaveTravellers = travellersDirty && !travellersProblem;
  const canSaveDays = daysDirty && !daysProblemText && !pendingPrices;
  const changes = travellersNow + daysNow;
  // The changes the last save failed on: not retried until they change.
  const failedOn = useRef<string | null>(null);

  async function save() {
    const sent = { travellers: travellersNow, days: daysNow };
    setSaving(true);
    setSaveError(null);
    try {
      // What's on screen stays as it is: the server copy has the same
      // content, but new ids would remount every row mid-typing.
      if (canSaveTravellers) {
        await saveTravellers.mutateAsync({
          bookingId: booking.id,
          travellers: travellersToInput(travellers),
        });
        setSynced((s) => ({ ...s, travellers: sent.travellers }));
      }
      if (canSaveDays) {
        await saveDays.mutateAsync({
          bookingId: booking.id,
          days: daysToInput(days),
        });
        setSynced((s) => ({ ...s, days: sent.days }));
      }
      failedOn.current = null;
    } catch (e) {
      failedOn.current = changes;
      setSaveError(
        e instanceof Error ? e.message : "Couldn't save the booking.",
      );
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    if (readOnly || saving || !(canSaveTravellers || canSaveDays)) return;
    if (failedOn.current === changes) return;
    const timer = setTimeout(() => void save(), 800);
    return () => clearTimeout(timer);
    // save() reads the state these describe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [changes, readOnly, saving, canSaveTravellers, canSaveDays]);

  const held = [heldTravellers, heldDays].filter(Boolean).join(" ");
  const saveStatus = saving
    ? { tone: "text-ink-soft", text: "Saving…" }
    : saveError
      ? { tone: "text-red-700", text: `Not saved: ${saveError}` }
      : held
        ? { tone: "text-amber-800", text: `Not saved yet. ${held}` }
        : dirty
          ? { tone: "text-ink-soft", text: "Saving…" }
          : null;

  const { customer } = booking;
  const length = tripLength(booking.startDate, booking.endDate);
  const nextDate = addDays(booking.startDate, days.length);
  const canDelete = booking.status === "inquiry" || booking.status === "quoted";
  const travellerGap = booking.adults + booking.children - travellers.length;
  const approvalBlock = useApprovalBlock(booking);
  // Festivals during the trip, for the badges on each day's card.
  const tripFestivals = useTripFestivals(
    booking.startDate,
    booking.endDate,
    routePlaces(days),
  );
  const festivalsOn = (d: BookingDraftDay, date: string) =>
    tripFestivals
      .filter((f) => festivalOn(f, date))
      .map((f) => ({
        key: `${f.id}-${f.startDate}`,
        name: f.name,
        place: f.place,
        onRoute: onRoute(f.place, routePlaces([d])),
      }));

  /** Re-price every line from today's rates (special prices stay). */
  function refreshRates() {
    setSaveError(null);
    saveDays.mutate(
      { bookingId: booking.id, days: daysToInput(days), refreshRates: true },
      {
        onSuccess: (res) => {
          setDays(daysFrom(res.data));
          setSynced((s) => ({ ...s, days: serverCopy(res.data).days }));
        },
      },
    );
  }

  return (
    <div>
      {backLink}

      {/* Header */}
      <div className="mb-6 rounded-2xl border border-line bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-semibold text-ink-soft">
                {booking.reference}
              </span>
              <BookingStatusBadge status={booking.status} />
            </div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">
              {booking.title}
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays size={14} aria-hidden="true" />
                {formatDateRange(booking.startDate, booking.endDate)} · {length}{" "}
                day{length === 1 ? "" : "s"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users size={14} aria-hidden="true" />
                {formatPax(booking.adults, booking.children)}
              </span>
              {booking.itinerary && (
                <Link
                  href={`/dashboard/itineraries/${booking.itinerary.id}`}
                  className="inline-flex items-center gap-1.5 hover:text-lagoon-deep"
                >
                  <Route size={14} aria-hidden="true" /> From{" "}
                  {booking.itinerary.name}
                </Link>
              )}
            </p>
            <div className="mt-3">
              <HandledBy booking={booking} />
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <ConfirmationsLink
              bookingId={booking.id}
              progress={booking.supplierProgress}
            />
            <FestivalsButton
              from={booking.startDate}
              to={booking.endDate}
              places={routePlaces(days)}
            />
            {days.length > 0 && (
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-ink ring-1 ring-inset ring-line hover:ring-ink/40"
              >
                <Eye size={15} aria-hidden="true" /> Preview
              </button>
            )}
            {!readOnly && (
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-ink ring-1 ring-inset ring-line hover:ring-ink/40"
              >
                <Pencil size={14} /> Edit details
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                aria-label="Delete booking"
                title="Delete booking"
                className="grid size-9 place-items-center rounded-full text-ink-soft ring-1 ring-inset ring-line hover:bg-red-50 hover:text-red-600 hover:ring-red-200"
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        </div>

        <div className="mt-5 border-t border-line pt-4">
          <StatusActions
            booking={booking}
            disabled={dirty}
            confirmBlocked={approvalBlock}
          />
          {saveStatus && (
            <p
              role="status"
              className={`mt-3 flex items-center gap-1.5 text-sm ${saveStatus.tone}`}
            >
              {saveStatus.text === "Saving…" && (
                <Loader2
                  size={14}
                  className="animate-spin"
                  aria-hidden="true"
                />
              )}
              {saveStatus.text}
            </p>
          )}
        </div>
      </div>

      {readOnly && (
        <p className="mb-6 flex items-center gap-2 rounded-xl bg-mist px-4 py-3 text-sm text-ink-soft">
          <Lock size={15} aria-hidden="true" />
          {booking.status === "completed"
            ? "This trip is completed, so the booking can't be changed."
            : "This booking is cancelled. Reopen it to make changes."}
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        {/* Days */}
        <section aria-labelledby="days-heading">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="days-heading" className="text-lg font-bold text-ink">
              Itinerary
            </h2>
            {days.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {!readOnly && hasLines && (
                  <button
                    type="button"
                    onClick={refreshRates}
                    disabled={dirty || saveDays.isPending}
                    title={
                      dirty
                        ? "Saving your changes…"
                        : "Re-price every line from today's rates. Special prices stay."
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-ink-soft ring-1 ring-inset ring-line hover:text-ink hover:ring-ink/40 disabled:opacity-50"
                  >
                    {saveDays.isPending && !saving ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <RefreshCw size={14} />
                    )}
                    Current rates
                  </button>
                )}
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() =>
                      setEditingDay({ day: blankDay(), index: days.length })
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-ink ring-1 ring-inset ring-line hover:ring-ink/40"
                  >
                    <Plus size={15} /> Add day
                  </button>
                )}
              </div>
            )}
          </div>

          {heldDays && <HeldNotice text={heldDays} />}

          {saveDays.error && !dirty && (
            <p
              role="alert"
              className="mb-3 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700"
            >
              {saveDays.error.message}
            </p>
          )}

          {days.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
              <p className="font-semibold text-ink">No days planned yet</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-ink-soft">
                Day 1 is {formatDayDate(booking.startDate)}. Add what happens
                each day.
              </p>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => setEditingDay({ day: blankDay(), index: 0 })}
                  className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-lagoon-deep"
                >
                  <Plus size={16} /> Add day 1
                </button>
              )}
            </div>
          ) : (
            <>
              {!readOnly && (
                <TripCrewBar days={days} pickers={pickers} onApply={setDays} />
              )}
              <ol className="space-y-3">
                {days.map((d, i) => (
                  <DayCard
                    key={d.key}
                    day={d}
                    number={i + 1}
                    date={addDays(booking.startDate, i)}
                    isFirst={i === 0}
                    isLast={i === days.length - 1}
                    readOnly={readOnly}
                    onEdit={() => setEditingDay({ day: d, index: i })}
                    onEditPhotos={() =>
                      setEditingDay({ day: d, index: i, photos: true })
                    }
                    onMove={(dir) => moveDay(i, dir)}
                    onDelete={() =>
                      setDays((ds) => ds.filter((x) => x.key !== d.key))
                    }
                    festivals={festivalsOn(d, addDays(booking.startDate, i))}
                    onLinesChange={(lines) => setDayLines(d.key, lines)}
                    prices={prices}
                    totals={dayTotals[i]!}
                    currency={booking.currency}
                    pickers={pickers}
                  />
                ))}
              </ol>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() =>
                    setEditingDay({ day: blankDay(), index: days.length })
                  }
                  className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-line text-sm font-semibold text-ink-soft transition-colors hover:border-lagoon-deep hover:bg-lagoon-tint hover:text-lagoon-deep"
                >
                  <Plus size={15} /> Add day {days.length + 1} ·{" "}
                  {formatDayDate(nextDate)}
                </button>
              )}
              {days.length > length && (
                <p className="mt-2 text-sm text-ink-soft">
                  Saving will extend the end date to{" "}
                  {formatDayDate(addDays(booking.startDate, days.length - 1))}.
                </p>
              )}
            </>
          )}
        </section>

        {/* Side column: quotes, payments, customer, travellers, documents */}
        <div className="space-y-6">
          <ApprovalPanel booking={booking} unsavedChanges={dirty} />
          <QuotesPanel
            booking={booking}
            unsavedChanges={dirty}
            shareBlocked={approvalBlock}
          />
          <PaymentsPanel booking={booking} />

          <section
            aria-labelledby="customer-heading"
            className="rounded-2xl border border-line bg-white p-5"
          >
            <h2
              id="customer-heading"
              className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-soft"
            >
              Customer
            </h2>
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-marigold/30 text-ink">
                {customer.type === "company" ? (
                  <Building2 size={17} />
                ) : (
                  <User size={17} />
                )}
              </span>
              <div className="min-w-0 space-y-1 text-sm">
                <p className="font-semibold text-ink">{customer.name}</p>
                {customer.contactPerson && (
                  <p className="text-ink-soft">
                    Contact: {customer.contactPerson}
                  </p>
                )}
                {customer.email && (
                  <a
                    href={`mailto:${customer.email}`}
                    className="flex items-center gap-1.5 text-ink-soft hover:text-lagoon-deep"
                  >
                    <Mail size={13} aria-hidden="true" />{" "}
                    <span className="truncate">{customer.email}</span>
                  </a>
                )}
                {customer.phone && (
                  <a
                    href={`tel:${customer.phone}`}
                    className="flex items-center gap-1.5 text-ink-soft hover:text-lagoon-deep"
                  >
                    <Phone size={13} aria-hidden="true" /> {customer.phone}
                  </a>
                )}
                {customer.country && (
                  <p className="flex items-center gap-1.5 text-ink-soft">
                    <MapPin size={13} aria-hidden="true" /> {customer.country}
                  </p>
                )}
              </div>
            </div>
            {booking.notes && (
              <p className="mt-4 whitespace-pre-line border-t border-line pt-4 text-sm text-ink-soft">
                {booking.notes}
              </p>
            )}
          </section>

          <section
            aria-labelledby="travellers-heading"
            className="rounded-2xl border border-line bg-white p-5"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2
                id="travellers-heading"
                className="text-sm font-semibold uppercase tracking-wide text-ink-soft"
              >
                Travellers · {travellers.length}
              </h2>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() =>
                    setTravellers((ts) => [
                      ...ts,
                      newTraveller(ts.length === 0),
                    ])
                  }
                  className="inline-flex h-8 items-center gap-1 rounded-full px-3 text-sm font-semibold text-ink ring-1 ring-inset ring-line hover:ring-ink/40"
                >
                  <Plus size={14} /> Add
                </button>
              )}
            </div>

            {heldTravellers && <HeldNotice text={heldTravellers} />}

            {travellers.length === 0 ? (
              <p className="text-sm text-ink-soft">
                No travellers yet. Their nationality and age are needed for fees
                and permits.
              </p>
            ) : (
              <ol className="space-y-2">
                {travellers.map((t, i) => (
                  <TravellerRow
                    key={t.key}
                    t={t}
                    index={i}
                    readOnly={readOnly}
                    onChange={(next) =>
                      setTravellers((ts) =>
                        ts.map((x) => (x.key === t.key ? next : x)),
                      )
                    }
                    onRemove={() =>
                      setTravellers((ts) => ts.filter((x) => x.key !== t.key))
                    }
                    onMakeLead={() =>
                      setTravellers((ts) =>
                        ts.map((x) => ({ ...x, isLead: x.key === t.key })),
                      )
                    }
                  />
                ))}
              </ol>
            )}
            {!readOnly && travellerGap > 0 && travellers.length > 0 && (
              <p className="mt-3 text-xs text-ink-soft">
                {travellerGap} more guest{travellerGap === 1 ? "" : "s"}{" "}
                expected ({formatPax(booking.adults, booking.children)}).
              </p>
            )}
          </section>

          {/* Passports, visas, tickets… (saved travellers only: new ones appear after saving). */}
          <BookingFilesPanel
            bookingId={booking.id}
            travellers={booking.travellers}
          />
        </div>
      </div>

      {/* Flights booked elsewhere; saved straight away. */}
      <FlightsSection booking={booking} />

      {/* Trip totals, from the day plans above (including unsaved changes). */}
      <PricingSection
        booking={booking}
        days={days}
        dayTotals={dayTotals}
        dirty={daysDirty}
        travellersDirty={travellersDirty}
      />

      <DayFormDialog
        open={!!editingDay}
        dayNumber={(editingDay?.index ?? 0) + 1}
        initial={editingDay?.day ?? null}
        subtitle={
          editingDay
            ? formatDayDate(addDays(booking.startDate, editingDay.index))
            : undefined
        }
        withServices={false}
        focusPhotos={!!editingDay?.photos}
        onClose={() => setEditingDay(null)}
        onSave={saveDayFromDialog}
      />

      <BookingItineraryPreview
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        booking={booking}
        days={days}
        unsavedChanges={dirty}
      />

      <EditBookingDialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        booking={booking}
      />

      <ConfirmDeleteDialog
        open={deleteOpen}
        title="Delete booking?"
        confirmLabel="Delete booking"
        isPending={remove.isPending}
        error={remove.error}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() =>
          remove.mutate(booking.id, {
            onSuccess: () => router.push("/dashboard/bookings"),
          })
        }
      >
        <p>
          <span className="font-semibold text-ink">{booking.reference}</span>{" "}
          and its travellers and days will be deleted. This can&apos;t be
          undone.
        </p>
      </ConfirmDeleteDialog>
    </div>
  );
}

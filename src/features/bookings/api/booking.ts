import type {
  BookingDayInput,
  BookingItemInput,
  DefaultPriceParams,
  DefaultPriceResponse,
  HotelsFromDaysResponse,
  LastPriceParams,
  LastPriceResponse,
  BookingDetailResponse,
  BookingsResponse,
  BookingStatus,
  BookingTeamMember,
  CreateBookingInput,
  GetBookingsParams,
  TravellerInput,
  UpdateBookingInput,
} from "../types/booking";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

async function handleResponse<T>(res: Response): Promise<T> {
  const result = await res.json().catch(() => null);

  if (!res.ok) {
    // 400s carry { message, errors: ZodIssue[] }; 409s carry a readable message.
    const detail = result?.errors?.[0]?.message;
    const message = result?.message || "Something went wrong";
    throw new Error(detail ? `${message}: ${detail}` : message);
  }

  return result as T;
}

const json = { "Content-Type": "application/json" };

async function send<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${BACKEND_URL}${path}`, {
    method,
    headers: body === undefined ? undefined : json,
    credentials: "include",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return handleResponse<T>(res);
}

// GET /bookings
export function getBookings(
  params: GetBookingsParams = {},
): Promise<BookingsResponse> {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.status) query.set("status", params.status);
  if (params.departFrom) query.set("departFrom", params.departFrom);
  if (params.departTo) query.set("departTo", params.departTo);
  if (params.sort) query.set("sort", params.sort);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.assignedTo) query.set("assignedTo", params.assignedTo);
  if (params.approval) query.set("approval", params.approval);

  return send<BookingsResponse>("GET", `/bookings?${query.toString()}`);
}

// Who a booking can be assigned to / sent to for approval
export const getBookingTeam = () =>
  send<{ success: boolean; data: BookingTeamMember[] }>(
    "GET",
    "/bookings/team",
  );

// Handled by (owners and managers); null = nobody
export const assignBooking = (bookingId: string, userId: string | null) =>
  send<BookingDetailResponse>("PUT", `/bookings/${bookingId}/assignee`, {
    userId,
  });

export const requestBookingApproval = (
  bookingId: string,
  approverId: string,
  note: string,
) =>
  send<BookingDetailResponse>("POST", `/bookings/${bookingId}/approval`, {
    approverId,
    note,
  });

export const withdrawBookingApproval = (bookingId: string) =>
  send<BookingDetailResponse>(
    "POST",
    `/bookings/${bookingId}/approval/withdraw`,
  );

export const respondToBookingApproval = (
  bookingId: string,
  decision: "approve" | "return",
  note: string,
) =>
  send<BookingDetailResponse>(
    "POST",
    `/bookings/${bookingId}/approval/respond`,
    { decision, note },
  );

// GET /bookings/:bookingId
export const getBookingById = (bookingId: string) =>
  send<BookingDetailResponse>("GET", `/bookings/${bookingId}`);

// POST /bookings
export const createBooking = (data: CreateBookingInput) =>
  send<BookingDetailResponse>("POST", "/bookings", data);

// PATCH /bookings/:bookingId
export const updateBooking = (bookingId: string, data: UpdateBookingInput) =>
  send<BookingDetailResponse>("PATCH", `/bookings/${bookingId}`, data);

// POST /bookings/:bookingId/status
export const changeBookingStatus = (bookingId: string, status: BookingStatus) =>
  send<BookingDetailResponse>("POST", `/bookings/${bookingId}/status`, {
    status,
  });

// PUT /bookings/:bookingId/travellers
export const saveBookingTravellers = (
  bookingId: string,
  travellers: TravellerInput[],
) =>
  send<BookingDetailResponse>("PUT", `/bookings/${bookingId}/travellers`, {
    travellers,
  });

// PUT /bookings/:bookingId/days
/** Saves the days and what's used on each; refreshRates re-prices every line from today's rates. */
export const saveBookingDays = (
  bookingId: string,
  days: BookingDayInput[],
  refreshRates = false,
) =>
  send<BookingDetailResponse>("PUT", `/bookings/${bookingId}/days`, {
    days,
    refreshRates,
  });

// DELETE /bookings/:bookingId
// POST /bookings/:bookingId/fees/recalculate — re-lock fees from today's travellers and rules
export const recalculateBookingFees = (bookingId: string) =>
  send<BookingDetailResponse>(
    "POST",
    `/bookings/${bookingId}/fees/recalculate`,
  );

export const deleteBooking = (bookingId: string) =>
  send<{ message: string }>("DELETE", `/bookings/${bookingId}`);

// ---------- Items ----------

// POST /bookings/:bookingId/items
export const createBookingItem = (bookingId: string, item: BookingItemInput) =>
  send<BookingDetailResponse>("POST", `/bookings/${bookingId}/items`, item);

// PUT /bookings/:bookingId/items/:itemId
export const updateBookingItem = (
  bookingId: string,
  itemId: string,
  item: BookingItemInput,
) =>
  send<BookingDetailResponse>(
    "PUT",
    `/bookings/${bookingId}/items/${itemId}`,
    item,
  );

// DELETE /bookings/:bookingId/items/:itemId
export const deleteBookingItem = (bookingId: string, itemId: string) =>
  send<BookingDetailResponse>(
    "DELETE",
    `/bookings/${bookingId}/items/${itemId}`,
  );

// POST /bookings/:bookingId/items/hotels-from-days
export const addHotelsFromDays = (bookingId: string) =>
  send<HotelsFromDaysResponse>(
    "POST",
    `/bookings/${bookingId}/items/hotels-from-days`,
  );

// GET /booking-items/last-price
export function getLastPrice(
  params: LastPriceParams,
): Promise<LastPriceResponse> {
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) query.set(k, v);
  return send<LastPriceResponse>(
    "GET",
    `/booking-items/last-price?${query.toString()}`,
  );
}

// GET /booking-items/default-price
export function getDefaultPrice(
  params: DefaultPriceParams,
): Promise<DefaultPriceResponse> {
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) query.set(k, v);
  return send<DefaultPriceResponse>(
    "GET",
    `/booking-items/default-price?${query.toString()}`,
  );
}

// GET /bookings/:id/itinerary-pdf: the customer itinerary as a PDF (no prices)
export async function downloadItineraryPdf(
  bookingId: string,
  filename: string,
  format: "detailed" | "brief" = "detailed",
) {
  const res = await fetch(
    `${BACKEND_URL}/bookings/${bookingId}/itinerary-pdf?format=${format}`,
    {
      credentials: "include",
    },
  );
  if (!res.ok) {
    const result = await res.json().catch(() => null);
    throw new Error(result?.message || "Couldn't create the PDF");
  }
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

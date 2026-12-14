import type { BookingDetailResponse } from "../../bookings/types/booking";
import type {
  BookingFlightInput,
  FlightBoardResponse,
  FlightFxResponse,
} from "../types/flight";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

async function send<T>(method: string, path: string, body?: unknown) {
  const res = await fetch(`${BACKEND_URL}${path}`, {
    method,
    headers:
      body === undefined ? undefined : { "Content-Type": "application/json" },
    credentials: "include",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result = await res.json().catch(() => null);
  if (!res.ok) {
    const detail = result?.errors?.[0]?.message;
    const message = result?.message || "Something went wrong";
    throw new Error(detail ? `${message}: ${detail}` : message);
  }
  return result as T;
}

export const createBookingFlight = (
  bookingId: string,
  flight: BookingFlightInput,
) =>
  send<BookingDetailResponse>("POST", `/bookings/${bookingId}/flights`, flight);

export const updateBookingFlight = (
  bookingId: string,
  flightId: string,
  flight: BookingFlightInput,
) =>
  send<BookingDetailResponse>(
    "PUT",
    `/bookings/${bookingId}/flights/${flightId}`,
    flight,
  );

export const deleteBookingFlight = (bookingId: string, flightId: string) =>
  send<BookingDetailResponse>(
    "DELETE",
    `/bookings/${bookingId}/flights/${flightId}`,
  );

export const getFlightFx = (bookingId: string, currency: string) =>
  send<FlightFxResponse>(
    "GET",
    `/bookings/${bookingId}/flights/fx?currency=${encodeURIComponent(currency)}`,
  );

export const getFlightBoard = (from: string, to: string) =>
  send<FlightBoardResponse>(
    "GET",
    `/flights?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
  );

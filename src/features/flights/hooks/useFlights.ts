import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { storeBooking } from "../../bookings/hooks/bookingCache";
import {
  createBookingFlight,
  deleteBookingFlight,
  getFlightBoard,
  getFlightFx,
  updateBookingFlight,
} from "../api/flight";
import type { BookingFlightInput } from "../types/flight";

/** The rate a fare in `currency` converts into the booking's at. */
export function useFlightFx(
  bookingId: string,
  currency: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ["flight-fx", bookingId, currency],
    queryFn: () => getFlightFx(bookingId, currency),
    select: (response) => response.data,
    enabled,
    retry: false,
  });
}

// Every write returns the whole booking: store it, and refresh the Flights page.

function useStore() {
  const queryClient = useQueryClient();
  return (response: Parameters<typeof storeBooking>[1]) => {
    storeBooking(queryClient, response);
    queryClient.invalidateQueries({ queryKey: ["flights"] });
  };
}

export function useSaveBookingFlight() {
  const store = useStore();
  return useMutation({
    mutationFn: ({
      bookingId,
      flightId,
      flight,
    }: {
      bookingId: string;
      flightId?: string;
      flight: BookingFlightInput;
    }) =>
      flightId
        ? updateBookingFlight(bookingId, flightId, flight)
        : createBookingFlight(bookingId, flight),
    onSuccess: store,
  });
}

export function useDeleteBookingFlight() {
  const store = useStore();
  return useMutation({
    mutationFn: ({
      bookingId,
      flightId,
    }: {
      bookingId: string;
      flightId: string;
    }) => deleteBookingFlight(bookingId, flightId),
    onSuccess: store,
  });
}

export function useFlightBoard(from: string, to: string) {
  return useQuery({
    queryKey: ["flights", from, to],
    queryFn: () => getFlightBoard(from, to),
    enabled: !!from && !!to && to >= from,
  });
}

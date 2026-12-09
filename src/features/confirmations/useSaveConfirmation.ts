import { useMutation, useQueryClient } from "@tanstack/react-query";
import { storeBooking } from "../bookings/hooks/bookingCache";
import { saveConfirmation } from "./api";
import type { ConfirmationInput } from "./types";

/** Saves one supplier's confirmation; refreshes the booking and trips. */
export function useSaveConfirmation(bookingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ConfirmationInput) =>
      saveConfirmation(bookingId, input),
    onSuccess: (response) => {
      storeBooking(queryClient, response);
      queryClient.invalidateQueries({ queryKey: ["trips"] });
    },
  });
}

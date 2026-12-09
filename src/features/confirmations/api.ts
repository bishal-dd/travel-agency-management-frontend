import { downloadFile } from "@/src/lib/download";
import type { BookingDetailResponse } from "../bookings/types/booking";
import type { ConfirmationInput } from "./types";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

export async function saveConfirmation(
  bookingId: string,
  input: ConfirmationInput,
): Promise<BookingDetailResponse> {
  const res = await fetch(
    `${BACKEND_URL}/bookings/${bookingId}/confirmations`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(input),
    },
  );
  const result = await res.json().catch(() => null);
  if (!res.ok) {
    const detail = result?.errors?.[0]?.message;
    const message = result?.message || "Something went wrong";
    throw new Error(detail ? `${message}: ${detail}` : message);
  }
  return result as BookingDetailResponse;
}

/** The confirmation sheet as a PDF (no prices). */
export function downloadConfirmationsPdf(bookingId: string, reference: string) {
  return downloadFile(
    `${BACKEND_URL}/bookings/${bookingId}/confirmations-pdf`,
    `${reference}-service-confirmations.pdf`,
  );
}

import type { FileLink } from "../../booking-files/types/bookingFile";
import type { PaymentFile } from "../types/accounts";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

async function send<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${BACKEND_URL}${path}`, {
    method,
    headers:
      body === undefined ? undefined : { "Content-Type": "application/json" },
    credentials: "include",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result = await res.json().catch(() => null);
  if (!res.ok) {
    const error = new Error(
      result?.message || "Something went wrong",
    ) as Error & { status?: number };
    error.status = res.status;
    throw error;
  }
  return result as T;
}

const base = (paymentId: string) =>
  `/accounts/supplier-payments/${paymentId}/files`;

export const listPaymentFiles = (paymentId: string) =>
  send<{ success: boolean; data: PaymentFile[] }>("GET", base(paymentId));

export const startPaymentUpload = (
  paymentId: string,
  input: { fileName: string; contentType: string; sizeBytes: number },
) =>
  send<{
    success: boolean;
    data: {
      file: PaymentFile;
      upload: {
        url: string;
        fields: Record<string, string>;
        expiresIn: number;
      };
    };
  }>("POST", base(paymentId), input);

export const completePaymentUpload = (paymentId: string, fileId: string) =>
  send<{ success: boolean; data: PaymentFile }>(
    "POST",
    `${base(paymentId)}/${fileId}/complete`,
  );

export const getPaymentFileLink = (
  paymentId: string,
  fileId: string,
  download = false,
) =>
  send<{ success: boolean; data: FileLink }>(
    "GET",
    `${base(paymentId)}/${fileId}/url${download ? "?download=1" : ""}`,
  );

export const deletePaymentFile = (paymentId: string, fileId: string) =>
  send<{ success: boolean }>("DELETE", `${base(paymentId)}/${fileId}`);

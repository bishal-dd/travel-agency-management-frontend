import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authClient } from "@/src/lib/auth-client";
import { postToStorage } from "../../booking-files/api/bookingFiles";
import { checkFile } from "../../booking-files/hooks/useBookingFiles";
import { fileType } from "../../booking-files/types/bookingFile";
import {
  completePaymentUpload,
  deletePaymentFile,
  listPaymentFiles,
  startPaymentUpload,
} from "../api/paymentFiles";

function useOrgId() {
  const { data } = authClient.useActiveOrganization();
  return data?.id;
}
const filesKey = (orgId: string | undefined, paymentId: string | null) => [
  "accounts",
  orgId,
  "payment-files",
  paymentId,
];

export function usePaymentFiles(paymentId: string | null) {
  const orgId = useOrgId();
  return useQuery({
    queryKey: filesKey(orgId, paymentId),
    queryFn: async () => (await listPaymentFiles(paymentId!)).data,
    enabled: !!orgId && !!paymentId,
  });
}

/** A receipt being uploaded, shown until it's done (or with its error). */
export interface UploadingReceipt {
  key: string;
  fileName: string;
  progress: number;
  error: string | null;
}

/**
 * Uploads receipts to a payment: ask the server for a signed form → send the
 * file straight to S3 → tell the server it's done. The payment id is passed
 * per call, because a new payment only gets one once it's saved.
 */
export function useUploadPaymentFiles() {
  const orgId = useOrgId();
  const queryClient = useQueryClient();
  const [uploads, setUploads] = useState<UploadingReceipt[]>([]);
  const patch = (key: string, p: Partial<UploadingReceipt>) =>
    setUploads((list) => list.map((u) => (u.key === key ? { ...u, ...p } : u)));

  /** Resolves to true if it uploaded. */
  async function uploadOne(paymentId: string, file: File) {
    const key = `${Date.now()}-${Math.random()}`;
    setUploads((list) => [
      ...list,
      { key, fileName: file.name, progress: 0, error: null },
    ]);
    const problem = checkFile(file);
    if (problem) {
      patch(key, { error: problem });
      return false;
    }
    try {
      const { data } = await startPaymentUpload(paymentId, {
        fileName: file.name,
        contentType: fileType(file),
        sizeBytes: file.size,
      });
      await postToStorage(data.upload, file, (progress) =>
        patch(key, { progress }),
      );
      await completePaymentUpload(paymentId, data.file.id);
      setUploads((list) => list.filter((u) => u.key !== key));
      return true;
    } catch (error) {
      patch(key, { error: (error as Error).message });
      return false;
    }
  }

  return {
    uploads,
    /** Uploads all files; resolves to how many failed. */
    upload: async (paymentId: string, files: File[]) => {
      const results = await Promise.all(
        files.map((f) => uploadOne(paymentId, f)),
      );
      // The list and the 📎 counts on transactions.
      await queryClient.invalidateQueries({ queryKey: ["accounts", orgId] });
      return results.filter((ok) => !ok).length;
    },
    dismiss: (key: string) =>
      setUploads((list) => list.filter((u) => u.key !== key)),
    clear: () => setUploads([]),
  };
}

export function useDeletePaymentFile(paymentId: string | null) {
  const orgId = useOrgId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (fileId: string) => deletePaymentFile(paymentId!, fileId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["accounts", orgId] }),
  });
}

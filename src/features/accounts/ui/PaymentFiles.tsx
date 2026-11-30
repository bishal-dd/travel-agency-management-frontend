"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  Download,
  Eye,
  FileText,
  Image as ImageIcon,
  Loader2,
  Lock,
  Paperclip,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Modal } from "../../hotel/ui/Modal";
import { openInNewTab } from "../../booking-files/api/bookingFiles";
import { checkFile } from "../../booking-files/hooks/useBookingFiles";
import {
  FILE_ACCEPT,
  formatBytes,
} from "../../booking-files/types/bookingFile";
import { formatPrice } from "@/src/lib/format";
import { getPaymentFileLink } from "../api/paymentFiles";
import {
  useDeletePaymentFile,
  usePaymentFiles,
  useUploadPaymentFiles,
  type UploadingReceipt,
} from "../hooks/usePaymentFiles";
import type { PaymentFile, Transaction } from "../types/accounts";

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Thimphu",
  });

function FileIcon({ type }: { type: string }) {
  const Icon = type.startsWith("image/") ? ImageIcon : FileText;
  return (
    <span
      className="grid size-9 shrink-0 place-items-center rounded-lg bg-mist text-ink-soft"
      aria-hidden="true"
    >
      <Icon size={16} />
    </span>
  );
}

/** Uploads in progress, or the ones that failed (with why). */
export function UploadingList({
  uploads,
  onDismiss,
}: {
  uploads: UploadingReceipt[];
  onDismiss?: (key: string) => void;
}) {
  if (!uploads.length) return null;
  return (
    <ul className="space-y-1.5">
      {uploads.map((u) => (
        <li
          key={u.key}
          className="flex items-center gap-3 rounded-xl bg-mist/50 px-3 py-2"
        >
          {u.error ? (
            <AlertCircle
              size={16}
              className="shrink-0 text-red-700"
              aria-hidden="true"
            />
          ) : (
            <Loader2
              size={16}
              className="shrink-0 animate-spin text-ink-soft"
              aria-hidden="true"
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-ink">{u.fileName}</p>
            {u.error ? (
              <p className="text-xs text-red-700">{u.error}</p>
            ) : (
              <div
                className="mt-1 h-1 overflow-hidden rounded-full bg-line"
                role="progressbar"
                aria-label={`Uploading ${u.fileName}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(u.progress * 100)}
              >
                <div
                  className="h-full rounded-full bg-lagoon transition-[width]"
                  style={{ width: `${Math.max(4, u.progress * 100)}%` }}
                />
              </div>
            )}
          </div>
          {u.error && onDismiss && (
            <button
              type="button"
              onClick={() => onDismiss(u.key)}
              aria-label={`Dismiss ${u.fileName}`}
              className="grid size-7 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-white hover:text-ink"
            >
              <X size={14} />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * Pick receipts in the payment form. They upload once the payment is saved.
 * Files that can't be uploaded (wrong type, over 20 MB) are refused here.
 */
export function ReceiptPicker({
  files,
  onChange,
  disabled,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  disabled?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [problems, setProblems] = useState<string[]>([]);

  function add(list: FileList | null) {
    if (!list?.length) return;
    const picked = [...list];
    setProblems(picked.map(checkFile).filter((p): p is string => !!p));
    onChange([...files, ...picked.filter((f) => !checkFile(f))]);
  }

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-ink">
        Receipts <span className="font-normal text-ink-soft">(optional)</span>
      </p>
      {files.length > 0 && (
        <ul className="mb-2 space-y-1.5">
          {files.map((f, i) => (
            <li
              key={`${f.name}-${f.size}-${i}`}
              className="flex items-center gap-3 rounded-xl bg-mist/50 px-3 py-2"
            >
              <FileIcon type={f.type} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-ink">
                  {f.name}
                </span>
                <span className="block text-xs text-ink-soft">
                  {formatBytes(f.size)}
                </span>
              </span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange(files.filter((_, j) => j !== i))}
                aria-label={`Remove ${f.name}`}
                className="grid size-8 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-white hover:text-ink disabled:opacity-50"
              >
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        disabled={disabled}
        onClick={() => input.current?.click()}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line px-4 py-3 text-sm font-medium text-ink-soft hover:border-ink/40 hover:text-ink disabled:opacity-50"
      >
        <Paperclip size={15} aria-hidden="true" />
        {files.length ? "Attach more" : "Attach screenshots or PDFs"}
      </button>
      <input
        ref={input}
        type="file"
        multiple
        accept={FILE_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          add(e.target.files);
          e.target.value = "";
        }}
      />
      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-soft">
        <Lock size={11} aria-hidden="true" /> Bank or mBoB screenshot, invoice
        or bill. PDF or photo, up to 20 MB.
      </p>
      {problems.map((p) => (
        <p key={p} className="mt-1 text-xs text-red-700">
          {p}
        </p>
      ))}
    </div>
  );
}

function FileRow({
  file,
  paymentId,
  canDelete,
}: {
  file: PaymentFile;
  paymentId: string;
  canDelete: boolean;
}) {
  const remove = useDeletePaymentFile(paymentId);
  const [confirming, setConfirming] = useState(false);
  const [openError, setOpenError] = useState<string | null>(null);

  const open = (download: boolean) => {
    setOpenError(null);
    openInNewTab(() => getPaymentFileLink(paymentId, file.id, download)).catch(
      (e: Error) => setOpenError(e.message),
    );
  };

  return (
    <li className="flex flex-wrap items-center gap-3 py-2.5">
      <FileIcon type={file.contentType} />
      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => open(false)}
          className="block max-w-full truncate text-left text-sm font-medium text-ink hover:text-lagoon-deep"
        >
          {file.fileName}
        </button>
        <p className="text-xs text-ink-soft">
          {formatBytes(file.sizeBytes)} · {fmtDate(file.createdAt)}
          {file.uploadedBy ? ` by ${file.uploadedBy}` : ""}
        </p>
        {(openError || remove.error) && (
          <p className="text-xs text-red-700">
            {openError ?? remove.error?.message}
          </p>
        )}
      </div>
      {confirming ? (
        <div className="flex items-center gap-1.5 text-sm">
          <span className="text-ink-soft">Delete for good?</span>
          <button
            type="button"
            onClick={() => remove.mutate(file.id)}
            disabled={remove.isPending}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-red-600 px-3 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            {remove.isPending && <Loader2 size={13} className="animate-spin" />}
            Delete
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="h-8 rounded-full px-2.5 text-sm font-medium text-ink-soft hover:text-ink"
          >
            Keep
          </button>
        </div>
      ) : (
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => open(false)}
            aria-label={`View ${file.fileName}`}
            className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-mist hover:text-ink"
          >
            <Eye size={16} />
          </button>
          <button
            type="button"
            onClick={() => open(true)}
            aria-label={`Download ${file.fileName}`}
            className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-mist hover:text-ink"
          >
            <Download size={16} />
          </button>
          {canDelete && (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              aria-label={`Delete ${file.fileName}`}
              className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      )}
    </li>
  );
}

/** A payment's receipts: view, download, add more, delete. */
export function PaymentFilesDialog({
  tx,
  onClose,
  canAdd,
  canDelete,
}: {
  tx: Transaction | null;
  onClose: () => void;
  canAdd: boolean;
  canDelete: boolean;
}) {
  const paymentId = tx?.id ?? null;
  const { data: files, isPending, error } = usePaymentFiles(paymentId);
  const { uploads, upload, dismiss, clear } = useUploadPaymentFiles();
  const input = useRef<HTMLInputElement>(null);
  const busy = uploads.some((u) => !u.error);

  return (
    <Modal
      open={!!tx}
      onClose={() => {
        clear();
        onClose();
      }}
      locked={busy}
      size="sm"
      title="Receipts"
      description={
        tx ? `${tx.description} · ${formatPrice(tx.amount, tx.currency)}` : ""
      }
    >
      <div className="space-y-3 overflow-y-auto px-6 py-5">
        {isPending ? (
          <div className="space-y-2" aria-hidden="true">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded-xl bg-mist/70"
              />
            ))}
          </div>
        ) : error ? (
          <p className="text-sm text-red-700">
            Couldn&apos;t load the files: {error.message}
          </p>
        ) : files.length === 0 && uploads.length === 0 ? (
          <p className="py-2 text-sm text-ink-soft">
            No receipts on this payment yet.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {files.map((f) => (
              <FileRow
                key={f.id}
                file={f}
                paymentId={paymentId!}
                canDelete={canDelete}
              />
            ))}
          </ul>
        )}

        <UploadingList uploads={uploads} onDismiss={dismiss} />

        {canAdd && (
          <>
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line px-4 py-3 text-sm font-medium text-ink-soft hover:border-ink/40 hover:text-ink"
            >
              <Upload size={15} aria-hidden="true" /> Add screenshots or PDFs
            </button>
            <input
              ref={input}
              type="file"
              multiple
              accept={FILE_ACCEPT}
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => {
                const picked = [...(e.target.files ?? [])];
                e.target.value = "";
                if (paymentId && picked.length) void upload(paymentId, picked);
              }}
            />
          </>
        )}
        <p className="flex items-center gap-1.5 text-xs text-ink-soft">
          <Lock size={11} aria-hidden="true" /> Private and encrypted. Only
          people who can see Accounts can open them.
        </p>
      </div>
    </Modal>
  );
}

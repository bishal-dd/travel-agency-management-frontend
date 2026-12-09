"use client";

import { useState, type FormEvent } from "react";
import { Modal } from "../hotel/ui/Modal";
import {
  Field,
  FormFooter,
  ServerError,
  inputCls,
} from "../shared/components/FormBits";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { formatDateRange } from "../bookings/ui/bookingUi";
import { useSaveConfirmation } from "./useSaveConfirmation";
import type {
  ConfirmationStatus,
  SupplierConfirmation,
  SupplierState,
} from "./types";

export const STATE_META: Record<SupplierState, { label: string; cls: string }> =
  {
    not_requested: { label: "Not requested", cls: "bg-mist text-ink-soft" },
    requested: { label: "Requested", cls: "bg-marigold/25 text-ink" },
    confirmed: { label: "Confirmed", cls: "bg-emerald-50 text-emerald-700" },
    declined: { label: "Declined", cls: "bg-red-50 text-red-700" },
    changed: { label: "Changed: ask again", cls: "bg-red-50 text-red-700" },
  };

export function StateBadge({ state }: { state: SupplierState }) {
  const m = STATE_META[state];
  return (
    <span
      className={`inline-flex shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${m.cls}`}
    >
      {m.label}
    </span>
  );
}

/** "15–17 Mar · 2 nights" / "15–20 Mar · 6 days" */
export function when(s: SupplierConfirmation) {
  const unit = s.type === "hotel" ? "night" : "day";
  return `${formatDateRange(s.startDate, s.endDate)} · ${s.length} ${unit}${s.length === 1 ? "" : "s"}`;
}

const STATUS_OPTIONS: { value: ConfirmationStatus | ""; label: string }[] = [
  { value: "", label: "Not requested" },
  { value: "requested", label: "Requested" },
  { value: "confirmed", label: "Confirmed" },
  { value: "declined", label: "Declined" },
];

export function ConfirmationDialog({
  bookingId,
  supplier,
  onClose,
}: {
  bookingId: string;
  supplier: SupplierConfirmation;
  onClose: () => void;
}) {
  const save = useSaveConfirmation(bookingId);
  // Opening it from "Confirm" means it's being confirmed now.
  const [status, setStatus] = useState<ConfirmationStatus | "">(
    supplier.state === "confirmed" || supplier.state === "declined"
      ? supplier.state
      : "confirmed",
  );
  const [reference, setReference] = useState(supplier.reference ?? "");
  const [contactName, setContactName] = useState(supplier.contactName ?? "");
  const [note, setNote] = useState(supplier.note ?? "");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    save.mutate(
      {
        key: supplier.key,
        status: status === "" ? null : status,
        reference: reference.trim() || null,
        contactName: contactName.trim() || null,
        note: note.trim() || null,
      },
      { onSuccess: onClose },
    );
  }

  return (
    <Modal
      open
      size="sm"
      onClose={onClose}
      locked={save.isPending}
      title={supplier.name}
      description={`${when(supplier)}${supplier.details.length ? ` · ${supplier.details.join(" · ")}` : ""}`}
    >
      <form
        onSubmit={onSubmit}
        noValidate
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="space-y-5 overflow-y-auto px-6 py-6">
          <Field label="Status" htmlFor="conf-status">
            <Select
              value={status}
              onValueChange={(v) => setStatus(v as ConfirmationStatus | "")}
            >
              <SelectTrigger id="conf-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((o) => (
                  <SelectItem key={o.label} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field
            label="Confirmation number"
            htmlFor="conf-ref"
            hint={
              supplier.type === "hotel"
                ? "The hotel's reservation number."
                : "Optional."
            }
          >
            <input
              id="conf-ref"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder={supplier.type === "hotel" ? "TL-4471" : ""}
              className={inputCls}
            />
          </Field>
          <Field
            label="Confirmed with"
            htmlFor="conf-contact"
            hint="Who you spoke to, e.g. Pema at reservations."
          >
            <input
              id="conf-contact"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field label="Note" htmlFor="conf-note">
            <textarea
              id="conf-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Late check-in, airport sign, special requests…"
              className={`${inputCls} h-auto py-2`}
            />
          </Field>
        </div>
        <ServerError error={save.error} />
        <FormFooter
          onCancel={onClose}
          isPending={save.isPending}
          submitLabel="Save"
        />
      </form>
    </Modal>
  );
}

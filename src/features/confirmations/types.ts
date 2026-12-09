export type ConfirmationStatus = "requested" | "confirmed" | "declined";

/** Where a supplier stands. "changed": the booking changed after asking. */
export type SupplierState = "not_requested" | ConfirmationStatus | "changed";

export type SupplierType = "hotel" | "vehicle" | "guide";

/** A hotel stay, a vehicle's run of days or a guide's, to be confirmed. */
export interface SupplierConfirmation {
  key: string;
  type: SupplierType;
  supplierId: string;
  name: string;
  contact: { phone: string | null; email: string | null };
  startDate: string;
  /** Hotels: check-out. Vehicles / guides: last day. */
  endDate: string;
  /** Hotels: nights. Vehicles / guides: days. */
  length: number;
  /** "Deluxe Room × 1", "Driver: Karma Dorji" */
  details: string[];
  state: SupplierState;
  savedStatus: ConfirmationStatus | null;
  reference: string | null;
  contactName: string | null;
  note: string | null;
  statusAt: string | null;
  updatedByName: string | null;
}

export interface ConfirmationProgress {
  confirmed: number;
  total: number;
  /** Declined, or changed since asking. */
  attention: number;
}

export interface ConfirmationInput {
  key: string;
  /** null = back to "not requested". */
  status: ConfirmationStatus | null;
  reference: string | null;
  contactName: string | null;
  note: string | null;
}

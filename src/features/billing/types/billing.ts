export type AccessStatus = "trialing" | "active" | "grace" | "expired";

export interface Plan {
  id: "monthly" | "yearly";
  name: string;
  price: number;
  period: "month" | "year";
  note?: string;
}

export interface Billing {
  status: AccessStatus;
  /** false = read-only. */
  canWrite: boolean;
  endsAt: string;
  daysLeft: number;
  trialEndsAt: string;
  paidUntil: string | null;
  graceEndsAt: string | null;
  plan: Plan["id"] | null;
  /** Marked free by HMT: never expires, never asked to pay. */
  free: boolean;
  trialDays: number;
  graceDays: number;
  currency: string;
  plans: Plan[];
  /** Number to message to subscribe: country code + digits, e.g. "97517123456". */
  whatsapp: string;
}

export interface BillingPayment {
  id: string;
  plan: Plan["id"];
  amount: number;
  currency: string;
  paidOn: string;
  reference: string | null;
  periodStart: string;
  periodEnd: string;
}

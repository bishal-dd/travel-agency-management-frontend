export type AgencyStatus = "trialing" | "active" | "grace" | "expired";

export interface AdminMe {
  id: string;
  email: string;
}

export interface AgencyRow {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  status: AgencyStatus;
  trialEndsAt: string | null;
  paidUntil: string | null;
  plan: "monthly" | "yearly" | null;
  free: boolean;
  owners: string | null;
  members: number;
  bookings: number;
  lastActiveAt: string | null;
}

export interface AuditEntry {
  id: string;
  action: string;
  actorEmail: string;
  organizationId: string | null;
  agency?: string | null;
  details: Record<string, unknown> | null;
  createdAt: string;
}

export interface Overview {
  byStatus: Record<AgencyStatus, number>;
  total: number;
  newThisWeek: number;
  newAgencies: {
    id: string;
    name: string;
    createdAt: string;
    owners: string | null;
  }[];
  endingSoon: {
    id: string;
    name: string;
    trialEndsAt: string;
    owners: string | null;
  }[];
  revenueThisMonth: { amount: number; payments: number; currency: string };
  recentActions: AuditEntry[];
}

export interface SubscriptionPayment {
  id: string;
  plan: "monthly" | "yearly";
  amount: number;
  currency: string;
  paidOn: string;
  reference: string | null;
  note: string | null;
  periodStart: string;
  periodEnd: string;
  recordedBy: string | null;
}

export interface AgencyDetail {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  bookings: number;
  customers: number;
  lastActiveAt: string | null;
  access: {
    status: AgencyStatus;
    canWrite: boolean;
    endsAt: string;
    daysLeft: number;
    trialEndsAt: string;
    paidUntil: string | null;
    graceEndsAt: string | null;
    plan: "monthly" | "yearly" | null;
    free: boolean;
  };
  members: {
    userId: string;
    name: string;
    email: string;
    role: string;
    joinedAt: string;
    lastActiveAt: string | null;
  }[];
  payments: SubscriptionPayment[];
  history: AuditEntry[];
  plans: {
    id: "monthly" | "yearly";
    name: string;
    price: number;
    period: string;
  }[];
  currency: string;
}

export interface Paged {
  page: number;
  total: number;
  totalPages: number;
}

export interface PaymentRow extends SubscriptionPayment {
  organizationId: string;
  agency: string;
}

export type AuditAction =
  | "plan.activate"
  | "trial.extend"
  | "plan.free"
  | "plan.set_paid_until";

export type AnalyticsRange = "30d" | "12w" | "12m";

export interface AnalyticsBucket {
  start: string;
  newAgencies: number;
  newUsers: number;
  totalAgencies: number;
  totalUsers: number;
  bookings: number;
  revenue: number;
  conversions: number;
}

export interface Analytics {
  range: AnalyticsRange;
  unit: "day" | "week" | "month";
  currency: string;
  buckets: AnalyticsBucket[];
  summary: {
    agencies: number;
    users: number;
    activeAgencies: number;
    decided: number;
    converted: number;
    payingMonthly: number;
    payingYearly: number;
    free: number;
  };
}

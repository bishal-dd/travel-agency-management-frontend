import type {
  AdminMe,
  Analytics,
  AnalyticsRange,
  AgencyDetail,
  AgencyRow,
  AgencyStatus,
  AuditAction,
  AuditEntry,
  Paged,
  PaymentRow,
  Overview,
} from "../types/admin";

const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL;

export class AdminApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function send<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${BACKEND}/admin${path}`, {
    method,
    credentials: "include",
    headers:
      body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok)
    throw new AdminApiError(
      json?.message ?? "Something went wrong",
      res.status,
    );
  return json as T;
}

export const getMe = () =>
  send<{ data: AdminMe }>("GET", "/me").then((r) => r.data);
export const getOverview = () =>
  send<{ data: Overview }>("GET", "/overview").then((r) => r.data);

export const listAgencies = (q: {
  search?: string;
  status?: AgencyStatus | "";
  page: number;
}) => {
  const p = new URLSearchParams({ page: String(q.page), limit: "25" });
  if (q.search) p.set("search", q.search);
  if (q.status) p.set("status", q.status);
  return send<{
    data: AgencyRow[];
    pagination: { page: number; total: number; totalPages: number };
  }>("GET", `/agencies?${p}`);
};

export const getAgency = (id: string) =>
  send<{ data: AgencyDetail }>(
    "GET",
    `/agencies/${encodeURIComponent(id)}`,
  ).then((r) => r.data);

export type AgencyAction =
  | {
      kind: "activate";
      plan: "monthly" | "yearly";
      amount: number;
      paidOn: string;
      reference?: string;
      note?: string;
    }
  | { kind: "extend-trial"; days: number; reason?: string }
  | { kind: "free"; reason?: string }
  | { kind: "paid-until"; paidUntil: string | null; reason: string };

export const runAgencyAction = (id: string, { kind, ...body }: AgencyAction) =>
  send<{ message: string }>(
    "POST",
    `/agencies/${encodeURIComponent(id)}/${kind}`,
    body,
  );

export const listPayments = (q: { search?: string; page: number }) => {
  const p = new URLSearchParams({ page: String(q.page), limit: "25" });
  if (q.search) p.set("search", q.search);
  return send<{
    data: PaymentRow[];
    summary: { amount: number; thisYear: number; currency: string };
    pagination: Paged;
  }>("GET", `/payments?${p}`);
};

export const listActivity = (q: {
  action?: AuditAction | "";
  page: number;
}) => {
  const p = new URLSearchParams({ page: String(q.page), limit: "25" });
  if (q.action) p.set("action", q.action);
  return send<{ data: AuditEntry[]; pagination: Paged }>(
    "GET",
    `/activity?${p}`,
  );
};

export const getAnalytics = (range: AnalyticsRange) =>
  send<{ data: Analytics }>("GET", `/analytics?range=${range}`).then(
    (r) => r.data,
  );

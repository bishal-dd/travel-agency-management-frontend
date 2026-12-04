import type { AgencyStatus } from "../types/admin";

export const fmtDate = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Thimphu",
      })
    : "—";

export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Thimphu",
  });

export const fmtMoney = (n: number, currency = "BTN") =>
  `${currency === "BTN" ? "Nu" : currency} ${n.toLocaleString("en-IN")}`;

/** "3 days ago", "in 5 days", "today". */
export function relative(iso: string | null | undefined) {
  if (!iso) return "Never";
  const days = Math.round((new Date(iso).getTime() - Date.now()) / 86_400_000);
  if (days === 0) return "Today";
  if (days === -1) return "Yesterday";
  if (days === 1) return "Tomorrow";
  return days < 0 ? `${-days} days ago` : `In ${days} days`;
}

export const STATUS: Record<AgencyStatus, { label: string; cls: string }> = {
  trialing: { label: "Trial", cls: "bg-sky-50 text-sky-800" },
  active: { label: "Paid", cls: "bg-emerald-50 text-emerald-800" },
  grace: { label: "Grace days", cls: "bg-marigold-tint text-ink" },
  expired: { label: "Read-only", cls: "bg-red-50 text-red-800" },
};

export const ACTION_LABEL: Record<string, string> = {
  "plan.activate": "Plan activated",
  "trial.extend": "Trial extended",
  "plan.free": "Marked as free",
  "plan.set_paid_until": "Paid-until changed",
};

/** One line describing an audit-log entry's details. */
export function detailsText(action: string, d: Record<string, unknown> | null) {
  if (!d) return "";
  const range = (x: unknown) => {
    const r = x as { from?: string | null; to?: string | null } | undefined;
    if (!r) return "";
    return r.from ? `${fmtDate(r.from)} → ${fmtDate(r.to)}` : fmtDate(r.to);
  };
  if (action === "plan.activate")
    return `${String(d.plan)} · ${fmtMoney(Number(d.amount))}${d.reference ? ` · ${String(d.reference)}` : ""} · paid until ${range(d.paidUntil)}`;
  if (action === "trial.extend")
    return `+${String(d.days)} days · ${range(d.trialEndsAt)}${d.reason ? ` · ${String(d.reason)}` : ""}`;
  return `${range(d.paidUntil)}${d.reason ? ` · ${String(d.reason)}` : ""}`;
}

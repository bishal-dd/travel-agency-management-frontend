"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, Copy, Loader2 } from "lucide-react";
import { Modal } from "../../hotel/ui/Modal";
import { inputCls } from "../../shared/components/FormBits";
import { useAdminAgency, useAgencyAction } from "../hooks/useAdmin";
import type { AgencyAction } from "../api/admin";
import type { AgencyDetail } from "../types/admin";
import { StatusPill } from "./AdminShell";
import {
  ACTION_LABEL,
  detailsText,
  fmtDate,
  fmtDateTime,
  fmtMoney,
  relative,
} from "./format";

type Kind = AgencyAction["kind"];

/** Bhutan's date today, YYYY-MM-DD (called when a dialog opens, not on render). */
const todayBt = () =>
  new Date(Date.now() + 6 * 3600_000).toISOString().slice(0, 10);

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}

function CopyId({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() =>
        void navigator.clipboard?.writeText(id).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        })
      }
      className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-soft hover:text-ink"
      aria-label="Copy agency ID"
    >
      {id} {copied ? <Check size={12} /> : <Copy size={12} />}
    </button>
  );
}

/** The form for one action. Mounted when its dialog opens, so it starts fresh. */
function ActionForm({
  a,
  kind,
  onDone,
}: {
  a: AgencyDetail;
  kind: Kind;
  onDone: (msg: string) => void;
}) {
  const run = useAgencyAction(a.id);
  const monthly = a.plans.find((p) => p.id === "monthly");
  const [plan, setPlan] = useState<"monthly" | "yearly">(
    a.access.plan ?? "monthly",
  );
  const [amount, setAmount] = useState(
    String(a.plans.find((p) => p.id === plan)?.price ?? monthly?.price ?? ""),
  );
  const [paidOn, setPaidOn] = useState(todayBt);
  const [reference, setReference] = useState("");
  const [days, setDays] = useState(7);
  const [date, setDate] = useState(a.access.paidUntil?.slice(0, 10) ?? "");
  const [reason, setReason] = useState("");

  const summary =
    kind === "activate"
      ? `Adds one ${plan === "yearly" ? "year" : "month"}${
          a.access.paidUntil && a.access.status === "active" && !a.access.free
            ? ` after ${fmtDate(a.access.paidUntil)}`
            : " from today"
        } and records the payment. The agency sees it on their Billing page.`
      : kind === "extend-trial"
        ? `Trial will end ${days} days after ${
            a.access.status === "trialing"
              ? fmtDate(a.access.trialEndsAt)
              : "today"
          }. Reminder emails are sent again for the new date.`
        : kind === "free"
          ? "The agency never expires and is never asked to pay. Use for your own and partner agencies."
          : date
            ? `Paid-until becomes ${fmtDate(`${date}T12:00:00+06:00`)}. No payment is recorded.`
            : "Clears paid-until: the agency goes back to trial rules (read-only if the trial is over).";

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const action: AgencyAction =
      kind === "activate"
        ? {
            kind,
            plan,
            amount: Number(amount),
            paidOn,
            reference: reference.trim() || undefined,
          }
        : kind === "extend-trial"
          ? { kind, days, reason: reason.trim() || undefined }
          : kind === "free"
            ? { kind, reason: reason.trim() || undefined }
            : { kind, paidUntil: date || null, reason: reason.trim() };
    run.mutate(action, { onSuccess: (r) => onDone(r.message) });
  }

  const label =
    kind === "activate"
      ? `Activate ${plan} plan`
      : kind === "extend-trial"
        ? `Extend trial by ${days} days`
        : kind === "free"
          ? "Mark as free"
          : "Save paid-until";

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-col">
      <div className="space-y-4 overflow-y-auto px-6 py-5">
        {kind === "activate" && (
          <>
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium text-ink">
                Plan
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {a.plans.map((p) => (
                  <label
                    key={p.id}
                    className={`flex cursor-pointer flex-col rounded-xl px-3 py-2.5 text-sm ring-1 ${
                      plan === p.id
                        ? "bg-lagoon-tint/60 ring-2 ring-lagoon-deep"
                        : "ring-line hover:ring-ink/30"
                    }`}
                  >
                    <input
                      type="radio"
                      name="plan"
                      className="sr-only"
                      checked={plan === p.id}
                      onChange={() => {
                        setPlan(p.id);
                        setAmount(String(p.price));
                      }}
                    />
                    <span className="font-semibold text-ink">{p.name}</span>
                    <span className="text-ink-soft">
                      {fmtMoney(p.price, a.currency)}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid grid-cols-2 gap-3">
              <Field id="amt" label="Amount received (Nu)">
                <input
                  id="amt"
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
                  className={inputCls}
                  required
                />
              </Field>
              <Field id="paidon" label="Paid on">
                <input
                  id="paidon"
                  type="date"
                  value={paidOn}
                  onChange={(e) => setPaidOn(e.target.value)}
                  className={inputCls}
                  required
                />
              </Field>
            </div>
            <Field
              id="ref"
              label="Journal number or reference"
              hint="From their screenshot. Shown on their payment history."
            >
              <input
                id="ref"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                maxLength={120}
                className={inputCls}
              />
            </Field>
          </>
        )}

        {kind === "extend-trial" && (
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-ink">
              Extra days
            </legend>
            <div className="flex gap-2">
              {[3, 7, 14, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={days === d}
                  onClick={() => setDays(d)}
                  className={`h-10 flex-1 rounded-xl text-sm font-semibold ring-1 ${
                    days === d
                      ? "bg-lagoon-tint/60 text-ink ring-2 ring-lagoon-deep"
                      : "text-ink-soft ring-line hover:ring-ink/30"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {kind === "paid-until" && (
          <Field id="pu" label="Paid until" hint="Leave empty to clear it.">
            <input
              id="pu"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={inputCls}
            />
          </Field>
        )}

        {kind !== "activate" && (
          <Field
            id="why"
            label={
              kind === "paid-until" ? "Reason (required)" : "Reason (optional)"
            }
            hint="Saved in the agency's history."
          >
            <input
              id="why"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={500}
              required={kind === "paid-until"}
              placeholder={
                kind === "extend-trial"
                  ? "e.g. Asked for more time on WhatsApp"
                  : ""
              }
              className={inputCls}
            />
          </Field>
        )}

        <p className="rounded-xl bg-mist/60 px-4 py-3 text-sm text-ink">
          {summary}
        </p>
        {run.error && (
          <p className="text-sm text-red-700">{run.error.message}</p>
        )}
      </div>
      <div className="flex justify-end gap-2 border-t border-line px-6 py-4">
        <button
          type="submit"
          disabled={run.isPending || (kind === "activate" && !Number(amount))}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-lagoon px-5 text-sm font-semibold text-white hover:bg-lagoon-deep disabled:opacity-60"
        >
          {run.isPending && <Loader2 size={15} className="animate-spin" />}
          {label}
        </button>
      </div>
    </form>
  );
}

const TITLES: Record<Kind, string> = {
  activate: "Activate plan",
  "extend-trial": "Extend trial",
  free: "Mark as free",
  "paid-until": "Change paid-until",
};

function Section({
  title,
  children,
  aside,
}: {
  title: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-line bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <h2 className="font-semibold text-ink">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function AgencyPage() {
  const { agencyId } = useParams<{ agencyId: string }>();
  const { data: a, isPending, error } = useAdminAgency(agencyId);
  const [open, setOpen] = useState<Kind | null>(null);
  const [note, setNote] = useState<string | null>(null);

  if (isPending)
    return (
      <div className="space-y-4" aria-hidden="true">
        <div className="h-10 w-64 animate-pulse rounded-lg bg-mist" />
        <div className="h-40 animate-pulse rounded-2xl bg-mist/70" />
      </div>
    );
  if (error || !a)
    return (
      <p className="text-sm text-red-700">
        Couldn&apos;t load: {error?.message}
      </p>
    );

  const s = a.access;
  const statusLine = s.free
    ? "Free: never expires"
    : s.status === "trialing"
      ? `Free trial until ${fmtDate(s.trialEndsAt)} (${s.daysLeft} days left)`
      : s.status === "active"
        ? `${s.plan === "yearly" ? "Yearly" : "Monthly"} plan, paid until ${fmtDate(s.paidUntil)} (${s.daysLeft} days left)`
        : s.status === "grace"
          ? `Plan ended ${fmtDate(s.paidUntil)}: ${s.daysLeft} grace days left`
          : s.paidUntil
            ? `Read-only since ${fmtDate(s.graceEndsAt)}`
            : `Read-only: trial ended ${fmtDate(s.trialEndsAt)}`;

  const btn =
    "inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold";

  return (
    <div className="space-y-6">
      <Link
        href="/admin/agencies"
        className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink"
      >
        <ArrowLeft size={15} aria-hidden="true" /> Agencies
      </Link>

      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            {a.name}
          </h1>
          <StatusPill status={s.status} free={s.free} />
        </div>
        <p className="mt-1 text-sm text-ink-soft">
          Joined {fmtDate(a.createdAt)} · {a.bookings} bookings · {a.customers}{" "}
          customers · last active {relative(a.lastActiveAt).toLowerCase()}
        </p>
        <div className="mt-1">
          <CopyId id={a.id} />
        </div>
      </div>

      <Section title="Plan">
        <div className="px-5 py-4">
          <p className="text-ink">{statusLine}</p>
          {note && (
            <p
              role="status"
              className="mt-3 flex items-center gap-1.5 text-sm text-emerald-700"
            >
              <Check size={15} aria-hidden="true" /> {note}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setOpen("activate")}
              className={`${btn} bg-lagoon text-white hover:bg-lagoon-deep`}
            >
              {s.paidUntil && !s.free ? "Record renewal" : "Activate plan"}
            </button>
            <button
              type="button"
              onClick={() => setOpen("extend-trial")}
              className={`${btn} text-ink ring-1 ring-line hover:ring-ink/40`}
            >
              Extend trial
            </button>
            {!s.free && (
              <button
                type="button"
                onClick={() => setOpen("free")}
                className={`${btn} text-ink ring-1 ring-line hover:ring-ink/40`}
              >
                Mark as free
              </button>
            )}
            <button
              type="button"
              onClick={() => setOpen("paid-until")}
              className={`${btn} text-ink-soft hover:text-ink`}
            >
              Change paid-until
            </button>
          </div>
        </div>
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={`Team (${a.members.length})`}>
          <ul className="divide-y divide-line text-sm">
            {a.members.map((m) => (
              <li key={m.userId} className="flex items-center gap-3 px-5 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-ink">
                    {m.name}
                  </span>
                  <span className="block truncate text-xs text-ink-soft">
                    {m.email}
                  </span>
                </span>
                <span className="shrink-0 text-right text-xs text-ink-soft">
                  <span className="block font-medium text-ink capitalize">
                    {m.role.replace("admin", "manager")}
                  </span>
                  {relative(m.lastActiveAt)}
                </span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Payments">
          {a.payments.length === 0 ? (
            <p className="px-5 py-6 text-sm text-ink-soft">No payments yet.</p>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {a.payments.map((p) => (
                <li key={p.id} className="px-5 py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-medium text-ink">
                      {fmtMoney(p.amount, p.currency)}
                    </span>
                    <span className="text-xs text-ink-soft">
                      {fmtDate(p.paidOn)}
                    </span>
                  </div>
                  <p className="text-xs text-ink-soft">
                    <span className="capitalize">{p.plan}</span> ·{" "}
                    {fmtDate(p.periodStart)} → {fmtDate(p.periodEnd)}
                    {p.reference ? ` · ${p.reference}` : ""} · by {p.recordedBy}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Section title="History">
        {a.history.length === 0 ? (
          <p className="px-5 py-6 text-sm text-ink-soft">
            No admin changes yet.
          </p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {a.history.map((h) => (
              <li key={h.id} className="px-5 py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-medium text-ink">
                    {ACTION_LABEL[h.action] ?? h.action}
                  </span>
                  <span className="text-xs text-ink-soft">
                    {h.actorEmail} · {fmtDateTime(h.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-ink-soft">
                  {detailsText(h.action, h.details)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Modal
        open={!!open}
        onClose={() => setOpen(null)}
        size="sm"
        title={open ? TITLES[open] : ""}
        description={a.name}
      >
        {open && (
          <ActionForm
            a={a}
            kind={open}
            onDone={(msg) => {
              setOpen(null);
              setNote(msg);
            }}
          />
        )}
      </Modal>
    </div>
  );
}

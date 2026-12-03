"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { authClient } from "@/src/lib/auth-client";
import { useCan } from "@/src/lib/useCan";
import { useBilling, useBillingPayments } from "../hooks/useBilling";
import type { Billing } from "../types/billing";
import { days, fmtDate, fmtMoney } from "./format";

function PaymentHistory() {
  const { data, isPending } = useBillingPayments();
  if (isPending || !data?.length) return null;
  return (
    <section
      aria-labelledby="hist-h"
      className="rounded-2xl border border-line bg-white"
    >
      <h2
        id="hist-h"
        className="border-b border-line px-6 py-4 font-semibold text-ink"
      >
        Payment history
      </h2>
      <ul className="divide-y divide-line text-sm">
        {data.map((p) => (
          <li
            key={p.id}
            className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5 px-6 py-3"
          >
            <span className="font-semibold text-ink tabular-nums">
              {fmtMoney(p.amount, p.currency)}
            </span>
            <span className="text-ink-soft">
              {p.plan === "yearly" ? "Yearly" : "Monthly"} ·{" "}
              {fmtDate(p.periodStart)} to {fmtDate(p.periodEnd)}
            </span>
            <span className="ml-auto text-xs text-ink-soft">
              Paid {fmtDate(p.paidOn)}
              {p.reference ? ` · Ref ${p.reference}` : ""}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function StatusCard({ b }: { b: Billing }) {
  const tone =
    b.status === "expired"
      ? "border-red-200 bg-red-50"
      : b.status === "grace" || (b.status === "trialing" && b.daysLeft <= 4)
        ? "border-marigold bg-marigold-tint/50"
        : "border-line bg-white";

  const [title, detail] = b.free
    ? [
        "Free plan",
        "Your agency is on a free plan with every feature. Nothing to pay.",
      ]
    : b.status === "trialing"
      ? [
          `Free trial: ${days(b.daysLeft)} left`,
          `Every feature, free until ${fmtDate(b.trialEndsAt)}. Choose a plan before then to keep making changes.`,
        ]
      : b.status === "active"
        ? [
            `${b.plan === "yearly" ? "Yearly" : "Monthly"} plan`,
            `Paid until ${fmtDate(b.paidUntil!)} (${days(b.daysLeft)} left).`,
          ]
        : b.status === "grace"
          ? [
              "Plan ended: renew now",
              `It ended on ${fmtDate(b.paidUntil!)}. You can keep working for ${days(b.daysLeft)}, then HMT becomes read-only.`,
            ]
          : [
              b.paidUntil
                ? "Plan ended: read-only"
                : "Free trial ended: read-only",
              "You can view and download everything, but can't make changes until you pay.",
            ];

  return (
    <section className={`rounded-2xl border p-6 ${tone}`}>
      <h2 className="text-lg font-semibold text-ink">{title}</h2>
      <p className="mt-1 text-sm text-ink-soft">{detail}</p>
    </section>
  );
}

/** wa.me link to HMT's number with the plan and agency filled in. */
function whatsappLink(
  b: Billing,
  plan: Billing["plans"][number],
  agency: { id: string; name: string } | null,
  user: { name: string; email: string } | null,
) {
  const lines = [
    "Hello Help Make Travel,",
    "",
    `I'd like to ${b.paidUntil ? "renew with" : "subscribe to"} the ${plan.name} plan (${fmtMoney(plan.price, b.currency)} / ${plan.period}).`,
    "",
    agency ? `Agency: ${agency.name}` : null,
    agency ? `Agency ID: ${agency.id}` : null,
    user ? `Name: ${user.name}` : null,
    user ? `Email: ${user.email}` : null,
    "",
    "How do I pay?",
  ].filter((l): l is string => l !== null);
  return `https://wa.me/${b.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function BillingPage() {
  const { data: b, isPending, error } = useBilling();
  const { can } = useCan();
  const { data: org } = authClient.useActiveOrganization();
  const { data: session } = authClient.useSession();
  const [plan, setPlan] = useState<"monthly" | "yearly">("yearly");

  if (isPending)
    return (
      <div className="max-w-3xl space-y-4" aria-hidden="true">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-mist" />
        <div className="h-28 animate-pulse rounded-2xl bg-mist/70" />
        <div className="h-48 animate-pulse rounded-2xl bg-mist/70" />
      </div>
    );
  if (error || !b)
    return (
      <p className="text-sm text-red-700">
        Couldn&apos;t load billing: {error?.message}
      </p>
    );

  const chosen = b.plans.find((p) => p.id === plan) ?? b.plans[0]!;
  const canPay = can({ agency: ["update"] });

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold tracking-tight text-ink">Billing</h1>
      <p className="mt-1 text-sm text-ink-soft">
        Your plan, and how to pay for Help Make Travel.
      </p>

      <div className="mt-6 space-y-6">
        <StatusCard b={b} />

        {!b.free && (
          <>
            <section aria-labelledby="plans-h">
              <h2 id="plans-h" className="mb-3 font-semibold text-ink">
                Plans
              </h2>
              <div
                role="radiogroup"
                aria-label="Plan"
                className="grid gap-3 sm:grid-cols-2"
              >
                {b.plans.map((p) => {
                  const on = p.id === plan;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setPlan(p.id)}
                      className={`rounded-2xl border bg-white p-5 text-left transition-shadow ${
                        on
                          ? "border-lagoon-deep ring-2 ring-lagoon-deep"
                          : "border-line hover:border-ink/30"
                      }`}
                    >
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="font-semibold text-ink">{p.name}</span>
                        {p.note && (
                          <span className="rounded-full bg-lagoon-tint px-2 py-0.5 text-xs font-semibold text-lagoon-deep">
                            {p.note}
                          </span>
                        )}
                      </span>
                      <span className="mt-2 block text-2xl font-bold tracking-tight text-ink">
                        {fmtMoney(p.price, b.currency)}
                        <span className="text-sm font-medium text-ink-soft">
                          {" "}
                          / {p.period}
                        </span>
                      </span>
                      <span className="mt-1 block text-sm text-ink-soft">
                        Every feature, your whole team.
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section
              aria-labelledby="pay-h"
              className="rounded-2xl border border-line bg-white p-6"
            >
              <h2 id="pay-h" className="font-semibold text-ink">
                {b.paidUntil ? "Renew" : "Subscribe"}
              </h2>
              {canPay ? (
                <>
                  <p className="mt-1 text-sm text-ink-soft">
                    Message us on WhatsApp with the {chosen.name.toLowerCase()}{" "}
                    plan selected. We&apos;ll send you how to pay, and switch
                    your plan on as soon as it&apos;s paid.
                  </p>
                  <a
                    href={whatsappLink(
                      b,
                      chosen,
                      org ? { id: org.id, name: org.name } : null,
                      session
                        ? { name: session.user.name, email: session.user.email }
                        : null,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-[#25D366] px-5 text-sm font-semibold text-ink hover:bg-[#1fbd5b]"
                  >
                    <MessageCircle size={17} aria-hidden="true" />
                    <span>
                      Continue on WhatsApp
                      <span className="hidden sm:inline">{`: ${chosen.name}, ${fmtMoney(chosen.price, b.currency)}`}</span>
                    </span>
                    <span className="sr-only"> (opens WhatsApp)</span>
                  </a>
                  {b.status === "active" && (
                    <p className="mt-3 text-xs text-ink-soft">
                      Renewing early adds the new period after{" "}
                      {fmtDate(b.paidUntil!)}, so you don&apos;t lose any days.
                    </p>
                  )}
                </>
              ) : (
                <p className="mt-2 text-sm text-ink-soft">
                  Only the agency owner or a manager can choose the plan.
                </p>
              )}
            </section>
          </>
        )}

        <PaymentHistory />
      </div>
    </div>
  );
}

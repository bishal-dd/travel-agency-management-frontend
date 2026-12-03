"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertTriangle, Clock, Lock, X } from "lucide-react";
import { useCan } from "@/src/lib/useCan";
import { Modal } from "../../hotel/ui/Modal";
import { useBilling, useRefreshBilling } from "../hooks/useBilling";
import { days, fmtDate } from "./format";

const BILLING_HREF = "/dashboard/settings/billing";
/** Start reminding this many days before the trial ends. */
const WARN_DAYS = 4;

/**
 * Banner above every dashboard page: trial ending soon, plan in its grace
 * days, or read-only after the trial / plan ended.
 */
export function TrialBanner() {
  const { data: b } = useBilling();
  const { can } = useCan();
  const canPay = can({ agency: ["update"] });
  const [hidden, setHidden] = useState(false);
  // The Billing page says the same thing in more detail.
  const onBilling = usePathname()?.startsWith(BILLING_HREF);
  if (!b || onBilling) return null;

  const action = canPay ? (
    <Link
      href={BILLING_HREF}
      className="inline-flex h-9 shrink-0 items-center rounded-full bg-ink px-4 text-sm font-semibold text-white hover:bg-lagoon-deep"
    >
      {b.paidUntil ? "Renew" : "Choose a plan"}
    </Link>
  ) : (
    <span className="text-sm">Ask your agency owner to choose a plan.</span>
  );

  if (b.status === "expired") {
    return (
      <div
        role="alert"
        className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-red-900"
      >
        <Lock size={18} className="shrink-0" aria-hidden="true" />
        <p className="min-w-0 flex-1 basis-[calc(100%-2.5rem)] text-sm sm:basis-auto">
          <span className="font-semibold">
            {b.paidUntil
              ? "Your plan has ended."
              : "Your free trial has ended."}
          </span>{" "}
          HMT is read-only: you can see everything, but can&apos;t make changes.
        </p>
        {action}
      </div>
    );
  }

  const planEnding = b.status === "active" && !b.free && b.daysLeft <= 3;
  const warn =
    (b.status === "trialing" && b.daysLeft <= WARN_DAYS) ||
    b.status === "grace" ||
    planEnding;
  if (!warn || hidden) return null;

  return (
    <div
      role="status"
      className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-marigold bg-marigold-tint/60 px-5 py-4 text-ink"
    >
      {b.status !== "trialing" ? (
        <AlertTriangle size={18} className="shrink-0" aria-hidden="true" />
      ) : (
        <Clock size={18} className="shrink-0" aria-hidden="true" />
      )}
      <p className="min-w-0 flex-1 basis-[calc(100%-2.5rem)] text-sm sm:basis-auto">
        {planEnding ? (
          <>
            <span className="font-semibold">
              {`Your ${b.plan === "yearly" ? "yearly" : "monthly"} plan ends ${
                b.daysLeft <= 1 ? "today" : `in ${days(b.daysLeft)}`
              }.`}
            </span>{" "}
            Renew now so nothing stops on {fmtDate(b.paidUntil!)}.
          </>
        ) : b.status === "grace" ? (
          <>
            <span className="font-semibold">
              Your plan ended on {fmtDate(b.paidUntil!)}.
            </span>{" "}
            Renew within {days(b.daysLeft)} to keep making changes.
          </>
        ) : (
          <>
            <span className="font-semibold">
              {b.daysLeft <= 1
                ? "Your free trial ends today."
                : `Your free trial ends in ${days(b.daysLeft)}.`}
            </span>{" "}
            After {fmtDate(b.trialEndsAt)}, HMT becomes read-only until you
            choose a plan.
          </>
        )}
      </p>
      {action}
      <button
        type="button"
        onClick={() => setHidden(true)}
        aria-label="Hide this reminder"
        className="grid size-8 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-white hover:text-ink"
      >
        <X size={15} />
      </button>
    </div>
  );
}

/**
 * When any change is refused because the trial or plan has ended (HTTP 402
 * from the backend), explain it once, whatever page or dialog it came from.
 * Watches responses from the backend instead of every API helper.
 */
export function ReadOnlyNotice() {
  const refresh = useRefreshBilling();
  const { data: b } = useBilling();
  const { can } = useCan();
  const [open, setOpen] = useState(false);
  const lastShown = useRef(0);
  const refreshRef = useRef(refresh);
  useEffect(() => {
    refreshRef.current = refresh;
  });

  useEffect(() => {
    const backend = process.env.NEXT_PUBLIC_BACKEND_URL;
    if (!backend) return;
    const original = window.fetch;
    window.fetch = async (...args) => {
      const res = await original(...args);
      const url =
        typeof args[0] === "string"
          ? args[0]
          : args[0] instanceof URL
            ? args[0].href
            : args[0].url;
      if (res.status === 402 && url.startsWith(backend)) {
        void refreshRef.current();
        // Once a minute at most, even if a page fires several requests.
        if (Date.now() - lastShown.current > 60_000) {
          lastShown.current = Date.now();
          setOpen(true);
        }
      }
      return res;
    };
    return () => {
      window.fetch = original;
    };
  }, []);

  const renew = !!b?.paidUntil;
  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      size="sm"
      title={renew ? "Your plan has ended" : "Your free trial has ended"}
      description="That change wasn't saved."
    >
      <div className="space-y-3 px-6 py-5 text-sm text-ink">
        <p>
          HMT is read-only until{" "}
          {renew ? "the plan is renewed" : "you choose a plan"}. Your bookings,
          customers and documents are all still here, and you can view and
          download them as usual.
        </p>
        {!can({ agency: ["update"] }) && (
          <p className="text-ink-soft">
            Ask your agency owner to choose a plan.
          </p>
        )}
      </div>
      <div className="flex justify-end gap-2 border-t border-line px-6 py-4">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="h-10 rounded-full px-4 text-sm font-semibold text-ink-soft hover:text-ink"
        >
          Close
        </button>
        {can({ agency: ["update"] }) && (
          <Link
            href={BILLING_HREF}
            onClick={() => setOpen(false)}
            className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-lagoon-deep"
          >
            {renew ? "Renew" : "Choose a plan"}
          </Link>
        )}
      </div>
    </Modal>
  );
}

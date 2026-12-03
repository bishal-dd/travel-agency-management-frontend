import type { Billing, BillingPayment } from "../types/billing";

export async function getBilling(): Promise<Billing> {
  const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/billing`, {
    credentials: "include",
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message ?? "Couldn't load billing");
  return json.data as Billing;
}

export async function getBillingPayments(): Promise<BillingPayment[]> {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_BACKEND_URL}/billing/payments`,
    {
      credentials: "include",
    },
  );
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message ?? "Couldn't load payments");
  return json.data as BillingPayment[];
}

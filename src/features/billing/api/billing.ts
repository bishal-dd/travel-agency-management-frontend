import type { Billing } from "../types/billing";

export async function getBilling(): Promise<Billing> {
  const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/billing`, {
    credentials: "include",
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message ?? "Couldn't load billing");
  return json.data as Billing;
}

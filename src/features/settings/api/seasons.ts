import type { PriceSeason, PriceSeasonInput } from "../types/season";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

async function send<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${BACKEND_URL}/price-seasons${path}`, {
    method,
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await res.json().catch(() => null);
  if (!res.ok) throw new Error(result?.message || "Something went wrong");
  return result as T;
}

export const getSeasons = () =>
  send<{ data: PriceSeason[] }>("GET", "").then((r) => r.data);
export const createSeason = (input: PriceSeasonInput) =>
  send<{ data: PriceSeason }>("POST", "", input).then((r) => r.data);
export const updateSeason = (id: string, input: Partial<PriceSeasonInput>) =>
  send<{ data: PriceSeason }>("PATCH", `/${id}`, input).then((r) => r.data);
export const deleteSeason = (id: string) => send<unknown>("DELETE", `/${id}`);

import type {
  ExchangeRateInput,
  ExchangeRatesResponse,
  LiveRatesResponse,
  RateMode,
  RateModeResponse,
} from "../types/exchangeRate";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

async function handleResponse<T>(res: Response): Promise<T> {
  const result = await res.json().catch(() => null);
  if (!res.ok) {
    const detail = result?.errors?.[0]?.message;
    const message = result?.message || "Something went wrong";
    throw new Error(detail ? `${message}: ${detail}` : message);
  }
  return result as T;
}

// GET /exchange-rates
export async function getExchangeRates(): Promise<ExchangeRatesResponse> {
  const res = await fetch(`${BACKEND_URL}/exchange-rates`, {
    credentials: "include",
  });
  return handleResponse<ExchangeRatesResponse>(res);
}

// PUT /exchange-rates  (the complete list)
export async function saveExchangeRates(
  rates: ExchangeRateInput[],
): Promise<ExchangeRatesResponse> {
  const res = await fetch(`${BACKEND_URL}/exchange-rates`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ rates }),
  });
  return handleResponse<ExchangeRatesResponse>(res);
}

// GET /exchange-rates/live  (today's market rates, a suggestion only)
export async function getLiveRates(): Promise<LiveRatesResponse> {
  const res = await fetch(`${BACKEND_URL}/exchange-rates/live`, {
    credentials: "include",
  });
  return handleResponse<LiveRatesResponse>(res);
}

// GET /exchange-rates/mode
export async function getRateMode(): Promise<RateModeResponse> {
  const res = await fetch(`${BACKEND_URL}/exchange-rates/mode`, {
    credentials: "include",
  });
  return handleResponse<RateModeResponse>(res);
}

// PUT /exchange-rates/mode  (re-prices open inquiries)
export async function setRateMode(mode: RateMode): Promise<RateModeResponse> {
  const res = await fetch(`${BACKEND_URL}/exchange-rates/mode`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ mode }),
  });
  return handleResponse<RateModeResponse>(res);
}

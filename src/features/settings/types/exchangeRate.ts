/** "1 <currency> = btnPerUnit BTN". BTN itself is always 1 and isn't listed. */
export interface ExchangeRate {
  currency: string;
  btnPerUnit: string; // "85.000000"
  updatedAt: string;
}

export interface ExchangeRatesResponse {
  success: boolean;
  message?: string;
  data: ExchangeRate[];
}

export interface ExchangeRateInput {
  currency: string;
  btnPerUnit: string | number;
}

/** GET /exchange-rates/live: today's market rates, a suggestion only. */
export interface LiveRates {
  /** The rates' date, e.g. "2026-12-03". */
  date: string;
  /** When the source last updated its rates (ISO). */
  updatedAt: string;
  /** 1 <currency> = btnPerUnit BTN, e.g. { USD: "84.9979" } */
  btnPerUnit: Record<string, string>;
  source: { name: string; url: string };
}

export interface LiveRatesResponse {
  success: boolean;
  message?: string;
  data: LiveRates;
}

export type RateMode = "manual" | "live";

export interface RateModeResponse {
  success: boolean;
  message?: string;
  data: { mode: RateMode };
}

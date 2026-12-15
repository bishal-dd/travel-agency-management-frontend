import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getExchangeRates,
  getLiveRates,
  getRateMode,
  saveExchangeRates,
  setRateMode,
} from "../api/exchangeRates";
import type { ExchangeRateInput, RateMode } from "../types/exchangeRate";

export function useExchangeRates() {
  return useQuery({
    queryKey: ["exchange-rates"],
    queryFn: getExchangeRates,
    select: (response) => response.data,
  });
}

export function useSaveExchangeRates() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (rates: ExchangeRateInput[]) => saveExchangeRates(rates),
    onSuccess: (response) => {
      queryClient.setQueryData(["exchange-rates"], response);
      // Price previews depend on the rates.
      queryClient.invalidateQueries({ queryKey: ["booking-default-price"] });
      queryClient.invalidateQueries({ queryKey: ["flight-fx"] });
    },
  });
}

/** Today's market rates (stored daily by the backend). */
export function useLiveRates(enabled: boolean) {
  return useQuery({
    queryKey: ["exchange-rates", "live"],
    queryFn: getLiveRates,
    select: (response) => response.data,
    enabled,
    staleTime: 30 * 60 * 1000,
    retry: false,
  });
}

/** Manual or live rates. */
export function useRateMode() {
  return useQuery({
    queryKey: ["exchange-rates", "mode"],
    queryFn: getRateMode,
    select: (response) => response.data.mode,
  });
}

/** Switch manual ↔ live. Open inquiries are re-priced, so refresh bookings too. */
export function useSetRateMode() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (mode: RateMode) => setRateMode(mode),
    onSuccess: (response) => {
      queryClient.setQueryData(["exchange-rates", "mode"], response);
      queryClient.invalidateQueries({
        predicate: (q) => q.queryKey[0] !== "exchange-rates",
      });
    },
  });
}

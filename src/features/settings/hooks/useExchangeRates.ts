import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getExchangeRates,
  getLiveRates,
  saveExchangeRates,
} from "../api/exchangeRates";
import type { ExchangeRateInput } from "../types/exchangeRate";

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
    },
  });
}

/** Today's market rates. Only fetched when the agency asks (enabled = false). */
export function useLiveRates() {
  return useQuery({
    queryKey: ["exchange-rates", "live"],
    queryFn: getLiveRates,
    select: (response) => response.data,
    enabled: false,
    staleTime: 60 * 60 * 1000,
    retry: false,
  });
}

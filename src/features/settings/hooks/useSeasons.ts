import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createSeason,
  deleteSeason,
  getSeasons,
  updateSeason,
} from "../api/seasons";
import type { PriceSeasonInput } from "../types/season";

export function useSeasons() {
  return useQuery({ queryKey: ["price-seasons"], queryFn: getSeasons });
}

/** Add (no id) or edit (id) a season. */
export function useSaveSeason() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: PriceSeasonInput }) =>
      id ? updateSeason(id, input) : createSeason(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["price-seasons"] });
      queryClient.invalidateQueries({ queryKey: ["booking-default-price"] });
    },
  });
}

export function useDeleteSeason() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteSeason(id),
    onSuccess: () => {
      // Rooms lose that season's prices.
      queryClient.invalidateQueries({ queryKey: ["price-seasons"] });
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
      queryClient.invalidateQueries({ queryKey: ["booking-default-price"] });
    },
  });
}

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createFestival,
  deleteFestival,
  getFestivals,
  getFestivalsInRange,
  updateFestival,
} from "../api/festival";
import type { FestivalInput } from "../types/festival";
import { NEARBY_DAYS } from "../utils/festivalMatch";

export function useFestivals() {
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ["festivals"],
    queryFn: getFestivals,
  });
  return { festivals: data?.data ?? [], isPending, error, refetch };
}

/**
 * Festivals during from–to or within NEARBY_DAYS of it. Off until both dates
 * are set. `enabled: false` also skips it, e.g. for a role without access.
 */
export function useFestivalsInRange(
  from: string | null | undefined,
  to: string | null | undefined,
  enabled = true,
) {
  const ready = enabled && !!from && !!to && to >= from;
  const { data, isPending, error } = useQuery({
    queryKey: ["festivals", "range", from, to, NEARBY_DAYS],
    queryFn: () => getFestivalsInRange(from!, to!, NEARBY_DAYS),
    enabled: ready,
    placeholderData: keepPreviousData,
  });
  return {
    occurrences: ready ? (data?.data ?? []) : [],
    isPending: ready && isPending,
    error,
  };
}

export function useSaveFestival() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: FestivalInput }) =>
      id ? updateFestival(id, data) : createFestival(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["festivals"] }),
  });
}

export function useDeleteFestival() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteFestival(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["festivals"] }),
  });
}

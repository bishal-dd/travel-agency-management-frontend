import { useMemo } from "react";
import { useCan } from "@/src/lib/useCan";
import { rankFestivals } from "../utils/festivalMatch";
import { useFestivalsInRange } from "./useFestivals";

/**
 * Festivals during a trip or within NEARBY_DAYS of it, ranked (during first,
 * then on the route). Empty for roles that can't see festivals.
 */
export function useTripFestivals(
  from: string | null | undefined,
  to: string | null | undefined,
  places: string[],
) {
  const { can, ready } = useCan();
  const allowed = ready && can({ festival: ["read"] });
  const { occurrences } = useFestivalsInRange(from, to, allowed);
  // Re-rank only when the places themselves change, not their array.
  const placesKey = places.join("|");
  return useMemo(
    () =>
      allowed && from && to
        ? rankFestivals(occurrences, from, to, placesKey.split("|"))
        : [],
    [allowed, occurrences, from, to, placesKey],
  );
}

export type FestivalSize = "major" | "local" | "small";

export const FESTIVAL_SIZES: { value: FestivalSize; label: string }[] = [
  { value: "major", label: "Major" },
  { value: "local", label: "Local" },
  { value: "small", label: "Small" },
];

/** "YYYY-MM-DD"; endDate equals startDate for a one-day festival. */
export interface FestivalDate {
  startDate: string;
  endDate: string;
}

export interface Festival {
  id: string;
  name: string;
  place: string | null;
  size: FestivalSize;
  description: string | null;
  /** Earliest first. */
  dates: FestivalDate[];
}

/** One time a festival is held, from the range endpoint. */
export interface FestivalOccurrence extends FestivalDate {
  id: string;
  name: string;
  place: string | null;
  size: FestivalSize;
  description: string | null;
}

export interface FestivalInput {
  name: string;
  place: string | null;
  size: FestivalSize;
  description: string | null;
  /** Replaces all of the festival's dates. */
  dates: FestivalDate[];
}

export interface FestivalsResponse {
  success: boolean;
  data: Festival[];
}

export interface FestivalResponse {
  success: boolean;
  message?: string;
  data: Festival;
}

export interface FestivalRangeResponse {
  success: boolean;
  data: FestivalOccurrence[];
}

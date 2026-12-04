/** One of the agency's own price seasons (GET /price-seasons). Repeats every year. */
export interface PriceSeason {
  id: string;
  name: string;
  /** 1 = January … 12 = December. */
  months: number[];
}

export interface PriceSeasonInput {
  name: string;
  months: number[];
}

/** Stored status; "expired" is worked out from validUntil. */
export type QuoteStatus =
  | "sent"
  | "viewed"
  | "accepted"
  | "declined"
  | "superseded"
  | "revoked"
  | "expired";

/** What the customer's quote page shows (customer-safe; no costs or ids). */
export interface QuoteSnapshot {
  agency: { name: string; logo: string | null };
  reference: string;
  title: string;
  startDate: string;
  endDate: string;
  nights: number;
  adults: number;
  children: number;
  customerName: string;
  travellers: string[];
  message: string | null;
  /** Missing on older quotes: "images". */
  layout?: QuoteLayout;
  showDayPrices: boolean;
  days: {
    dayNumber: number;
    date: string;
    title: string;
    description: string | null;
    destination: string | null;
    activities: string[];
    meals: string[];
    overnightLocation: string | null;
    hotel: string | null;
    transport: boolean;
    guide: boolean;
    extras: string[];
    /** Missing on quotes sent before flights existed. */
    flights?: string[];
    price: string | null;
  }[];
  inclusions: string[];
  exclusions: string[];
  pricing: {
    currency: string;
    tripPrice: string;
    gst: { rate: string; inclusive: boolean; amount: string } | null;
    sdf: string;
    visa: string;
    governmentFees: string;
    total: string;
    feeLines:
      | {
          description: string;
          quantity: number;
          unitAmount: string;
          currency: string;
          amount: string;
        }[]
      | null;
  };
  validUntil: string;
  terms: {
    payment: string | null;
    cancellation: string | null;
    footer: string | null;
  };
}

/** The same three layouts as the itinerary PDFs. */
export type QuoteLayout = "detailed" | "images" | "brief";

export const QUOTE_LAYOUT_LABEL: Record<QuoteLayout, string> = {
  detailed: "Detailed",
  images: "With images",
  brief: "Brief",
};

/** A quote as the agent sees it. */
export interface Quote {
  id: string;
  bookingId: string;
  version: number;
  token: string;
  /** "/q/<token>": add window.location.origin for the full link. */
  path: string;
  status: Exclude<QuoteStatus, "expired">;
  effectiveStatus: QuoteStatus;
  /** How the customer's page opens and the PDF downloads. */
  layout: QuoteLayout;
  currency: string;
  total: string;
  validUntil: string;
  viewCount: number;
  firstViewedAt: string | null;
  lastViewedAt: string | null;
  respondedAt: string | null;
  respondedName: string | null;
  responseMessage: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  /** Only on create and GET /quotes/:id. */
  snapshot?: QuoteSnapshot;
}

export interface CreateQuoteInput {
  message?: string | null;
  validUntil?: string;
  showDayPrices?: boolean;
  layout?: QuoteLayout;
  inclusions?: string[];
  exclusions?: string[];
}

export interface QuoteResponse {
  success: boolean;
  message?: string;
  data: Quote;
}
export interface QuotesResponse {
  success: boolean;
  data: Quote[];
}

/** GET /public/quotes/:token */
export interface PublicQuote {
  version: number;
  status: QuoteStatus;
  isLatest: boolean;
  canRespond: boolean;
  validUntil: string;
  sentAt: string;
  respondedAt: string | null;
  respondedName: string | null;
  snapshot: QuoteSnapshot;
  /** Day number → photo links (they expire after a few minutes). */
  photos?: Record<string, string[]>;
  /** The trip's itinerary name and welcome text, for the cover. */
  trip?: { name: string | null; description: string | null };
}

/** POST /bookings/:id/quotes/preview: the draft, before it's sent. */
export type QuotePreviewData = Pick<
  PublicQuote,
  "version" | "validUntil" | "snapshot" | "photos" | "trip"
>;

export interface QuoteSettings {
  validityDays: number;
  showDayPrices: boolean;
  showFeeBreakdown: boolean;
  paymentTerms: string | null;
  cancellationPolicy: string | null;
  footerNote: string | null;
  updatedAt: string | null;
}
export type QuoteSettingsInput = Partial<Omit<QuoteSettings, "updatedAt">>;
export interface QuoteSettingsResponse {
  success: boolean;
  message?: string;
  data: QuoteSettings;
}

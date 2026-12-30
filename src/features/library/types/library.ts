/** The shared library: hotels, services and itineraries HMT keeps for every agency. */

export type LibraryKind = "hotel" | "service" | "itinerary";
export type LibraryStatus = "published" | "hidden";

export const KIND_LABEL: Record<LibraryKind, { one: string; many: string }> = {
  hotel: { one: "Hotel", many: "Hotels" },
  service: { one: "Service", many: "Services" },
  itinerary: { one: "Itinerary", many: "Itineraries" },
};

export type LibraryHotelData = {
  name: string;
  description: string | null;
  address: string;
  city: string;
  country: string;
  contactNumber: string | null;
  email: string | null;
  website: string | null;
  starRating: number | null;
  rooms: {
    name: string;
    description: string | null;
    roomType: string;
    maxAdults: number;
    maxChildren: number;
    totalRooms: number;
  }[];
  amenities: { name: string; description: string | null }[];
};

export type LibraryServiceData = {
  name: string;
  description: string | null;
  category: string;
  durationMinutes: number | null;
};

export type LibraryItineraryData = {
  name: string;
  description: string | null;
  category: string | null;
  destinations: string[];
  coverImageUrl: string | null;
  inclusions: string[];
  exclusions: string[];
  days: {
    title: string;
    description: string | null;
    destination: string | null;
    activities: string[];
    meals: string[];
    overnightLocation: string | null;
    hotelItemId: string | null;
    services: { itemId: string; quantity: number }[];
    images: string[];
  }[];
};

export type LibraryData =
  LibraryHotelData | LibraryServiceData | LibraryItineraryData;

/** One item in full (the admin page and the agency's preview). */
export type LibraryItem = {
  id: string;
  kind: LibraryKind;
  name: string;
  summary: string | null;
  data: LibraryData;
  status: LibraryStatus;
  sourceOrganizationId?: string | null;
  sourceId?: string | null;
  createdAt: string;
  updatedAt: string;
  /** Library hotels and services an itinerary uses, by id. */
  linked: Record<string, { id: string; name: string; kind: LibraryKind }>;
  /** Day photo links, by file name. */
  imageUrls?: Record<string, string>;
};

/** A row in the admin's library list. */
export type AdminLibraryRow = {
  id: string;
  kind: LibraryKind;
  name: string;
  summary: string | null;
  status: LibraryStatus;
  sourceOrganizationId: string | null;
  sourceName: string | null;
  imports: number;
  updatedAt: string;
};

/** An agency's own record, and whether it's already in the library. */
export type SourceRecord = {
  id: string;
  name: string;
  detail: string | null;
  libraryItemId: string | null;
};

export type AgencySources = {
  agency: { id: string; name: string };
  hotels: SourceRecord[];
  services: SourceRecord[];
  itineraries: SourceRecord[];
};

/** A row in an agency's import list. */
export type AgencyLibraryRow = {
  id: string;
  kind: LibraryKind;
  name: string;
  summary: string | null;
  description: string | null;
  imported: boolean;
  /** Itineraries: the library hotels and services they bring along. */
  uses?: string[];
};

export type ImportResult = {
  hotels: number;
  services: number;
  itineraries: number;
  reused: number;
  needsRates: { kind: "hotel" | "service"; id: string; name: string }[];
};

export const FLIGHT_KINDS = ["arrival", "departure", "other"] as const;
export type FlightKind = (typeof FLIGHT_KINDS)[number];

export const FLIGHT_KIND_LABEL: Record<FlightKind, string> = {
  arrival: "Arrival",
  departure: "Departure",
  other: "Internal / other",
};

export const FLIGHT_STATUSES = [
  "requested",
  "on_hold",
  "ticketed",
  "cancelled",
] as const;
export type FlightStatus = (typeof FLIGHT_STATUSES)[number];

export const FLIGHT_STATUS_LABEL: Record<FlightStatus, string> = {
  requested: "Requested",
  on_hold: "On hold",
  ticketed: "Ticketed",
  cancelled: "Cancelled",
};

export type FlightPassenger = { name: string; ticketNumber: string | null };

/** A flight booked elsewhere and recorded on a booking. Money in the booking's currency. */
export interface BookingFlight {
  id: string;
  bookingId: string;
  kind: FlightKind;
  airline: string;
  flightNumber: string;
  fromAirport: string;
  toAirport: string;
  departureDate: string;
  /** "HH:MM", local to the airport. */
  departureTime: string | null;
  arrivalDate: string;
  arrivalTime: string | null;
  pnr: string | null;
  status: FlightStatus;
  ticketingDeadline: string | null;
  passengerCount: number;
  passengers: FlightPassenger[];
  /** Per passenger. */
  farePrice: string;
  fareCost: string | null;
  notes: string | null;
  /** fare × passengers; 0 when cancelled. */
  lineTotal: string;
  lineCost: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingFlightInput {
  kind: FlightKind;
  airline: string;
  flightNumber: string;
  fromAirport: string;
  toAirport: string;
  departureDate: string;
  departureTime: string | null;
  arrivalDate: string;
  arrivalTime: string | null;
  pnr: string | null;
  status: FlightStatus;
  ticketingDeadline: string | null;
  passengerCount: number;
  passengers: FlightPassenger[];
  farePrice: string;
  fareCost: string | null;
  notes: string | null;
}

/** One row on the Flights page. */
export interface BoardFlight extends BookingFlight {
  booking: {
    id: string;
    reference: string;
    title: string;
    status: string;
    adults: number;
    children: number;
  };
  customerName: string;
  assignee: { id: string; name: string } | null;
  /** A vehicle / guide is booked for the day it lands (or leaves). */
  transport: boolean;
  guide: boolean;
  overdue?: boolean;
}

export interface FlightBoardResponse {
  success: boolean;
  data: {
    today: string;
    flights: BoardFlight[];
    /** Requested / on hold with a ticketing deadline in the next week or past. */
    ticketing: BoardFlight[];
  };
}
